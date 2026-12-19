import {hypot,sin,cos,PI} from './art.js'
import {zonesize,halfWidth,halfDepth,trace} from './map.js'
import {release,obscured} from './items.js'
import {TEAM} from './rules.js'
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const point=(x,z)=>({x,z})
const front=a=>a.team?-1:1
const lane=a=>((a.id%TEAM+a.deaths)%2?1:-1)*front(a)

// Sample the game arc before using the one smoke charge for this life.
function clearArc(g,a,dx,dz){
 let y=a.y+a.eye
 for(let j=1;j<=6;j++){
  const t=j/7,ny=a.y+a.eye+8.4*t-10*t*t
  const d=hypot(dx/7,ny-y,dz/7)
  if(trace(a.x+dx*(j-1)/7,y,a.z+dz*(j-1)/7,dx/(7*d),(ny-y)/d,dz/(7*d),d,g.arena.walls)<d-.01)return false
  y=ny
 }
 return true
}
// Assign jobs from the live roster. A player already on the point frees
// another bot for cover. A support player can fill a gap without respawning.
function coordinate(g,side,plan,bots,alive,inside){
 const active=bots.filter(a=>!a.dead)
 if(!active.length)return
 const time=g.time
 const danger=plan.urgent||g.contested
 const finish=g.left<12||g.score[1-side]>=41&&g.owner!==side
 const pushing=alive.filter(a=>!bots.includes(a)&&(inside.includes(a)||dist(a,g.point)<14))
 const need=finish?active.length:Math.max(1,2-pushing.length)
 const rifle=a=>a.weapon===1||a.weapon===2
 const high=active.find(a=>a.role==='roof'||a.role==='return'||a.role==='window')
 const sniper=high||(!finish&&active.length>need&&active.find(a=>a.weapon===1&&Math.abs(a.z)>28&&!a.rotated))
 const available=active.filter(a=>a!==sniper)
 const rear=!danger&&!finish&&available.length>need&&available.find(a=>rifle(a)&&!inside.includes(a))
 const runners=available.filter(a=>a!==rear).sort((a,b)=>a.id-b.id)
 plan.recall=finish||!runners.length||danger&&runners.length<2&&!pushing.length
 const set=(a,role)=>{
  if(a.role===role)return
  a.role=role;a.route=null;a.way=[];a.wait=0;a.hold=0;a.stuck=0
 }
 if(sniper&&sniper!==high)set(sniper,'roof')
 if(rear)set(rear,'rear')
 for(let i=0;i<runners.length;i++){
  const a=runners[i]
  set(a,i===0?'hold':i%2?'wing':'second')
 }
 // A smoke screen belongs to a push, not to every individual on the squad.
 if(time<(plan.nextSmoke||0)||g.owner===side||g.items.some(q=>q.kind==='smoke'&&g.actors[q.owner].team===side))return
 const lead=runners.find(a=>!inside.includes(a)&&dist(a,g.point)<20)||pushing[0]
 if(!lead||(!danger&&!plan.target&&lead.hp===100&&time>10))return
 for(const a of [rear,...runners]){
  if(!a||!a.smoke||a.throwCD||a.reload||a.y>=2||dist(a,lead)>13||dist(a,g.point)<8||dist(a,g.point)>22)continue
  const s=front(a),flank=plan.target?Math.sign(plan.last.x)||s:s
  for(const x of [flank*4.4,flank*2.1,-flank*4.4]){
   const z=s*5.5,dx=x-a.x,dz=z-a.z,d=hypot(dx,dz)
   if(d>17||d<3||g.clouds.some(q=>q.life>1&&dist(q,{x,z})<6)||!clearArc(g,a,dx,dz))continue
   release(g,a,'smoke',{x:dx/14,z:dz/14,y:.6})
   a.smokingUntil=time+1.8
   plan.nextSmoke=time+11
   plan.screenUntil=time+7
   plan.screenSide=Math.sign(x)
   for(const q of runners){q.way=[];q.wait=0}
   return
  }
 }
}
// Re-evaluate a few reachable vantage points instead of parking behind
// an opaque wall. Only use shared observations for the facing direction.
function rearRoute(g,a,plan,see){
 const s=front(a),order=g.orders[a.team]
 const last=order.target?order.last:g.point
 let best=-Infinity,goal
 for(const x of [-8,-4,0,4,8])for(const z of [10,15,19]){
  const p={x:x*s,z:z*s,y:0,eye:1.59}
  const i=(p.z+halfDepth-1)*(2*halfWidth-1)+p.x+halfWidth-1
  if(!g.nav[i]?.length)continue
  let score=-.11*dist(a,p)-.08*z
  for(const q of [last,{x:5,z:0},{x:-5,z:0},g.point]){
   if(see(p,{...q,y:0,eye:1.3},g.clouds))score+=2
  }
  if(score>best){best=score;goal=p}
 }
 return goal?plan(g.nav,a,goal.x,goal.z):[]
}
// Each side maintains a short-lived shared sighting. A target still has to be
// visible to the individual character to count as a target.
export function teamOrders(g,inputs){
 for(const side of [0,1]){
  const squad=g.actors.filter(a=>a.team===side),plan=g.orders[side]
  const bots=squad.filter(a=>inputs?!inputs[a.id]:a!==g.me)
  const alive=squad.filter(a=>!a.dead)
  const inside=alive.filter(a=>a.y>=-.01&&a.y<4&&dist(a,g.point)<=zonesize)
  plan.urgent=g.inZone[1-side]>0&&!inside.length||g.score[1-side]>39&&g.owner!==side||g.left<14
  if((plan.until||0)<g.time)plan.target=null
  if(g.level===3){
   coordinate(g,side,plan,bots,alive,inside)
   continue
  }
  const roles=bots.length===4?['hold','left','roof','window']:bots.length===3?['hold','right','roof']:['hold','left']
  for(let i=0;i<bots.length;i++){
   const a=bots[i]
   if(a.role)continue
   const k=roles[i]||'hold'
   a.role=a.deaths%2?({left:'right',right:'left',roof:'window',window:'roof'}[k]||k):k
   if(plan.urgent&&g.left<18)a.role='hold'
  }
 }
}
function upstairs(g,a,plan){
 const s=front(a),f=lane(a),r=(u,v)=>point(u*f,v*s)
 if(g.arena.id){
  const stair=g.arena.stairs.find(q=>q.start*s>0)
  const {x,entry,landing,postX,postZ}=stair
  const path=plan(g.nav,a,x,entry)
  const top=point(x,landing),base=point(x,entry)
  a.descent=[top,base]
  const post=point(postX,postZ)
  if(a.role==='window')post.x+=g.arena.id===3?-s:1.15*s
  return [...path,base,top,post]
 }
 const path=[r(11.98,29.5),r(12.2,28.5),r(12.2,19.36)]
 if(a.role==='roof')path.push(r(12.2,10.08),r(10,9.61),r(10,6.95))
 else path.push(r(7.77,19.36),r(7.77,7.77))
 return path
}
function groundRoute(g,a,plan,see){
 const order=g.orders[a.team],s=front(a)
 const tunnel=g.arena.tunnels.find(q=>a.y<-.01?Math.abs(q.x-a.x)<2:q.s===s)
 if(tunnel&&(a.y<-.01||(!order.urgent&&a.z*s>tunnel.entry*s+2&&
   (a.role==='wing'||(a.role==='right'||a.role==='left')&&a.deaths%2===0)))){
  const {x,entry,exit}=tunnel
  const start=entry+tunnel.s,end=exit-tunnel.s
  const path=a.y<-.01?[]:[...plan(g.nav,a,x,start),point(x,start)]
  return path.concat(point(x,end),plan(g.nav,point(x,end),s*1.2,0))
 }
 if(g.level===3){
  if(a.role==='rear')return rearRoute(g,a,plan,see)
  const wing=a.role==='wing',sign=order.screenUntil>g.time?order.screenSide:s*(a.deaths%2?1:-1)
  const x=(wing?-sign:sign)*(wing?5:2),z=(a.role==='second'?-3:2)*s
  if(wing&&!order.urgent&&Math.abs(a.z)>22){
   const path=plan(g.nav,a,-sign*8,16*s)
   return path.concat(plan(g.nav,path.at(-1)||a,x,z))
  }
  return plan(g.nav,a,x,z)
 }
 const flank=a.role==='left'?-s:a.role==='right'?s:0
 let route=[]
 const add=(x,z)=>route.push(...plan(g.nav,route.at(-1)||a,x,z))
 if(flank&&Math.abs(a.z)>21&&!order.urgent){
  if(!g.arena.id&&(a.deaths+a.id)%3===0){
   add(flank*31,35*s);add(flank*37,13*s);add(flank*30,s)
  }else for(const [x,z] of g.arena.theme.flank)add(flank*x,z*s)
 }
 const n=a.id%TEAM
 const angle=(n*2/TEAM+a.team)*PI+g.time*.18
 const reach=order.urgent?2.1:3.1+Math.random()*3
 add(cos(angle)*reach,sin(angle)*reach)
 return route
}
function watch(g,a,see){
 const order=g.orders[a.team]
 const elite=g.level===3,range=elite?(a.role==='roof'||a.role==='rear'?57:39):36
 let chosen,best=range
 for(const q of g.actors){
  if(q.dead||q.team===a.team||q.pass>0)continue
  const d=dist(a,q)
  if(d>range)continue
  const cost=d*(q===a.attack?.76:1)*(order.target===q?(elite?.56:.81):1)*(dist(g.point,q)<zonesize?.78:1)
  if(cost<best&&see(a,q,g.clouds)){chosen=q;best=cost}
 }
 if(chosen){
  if(!order.target||order.target.dead||dist(chosen,g.point)<dist(order.target,g.point)){
   order.target=chosen;order.last=point(chosen.x,chosen.z)
  }
  if(order.target===chosen){order.until=g.time+1.25;order.last=point(chosen.x,chosen.z)}
 }
 if(chosen!==a.attack)a.delay=elite?.14+Math.random()*.12:.22+Math.random()*.21+(a.team&&!g.online?[.23,0,-.055][g.level]:0)
 a.attack=chosen
}
export function moveBot(g,a,dt,plan,slide,vertical,see){
 const s=front(a),order=g.orders[a.team]
 a.skid=0;a.sprint=false
 a.wait-=dt;a.sense-=dt;a.delay-=dt
 if(a.sense<=0){
  a.sense=(g.level===3?.085:.12)+Math.random()*.082
  watch(g,a,see)
 }
 const elite=g.level===3
 if(a.attack?.dead||elite&&a.attack&&obscured(a,a.attack,g.clouds))a.attack=null
 let t=a.attack,high=a.role==='roof'||a.role==='window'
 let v=4.35,ix=0,iz=0,atPost=false
 if(high){
  if(!a.route)a.route=upstairs(g,a,plan)
  while(a.route.length&&dist(a,a.route[0])<.16)a.route.shift()
  atPost=!a.route.length
  if(atPost)a.hold+=dt
  if(elite&&t)a.lastContact=g.time
  const leave=elite?order.recall||a.hold>7&&g.time-a.lastContact>6:a.hold>(order.urgent?3:14)||g.left<12
  if(a.stuck>1.3||leave){
   if(elite)a.rotated=true
   if(a.y>3){
    const w=a.role==='window'
    a.role='return'
    a.route=g.arena.id?a.descent:[point(lane(a)*(w?7.77:10),s*(w?5.1:4.9))]
   }else{a.role='hold';a.route=null}
   high=atPost=false;a.stuck=0
  }
 }
 const returning=a.role==='return'
 if(returning&&g.arena.id&&a.route?.length&&dist(a,a.route[0])<.16)a.route.shift()
 if(returning&&a.y<.15){a.role='hold';a.route=null;a.way=[];a.wait=0}
 if(a.route){
  const goal=a.route[0]
  if(goal){ix=goal.x-a.x;iz=goal.z-a.z;v=4.95}
 }else{
  if(a.stuck>.55||(!a.way.length&&a.wait<=0)){
   a.way=groundRoute(g,a,plan,see);a.wait=a.role==='rear'?2.4:.7+Math.random();a.stuck=0
  }
  while(a.way.length&&dist(a,a.way[0])<.45)a.way.shift()
  if(a.way[0]){ix=a.way[0].x-a.x;iz=a.way[0].z-a.z}
 }
 if(elite){
  const covering=atPost||a.role==='rear'
  const aim=!!t&&!a.reload&&!a.throwCD&&(covering||dist(a,t)>12)
  a.aim+=(Number(aim)-a.aim)*(1-Math.exp(-dt*13))
  if(!high&&!returning&&!covering&&dist(a,g.point)>zonesize){
   v=t?5.05:order.urgent||order.screenUntil>g.time?7.35:6.55
   a.sprint=!t
  }
 }
 const cycle=(g.time+a.phase)%7.5
 const near=dist(a,g.point)<zonesize-.35
 const stay=!high&&!returning&&near&&!order.urgent
 a.prone=!!((atPost&&a.role==='roof'&&cycle<3.4)||(stay&&cycle<1.65&&a.role==='hold'))&&a.vy===0
 let crouch=atPost?(a.role==='window'?cycle>5.6:cycle<5.4):stay&&(cycle>4.2||a.reload>0)
 if(a.prone||crouch){
  const saved=a.eye
  a.eye=a.prone?.48:.97
  if(t&&!see(a,t,g.clouds)){crouch=false;a.prone=false}
  a.eye=saved
 }
 a.eye+=((a.prone?.48:crouch?.97:1.59)-a.eye)*(1-Math.exp(-dt*15))
 if(t){
  const d=dist(a,t)
  a.yaw=Math.atan2(t.x-a.x,a.z-t.z)
  a.pitch=Math.atan2(t.y+t.eye*.81-a.y-a.eye,d)
  if(a.delay<=0&&a.cool<=0&&!a.reload&&!a.throwCD&&see(a,t,g.clouds))g.shoot(a,t)
  if(!high&&!returning&&near&&!order.urgent){
   v=1.7;ix=cos(a.yaw)*a.strafe;iz=sin(a.yaw)*a.strafe
   if(Math.random()<dt||dist(a,g.point)>zonesize-1.4&&(ix*a.x+iz*a.z)>0)a.strafe*=-1
  }
 }else if(atPost||stay&&order.target||elite&&a.role==='rear'&&!a.way.length){
  const face=order.target?order.last:g.point
  a.yaw=Math.atan2(face.x-a.x,a.z-face.z)+.19*sin(g.time*1.44+a.phase)
  a.pitch=Math.atan2(1.16-a.y-a.eye,dist(a,face))
 }else if(ix||iz){a.yaw=Math.atan2(ix,-iz);a.pitch*=Math.exp(-7*dt)}
 if(a.mag===0||!t&&a.mag<2)g.load(a)
 if(!a.route)for(const q of g.actors){
  if(q===a||q.dead)continue
  const d=dist(q,a)
  if(d<1.04&&Math.abs(q.y-a.y)<1.7){ix+=(a.x-q.x)*(1.04-d)*1.4;iz+=(a.z-q.z)*(1.04-d)*1.4}
 }
 if(a.prone)v=.54
 else if(crouch)v=1.52
 else if(!g.online&&a.team&&g.level===0)v*=.92
 const f=hypot(ix,iz),x=a.x,z=a.z
 if(f>.02)slide(a,ix*v*dt/f,iz*v*dt/f)
 const leap=!g.arena.id&&returning&&a.y>4&&a.y<5.2&&Math.abs(a.z)>7.1&&a.vy===0
 vertical(a,dt,leap)
 a.move=hypot(x-a.x,z-a.z)/dt/4.25
 if(a.move<.12&&f>.12)a.stuck+=dt;else a.stuck=0
}
