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
// Observe the opponent's animation at intervals. Never consult player inputs.
function footwork(g,a,t,d,dx,dz,dt){
 const w=guns[a.weapon],other=guns[t.weapon],now=g.time
 const nx=dx/Math.max(.001,d),nz=dz/Math.max(.001,d)
 let f=a.duelRead
 if(!f||f.target!==t||now-f.seen>.32){
  f=a.duelRead={target:t,seen:now,x:t.x,z:t.z,next:now+.085,impact:0,ready:0,
   probe:null,closing:0,turn:now+.35+Math.random()*.43}
 }
 if(now>=f.next){
  const elapsed=now-f.seen
  f.closing=clamp(((f.x-t.x)*nx+(f.z-t.z)*nz)/elapsed,-6,6)
  f.x=t.x;f.z=t.z;f.seen=now;f.next=now+.075+Math.random()*.045
  if(t.kick>0){
   f.impact=now+t.wind;f.ready=now+t.cool;f.reach=other.range+(t.heavy?.32:0)
  }
  if(now>f.turn){
   a.strafe*=-1;f.turn=now+.44+Math.random()*.53
  }
 }
 const danger=f.impact>now
 const opening=f.ready-now,exposed=opening>.12&&now>=f.impact
 const safe=other.range+.48,edge=w.range-.26,finish=t.hp<=w.dmg
 const heavyWind=(w.gap*1.35+.31)*.4,lightWind=w.gap*.26
 const narrow=other.arc<35,slow=w.gap>.6
 const advantage=w.range-other.range
 const facing=nx*sin(a.yaw)-nz*cos(a.yaw)
 let forward=1,side=.22
 a.delay-=dt
 // A short probe, then commit even if the opponent refuses to swing.
 if(f.probe===null&&d<safe+.43){
  f.probe=advantage<.45&&Math.random()<.61?now+.23+Math.random()*.13:0
 }
 if(danger&&!a.wind&&d>f.reach-(f.impact-now)*5.3-.12){
  // Orbit just outside reach until contact. Crossing the edge early loses the dodge.
  forward=clamp((d-f.reach-.36)*3.6,-1,1);side=narrow?.85:.38
  f.probe=0
 }else if((a.cool>0&&!a.wind)||t.pass>.05){
  // Break contact during recovery, starting back in just before the next swing.
  const gap=Math.max(safe,edge+.24)
  const recover=Math.max(a.cool,t.pass)
  forward=recover<.18&&d>edge+.18?1:clamp((d-gap)*2.6,-1,1)
  side=narrow?.73:.38
 }else if(f.probe>now&&d>other.range-.25&&!exposed&&!a.wind&&!danger&&!finish){
  forward=f.probe-now>.15?1:clamp((d-safe-.2)*3,-1,1)
  side=.54
 }else if(!a.wind&&a.cool<=0&&a.delay<=0&&t.pass<=0){
  const heavy=!finish&&((exposed&&opening>heavyWind+.03)||(f.closing>2.4&&d>edge)||(!slow&&d>edge+.25&&f.closing>-.9))
  const wind=heavy?heavyWind:lightWind
  // Lead the step into range, but don't start an attack against a fleeing target.
  const reach=w.range+(heavy?.32:0)
  const lead=clamp((4.6+f.closing)*wind,-.3,heavy?1.44:.82)
  if(d<=reach-.12+lead&&facing>cos(w.arc*PI/225)){
   strike(g,a,heavy)
   f.probe=0
  }
 }
 if(a.wind>0){
  // Stay on the edge of the arc through contact. Short blades must close farther.
  const gap=edge+(a.heavy?.22:0)-clamp(-f.closing*.09,0,.5)
  forward=clamp((d-gap)*2.8,-1,1)
  side=a.weapon===10?.14:.34
  if(danger&&advantage>.5&&d>other.range)forward=Math.min(forward,0)
 }
 const scale=3
 return {x:(nx*forward+nz*a.strafe*side)*scale,z:(nz*forward-nx*a.strafe*side)*scale,
  v:6.08*Math.min(1,hypot(forward,side))}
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
  if(a.attack!==old){a.wait=0;a.delay=.34-.075*level;a.duelRead=null}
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
  if(level===3&&d<6.6){
   const step=footwork(g,a,t,d,dx,dz,dt)
   x=step.x;z=step.z;v=step.v
  }else if(d<w.range+.65){
   a.delay-=dt
   const circle=a.strafe*.38,forward=d>w.range*.74?1:d<1.15?-.75:0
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
