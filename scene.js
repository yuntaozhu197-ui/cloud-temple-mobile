import * as T from 'three'
import {V,clamp,PI,sin,cos,max,min,R,rand,materials,sky,paint} from './art.js'
import {buildMap,points,layout} from './map.js'
import {viewWeapon,guns,panel} from './actors.js'
import {guarding} from './weapons.js'
import {handBlade,bladeModel,wield} from './blades.js'
import {avatar} from './avatars.js'
import {pose} from './motion.js'
import {crew} from './crew.js'
import {COUNT} from './rules.js'
import {Arcade} from './arcade.js'
import {Replay} from './replay.js'
import {Match} from './match.js'
export const colors=['#40c7ff','#ff5954','#ffba36']
export class Field {
 constructor(canvas,event,id=0){
 let renderer=this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.autoClear=false
 let scene=this.scene=new T.Scene()
 let camera=this.camera=new T.PerspectiveCamera(70,innerWidth/innerHeight,.048,250)
 camera.rotation.order='YXZ'
 this.mat=materials();this.event=event
 this.meshes=[];this.cast=Array(COUNT).fill(null)
 this.bounds=new T.Frustum();this.viewproj=new T.Matrix4();this.ball=new T.Sphere(V(),1.8)
 this.replay=new Replay();this.arcade=new Arcade(scene);this.toss=0
 this.viewmodel=new T.Scene();this.eye=new T.PerspectiveCamera(61,camera.aspect,.015,4)
 this.viewmodel.add(new T.HemisphereLight(0xe0edff,0xbab1a0,1.9))
 let light=new T.DirectionalLight(0xffe1bd,2.8);light.position.set(2,3,-1);this.viewmodel.add(light)
 let rim=new T.DirectionalLight(0xc4dfff,1.24);rim.position.set(-3,1,2);this.viewmodel.add(rim)
 this.view=[]
 let flashLamp=this.flashLamp=new T.PointLight(0xffaa33,0,1.9);this.viewmodel.add(flashLamp)
 this.fx=[]
 this.pools={spray:[],trail:[],chip:[],beam:[]}
 this.beamCore=new T.MeshBasicMaterial({color:0xcfffff})
 this.beamGlow=new T.MeshBasicMaterial({color:0x00eaff,transparent:true,opacity:.36,depthWrite:false,blending:T.AdditiveBlending})
 this.spark=paint(64,64,(g,w)=>{let grad=g.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'#fff');grad.addColorStop(.26,'#ffeba3b9');grad.addColorStop(.58,'#ffa62952');grad.addColorStop(1,'#ffb43900');g.fillStyle=grad;g.fillRect(0,0,w,w)})
 this.trail=new T.BoxGeometry(.012,.012,1)
 this.sparkMat=new T.SpriteMaterial({map:this.spark,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 this.bulletMat=new T.MeshBasicMaterial({color:0xffcc6d,transparent:true,opacity:.7,depthWrite:false,blending:T.AdditiveBlending})
 this.debris=new T.BoxGeometry(.036,.046,.035)
 this.chip=new T.MeshBasicMaterial({color:0x857c6a})
 this.setMap(id);this.sway=0;this.roll=0;this.active=-1;this.lastTime=-1
 }
 setMap(id){
  if(this.match?.arena.id===id)return
  if(this.level){
   this.scene.remove(this.level)
   const shared=new Set(Object.values(this.mat)),discard=new Set()
   this.level.traverse(obj=>{
    if(!obj.isSprite&&obj.geometry)discard.add(obj.geometry)
    if(obj.material&&!shared.has(obj.material)){
     discard.add(obj.material)
     if(obj.material.map)discard.add(obj.material.map)
    }
   })
   this.light.shadow.dispose()
   for(const resource of discard)resource.dispose()
  }
  const arena=layout(id),group=this.level=new T.Group()
  this.light=sky(group,arena.theme)
  this.scene.background=group.background;this.scene.fog=group.fog
  this.weather=buildMap(group,this.mat,arena)
  this.scene.add(group)
  this.match=new Match(this.event,arena)
  this.renderer.shadowMap.needsUpdate=true
 }
 dress(){
  this.viewer=-1
  this.contact=null
  for(const a of this.match.actors){
   const old=this.cast[a.slot]
   let h=old
   const special=this.match.duel||guns[a.weapon].shield||guns[a.weapon].laser?a.weapon:null
   if(!old||old.special!==special||old.skin!==a.skin||old.faction!==a.faction){
    old?.disposeGlass?.();old?.dispose()
    h=this.cast[a.slot]=avatar(a.skin,a.faction,false,this.match.duel||!!guns[a.weapon].shield)
    h.special=special
    h.blade=this.match.duel?a.weapon:null
    if(h.blade){
     const metal=new T.MeshLambertMaterial({vertexColors:true}),light=new T.MeshBasicMaterial({vertexColors:true})
     h.mats.push(metal,light)
     const model=bladeModel(a.weapon,metal,light)
     model.scale.setScalar(1.34);h.prop.add(model)
    }
    if(guns[a.weapon].shield){
     const metal=new T.MeshLambertMaterial({vertexColors:true}),light=new T.MeshBasicMaterial({vertexColors:true})
     const glass=new T.MeshBasicMaterial({color:0x51efff,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide})
     h.mats.push(metal,light);h.guard=panel(metal,light,glass)
     h.prop.add(h.guard);h.disposeGlass=()=>glass.dispose()
    }
    if(guns[a.weapon].laser){
     const neon=new T.MeshBasicMaterial({color:0x53ffff})
     h.mats.push(neon)
     const emitter=new T.Mesh(new T.BoxGeometry(.113,.106,.45),neon)
     emitter.position.z=-.46;h.prop.add(emitter)
    }
    this.scene.add(h.group)
   }
   h.x=null;h.flash=0;h.hitAt=-Infinity;h.uniform.emissive.setHex(0)
   for(const m of h.mats){
    if(m.transparent!==!a.team){m.transparent=!a.team;m.needsUpdate=true}
    m.opacity=1;m.depthWrite=true
   }
   this.meshes[a.id]=h
  }
 }
 resize(quality,width=innerWidth,height=innerHeight){
 const {renderer:r}=this,a=width/height
 this.quality=quality
 const budget=[1.45e6,2.8e6,5.6e6][quality]
 r.setPixelRatio(min(Math.sqrt(budget/(width*height)),min(devicePixelRatio,quality==0?1:1.6)*[.8,1,1.18][quality]))
 r.setSize(width,height,false);r.shadowMap.enabled=quality!==0;r.shadowMap.needsUpdate=true
 for(let c of [this.camera,this.eye]){c.aspect=a;c.updateProjectionMatrix()}
 }
 effect(type){
 const pool=this.pools[type]
 if(pool.length)return pool.pop()
 let mesh
 if(type==='beam'){
  mesh=new T.Mesh(this.trail,this.beamCore)
  const halo=new T.Mesh(this.trail,this.beamGlow)
  halo.scale.set(3.4,3.4,1);mesh.add(halo)
 }else mesh=type==='spray'?new T.Sprite(this.sparkMat):type==='trail'?new T.Mesh(this.trail,this.bulletMat):new T.Mesh(this.debris,this.chip)
 mesh.userData.pool=pool
 return mesh
 }
 add(mesh,loc,t,vel){
 mesh.position.copy(loc);this.scene.add(mesh);this.fx.push({mesh,t,vel})
 }
 clash({a,t,heavy,lethal}){
  if(this.match.me.dead)return
  const own=a===this.match.me,now=performance.now()
  if(own){
   this.contact={at:now,heavy,kick:a.kick}
   const h=this.cast[t.slot]
   if(h){h.hitAt=now;h.impact=lethal?0xff5332:heavy?0xffad43:0xffecd2}
  }
  if(t===this.match.me||this.fx.length>135)return
  const origin=V(t.x,t.y+t.eye*.78,t.z)
  if(origin.distanceToSquared(this.camera.position)>240)return
  origin.addScaledVector(V(a.x-t.x,0,a.z-t.z).normalize(),.41)
  for(let j=0;j<(this.quality===0?5:10);j++){
   const f=this.effect('spray');f.scale.setScalar((j?.2:.87)*(heavy?1.36:1))
   this.add(f,origin,j?.23:.117,V(R(-3.7,3.7),R(-1.3,4.9),R(-3.7,3.7)))
  }
 }
 shot({a,end,src,dir,victim,pelletEnds}){
 if(!a||!end||!src||this.fx.length>144)return
 const vector=v=>Array.isArray(v)?V(...v):V(v.x,v.y,v.z)
 if(this.match.duel)return
 this.replay.shot(a.id,this.match.time)
 if(guns[a.weapon].shield)return
 if(this.match.me.dead)return
 let player=a.id===0,s=vector(src)
 end=vector(end);dir=dir?vector(dir):end.clone().sub(s).normalize()
 if(player){
 const flash=this.view[a.weapon]?.flash;if(flash)flash.rotation.z=rand()*6.28
 s.add(V(.145*(1-(this.match.aim||0)),-.191,-.62).applyQuaternion(this.camera.quaternion))
 }else{
 this.cast[a.slot].flash=.13
 s.add(V(.08*cos(a.yaw||0),-.44,.08*sin(a.yaw||0))).addScaledVector(dir,.94)
 let f=this.effect('spray');f.scale.setScalar(.92);this.add(f,s,.072)
 }
 let d=s.distanceTo(end)
 if(guns[a.weapon].laser){
  const beam=this.effect('beam')
  beam.scale.set(1.55,1.55,d)
  this.add(beam,s.clone().lerp(end,.5),.087);beam.lookAt(end)
  if(d<80){const f=this.effect('spray');f.scale.setScalar(.55);this.add(f,end,.084)}
  return
 }
 if(a.weapon===5)return
 if(pelletEnds){
  for(let i=0;i<pelletEnds.length;i+=this.quality===0?4:2){
   const dst=pelletEnds[i],dist=s.distanceTo(dst)
   if(dist<.8)continue
   const l=this.effect('trail')
   l.scale.z=min(1.26,.31*dist)
   this.add(l,s.clone().lerp(dst,R(.32,.74)),.063);l.lookAt(dst)
   if(i&&dist<12.8&&i%4===0){
    const f=this.effect('spray');f.scale.setScalar(.3);this.add(f,dst,.088)
   }
  }
  return
 }
 if(d>1.25){
 let l=min(d*.46,R(.53,2.4)),t=this.effect('trail')
 this.add(t,s.clone().lerp(end,player?.54:R(.26,.72)),.046);t.scale.z=l;t.lookAt(end)
 }
 if(d>80)return
 let u=end.clone().addScaledVector(dir,-.055)
 let f=this.effect('spray');f.scale.setScalar(victim?.32:.62);this.add(f,u,.087)
 const count=this.quality===0?1:3
 if(!victim&&u.distanceToSquared(this.camera.position)<480)
 for(let i=0;i<count;i++)this.add(this.effect('chip'),u,.42,V(R(-1,1),R(.6,2.8),R(-1,1)).addScaledVector(dir,-1.7))
 }
 render(dt){
 const g=this.match,r=this.renderer,c=this.camera
 if(!g.me)return
 const replay=this.playback=this.replay.view(g),state=replay||g,p=state.me,aim=clamp(p.aim||0),tm=state.time||0
 const now=performance.now()
 if(replay||p.dead)this.contact=null
 if(this.viewer!==p.id){
  this.viewer=p.id;this.active=-1
  for(const h of this.cast)if(h)h.x=null

 }
 this.toss=max(0,this.toss-dt)
 const tuck=replay?0:sin(PI*this.toss/.42)
 const weapon=p.weapon,w=guns[weapon]
 let v=this.view[weapon]
 if(!v){v=this.view[weapon]=w.melee?handBlade(weapon,this.mat):viewWeapon(weapon,this.mat);this.viewmodel.add(v.root)}
 const mesh=v.root
 if(weapon!==this.active||tm<this.lastTime){
 const s=crew[p.skin];v.sleeve.color.set(s.coat);v.cuff.color.set(s.trim)
 this.active=weapon;this.sway=0
 this.view.forEach((variant,i)=>{variant.root.visible=i===weapon;variant.flash.visible=false})
 }
 this.lastTime=tm
 let wnd=p.dead&&!replay?clamp((3-p.dead)*2.3):0
 const skid=p.skid?sin(PI*p.skid/.68):0
 let step=p.step||0,k=p.kick||0,motion=min(1.35,p.gait||0)*(1-aim*.89)*(p.skid||p.vy?.08:1)
 const bob=(-.67*cos(step*2)+.18*sin(step))*motion
 c.position.set(p.x,(p.y||0)+(p.eye||1.59)+.032*bob-wnd*.78,p.z)
 c.rotation.set((p.pitch||0)+k*.006-wnd*.12,-(p.yaw||0),.003*sin(step)*motion+wnd*.24+.055*skid*(1-aim),'YXZ')
 const base=70+max(0,1.34-c.aspect)*13
 const fov=w.scope?360/PI*Math.atan(Math.tan(base*PI/360)/w.scope):w.zoom+base-70
 c.fov=base+(fov-base)*aim+(p.sprint?4*clamp(p.gait):0)+skid*6*(1-aim);c.updateProjectionMatrix()
 c.updateMatrixWorld()
 this.bounds.setFromProjectionMatrix(this.viewproj.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
 for(const h of this.cast)if(h)h.group.visible=false
 for(let a of state.actors){
 if(!a||a===p)continue
 let h=this.meshes[a.id]=this.cast[a.slot],v=a.dead?clamp((3-a.dead)*3):0
 if(g.duel&&a.team&&h.hitAt!==-Infinity){
  const fade=replay?0:clamp(1-(now-h.hitAt)/165)
  h.uniform.emissive.setHex(h.impact).multiplyScalar(fade*.83)
  if(!fade)h.hitAt=-Infinity
 }
 h.group.visible=(v===0||a.dead>1.82)&&Math.hypot(a.x-p.x,a.z-p.z)>(a.team!==p.team?.45:1.36)
 this.ball.center.set(a.x,a.y+1,a.z)
 if(!h.group.visible||!this.bounds.intersectsSphere(this.ball)){h.group.visible=false;h.x=null;continue}
 if(!a.team){
 let dx=a.x-p.x,dz=a.z-p.z,off=Math.abs(dx*cos(p.yaw)+dz*sin(p.yaw)),fwd=dx*sin(p.yaw)-dz*cos(p.yaw)
 let fade=fwd>0?clamp((off-.36)/.55)+clamp((fwd-6)/7):1
 let visible=replay?1:clamp(.07+fade*.93)
 for(const mat of h.mats){mat.opacity=visible;mat.depthWrite=visible>.55}
 }
 h.group.position.set(a.x,a.y||0,a.z);h.group.rotation.y=-(a.yaw||0)
 pose(h,a,dt,tm)
 if(h.guard){
  const raised=guarding(a)
  h.guard.scale.set(raised?1.72:1.25,raised?a.eye+.42:1.4,1)
  h.guard.scale.y*=1.79
  h.guard.position.set(raised?0:.45,raised?.07:-.36,-.22-.4*a.kick)
  h.guard.rotation.set(0,raised?.16:-.72,raised?0:-.3)
 }
 }
 this.weather(tm,g.point||points[0],g.owner===-1?colors[2]:colors[g.owner^g.me.faction])
 this.arcade.draw(state,c,dt,!!replay)
 for(let i=this.fx.length-1;i>=0;i--){
 let a=this.fx[i];a.t-=dt
 if(a.t<=0||replay){
 this.scene.remove(a.mesh)
 const pool=a.mesh.userData.pool
 if(pool&&pool.length<72)pool.push(a.mesh)
 const tail=this.fx.pop();if(i<this.fx.length)this.fx[i]=tail
 continue
 }
 if(a.vel){a.vel.y-=dt*8;a.mesh.position.addScaledVector(a.vel,dt)}
 }
 r.clear();r.render(this.scene,c)
 if(p.dead&&!replay)return
 let reload=p.reload?sin(PI*(1-p.reload/w.reload)):0
 this.sway+=((p.sprint?clamp(p.gait):0)-this.sway)*(1-Math.exp(-dt*12))
 let hip=1-aim,spr=this.sway*hip
 this.eye.fov=61+(v.aimFov-61)*aim;this.eye.updateProjectionMatrix()
 v.ticks.visible=aim>.9
 let aspectMul=clamp(c.aspect*.83,.44,1)
 mesh.position.set((.207*aspectMul+.012*sin(step)*motion+.002*sin(tm*2))*hip-.058*reload-.078*spr,
 (-.134+bob*.009-.019*spr+.003*cos(tm*2))*hip-.108*reload+.005*k-.22*tuck,
 -.094+.056*hip+.041*k+.063*reload)
 mesh.rotation.set(.018*hip+(.014+.043*hip)*k-.1*spr+.28*reload,.124*hip+.016*bob*hip+.46*spr-.155*reload,
 -.04*hip-.42*tuck-.33*skid*hip-.75*reload+.195*spr-.019*cos(step)*motion*hip,'YXZ')
 if(w.melee){
  const impact=this.contact,age=impact?now-impact.at:Infinity
  // Hold only the viewmodel at contact. Input, camera and combat clocks keep running.
  let kick=p.kick
  if(age<150){
   const hold=impact.heavy?62:39
   if(impact.kick<=.81&&kick<=impact.kick&&kick>.08&&impact.heavy===p.heavy){
    kick+=(impact.kick-kick)*clamp(1-(age-hold)/74)
   }
  }
  wield(mesh,p,tm,spr,bob,aspectMul,kick)
  if(age<150){
   const pulse=sin(age*.044)*clamp(1-age/150)*(impact.heavy?1.35:1)
   mesh.position.z+=pulse*.064;mesh.rotation.z-=pulse*.097
  }
 }
 if(w.shield){
  mesh.position.set(.37*hip,-.245*hip+.009*bob-.22*reload-.26*tuck,-.61-.21*k)
  mesh.rotation.set(-.2*hip+.12*k,.58*hip,-.17*hip-.55*reload,'YXZ')
 }
 v.flash.visible=!w.melee&&!w.shield&&k>.51;this.flashLamp.intensity=v.flash.visible?.59:0
 this.flashLamp.color.setHex(w.laser?0x55ffff:0xffaa33)
 this.flashLamp.position.set(.02,-.137,-.818)
 r.clearDepth();r.render(this.viewmodel,this.eye)
 }
}
