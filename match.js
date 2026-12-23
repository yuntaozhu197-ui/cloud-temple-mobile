import {V,PI,cos,sin,clamp,abs,min,max,hypot,sqrt} from './art.js'
import {skinId,outfits} from './crew.js'
import {duelBot,strike,resolveStrike} from './duel.js'
import {TEAM,COUNT,LIMIT,GOAL,DUEL_GOAL,preset} from './rules.js'
import {release,advanceItems,obscured} from './items.js'
import {moveBot,teamOrders} from './squad.js'
export {GOAL,LIMIT} from './rules.js'
import {guns,names,lineup,weaponFor,guarding} from './weapons.js'
import {arenaFor,zonesize,trace,halfWidth,halfDepth} from './map.js'
import {below,opening,liftHeight} from './passages.js'
const rd=Math.random
const mx=halfWidth-1,mz=halfDepth-1
const X=mx*2+1,Z=mz*2+1,N=X*Z,cell=(x,z)=>clamp(Math.round(x+mx),0,X-1)+X*clamp(Math.round(z+mz),0,Z-1)
const xOf=i=>i%X-mx,zOf=i=>(i/X|0)-mz
const neighbors=[1,-1,X,-X,1+X,-1+X,X-1,-X-1]
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
function blocked(arena,x,z,r){
 return opening(arena,x,z,r)||arena.lifts.some(o=>abs(x-o.x)<1.5+r&&abs(z-o.z)<1.5+r)||
 nearby(arena,x,z).some(o=>o.h>0&&o.y<1.94&&x>o.l-r&&x<o.r+r&&z>o.f-r&&z<o.b+r)
}
function navData(arena){
 const grid=Array.from({length:N},(_,i)=>blocked(arena,xOf(i),zOf(i),.48))
 return grid.map((bad,i)=>bad?[]:neighbors.map(n=>i+n).filter(j=>{
 if(j<0||j>=N||grid[j]||abs(xOf(i)-xOf(j))>1)return false
 if(abs(j-i)==1||abs(j-i)==X)return true
 return !grid[cell(xOf(i),zOf(j))]&&!grid[cell(xOf(j),zOf(i))]
 }))
}
function plan(nav,a,x,z){
 let target=cell(x,z),start=cell(a.x,a.z)
 if(!nav[start].length||!nav[target].length){
 let md=Infinity,mt=Infinity
 for(let j=0;j<N;j++)if(nav[j].length){
 let xx=xOf(j),zz=zOf(j),d=(a.x-xx)**2+(a.z-zz)**2,f=(x-xx)**2+(z-zz)**2
 if(d<md){md=d;start=j}
 if(f<mt){mt=f;target=j}
 }}
 let q=[target],seen=new Int16Array(N);seen.fill(-1);seen[target]=target
 for(let k=0;k<q.length&&seen[start]<0;k++)for(let j of nav[q[k]])if(seen[j]<0){q.push(j);seen[j]=q[k]}
 let list=[]
 if(seen[start]>=0)for(let i=start;i!==target;i=seen[i])list.push({x:xOf(i),z:zOf(i)})
 list.push({x:xOf(target),z:zOf(target)})
 return list
}
// Preserve wall iteration order. Only colliders within reach of this cell
// can constrain a normal movement step, even on stairs.
const radius=.373
function nearby({walls,sectors},x,z){
 const i=Math.floor(x/4),j=Math.floor(z/4),key=64*j+i
 let list=sectors.get(key)
 if(!list){
  list=walls.filter(o=>!o.ground&&o.l<4*i+5&&o.r>4*i-1&&o.f<4*j+5&&o.b>4*j-1)
  sectors.set(key,list)
 }
 return list
}
const touches=(a,o)=>a.x>o.l-radius&&a.x<o.r+radius&&a.z>o.f-radius&&a.z<o.b+radius
function slide(a,dx,dz){
 const r=radius,step=a.vy<=0?.242:.035
 const blocked=o=>o.y<a.y+1.82&&o.h>a.y+(o.step?step:.035)&&touches(a,o)
 if(dx){
 a.x=clamp(a.x+dx,.5-halfWidth,halfWidth-.5)
 for(let o of nearby(a.arena,a.x,a.z))if(blocked(o))a.x=dx>0?o.l-r:o.r+r
 }
 if(dz){
 const was=a.z
 a.z=clamp(a.z+dz,.5-halfDepth,halfDepth-.5)
 for(let o of nearby(a.arena,a.x,a.z))if(blocked(o))a.z=dz>0?o.f-r:o.b+r
 if(a.y<-.035&&a.y>-2.12&&below(a.arena,a.x,a.z,-4)===-4)a.z=was
 }
 // Step up as soon as the leading foot reaches a tread. This also keeps
 // corrections from the authoritative server on the same floor.
 if(a.vy<=0)for(let o of nearby(a.arena,a.x,a.z))if(o.step&&o.h>a.y&&o.h<=a.y+step&&touches(a,o)){a.y=o.h;a.vy=0}
}
function vertical(a,dt,jump){
 let floor=below(a.arena,a.x,a.z,a.y),ceiling=floor===-4?-2.12:Infinity,step=false
 for(let o of nearby(a.arena,a.x,a.z))if(touches(a,o)){
  if(o.h<=a.y+.035&&o.h>floor){floor=o.h;step=o.step}
  if(o.y>=a.y+1.82)ceiling=min(ceiling,o.y-1.82)
 }
 if((step||floor<0)&&a.vy===0&&a.y-floor<=.242)a.y=floor
 a.vy-=21*dt;a.y+=a.vy*dt
 if(a.y>ceiling){a.y=ceiling;a.vy=0}
 if(a.y<=floor){a.y=floor;a.vy=jump?7.38:0}
}
export function canSee(a,b,clouds=[]){
 if(obscured(a,b,clouds))return false
 let x=b.x-a.x,z=b.z-a.z,y=b.y+b.eye-.1-(a.y+a.eye),d=hypot(x,z,y)
 return trace(a.x,a.y+a.eye,a.z,x/d,y/d,z/d,d,a.arena?.walls)>=d-.02
}
export class Match{
 constructor(event=()=>{},arena=arenaFor()){
 this.duel=!!arena.theme.duel
 this.nav=arena.nav??=navData(arena);this.event=event
 // Cache static layout and navigation, never the moving geometry of another room.
 this.platforms=arena.lifts.map(({x,z,top,dx,dz})=>({x,z,top,dx,dz,l:x-1.5,r:x+1.5,f:z-1.5,b:z+1.5,w:3,d:3,y:0,h:0,step:true}))
 const walls=[...arena.walls,...this.platforms]
 if(!this.duel)walls.ramps=arena.ramps
 this.arena={...arena,walls,sectors:new Map()}
 }
 syncLifts(time){
  for(const o of this.platforms){
   const prev=o.h
   o.h=liftHeight(time,o.top)
   if(prev===o.h)continue
   for(const a of this.actors){
    if(a.dead||a.vy!==0||!touches(a,o)||abs(a.y-prev)>.015)continue
    const nearbyWalls=nearby(a.arena,a.x,a.z)
    if(o.h<prev&&nearbyWalls.some(q=>q!==o&&touches(a,q)&&abs(q.h-prev)<.01))continue
    // Keep riders' heads clear of the overhang on the way up.
    if(o.h>prev&&nearbyWalls.some(q=>q!==o&&touches(a,q)&&q.y<o.h+1.82&&q.h>o.h+.035)){
     if(o.dx)a.x=o.x+o.dx*1.1
     if(o.dz)a.z=o.z+o.dz*1.1
    }
    a.y=o.h
   }
  }
 }
 start(weapon,difficulty,nick=0,roster=null,skin=0){
 this.level=difficulty;this.time=0;this.left=LIMIT;this.score=[0,0];this.done=false;this.online=!!roster;this.past=[]
 this.items=[];this.clouds=[];this.nextItem=0;this.orders=[{},{}];this.nextOrders=0
 const others=outfits([skinId(skin)],COUNT-1)
 let list=lineup(nick)
 this.actors=list.map((n,id)=>{
 let slot=roster?.[id]
 return {arena:this.arena,name:names[slot?.nick??n],id,slot:id,skin:skinId(slot?.skin??(id?others[id-1]:skin)),team:+(id>=TEAM),faction:+(id>=TEAM),nemesis:-1,kills:0,deaths:0,occupy:0,streak:0,weapon:weaponFor(this.arena.id,slot?.gun??(id?(this.duel?7+id%TEAM:difficulty===3&&id===5?3:preset[id]):weapon))}
 })
 this.me=this.actors[0];this.actors.forEach(a=>this.spawn(a));this.syncLifts(0)
 this.point=this.arena.point;this.owner=-1;this.inZone=[0,0];this.contested=false
 this.event('zone',this.point)
 }
 setDifficulty(level){
  if(this.online||level===this.level)return
  this.level=level;this.orders=[{},{}];this.nextOrders=0
  for(const a of this.actors)if(a!==this.me){
   a.aim=0;a.attack=null;a.smokingUntil=0;a.rotated=false;a.way=[];a.wait=0
   if(!a.route){a.role='';a.hold=0}
  }
 }
 get aim(){return this.me?.aim||0}
 get kick(){return this.me?.kick||0}
 spawn(a){
 const side=a.team?-1:1,j=a.id%TEAM
 Object.assign(a,{x:[0,-2.64,2.78,-5.5][j]*side,z:(j===0?40.6:j>=3?40:38+rd())*side,y:0,vy:0,eye:1.59,hp:100,dead:0,pass:1.9,
 last:0,yaw:a.team?PI:0,pitch:0,move:0,gait:0,cool:.29,mag:guns[a.weapon].cap,reload:0,aim:0,kick:0,sprint:false,skid:0,skidCD:0,heading:0,wasLow:false,
 prone:false,standLock:false,frag:1,smoke:1,throwCD:0,
 smokingUntil:0,rotated:false,lastContact:-100,role:'',route:null,hold:0,sense:.2,attack:null,delay:.36,way:[],wait:0,phase:rd()*6,stuck:0,step:0,strafe:rd()>.5?1:-1})
 if(this.duel)Object.assign(a,{x:[-2.1,2.1,-6,6][j]*side,z:14.8*side,frag:0,smoke:0,heavy:false,wind:0,pass:1.3})
 this.event('spawn',a)
 }
 load(a=this.me){
 let w=guns[a.weapon]
 if(a.dead||a.mag>=w.cap||a.reload>0)return
 a.reload=w.reload;this.event('reload',a)
 }
 // A short, bounded history lets the server judge moving avatars at the
 // displayed time. Current walls, life state and spawn protection still apply.
 remember(){
  this.past.push({time:this.time,rows:this.actors.map(({x,y,z,eye,dead,deaths})=>({x,y,z,eye,dead,deaths}))})
  if(this.past.length>11)this.past.shift()
 }
 shoot(a,target=null,visualOnly=false,seen=null){
 if(this.duel||a.cool>0||a.reload>0||a.dead)return
 if(a.mag<=0){this.load(a);return}
 let w=guns[a.weapon]
 if(!w.shield)a.mag--
 a.cool+=w.gap;a.pass=0
 let x=a.x,y=a.y+a.eye,z=a.z
 let src=V(x,y,z),main
 if(!target){
 let yaw=a.yaw,pitch=a.pitch
 main=V(sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch))
 a.kick=min(1,a.kick+.87)
 a.pitch=clamp(a.pitch+w.kick*(1-.55*a.aim),-1.45,1.45)
 a.yaw+=(rd()-.5)*w.kick*.59
 }else{
 const d=dist(a,target),accuracy=this.level===3?(a.weapon===1?2.45:1.55):this.online?.9:a.team?[.52,.83,1.15][this.level]:.9
 let s=(.45+.04*d+target.move*.079)/accuracy
 main=V(target.x+(rd()-.5)*s*2-x,target.y+target.eye-.25+(rd()-.5)*s*1.55-y,target.z+(rd()-.5)*s*2-z).normalize()
 }
 if(w.comet){
  if(!visualOnly)release(this,a,'comet',main)
  this.event('shot',{a,src,end:src.clone().addScaledVector(main,1.2),dir:main})
  return
 }
 let frame
 if(seen!=null&&!target&&!visualOnly&&this.past.length){
  const stamp=clamp(seen,this.time-.32,this.time)
  frame=this.past.reduce((prev,v)=>abs(v.time-stamp)<abs(prev.time-stamp)?v:prev)
 }
 if(w.scatter)return scatterShot(this,a,src,main,frame,visualOnly)
 const s=w.spread*(1-.96*a.aim)*(1+a.move*.55+(a.vy!==0?1.5:0))
 const angle=rd()*6.28,dr=rd()*s
 let dir=main.clone();dir.x+=cos(angle)*dr*main.z;dir.z-=cos(angle)*dr*main.x;dir.y+=sin(angle)*dr;dir.normalize()
 const {victim,head,length,guard}=hitRay(this,a,src,dir,frame,w.shield?w.range:115)
 this.event('shot',{a,end:dir.clone().multiplyScalar(length).add(src),dir,src,victim})
 if(visualOnly)return
 if(guard){this.block(a,guard,w.dmg);return}
 if(victim&&victim.pass<=0){
 let dmg=w.dmg*(length<=w.range?1:max(.63,1-(length-w.range)*.019))
 if(target)dmg*=this.level===3?.85:this.online?.55:a.team?[.38,.55,.77][this.level]:.57
 // Only AI shots have a target. Keep the hit marker but skip the head bonus.
 const eliteSniper=target&&this.level===3&&a.weapon===1
 this.damage(a,victim,eliteSniper?99:Math.round(dmg*(head&&!w.shield?1.65:1)),head&&!w.shield)
 }
 }
 block(a,t,power){
  if(t.pass>0)return
  const dmg=min(t.mag,Math.round(power))
  if(!dmg)return
  t.mag-=dmg
  this.event('block',{a,t,dmg,broken:!t.mag})
  if(!t.mag)this.load(t)
 }
 damage(a,t,dmg,head,cause=0){
 if(t.dead||dmg<=0)return
 t.hp=max(0,t.hp-dmg);t.last=0
 if(!t.hp){
 if(this.duel)this.score[a.team]++
 t.dead=3;t.deaths++;a.kills++;if(!a.dead)a.streak++;t.streak=0;t.move=0;t.reload=0
 const revenge=a.nemesis===t.id
 if(revenge)a.nemesis=-1
 t.nemesis=a.id
 this.event('kill',{a,t,head,revenge,cause,streak:a.streak})
 }
 this.event('damage',{a,t,dmg,head,heavy:this.duel&&a.heavy,lethal:!t.hp})
 
 }
 human(a,c,dt,visualOnly=false){
 let vel=hypot(c.x,c.z),dr=max(1,vel)
 if(!this.duel)a.kick*=Math.exp(-dt*16)
 if(!c.low&&!a.skid)a.standLock=false
 a.prone=!!c.prone&&!a.skid&&a.vy===0&&!c.jump
 let zoom=!this.duel&&!!c.aim&&!a.reload&&(!guns[a.weapon].shield||!a.skid&&!a.throwCD)
 a.aim+=(Number(zoom)-a.aim)*(1-Math.exp(-dt*22))
 const forward=c.z>.15&&c.fast&&!c.fire&&!zoom&&!a.reload&&!a.prone
 const press=(c.duckTap||c.low)&&!a.wasLow&&!a.standLock
 a.wasLow=!!(c.low||c.duckTap)
 const sliding=a.skid>0
 a.skidCD=max(0,a.skidCD-dt);a.skid=max(0,a.skid-dt)
 if(sliding&&!a.skid){a.standLock=true;a.eye=1.59}
 if(press&&!a.prone&&a.skidCD<=0&&a.vy===0&&(a.sprint||forward)&&a.move>.58){
  a.skid=.68;a.skidCD=1.32;a.heading=a.yaw+Math.atan2(c.x,c.z);a.standLock=true
  this.event('slide',a)
 }
 const low=c.low&&!a.standLock
 a.sprint=!!(forward&&!low&&!a.skid)
 let speed=(a.prone?1.28:low?2.25:a.sprint?7.85:zoom?3.19:5.29)*guns[a.weapon].speed
 let xx=(sin(a.yaw)*c.z+cos(a.yaw)*c.x)*speed/dr,zz=(-cos(a.yaw)*c.z+sin(a.yaw)*c.x)*speed/dr
 if(a.skid){
  speed=3.15+8.9*a.skid/.68
  xx=sin(a.heading)*speed;zz=-cos(a.heading)*speed;vel=1
 }
 if(!this.duel&&c.item&&!a.skid)release(this,a,c.item===1?'frag':'smoke',null,visualOnly)
 const x=a.x,z=a.z
 slide(a,xx*dt,zz*dt)
 const travel=hypot(x-a.x,z-a.z)/max(dt,.00001)
 a.gait+=(travel/5.3-a.gait)*(1-Math.exp(-18*dt))
 vertical(a,dt,c.jump&&!a.skid&&!a.prone)
 a.eye+=((a.skid?.73:a.prone?.48:low?.91:1.59)-a.eye)*(1-Math.exp(-19*dt))
 a.move+=(min(1,vel)*speed/5.3-a.move)*(1-Math.exp(-dt*14))
 if(this.duel){
  if(c.fire||c.tap||c.heavy)strike(this,a,!!c.heavy,visualOnly)
  return
 }
 if(c.load)this.load(a)
 if((c.fire||c.tap)&&a.throwCD<=0)this.shoot(a,null,visualOnly,c.view)
 if(!a.mag&&a.cool<=0)this.load(a)
 }
 bot(a,dt){if(this.duel)return duelBot(this,a,dt,plan,slide,vertical,canSee)
 moveBot(this,a,dt,plan,slide,vertical,canSee)}
 adjust(a,x,z){slide(a,x,z)}
 progress(a,dt){
 a.throwCD=max(0,a.throwCD-dt);a.cool=max(-dt*.7,a.cool-dt);a.last+=dt;a.pass=max(0,a.pass-dt)
 if(this.duel&&a.kick>0){
  const was=a.wind
  a.kick=max(0,a.cool/a.duration);a.wind=max(0,was-dt)
  if(was>0&&!a.wind&&!a.predicted)resolveStrike(this,a,trace)
 }
 if(a.last>4.3)a.hp=min(100,a.hp+dt*19)
 if(a.reload>0){a.reload=max(0,a.reload-dt);if(a.reload===0){a.mag=guns[a.weapon].cap;this.event('ready',a)}}
 }
 update(dt,c,inputs=null){
 if(this.done)return
 dt=min(dt,LIMIT-this.time)
 this.syncLifts(this.time+dt)
 if(!this.duel&&this.time>=this.nextOrders){teamOrders(this,inputs);this.nextOrders=this.time+(this.level===3?.32:.65)}
 for(let a of this.actors){
 if(a.dead){a.dead=max(0,a.dead-dt);if(a.dead<1e-8){this.spawn(a)}continue}
 this.progress(a,dt)
 if(this.duel&&this.score[a.team]>=DUEL_GOAL)break
 let cmd=inputs?inputs[a.id]:a===this.me?c:null
 if(cmd)this.human(a,cmd,dt)
 else this.bot(a,dt)
 a.step+=dt*10*(cmd?a.gait:a.move)
 }
 if(this.duel){
  this.time=min(LIMIT,this.time+dt);this.left=LIMIT-this.time
  if(this.left<1e-8||max(...this.score)>=DUEL_GOAL){this.done=true;this.event('gameover')}
  return
 }
 advanceItems(this,dt)
 let counts=this.inZone=[0,0]
 for(let a of this.actors)if(!a.dead&&a.y>=-.01&&a.y<4&&dist(a,this.point)<=zonesize){counts[a.team]++;a.occupy+=dt}
 this.contested=counts[0]>0&&counts[1]>0
 let old=this.owner
 this.owner=this.contested?-1:counts[0]?0:counts[1]?1:-1
 if(this.owner!==-1){
 let k=this.owner;dt=min(dt,GOAL-this.score[k]);this.score[k]+=dt
 if(this.score[k]>=GOAL-1e-8)this.score[k]=GOAL
 }
 if(old!==this.owner)this.event('captured',this.owner)
 this.time+=dt;if(this.time>LIMIT-1e-8)this.time=LIMIT
 this.left=LIMIT-this.time
 if(this.left===0||max(...this.score)>=GOAL){this.done=true;this.event('gameover')}
 }
}


