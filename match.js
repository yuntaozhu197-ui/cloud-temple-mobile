import {V,PI,cos,sin,clamp,abs,min,max,hypot,sqrt} from './art.js'
import {skinId,spares} from './crew.js'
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
export function canSee(a,b){
 let x=b.x-a.x,z=b.z-a.z,y=b.y+b.eye-.1-(a.y+a.eye),d=hypot(x,z,y)
 return trace(a.x,a.y+a.eye,a.z,x/d,y/d,z/d,d)>=d-.02
}
export const LIMIT=180,GOAL=40
let routes
export class Match{
 constructor(event=()=>{}){
 this.nav=routes??=navData();this.event=event
 }
 start(weapon,difficulty,nick=0,roster=null,skin=0){
 this.level=difficulty;this.time=0;this.left=LIMIT;this.score=[0,0];this.done=false;this.online=!!roster;this.past=[]
 const others=spares([skinId(skin)])
 let list=lineup(nick)
 this.actors=list.map((n,id)=>{
 let slot=roster?.[id]
 return {name:names[slot?.nick??n],id,slot:id,skin:skinId(slot?.skin??(id?others[id-1]:skin)),team:+(id>=3),faction:+(id>=3),kills:0,deaths:0,occupy:0,streak:0,weapon:slot?.gun??(id?[0,3,2,0,3,5][id]:weapon)}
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
 const side=a.team?-1:1,j=a.id%3
 Object.assign(a,{x:[0,-2.64,2.78][j]*side,z:(j===0?29.6:25.6+rd())*side,y:0,vy:0,eye:1.59,hp:100,dead:0,pass:1.9,
 last:0,yaw:a.team?PI:0,pitch:0,move:0,gait:0,cool:.29,mag:guns[a.weapon].cap,reload:0,aim:0,kick:0,sprint:false,skid:0,skidCD:0,heading:0,wasLow:false,
 sense:.2,attack:null,delay:.36,way:[],wait:0,phase:rd()*6,stuck:0,step:0,strafe:rd()>.5?1:-1})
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
 damage(a,t,dmg,head){
 t.hp=max(0,t.hp-dmg);t.last=0
 if(!t.hp){
 t.dead=3;t.deaths++;a.kills++;a.streak++;t.streak=0;t.move=0;t.reload=0
 this.event('kill',{a,t,head})
 }
 this.event('damage',{a,t,dmg,head})
 
 }
 human(a,c,dt,visualOnly=false){
 let vel=hypot(c.x,c.z),dr=max(1,vel)
 a.kick*=Math.exp(-dt*16)
 let zoom=!!c.aim&&!a.reload
 a.aim+=(Number(zoom)-a.aim)*(1-Math.exp(-dt*22))
 const forward=c.z>.15&&c.fast&&!c.fire&&!zoom&&!a.reload
 const press=(c.duckTap||c.low)&&!a.wasLow
 a.wasLow=!!(c.low||c.duckTap)
 a.skidCD=max(0,a.skidCD-dt);a.skid=max(0,a.skid-dt)
 if(press&&a.skidCD<=0&&a.vy===0&&(a.sprint||forward)&&a.move>.58){
  a.skid=.68;a.skidCD=1.32;a.heading=a.yaw+Math.atan2(c.x,c.z)
  this.event('slide',a)
 }
 a.sprint=!!(forward&&!c.low&&!a.skid)
 let speed=(c.low?2.25:a.sprint?7.85:zoom?3.19:5.29)*guns[a.weapon].speed
 let xx=(sin(a.yaw)*c.z+cos(a.yaw)*c.x)*speed/dr,zz=(-cos(a.yaw)*c.z+sin(a.yaw)*c.x)*speed/dr
 if(a.skid){
  speed=3.15+8.9*a.skid/.68
  xx=sin(a.heading)*speed;zz=-cos(a.heading)*speed;vel=1
 }
 const x=a.x,z=a.z
 slide(a,xx*dt,zz*dt)
 const travel=hypot(x-a.x,z-a.z)/max(dt,.00001)
 a.gait+=(travel/5.3-a.gait)*(1-Math.exp(-18*dt))
 vertical(a,dt,c.jump&&!a.skid)
 a.eye+=((a.skid?.73:c.low?.91:1.59)-a.eye)*(1-Math.exp(-19*dt))
 a.move+=(min(1,vel)*speed/5.3-a.move)*(1-Math.exp(-dt*14))
 if(c.load)this.load(a)
 if(c.fire||c.tap)this.shoot(a,null,visualOnly,c.view)
 if(!a.mag&&a.cool<=0)this.load(a)
 }
 bot(a,dt){
 a.skid=0;a.sprint=false;a.eye+=(1.59-a.eye)*(1-Math.exp(-dt*16))
 a.sense-=dt;a.delay-=dt;a.wait-=dt
 if(a.sense<=0){
 a.sense=.09+rd()*.068
 let t=null,best=31
 for(let q of this.actors){
 if(q.dead||q.team===a.team||q.pass>0)continue
 let d=dist(a,q)
 if(d<best&&canSee(a,q)){t=q;best=d*(a.attack===q?.78:1)}
 }
 if(t!==a.attack){a.delay=.19+rd()*.29+(a.team?[.22,0,-.08][this.level]:0);a.attack=t}
 }
 let t=a.attack
 if(t&&t.dead)a.attack=t=null
 let ix=0,iz=0,v=4.15+(a.weapon===3?.51:0),far=dist(a,this.point)>zonesize-.6
 if(a.team&&this.level===0)v*=.92
 if((a.wait<0&&!a.way.length)||a.stuck>.46){
 let r=Rbot(2,zonesize-1.7),angle=(a.id%3)*PI*.5+this.time*.24+rd()
 let x=this.point.x+sin(angle)*r,z=this.point.z+cos(angle)*r
 if(!this.index&&abs(a.z)>20&&a.id%3!==0){
 const side=a.team?-1:1,flank=(a.id%3===1?-1:1)*side*(rd()<.14?-1:1)
 // Keep one quick route to the point. Occasionally try the new alleys.
 const roll=rd(),via=roll<.09?[[16,29],[27,21],[27,11],[16,11],[4,11]]:
  roll<.30?[[16,25],[16,11],[4,11]]:[[7,25],[7,8]]
 let route=[]
 for(const [u,v] of via)route.push(...plan(this.nav,route[route.length-1]||a,flank*u,side*v))
 a.way=route.concat(plan(this.nav,route[route.length-1],x,z))
 }else a.way=plan(this.nav,a,x,z)
 a.wait=Rbot(1,2.3);a.stuck=0
 }
 while(a.way.length&&dist(a,a.way[0])<.44)a.way.shift()
 let p=a.way[0]
 if(p){ix=p.x-a.x;iz=p.z-a.z}
 if(t){
 let d=dist(a,t);a.yaw=Math.atan2(t.x-a.x,a.z-t.z)
 if(a.delay<=0)this.shoot(a,t)
 if(!far||d<3.4){
 v=1.76;ix=cos(a.yaw)*a.strafe;iz=sin(a.yaw)*a.strafe
 if(d<2.2){ix-=sin(a.yaw);iz+=cos(a.yaw)}
 if(rd()<dt||dist(a,this.point)>zonesize-1&&far===false&&ix*(a.x-this.point.x)+iz*(a.z-this.point.z)>0)a.strafe*=-1
 }else v*=.86
 }else if(ix||iz)a.yaw=Math.atan2(ix,-iz)
 if(a.mag===0||!t&&a.mag<guns[a.weapon].cap*.28)this.load(a)
 for(let q of this.actors){
 if(q===a||q.dead)continue
 let d=dist(q,a)
 if(d<1.02&&abs(q.y-a.y)<1.7){ix+=(a.x-q.x)*(1.02-d)*1.24;iz+=(a.z-q.z)*(1.02-d)*1.24}
 }
 let f=hypot(ix,iz),x=a.x,z=a.z
 if(f>.02)slide(a,ix*v*dt/f,iz*v*dt/f)
 vertical(a,dt,false)
 a.move=hypot(x-a.x,z-a.z)/dt/4.25
 if(a.move<.12&&f>.12)a.stuck+=dt;else a.stuck=0
 }
 adjust(a,x,z){slide(a,x,z)}
 progress(a,dt){
 a.cool=max(-dt*.7,a.cool-dt);a.last+=dt;a.pass=max(0,a.pass-dt)
 if(a.last>4.3)a.hp=min(100,a.hp+dt*19)
 if(a.reload>0){a.reload=max(0,a.reload-dt);if(a.reload===0){a.mag=guns[a.weapon].cap;this.event('ready',a)}}
 }
 update(dt,c,inputs=null){
 if(this.done)return
 dt=min(dt,LIMIT-this.time)
 for(let a of this.actors){
 if(a.dead){a.dead=max(0,a.dead-dt);if(a.dead<1e-8){this.spawn(a)}continue}
 this.progress(a,dt)
 let cmd=inputs?inputs[a.id]:a===this.me?c:null
 if(cmd)this.human(a,cmd,dt)
 else this.bot(a,dt)
 a.step+=dt*10*(cmd?a.gait:a.move)
 }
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
const Rbot=(a,b)=>a+(b-a)*rd()
