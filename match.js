import {V,PI,cos,sin,clamp,abs,min,max,hypot,sqrt} from './art.js'
import {skinId,outfits} from './crew.js'
import {TEAM,COUNT,LIMIT,GOAL,preset} from './rules.js'
import {release,advanceItems,obscured} from './items.js'
import {moveBot,teamOrders} from './squad.js'
export {GOAL,LIMIT} from './rules.js'
import {guns,names,lineup} from './weapons.js'
import {points,walls,zonesize,trace,halfWidth,halfDepth} from './map.js'
const rd=Math.random
const mx=halfWidth-1,mz=halfDepth-1
const X=mx*2+1,Z=mz*2+1,N=X*Z,cell=(x,z)=>clamp(Math.round(x+mx),0,X-1)+X*clamp(Math.round(z+mz),0,Z-1)
const xOf=i=>i%X-mx,zOf=i=>(i/X|0)-mz
const neighbors=[1,-1,X,-X,1+X,-1+X,X-1,-X-1]
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
function blocked(x,z,r){
 return walls.some(o=>o.y<1.94&&x>o.l-r&&x<o.r+r&&z>o.f-r&&z<o.b+r)
}
function navData(){
 const grid=Array.from({length:N},(_,i)=>blocked(xOf(i),zOf(i),.48))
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
const radius=.373
const touches=(a,o)=>a.x>o.l-radius&&a.x<o.r+radius&&a.z>o.f-radius&&a.z<o.b+radius
function slide(a,dx,dz){
 const r=radius,step=a.vy<=0?.242:.035
 const blocked=o=>o.y<a.y+1.82&&o.h>a.y+(o.step?step:.035)&&touches(a,o)
 if(dx){
 a.x=clamp(a.x+dx,.5-halfWidth,halfWidth-.5)
 for(let o of walls)if(blocked(o))a.x=dx>0?o.l-r:o.r+r
 }
 if(dz){
 a.z=clamp(a.z+dz,.5-halfDepth,halfDepth-.5)
 for(let o of walls)if(blocked(o))a.z=dz>0?o.f-r:o.b+r
 }
 // Step up as soon as the leading foot reaches a tread. This also keeps
 // corrections from the authoritative server on the same floor.
 if(a.vy<=0)for(let o of walls)if(o.step&&o.h>a.y&&o.h<=a.y+step&&touches(a,o)){a.y=o.h;a.vy=0}
}
function vertical(a,dt,jump){
 let floor=0,ceiling=Infinity,step=false
 for(let o of walls)if(touches(a,o)){
  if(o.h<=a.y+.035&&o.h>floor){floor=o.h;step=o.step}
  if(o.y>=a.y+1.82)ceiling=min(ceiling,o.y-1.82)
 }
 if(step&&a.vy===0&&a.y-floor<=.242)a.y=floor
 a.vy-=21*dt;a.y+=a.vy*dt
 if(a.y>ceiling){a.y=ceiling;a.vy=0}
 if(a.y<=floor){a.y=floor;a.vy=jump?7.38:0}
}
function pullUp(a,dt){
 const h=a.hang
 h.u=min(1,h.u+dt/.26)
 const lift=clamp(h.u*1.64),push=clamp((h.u-.55)/.45)
 a.x=h.x+h.dx*push;a.z=h.z+h.dz*push
 a.y=h.y+(h.top-h.y)*(1-(1-lift)**2)+.054*sin(PI*h.u)
 a.vy=0;a.move=0;a.gait=0
 if(h.u===1){a.y=h.top;a.hang=null;a.leap=0}
}
function mantle(a,xx,zz){
 const speed=hypot(xx,zz)
 if(a.leap<=0||a.vy>=0||speed<1||a.skid||a.prone)return false
 const dx=xx/speed,dz=zz/speed
 let best
 for(const o of walls){
  const gap=o.h-a.y
  if(o.step||gap<.045||gap>1.42||o.w<.72||o.d<.72||o.h>10.1)continue
  const x=clamp(a.x,o.l+.32,o.r-.32),z=clamp(a.z,o.f+.32,o.b-.32),sx=x-a.x,sz=z-a.z
  const d=hypot(sx,sz)
  if(d>1.48||sx*dx+sz*dz<d*.75||best&&d>=best.d)continue
  if(walls.some(w=>w.h>o.h+.016&&w.y<o.h+1.94&&(touches({x,z},w)||touches(a,w)||touches({x:a.x+sx*.5,z:a.z+sz*.5},w))))continue
  best={x:a.x,y:a.y,z:a.z,top:o.h,dx:sx,dz:sz,u:0,d}
 }
 if(best){a.hang=best;return true}
 return false
}
export function canSee(a,b,clouds=[]){
 if(obscured(a,b,clouds))return false
 let x=b.x-a.x,z=b.z-a.z,y=b.y+b.eye-.1-(a.y+a.eye),d=hypot(x,z,y)
 return trace(a.x,a.y+a.eye,a.z,x/d,y/d,z/d,d)>=d-.02
}
let routes
export class Match{
 constructor(event=()=>{}){
 this.nav=routes??=navData();this.event=event
 }
 start(weapon,difficulty,nick=0,roster=null,skin=0){
 this.level=difficulty;this.time=0;this.left=LIMIT;this.score=[0,0];this.done=false;this.online=!!roster;this.past=[]
 this.items=[];this.clouds=[];this.nextItem=0;this.orders=[{},{}];this.nextOrders=0
 const others=outfits([skinId(skin)],COUNT-1)
 let list=lineup(nick)
 this.actors=list.map((n,id)=>{
 let slot=roster?.[id]
 return {name:names[slot?.nick??n],id,slot:id,skin:skinId(slot?.skin??(id?others[id-1]:skin)),team:+(id>=TEAM),faction:+(id>=TEAM),nemesis:-1,kills:0,deaths:0,occupy:0,streak:0,weapon:slot?.gun??(id?preset[id]:weapon)}
 })
 this.me=this.actors[0];this.actors.forEach(a=>this.spawn(a))
 this.index=0;this.point=points[0];this.owner=-1;this.capture=0;this.inZone=[0,0];this.contested=false
 this.event('zone',this.point)
 }
 get aim(){return this.me?.aim||0}
 get kick(){return this.me?.kick||0}
 get sprint(){return !!this.me?.sprint}
 get switching(){return 0}
 spawn(a){
 const side=a.team?-1:1,j=a.id%TEAM
 Object.assign(a,{x:[0,-2.64,2.78,-5.5,5.5][j]*side,z:(j===0?29.6:j>=3?29:25.6+rd())*side,y:0,vy:0,eye:1.59,hp:100,dead:0,pass:1.9,
 last:0,yaw:a.team?PI:0,pitch:0,move:0,gait:0,cool:.29,mag:guns[a.weapon].cap,reload:0,aim:0,kick:0,sprint:false,skid:0,skidCD:0,heading:0,wasLow:false,
 prone:false,standLock:false,hang:null,leap:0,frag:1,smoke:1,throwCD:0,
 role:'',station:0,route:null,cover:0,hold:0,sense:.2,attack:null,delay:.36,way:[],wait:0,phase:rd()*6,stuck:0,step:0,strafe:rd()>.5?1:-1})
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
 if(a.cool>0||a.reload>0||a.dead)return
 if(a.mag<=0){this.load(a);return}
 let w=guns[a.weapon]
 a.mag--;a.cool+=w.gap;a.pass=0
 let x=a.x,y=a.y+a.eye,z=a.z
 let src=V(x,y,z),main,rounds=w.pellets||1
 if(!target){
 let yaw=a.yaw,pitch=a.pitch
 main=V(sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch))
 a.kick=min(1,a.kick+.87)
 a.pitch=clamp(a.pitch+w.kick*(1-.55*a.aim),-1.45,1.45)
 a.yaw+=(rd()-.5)*w.kick*.59
 }else{
 const d=dist(a,target),accuracy=this.online?.9:a.team?[.52,.83,1.15][this.level]:.9
 let s=(.45+.04*d+target.move*.079)/accuracy
 main=V(target.x+(rd()-.5)*s*2-x,target.y+target.eye-.25+(rd()-.5)*s*1.55-y,target.z+(rd()-.5)*s*2-z).normalize()
 }
 if(w.comet){
  if(!visualOnly)release(this,a,'comet',main)
  this.event('shot',{a,src,end:src.clone().addScaledVector(main,1.2),dir:main})
  return
 }
 let hits=new Map(),frame
 if(seen!=null&&!target&&!visualOnly&&this.past.length){
  const stamp=clamp(seen,this.time-.32,this.time)
  frame=this.past.reduce((prev,v)=>abs(v.time-stamp)<abs(prev.time-stamp)?v:prev)
 }
 for(let i=0;i<rounds;i++){
 const s=w.spread*(1-(rounds>1?.17:.96)*a.aim)*(1+a.move*.55+(a.vy!==0?1.5:0))
 const angle=rd()*6.28,dr=rounds>1?s*Math.sqrt(i/rounds):rd()*s
 let dir=main.clone();dir.x+=cos(angle)*dr*main.z;dir.z-=cos(angle)*dr*main.x;dir.y+=sin(angle)*dr;dir.normalize()
 let length=trace(x,y,z,dir.x,dir.y,dir.z,82),victim,head=false
 for(let t of this.actors){
 if(a.team===t.team||t.dead)continue
 const pose=frame?.rows[t.id]||t
 if(pose.dead||t.deaths!==pose.deaths)continue
 let dx=pose.x-x,dz=pose.z-z,sc=dir.x**2+dir.z**2,d=(dx*dir.x+dz*dir.z)/sc
 let dd=(dx-dir.x*d)**2+(dz-dir.z*d)**2
 if(dd>.43**2)continue
 let enter=max(.01,d-sqrt((.43**2-dd)/sc)),exit=d+sqrt((.43**2-dd)/sc)
 if(exit<=0||enter>=length)continue
 let h=y+dir.y*clamp(d,enter,exit)-pose.y
 if(h<0||h>pose.eye+.38||h>pose.eye+.015&&dd>.26**2)continue
 length=enter;victim=t;head=h>=pose.eye-.008
 }
 if(!i)this.event('shot',{a,end:dir.clone().multiplyScalar(length).add(src),dir,src,victim})
 if(visualOnly)return
 if(victim&&victim.pass<=0){
 let dmg=w.dmg*(length<=w.range?1:max(rounds>1?.19:.63,1-(length-w.range)*(rounds>1?.065:.019)))
 if(target)dmg*=this.online?.55:a.team?[.38,.55,.77][this.level]:.57
 let h=hits.get(victim)||[0,false];h[0]+=Math.round(dmg*(head?1.65:1));h[1]||=head;hits.set(victim,h)
 }
 }
 for(let [t,[dmg,head]] of hits)this.damage(a,t,dmg,head)
 }
 damage(a,t,dmg,head,cause=0){
 if(t.dead||dmg<=0)return
 t.hp=max(0,t.hp-dmg);t.last=0
 if(!t.hp){
 t.dead=3;t.deaths++;a.kills++;a.streak++;t.streak=0;t.move=0;t.reload=0
 const revenge=a.nemesis===t.id
 if(revenge)a.nemesis=-1
 t.nemesis=a.id
 this.event('kill',{a,t,head,revenge,cause})
 }
 this.event('damage',{a,t,dmg,head})
 
 }
 human(a,c,dt,visualOnly=false){
 let vel=hypot(c.x,c.z),dr=max(1,vel)
 a.kick*=Math.exp(-dt*16)
 if(a.hang){pullUp(a,dt);return}
 if(!c.low&&!a.skid)a.standLock=false
 a.prone=!!c.prone&&!a.skid&&a.vy===0&&!c.jump
 let zoom=!!c.aim&&!a.reload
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
 if(c.item&&!a.skid)release(this,a,c.item===1?'frag':'smoke',null,visualOnly)
 const x=a.x,z=a.z
 slide(a,xx*dt,zz*dt)
 const travel=hypot(x-a.x,z-a.z)/max(dt,.00001)
 a.gait+=(travel/5.3-a.gait)*(1-Math.exp(-18*dt))
 const oldVy=a.vy
 vertical(a,dt,c.jump&&!a.skid&&!a.prone)
 a.leap=a.vy===0?0:oldVy===0&&a.vy>0?.99:max(0,a.leap-dt)
 if(mantle(a,xx,zz)){this.event('climb',a);return}
 a.eye+=((a.skid?.73:a.prone?.48:low?.91:1.59)-a.eye)*(1-Math.exp(-19*dt))
 a.move+=(min(1,vel)*speed/5.3-a.move)*(1-Math.exp(-dt*14))
 if(c.load)this.load(a)
 if((c.fire||c.tap)&&a.throwCD<=0)this.shoot(a,null,visualOnly,c.view)
 if(!a.mag&&a.cool<=0)this.load(a)
 }
 bot(a,dt){moveBot(this,a,dt,plan,slide,vertical,canSee)}
 adjust(a,x,z){if(!a.hang)slide(a,x,z)}
 progress(a,dt){
 a.throwCD=max(0,a.throwCD-dt);a.cool=max(-dt*.7,a.cool-dt);a.last+=dt;a.pass=max(0,a.pass-dt)
 if(a.last>4.3)a.hp=min(100,a.hp+dt*19)
 if(a.reload>0){a.reload=max(0,a.reload-dt);if(a.reload===0){a.mag=guns[a.weapon].cap;this.event('ready',a)}}
 }
 update(dt,c,inputs=null){
 if(this.done)return
 dt=min(dt,LIMIT-this.time)
 if(this.time>=this.nextOrders){teamOrders(this,inputs);this.nextOrders=this.time+.65}
 for(let a of this.actors){
 if(a.dead){a.dead=max(0,a.dead-dt);if(a.dead<1e-8){this.spawn(a)}continue}
 this.progress(a,dt)
 let cmd=inputs?inputs[a.id]:a===this.me?c:null
 if(cmd)this.human(a,cmd,dt)
 else this.bot(a,dt)
 a.step+=dt*10*(cmd?a.gait:a.move)
 }
 advanceItems(this,dt)
 let counts=this.inZone=[0,0]
 for(let a of this.actors)if(!a.dead&&a.y<4&&dist(a,this.point)<=zonesize){counts[a.team]++;a.occupy+=dt}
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