function hitRay(g,a,src,dir,frame,limit){
 const {x,y,z}=src
 let length=trace(x,y,z,dir.x,dir.y,dir.z,limit,g.arena.walls),victim,guard,head=false
 for(let t of g.actors){
 if(a.team===t.team||t.dead)continue
 const pose=frame?.rows[t.id]||t
 if(pose.dead||t.deaths!==pose.deaths)continue
 // A raised panel can also cover a teammate standing behind the bearer.
 if(guarding(t)){
  const nx=sin(t.yaw),nz=-cos(t.yaw),facing=-(dir.x*nx+dir.z*nz)
  if(facing>.5){
   const rx=x-pose.x,rz=z-pose.z,k=max(.001,(rx*nx+rz*nz-.5)/facing)
   const height=y+dir.y*k-pose.y
   if(rx*nx+rz*nz>0&&k<length&&height>=0&&height<=pose.eye+.42&&abs((rx+dir.x*k)*nz-(rz+dir.z*k)*nx)<.78){
    length=k;guard=t;victim=null;head=false
   }
  }
 }
 let dx=pose.x-x,dz=pose.z-z,sc=dir.x**2+dir.z**2,d=(dx*dir.x+dz*dir.z)/sc
 let dd=(dx-dir.x*d)**2+(dz-dir.z*d)**2
 if(dd>.43**2)continue
 let enter=max(.01,d-sqrt((.43**2-dd)/sc)),exit=d+sqrt((.43**2-dd)/sc)
 if(exit<=0||enter>=length)continue
 let h=y+dir.y*clamp(d,enter,exit)-pose.y
 if(h<0||h>pose.eye+.38||h>pose.eye+.015&&dd>.26**2)continue
 length=enter;victim=t;guard=null;head=h>=pose.eye-.008
 }
 return {victim,head,length,guard}
}

