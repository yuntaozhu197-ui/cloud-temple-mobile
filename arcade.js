import * as T from 'three'
import {paint,clamp,hypot,cos,sin,PI} from './art.js'
import {cloudRadius} from './items.js'
const tones={comet:0x71ffed,smoke:0xb5e2ff,frag:0xffa328}
export class Arcade{
 constructor(scene){
  this.scene=scene;this.orbs=[];this.haze=[];this.bursts=[]
  this.sphere=new T.IcosahedronGeometry(1,1)
  this.hoop=new T.TorusGeometry(1,.013,5,72)
  this.sparkGeo=new T.OctahedronGeometry(1)
  this.stamp=new T.Object3D()
  this.tint=new T.Color()
  this.small=matchMedia('(pointer:coarse)').matches
  this.fire=paint(192,192,c=>{
   const tex=c.createImageData(192,192)
   for(let j=0;j<192;j++)for(let i=0;i<192;i++){
    const x=(i-96)/96,y=(j-96)/96,r=hypot(x,y)
    let f=0
    for(let n=4;n<96;n*=2){
     const u=n*x+f*7,v=n*y+f*8
     f+=.57*(sin(u+sin(v*1.6))*cos(v+sin(u*.7))+sin(1.7*v-u))/n
    }
    const heat=clamp(1.24-1.52*r+f*2)
    const alpha=clamp((.85-r+f)*8)*clamp((1-r)*8)
    tex.data.set([189+heat*256,16+heat*284,6+heat**3*179,alpha*255],4*(i+192*j))
   }
   c.putImageData(tex,0,0)
  })
  this.mist=paint(128,128,c=>{
   const nx=(x,y)=>{const v=sin(x*78.233+y*37.719)*43758.545;return v-Math.floor(v)}
   function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
    return (1-v)*((1-u)*nx(i,j)+u*nx(i+1,j))+v*((1-u)*nx(i,j+1)+u*nx(i+1,j+1))
   }
   const tex=c.createImageData(128,128)
   for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const f=.56*noise(x/21,y/21)+.26*noise(x/10,y/10)+.12*noise(x/5,y/5)+.06*noise(x/2,y/2)
    const r=hypot(x-64,y-64)/64,p=clamp((.68-r+.46*f)*2.1)
    const b=162+102*f-(y-64)*.28
    tex.data.set([b,b+2,b+5,p*p*(3-2*p)*235],(x+y*128)*4)
   }
   c.putImageData(tex,0,0)
  })
  this.soft=paint(128,128,c=>{
   const r=c.createRadialGradient(64,64,0,64,64,63)
   r.addColorStop(0,'#fff');r.addColorStop(.49,'#fffffff9');r.addColorStop(.75,'#ffffffa2');r.addColorStop(1,'#ffffff00')
   c.fillStyle=r;c.fillRect(0,0,128,128)
  })
 }
 clear(){
  for(const o of [...this.orbs,...this.haze]){o.visible=false;o.last=null}
  for(const o of this.bursts){o.visible=false;o.age=2}
 }
 makeBurst(){
  const o=new T.Group()
  function add(obj){o.add(obj);return obj}
  const sprite=(map,additive=false)=>add(new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending})))
  const mat=()=>new T.MeshBasicMaterial({transparent:true,depthWrite:false})
  o.rings=[0,1].map(()=>add(new T.Mesh(this.hoop,mat())))
  o.plumes=Array.from({length:this.small?7:11},(_,i)=>sprite(i%3===2?this.mist:this.fire))
  o.glow=sprite(this.soft,true);o.glow.renderOrder=2
  o.flare=sprite(this.soft,true);o.flare.renderOrder=3
  o.sparks=add(new T.InstancedMesh(this.sparkGeo,mat(),this.small?42:84))
  o.sparks.frustumCulled=false;o.sparks.renderOrder=4
  o.sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  this.bursts.push(o);this.scene.add(o)
  return o
 }
 burst(d){
  if(d.kind==='smoke')return
  let o=this.bursts.find(v=>!v.visible)
  if(!o)o=this.bursts.length<10?this.makeBurst():this.bursts.reduce((a,b)=>a.age>b.age?a:b)
  o.position.set(d.x,d.y+.07,d.z);o.visible=true;o.age=0
  o.rocket=d.kind==='comet';o.seed=Math.random()*6.28
  o.rings.forEach((ring,i)=>{
   ring.rotation.set(-PI/2+i*(o.rocket?.57:.19),0,o.seed)
   ring.material.color.set(o.rocket?i?0x99ffff:0x45eaff:i?0xffd382:0xffffcd)
  })
  o.flare.material.color.set(o.rocket?0x8cffff:0xffcc5c)
  o.glow.material.color.set(0xffad3d)
 }
 animateBurst(o,dt,c){
  const t=o.age+=dt,rocket=o.rocket,size=rocket?1.22:.96
  if(t>1.12){o.visible=false;return}
  const hot=clamp(1-t/.43),fade=clamp((1.12-t)*2.1)
  const near=clamp((o.position.distanceTo(c.position)-.5)/3,.16,1)
  o.rings.forEach((ring,i)=>{
   const p=clamp((t-i*.048)/.47)
   ring.visible=p>0&&p<1
   ring.scale.setScalar(size*(i?4.8:5.6)*(1-(1-p)**2))
   ring.material.opacity=(1-p*p)*near
   ring.position.y=p*(i?1.3:.24)
  })
  o.glow.scale.setScalar(size*(3+4*clamp(t*6)))
  o.glow.material.opacity=hot*hot*near
  o.flare.scale.set(13*size,1.22*hot,1)
  o.flare.material.opacity=clamp(1-t*3.6)*near
  o.plumes.forEach((p,i)=>{
   const smoke=i%3===2,a=i*2.4+o.seed,v=sin(i*13.71)*.5+.5
   const f=clamp((t-.014*(i%4))/(smoke?1.04:.51+.19*v)),expand=1-(1-f)**4
   p.visible=f>0&&f<1
   const r=i?size*expand*(.61+1.35*v):0
   p.position.set(r*cos(a),size*(expand*(1.9-1.7*v)+f*f*1.36),r*sin(a))
   p.scale.setScalar(size*(.52+expand*(smoke?3:2.65-v*.7))*(smoke?1:1-.48*f*f))
   p.material.rotation=a+(i%2?1:-1)*f*.94
   p.material.opacity=near*(smoke?.8*fade*clamp(t*6):clamp(3-3*f))
   if(smoke)p.material.color.setRGB(.17,.13,.13)
   else p.material.color.setRGB(1-.89*f*f,1-.92*f,1-.91*f)
  })
  const stamp=this.stamp,sparks=o.sparks
  sparks.material.opacity=fade*near
  for(let i=0;i<sparks.count;i++){
   const a=o.seed+i*2.4,rand=.5+.5*sin(i*44.341+o.seed)
   const v=(.28+.72*rand)*size*(rocket?6.3:7.6),rise=.24+.76*cos(i*5.19)**2
   const u=1-Math.exp(-4*t),r=u*v,x=cos(a),z=sin(a)
   stamp.position.set(x*r,r*rise-6*t*t,z*r)
   const chip=i%6===0,width=(chip?.115:.018+rand*.027)*fade
   stamp.scale.set(width,width,chip?width*1.8:width+hot*v*.19)
   stamp.rotation.set(-Math.atan2(rise*v*(1-u)*4-12*t,v*(1-u)*4),PI/2-a,i+t*8,'YXZ')
   stamp.updateMatrix();sparks.setMatrixAt(i,stamp.matrix)
   this.tint.set(chip?0x573c3a:rocket&&i%4===1?0x7cffff:i%3===0?0xff8723:0xfff397)
   sparks.setColorAt(i,this.tint)
  }
  sparks.instanceMatrix.needsUpdate=true;sparks.instanceColor.needsUpdate=true
 }
 draw(g,c,dt,playback){
  for(let i=0;i<Math.max(g.items.length,this.orbs.length);i++){
   const q=g.items[i]
   let o=this.orbs[i]
   if(!q){o.visible=false;continue}
   if(!o){
    o=new T.Group()
    o.add(new T.Mesh(this.sphere,new T.MeshBasicMaterial()),new T.Sprite(new T.SpriteMaterial({map:this.soft,opacity:.42,transparent:true,depthWrite:false,blending:T.AdditiveBlending})))
    for(let j=0;j<2;j++){
     const tail=new T.Mesh(this.sparkGeo,new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:j?0xff9f42:0x9fffff,opacity:j?.71:.97,blending:T.AdditiveBlending}))
     tail.scale.set(j?.085:.144,j?.085:.144,j?1.48:.85);tail.position.z=j?-1.7:-.72;o.add(tail)
    }
    this.scene.add(o);this.orbs.push(o)
   }
   if(o.visible&&o.key===q.id){
    if((o.position.x-q.x)**2+(o.position.y-q.y)**2+(o.position.z-q.z)**2>.00001)o.lookAt(q.x,q.y,q.z)
   }else{
    o.last=null
    o.key=q.id
   }
   o.visible=true;o.position.set(q.x,q.y,q.z)
   for(let j=2;j<=3;j++)o.children[j].visible=q.kind==='comet'&&o.last===q.id
   o.last=q.id
   o.children[0].scale.setScalar(q.kind==='comet'?.196:.137)
   o.children[1].scale.setScalar(q.kind==='comet'?1.1:.59)
   for(let j=0;j<2;j++)o.children[j].material.color.set(tones[q.kind])
  }
  this.fog=0
  for(let i=0;i<Math.max(this.haze.length,g.clouds.length);i++){
   let o=this.haze[i],q=g.clouds[i]
   if(!q){o.visible=false;continue}
   if(!o){
    o=new T.Group()
    for(let j=0;j<11;j++)o.add(new T.Sprite(new T.SpriteMaterial({map:this.mist,color:j%2?0xb7c9d8:0xd7e2e5,depthWrite:false,transparent:true})))
    this.haze.push(o);this.scene.add(o)
   }
   const r=cloudRadius(q),eye=c.position
   if(o.visible&&o.key===q.id){
    if((o.position.x-q.x)**2+(o.position.y-q.y)**2+(o.position.z-q.z)**2>.00001)o.lookAt(q.x,q.y,q.z)
   }else{
    o.last=null
    o.key=q.id
   }
   o.visible=true;o.position.set(q.x,q.y,q.z)
   for(let j=2;j<=3;j++)o.children[j].visible=q.kind==='comet'&&o.last===q.id
   o.last=q.id
   const d=hypot(q.x-eye.x,q.y-eye.y,q.z-eye.z)
   this.fog=Math.max(this.fog,clamp((r-d)*1.24))
   o.children.forEach((p,j)=>{
    const a=j*2.4+.18*q.life
    p.position.set(j?r*.48*cos(a):0,r*.17*sin(j+q.life),j?r*.48*sin(a):0)
    p.material.rotation=j*1.76+q.life*.084
    p.scale.setScalar(r*(1.76+.23*cos(q.life+j)))
    p.material.opacity=.95*clamp(q.life*2)
   })
  }
  for(const o of this.bursts)if(o.visible){
   if(playback)o.visible=false
   else this.animateBurst(o,dt,c)
  }
 }
}
