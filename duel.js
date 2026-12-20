import {guns} from './weapons.js'
import {V,cos,sin,hypot,clamp,PI} from './art.js'
import {DUEL_GOAL} from './rules.js'
export function strike(g,a,heavy,predicted=false){
 if(a.dead||a.cool>0)return
 const w=guns[a.weapon]
 a.heavy=heavy;a.predicted=predicted;a.pass=0
 a.cool=a.duration=heavy?w.gap*1.35+.31:w.gap
 a.wind=a.duration*(heavy?.4:.26);a.kick=1
 const src=V(a.x,a.y+a.eye,a.z),dir=V(sin(a.yaw),0,-cos(a.yaw))
 g.event('shot',{a,src,dir,end:src.clone().addScaledVector(dir,w.range)})
}
// Check reach at contact. A player can dodge during the wind-up.
export function resolveStrike(g,a,trace){
 const w=guns[a.weapon],hits=[],reach=w.range+(a.heavy?.32:0)
 const angle=(w.arc+(a.heavy&&a.weapon!==10?9:0))*PI/180
 for(const b of g.actors){
  if(b.team===a.team||b.dead||b.pass>0)continue
  const dx=b.x-a.x,dz=b.z-a.z,d=hypot(dx,dz)
  if(d>reach||Math.abs(b.y-a.y)>1.65||dx*sin(a.yaw)-dz*cos(a.yaw)<d*cos(angle))continue
  const y=a.y+a.eye*.79,dy=b.y+b.eye*.72-y,r=hypot(d,dy)||.001
  if(Math.abs(Math.atan2(dy,d)-a.pitch)>1.22&&d>.7)continue
  if(trace(a.x,y,a.z,dx/r,dy/r,dz/r,r,g.arena.walls)<r-.01)continue
  hits.push({b,d})
 }
 for(const {b} of hits.sort((u,v)=>u.d-v.d)){
  g.damage(a,b,a.heavy?w.heavy:w.dmg,false)
  if(a.weapon===10||g.score[a.team]>=DUEL_GOAL)break
 }
}
export function duelBot(g,a,dt,plan,slide,vertical,see){
 const w=guns[a.weapon],level=g.level
 a.wait-=dt;a.sense-=dt
 if(a.sense<=0||!a.attack||a.attack.dead){
  const old=a.attack
  let best=Infinity
  a.attack=null
  for(const b of g.actors){
   if(b.team===a.team||b.dead)continue
   const cost=hypot(b.x-a.x,b.z-a.z)+(see(a,b)?0:6)+(b.pass?4:0)-(b===old?1.5:0)
   if(cost<best){best=cost;a.attack=b}
  }
  a.sense=.14+Math.random()*.09
  if(a.attack!==old){a.wait=0;a.delay=.34-.075*level}
 }
 const t=a.attack
 if(!t){a.move=0;vertical(a,dt,false);return}
 const dx=t.x-a.x,dz=t.z-a.z,d=hypot(dx,dz)
 let x=dx,z=dz,v=4.55+level*.51
 const clear=see(a,t)
 if(!clear||a.stuck>.27){
  if(a.wait<=0||!a.way.length){a.way=plan(g.nav,a,t.x,t.z);a.wait=.4}
  while(a.way.length&&hypot(a.way[0].x-a.x,a.way[0].z-a.z)<.38)a.way.shift()
  if(a.way.length){x=a.way[0].x-a.x;z=a.way[0].z-a.z}
 }else{
  a.wait=0
  if(d<w.range+.65){
   a.delay-=dt
   const circle=a.strafe*(level===3?.74:.38),forward=d>w.range*.74?1:d<1.15?-.75:0
   x=dx*forward+dz*circle;z=dz*forward-dx*circle;v=3.05
   if(d<=w.range+.08&&a.delay<=0&&a.cool<=0&&t.pass<=0){
    strike(g,a,t.hp>w.dmg&&Math.random()<.24+level*.14)
    a.delay=.37-level*.11
   }
  }
 }
 const facing=Math.atan2(clear?dx:x,clear?-dz:-z)-a.yaw
 a.yaw+=clamp(Math.atan2(sin(facing),cos(facing)),-dt*(6+level*2),dt*(6+level*2))
 a.pitch=Math.atan2(t.y+t.eye*.72-a.y-a.eye*.79,Math.max(d,.5))
 for(const q of g.actors)if(q!==a&&!q.dead){
  const r=hypot(q.x-a.x,q.z-a.z)
  if(r<1.4){x+=(a.x-q.x)*(1.4-r)*3;z+=(a.z-q.z)*(1.4-r)*3}
 }
 const k=v*dt/Math.max(.1,hypot(x,z)),px=a.x,pz=a.z
 slide(a,x*k,z*k);vertical(a,dt,false)
 a.move=hypot(a.x-px,a.z-pz)/dt/4.25
 a.stuck=a.move<.12?a.stuck+dt:0
 if(a.stuck>.6){a.strafe*=-1;a.stuck=0;a.wait=0}
}