// Stable concentric patterns make a well-aimed close shot predictable.
const pattern=[[0,0]]
for(const [count,radius] of [[4,.18],[6,.55],[8,1]])for(let i=0;i<count;i++){
 const angle=(i+.5)*2*PI/count
 pattern.push([cos(angle)*radius,sin(angle)*radius*.64])
}
function scatterShot(g,a,src,dir,frame,visualOnly){
 const w=guns[a.weapon],spread=w.spread*(1-.17*a.aim)
 const right=V(-dir.z,0,dir.x).normalize(),up=right.clone().cross(dir)
 const hits=new Map(),blocks=new Map(),pelletEnds=[]
 for(const [u,v] of pattern){
  const ray=dir.clone().addScaledVector(right,u*spread).addScaledVector(up,v*spread).normalize()
  const {victim,length,guard}=hitRay(g,a,src,ray,frame,w.limit)
  pelletEnds.push(ray.multiplyScalar(length).add(src))
  const target=guard||victim
  if(!target||target.pass>0)continue
  // Drop sharply outside full damage range while keeping distant grazing hits.
  const remaining=clamp((w.limit-length)/(w.limit-w.range))
  const power=remaining**2*max(.5,remaining)
  const group=guard?blocks:hits
  group.set(target,(group.get(target)||0)+w.dmg*power)
 }
 g.event('shot',{a,src,dir,end:pelletEnds[0],victim:hits.keys().next().value,pelletEnds})
 if(!visualOnly){
  for(const [t,dmg] of blocks)g.block(a,t,dmg)
  for(const [t,dmg] of hits)g.damage(a,t,Math.round(dmg),false)
 }
}
