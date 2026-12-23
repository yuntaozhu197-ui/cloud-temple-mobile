'use strict'
// Run with node work/rules-test.cjs. Build the production modules in memory.
const assert = require('node:assert/strict')
const {buildSync} = require('esbuild')
const src = `
 export {Match,canSee} from './match.js'
 export {obscured} from './items.js'
 export {guns,names} from './weapons.js'
 export {arenaFor,halfWidth,halfDepth,initCollision,walls,points,zonesize,trace} from './map.js'
`
const bundle = buildSync({stdin:{contents:src,resolveDir:__dirname},
  platform:'node',format:'cjs',bundle:true,write:false}).outputFiles[0].text
const api = {exports:{}}
let seed = 0x7f2bb3
const random = () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
new Function('module','exports','require','Math',bundle)(api,api.exports,require,
  Object.assign(Object.create(Math),{random}))
const {Match,guns,names,initCollision,walls,points,zonesize,trace}=api.exports
initCollision()
const count=walls.length
initCollision()
assert.equal(walls.length,count)
assert.equal(points.length,1)
assert(zonesize>=8.5)
for(const side of [-1,1]){
  assert.equal(trace(0,1.6,29*side,0,0,-side,29),29)
  assert(trace(-2.57*side,1.65,8*side,0,0,-side,9)<3)
  assert(trace(2.62*side,1.12,8*side,0,0,-side,9)<3)
}
// A binary fraction makes every boundary exact, including the final tick.
const hz=64, idle={x:0,z:0,aim:false,fire:false,jump:false,low:false,fast:false}
const advance=(game,ticks,input=idle)=>{
  for(let i=0;i<ticks;i++)game.update(1/hz,input)
}
function setup(weapon=0,bots=false,difficulty=1){
  const game=new Match(()=>{})
  game.start(weapon,difficulty)
  if(!bots)game.bot=()=>{}
  assert.equal(game.actors.length,8)
  assert.equal(new Set(game.actors.map(a=>a.skin)).size,6)
  assert.equal(new Set(game.actors.map(a=>a.name)).size,8)
  assert(game.actors.every(a=>names.includes(a.name)))
  assert.equal(game.actors.filter(a=>a.team===0).length,4)
  assert.equal(game.actors.filter(a=>a.team===1).length,4)
  assert.equal(game.me,game.actors[0])
  assert.equal(game.me.team,0)
  assert.equal(game.left,180)
  assert.deepEqual(game.score,[0,0])
  return game
}
function place(a,z){Object.assign(a,{x:0,y:0,z,pass:0})}
function verifyStopped(game){
  assert(game.done)
  const final=[game.time,game.left,...game.score]
  advance(game,hz)
  assert.deepEqual([game.time,game.left,...game.score],final)
}
for(let skin=0;skin<6;skin++){
  const game=new Match(()=>{})
  game.start(0,1,0,null,skin)
  assert.equal(game.me.skin,skin)
  const ids=game.actors.map(a=>a.skin)
  assert.equal(new Set(ids).size,6)
  game.actors.forEach(a=>game.spawn(a))
  assert.deepEqual(game.actors.map(a=>a.skin),ids)
}
console.log('PASS chosen avatar, distinct bots, persistent skins on respawn')
const g=setup(),blue=g.me,mate=g.actors.find(a=>a!==blue&&a.team===blue.team),
  red=g.actors.find(a=>a.team!==blue.team)
advance(g,hz)
assert.deepEqual(g.score,[0,0])
place(blue,zonesize-.1)
advance(g,1)
assert.deepEqual(g.score,[1/hz,0],'must score from the first eligible tick')
place(mate,3)
advance(g,hz-1)
assert.deepEqual(g.score,[1,0],'multiple occupants must not multiply time')
place(red,-2)
advance(g,hz)
assert.deepEqual(g.score,[1,0],'contested')
red.dead=10
advance(g,hz)
assert.deepEqual(g.score,[2,0],'eliminated occupants must not contest')
place(blue,zonesize+.1);place(mate,17)
advance(g,2*hz)
assert.deepEqual(g.score,[2,0],'empty point')
red.dead=0
advance(g,hz)
assert.deepEqual(g.score,[2,1],'opposing team earns time immediately')
place(red,-15)
advance(g,(180-g.time)*hz-1)
assert.equal(g.time,180-1/hz)
assert.equal(g.done,false)
assert.deepEqual(g.score,[2,1])
advance(g,1)
assert.equal(g.left,0)
assert.deepEqual(g.score,[2,1])
verifyStopped(g)
for(const team of [0,1]){
  const game=setup()
  const a=game.actors.find(p=>p.team===team)
  place(a,1)
  advance(game,14*hz)
  place(a,14)
  advance(game,3*hz)
  place(a,-3)
  advance(game,31*hz-1)
  assert.equal(game.done,false)
  assert.equal(game.score[team],45-1/hz)
  advance(game,1)
  assert.equal(game.score[team],45)
  assert.equal(game.time,48)
  verifyStopped(game)
}
console.log('PASS: map, 4v4, single point, instant/contested/empty time, 45 s for both teams, 180 s cutoff')
const ranged=guns.filter(w=>!w.melee)
assert.equal(ranged.length,9)
assert.deepEqual(new Set(ranged.map(gun=>gun.label)),new Set(['突击步枪','狙击枪','射手步枪','冲锋枪','轻机枪','火箭筒','霰弹枪','护盾','激光枪']))
for(const weapon of ranged){
  const index=guns.indexOf(weapon)
  const game=setup(index)
  assert.notEqual(typeof game.switchGun,'function')
  const a=game.me
  assert.equal(a.weapon,index)
  assert.equal(a.mag,weapon.cap)
  advance(game,hz)
  const eye=a.eye
  advance(game,hz,{...idle,low:true})
  assert(a.eye<eye-.1)
  advance(game,1,{...idle,fire:true})
  if(weapon.shield){assert(a.kick>0&&a.mag===weapon.cap);a.mag-=50}
  else assert(a.mag<weapon.cap)
  assert.equal(a.weapon,index)
  game.load(a)
  advance(game,Math.ceil((weapon.reload+1)*hz))
  assert.equal(a.mag,weapon.cap)
  assert.equal(a.weapon,index)
  a.frag=a.smoke=0;a.dead=2/hz
  advance(game,3)
  assert.equal(a.dead,0)
  assert.equal(a.frag,1);assert.equal(a.smoke,1)
  assert.equal(a.weapon,index)
  assert.equal(a.mag,weapon.cap)
}
console.log('PASS: crouch, selection, shot, reload, respawn and locked loadout:',ranged.map(w=>w.label).join(' / '))
for(let level=0;level<3;level++){
  const game=setup(level,true,level)
  const weapons=game.actors.map(a=>a.weapon)
  for(let tick=0;tick<180*hz&&!game.done;tick++){
    game.update(1/hz,idle)
    if(tick%hz===0){
      assert.deepEqual(game.actors.map(a=>a.weapon),weapons)
      for(const a of game.actors)assert([a.x,a.y,a.z,a.hp,a.mag].every(Number.isFinite))
      assert.equal(game.point.x,points[0].x)
      assert.equal(game.point.z,points[0].z)
    }
  }
  verifyStopped(game)
  assert(game.time<=180 && game.time>=45)
  assert(Math.max(...game.score)<=45)
  assert(game.time===180||Math.max(...game.score)===45)
  assert(game.score[0]+game.score[1]>0)
  assert(game.score[0]+game.score[1]<=game.time)
  console.log('PASS: simulated round',level+1,'elapsed',game.time.toFixed(2),'s, score',game.score.map(v=>v.toFixed(2)).join(' / '))
}

for(let sx of [-1,1])for(let sz of [-1,1])for(let dt of [1/60,1/100]){
 const game=setup(),p=game.me
 const run={...idle,z:1,fast:true}
 Object.assign(p,{x:12.2*sx,z:29.6*sz,yaw:sz>0?0:Math.PI})
 for(let target of [19.45,10.22]){
  for(let i=0;i<500&&p.z*sz>target;i++)game.human(p,run,dt)
  const y=target>11?4.22:8.62
  assert(Math.abs(p.y-y)<.005,'height '+JSON.stringify([p.x,p.y,p.z,sx,sz]))
  assert(Math.abs(p.z*sz-target)<.2)
 }
 for(let i=0;i<500&&p.z*sz<29;i++)game.human(p,{...idle,z:-1},dt)
 assert(p.z*sz>=29&&p.y===0,'down '+[p.x,p.y,p.z])
 // window, sill, roof, deck
 assert.equal(trace(7.5*sx,5.81,7.85*sz,0,0,-sz,5),5)
 assert(trace(7.5*sx,4.88,7.85*sz,0,0,-sz,5)<2)
 assert(trace(7.5*sx,5.81,7.85*sz,0,-1,0,8)<1.61)
 assert(trace(7.5*sx,5.81,7.85*sz,0,1,0,8)<2.48)
}
console.log('PASS all four staircases, roofs, return route, windows and floor collision')
{
 const g=setup(),p=g.me
 for(let i=0;i<18;i++)g.human(p,{...idle,z:1,fast:true},1/60)
 let z=p.z
 g.human(p,{...idle,low:true},1/60)
 assert(p.skid>.65)
 for(let i=0;i<40;i++)g.human(p,idle,1/60)
 assert(p.eye<.8 && z-p.z>4.9&&z-p.z<5.6)
 for(let i=0;i<40;i++)g.human(p,{...idle,low:true},1/60)
 assert(p.eye>1.55&&!p.skid)
 console.log('PASS sprint + tap, travel and recovery', (z-p.z).toFixed(2))
}

{
 const g=setup(),p=g.me
 const command={...idle,z:-1}
 advance(g,10,command)
 assert(p.gait>.4)
 advance(g,128,command)
 assert(p.gait<.01,'step motion must settle when blocked by the boundary')
}
console.log('PASS stride settles against a wall')

// Walk real collision at match speed from either spawn. Allow no jumps or
// invalid teleports through props, and verify point entry on each branch.
for(const side of [-1,1])for(const end of [-1,1]){
 const g=setup(),p=g.me
 const walk=(x,z)=>{
  for(let n=0;n<520;n++){
   let dx=x-p.x,dz=z-p.z
   if(Math.hypot(dx,dz)<.07)break
   p.yaw=Math.atan2(dx,-dz)
   g.human(p,{...idle,z:1,fast:true},1/60)
  }
  assert(Math.hypot(x-p.x,z-p.z)<.075,'obstructed en route to '+[x,z]+' at '+[p.x,p.z])
  assert.equal(p.y,0)
 }
 const outer=(u,v)=>walk(u*side,v*end)
 Object.assign(p,{x:0,z:29.6*end})
 outer(27,29.6);outer(27,11.1)
 outer(4,11.1);outer(4,7.1)
 assert(Math.hypot(p.x,p.z)<zonesize)
 outer(4,11.1);outer(29.3,11.1);outer(29.3,0)
 outer(7.7,0)
 assert(Math.hypot(p.x,p.z)<zonesize)
 outer(29.3,0);outer(29.3,-11.1);outer(27,-11.1);outer(27,-29.6)
 assert(Math.abs(trace(side*44,1.6,0,side,0,0,10)-4)<1e-7)
}
console.log('PASS both side roads, four factory passages, side entrances and boundary collision')

{
 const g=setup(),p=g.me
 advance(g,20,{...idle,fast:true,z:1})
 const press={...idle,z:1,fast:true,low:true}
 advance(g,1,press);assert(p.skid>0)
 advance(g,46,press);assert(!p.skid&&p.eye>1.55)
 advance(g,22,{...idle,prone:true});assert(p.prone&&p.eye<.51)
 advance(g,22);assert(!p.prone&&p.eye>1.55)
}
{
 const g=setup(),p=g.me
 Object.assign(p,{x:4.23,y:8.62,z:9.05,yaw:-Math.PI/2})
 advance(g,hz,{...idle,z:1,fast:true})
 assert(p.y<6)
}
console.log('PASS automatic stand, prone, removed roof deck')
for(const kind of ['comet','frag']){
 const g=setup(),t=g.actors[4],other=g.actors[5]
 place(t,20);place(other,15)
 g.items.push({kind,id:1,owner:0,x:0,y:1.86,z:20.62,vx:0,vy:0,vz:-24,life:1})
 advance(g,1)
 assert(t.dead>0&&other.hp<100&&g.items.length===0)
}
{
 const g=setup(),p=g.me,t=g.actors[4],streaks=[]
 g.event=(k,d)=>{if(k==='kill'&&d.a===p)streaks.push(d.streak)}
 const kill=()=>{g.spawn(t);g.damage(p,t,100,false)}
 kill();kill();g.spawn(t);g.damage(t,p,100,false)
 assert.equal(p.streak,0);kill();assert.equal(p.streak,0)
 g.spawn(p);for(let n=0;n<10;n++)kill()
 assert.deepEqual(streaks,[1,2,0,1,2,3,4,5,6,7,8,9,10]);assert.equal(p.kills,13)
}
console.log('PASS direct contacts, expanded area, life-based streak, posthumous elimination')
{
 const g=setup(5),p=g.me,t=g.actors[5],friend=g.actors[2]
 p.z=29.6
 Object.assign(t,{x:0,z:22,pass:0});Object.assign(friend,{x:.17,z:22,pass:0})
 advance(g,32)
 advance(g,1,{...idle,tap:true})
 assert(p.mag===0&&g.items.length===1)
 advance(g,32)
 assert(t.dead&&friend.hp===100&&p.mag===0&&p.reload>0)
 advance(g,3*hz)
 assert.equal(p.mag,1)
 const events=[]
 g.event=(k,d)=>{if(k==='kill')events.push(d.revenge)}
 g.damage(t,p,120,false);advance(g,3*hz+1)
 assert.equal(p.nemesis,t.id)
 g.damage(p,t,120,false);advance(g,3*hz+1)
 g.damage(p,t,120,false)
 assert.deepEqual(events,[true,true,false])
}
{
 const g=setup(),p=g.me,t=g.actors[5]
 p.z=29.6
 Object.assign(t,{x:0,z:21,pass:0})
 const events=[]
 g.event=(k,d)=>{if(k==='puff')events.push(d.kind)}
 advance(g,hz*2,{...idle,item:2})
 assert.equal(p.smoke,0);assert.equal(p.frag,1);assert.equal(g.clouds.length,1)
 assert(api.exports.canSee(p,t)&&!api.exports.canSee(p,t,g.clouds))
 assert.deepEqual(events,['smoke'])
 advance(g,hz*9);assert.equal(g.clouds.length,0)
 Object.assign(t,{x:0,z:19.7,pass:0})
 advance(g,2*hz,{...idle,item:1})
 assert.equal(p.frag,0);assert.deepEqual(events,['smoke','frag'])
 assert(t.hp<100)
 g.spawn(p);assert.equal(p.smoke+p.frag,2)
}
console.log('PASS single-shot comet, area effects, friendly immunity, smoke visibility, item limits, revenge once')
{
 const g=setup(0,true),seen=new Set(),roles=new Set()
 let highShots=0
 g.event=(k,d)=>{if(k==='shot'&&d.a.y>=4.2)highShots++}
 for(let i=0;i<hz*29;i++){
  advance(g,1)
  for(const a of g.actors.slice(1)){
   roles.add(a.role)
   if(a.y>8.5)seen.add('roof')
   if(a.y>=4.2&&a.y<4.3&&Math.abs(a.z)<9)seen.add('window')
   if(a.prone)seen.add('prone')
   if(a.eye>.87&&a.eye<1.05&&!a.prone)seen.add('crouch')
  }
 }
 assert.equal(seen.size,4);assert(highShots>0)
 assert(roles.has('left')&&roles.has('right')&&roles.has('hold'))
 console.log('PASS squad paths, both upper floors, low stances, upper floor actions',highShots)
}

{
 const {arenaFor,halfWidth,halfDepth}=api.exports
 assert.equal(halfWidth,48);assert.equal(halfDepth,48)
 const maps=Array.from({length:5},(_,i)=>arenaFor(i))
 assert.equal(new Set(maps.map(a=>JSON.stringify(a.walls))).size,5)
 for(const a of maps){
  const game=new Match(()=>{},a)
  game.start(0,1)
  const at=(x,z)=>Math.round(x)+47+(Math.round(z)+47)*95
  const seen=new Set([at(0,0)])
  for(const i of seen)for(const n of game.nav[i])seen.add(n)
  for(const p of game.actors)assert(seen.has(at(p.x,p.z)))
  assert.equal(a.stairs.length,a.id?2:8)
  for(let s of [-1,1]){
   for(const [x,z] of [[0,46],[47,0],[8,0]])assert(seen.has(at(s*x,z*s)),[a.id,x,z]+' disconnected')
  }
  for(const q of a.stairs.filter(q=>!q.lo)){
   const p=game.me,sg=Math.sign(q.start)
   const start=q.entry??29.6*sg,goal=q.landing??10.4*sg
   assert(seen.has(at(q.x,start)))
   Object.assign(p,{x:q.x,y:0,vy:0,z:start,yaw:sg>0?0:Math.PI})
   for(let k=0;k<400&&(p.z-goal)*sg>0;k++)game.human(p,{...idle,z:1},1/60)
   assert(p.y>=(a.id?q.hi-.01:8.6),'ascent '+[a.id,p.x,p.z,p.y])
   for(let k=0;k<400&&(p.z-start)*sg<0;k++)game.human(p,{...idle,z:-1},1/60)
   assert(p.y===0&&Math.abs(p.z-start)<.2,'descent '+[a.id,p.x,p.z,p.y])
  }
  game.start(0,1)
  if(a.id){
   for(const role of ['roof','window'])for(const slot of [2,6]){
    const bot=game.actors[slot]
    game.spawn(bot);bot.role=role
    for(const q of game.actors)if(q!==bot)q.dead=100
    let reached=false,returned=false
    for(let j=0;j<40*hz;j++){
     game.bot(bot,1/hz)
     if(bot.hold>0){reached=true;bot.hold=15}
     if(reached&&bot.role==='hold'&&bot.y===0){returned=true;break}
    }
    assert(reached&&returned,'bot route '+[a.id,slot,role,bot.role,bot.x,bot.y,bot.z])
   }
   game.start(0,1)
   const walk=(x,z,y,yaw,length)=>{
    const p=game.me
    Object.assign(p,{x,z,y,yaw,vy:0})
    for(let k=0;k<hz*15&&Math.hypot(p.x-x,p.z-z)<length;k++)game.human(p,{...idle,z:1},1/hz)
    assert(Math.hypot(p.x-x,p.z-z)>=length,'blocked '+[a.id,p.x,p.z,p.y])
    return p.y
   }
   if(a.id===1){
    assert.equal(walk(21,-10,0,Math.PI,15),0)
    assert(Math.abs(walk(-5,33,0,0,11)-1.8)<.001)
   }
   if(a.id===2){
    assert.equal(walk(25,20,0,0,17),0)
    assert(Math.abs(walk(-16,24,0,-Math.PI/2,9)-1.52)<.001)
   }
   if(a.id===2)assert.equal(walk(0,23,0,0,22),0)
   if(a.id===3){
    assert(Math.abs(walk(13,9,6.2,Math.PI/2,10)-6.2)<.001)
    assert(Math.abs(walk(23,9,6.2,0,18)-6.2)<.001)
    assert.equal(walk(13,14.5,6.2,-Math.PI/2,26),6.2)
    assert.equal(walk(-13,14.5,6.2,0,29),6.2)
    assert.equal(walk(0,30,0,0,28),0)
   }
   if(a.id===4)for(const sign of [-1,1])for(const direction of [-1,1]){
    const center=z=>sign*(23-Math.sin(Math.max(-4,Math.min(4,sign*z/1.55))*.66)*1.9)
    const p=game.me
    Object.assign(p,{x:center(9*direction),z:9*direction,y:0,vy:0})
    let peak=0
    for(let j=0;j<640&&p.z*direction>-8;j++){
     p.yaw=Math.atan2(center(p.z-direction*.6)-p.x,direction)
     game.human(p,{...idle,z:1},1/hz)
     peak=Math.max(peak,p.y)
    }
    assert(p.z*direction<=-8&&peak>.94,'garden crossing '+[sign,direction,p.x,p.z])
   }
   if(a.id===4){assert(walk(0,30,0,0,9)>1);assert.equal(walk(0,30,0,0,25),0)}
   game.start(0,1)
  }
  let upper=false,entered=false
  for(let j=0;j<45*hz&&!game.done;j++){
   advance(game,1)
   upper||=game.actors.some(p=>p.y>=4.2)
   entered||=game.inZone.some(n=>n)
  }
  assert(upper&&entered,[a.id,upper,entered])
  console.log('PASS',a.theme.name,seen.size,'reachable cells, accessible heights and bot capture')
 }
}

{
 const bots=Array(8).fill(null)
 for(let i=0;i<5;i++){
  const jobs=new Set(),last=[-100,-100]
  let clouds=0,upper=0,back=0,together=false
  const g=new Match((k,d)=>{
   if(k==='shot'){
    if(d.a.y>=4&&d.a.weapon===1)upper++
    if(d.a.role==='rear')back++
   }
   if(k==='toss'){
    assert.equal(d.kind,'smoke')
    assert.equal(d.a.smoke,0)
    assert(g.time-last[d.a.team]>=10.99)
    last[d.a.team]=g.time
   }
   if(k==='puff'&&d.kind==='smoke')clouds++
  },api.exports.arenaFor(i))
  for(let n=0;n<3;n++){
   last.fill(-100);g.start(0,3)
   for(let j=0;j<60*65&&!g.done;j++){
    g.update(1/60,null,bots)
    if(!j)assert.deepEqual(g.actors.slice(4).map(a=>a.role),['hold','wing','rear','roof'])
    for(const p of g.actors)jobs.add(p.role)
    if(g.inZone.some(n=>n>=2))together=true
   }
  }
  console.log('Elite',i,'smokes',clouds,'overwatch shots',upper,'rear shots',back)
  assert(clouds&&upper&&back&&together&&jobs.has('second'))
 }
 const g=setup(0,true)
 g.setDifficulty(3);advance(g,1)
 assert.equal(g.actors[6].role,'rear')
 g.actors[4].dead=2;advance(g,23)
 assert(['hold','wing'].includes(g.actors[6].role))
 g.setDifficulty(1);advance(g,10);assert.equal(g.level,1)
 console.log('PASS elite assignments, reinforcement, shared smoke cooldown and return to standard')
}

{
 for(const online of [false,true]){
  const g=setup(1,true,3)
  g.online=online
  const a=g.actors[7],p=g.me
  for(const q of g.actors)q.dead=3
  Object.assign(a,{x:0,z:18,dead:0,pass:0,aim:1})
  Object.assign(p,{x:0,z:30,dead:0,pass:0,aim:1})
  const hits=new Set()
  g.event=(k,d)=>{if(k==='damage'&&d.a===a){hits.add(d.head);assert.equal(d.dmg,99)}}
  for(let i=0;i<300&&hits.size<2;i++){
   p.hp=100;a.cool=0;a.mag=5
   g.shoot(a,p)
   assert(!p.dead&&(p.hp===100||p.hp===1))
  }
  assert.deepEqual(hits,new Set([true,false]))
  assert.equal(p.hp,1)
  for(let i=0;i<50&&!p.dead;i++){a.cool=0;a.mag=5;g.shoot(a,p)}
  assert(p.dead)
  Object.assign(p,{dead:0,hp:100,cool:0,yaw:0,pitch:0})
  g.shoot(p)
  assert(a.dead)
 }
 console.log('PASS elite AI sniper 99 body/head, follow-up elimination, player unaffected, solo and online')
}

{
 const g=setup(6),p=g.me,front=g.actors[4],side=g.actors[5]
 for(const a of g.actors)a.dead=2
 const shoot=(dist,opts={})=>{
  Object.assign(p,{x:0,y:0,z:20,yaw:0,pitch:0,dead:0,pass:0,cool:0,mag:6})
  Object.assign(front,{x:0,y:0,z:20-dist,dead:0,pass:0,hp:100,...opts})
  Object.assign(side,{x:1,y:0,z:20-dist,dead:0,pass:0,hp:100})
  let shots=0
  g.event=(k,d)=>{if(k==='shot'){shots++;assert.equal(d.pelletEnds.length,19)}}
  g.shoot(p);assert.equal(shots,1);assert.equal(p.mag,5)
 }
 shoot(5);assert(front.dead);assert(side.hp<100);assert.equal(p.kills,1)
 shoot(6.5);assert(front.dead)
 shoot(8);assert(front.dead)
 for(const x of [-.32,.32]){
  shoot(8,{x});assert(front.dead,'slightly off-center at 8 m')
 }
 assert.equal(p.cool,.49)
 g.progress(p,.47);g.shoot(p);assert.equal(p.mag,5)
 g.progress(p,.03);g.shoot(p);assert.equal(p.mag,4)
 g.load(p);assert.equal(p.reload,1.62)
 g.progress(p,1.63);assert.equal(p.mag,8)
 shoot(10);assert(front.dead)
 shoot(13);assert(front.hp>0&&front.hp<100)
 shoot(17);assert.equal(front.hp,100)
 shoot(5,{pass:1});assert.equal(front.hp,100)
 g.arena={...g.arena,walls:[{l:-2,r:2,y:0,h:4,f:17,b:18}]}
 shoot(5);assert.equal(front.hp,100);assert.equal(side.hp,100)
 const m=setup(5);m.me.cool=0;m.shoot(m.me)
 const q=m.items[0];assert(Math.abs(Math.hypot(q.vx,q.vy,q.vz)-46)<.001)
 console.log('PASS scatter: lethal close, peripheral damage, dropoff, limit, immunity, cover, comet velocity')
}
{
 const g=setup(12),a=g.me,b=g.actors[4],ally=g.actors[5],events=[]
 g.event=(name,d)=>events.push([name,d])
 for(const p of g.actors)p.dead=2
 Object.assign(a,{dead:0,x:0,y:0,z:20,yaw:0,pitch:-.04,pass:0,cool:0})
 Object.assign(b,{dead:0,x:0,y:0,z:15,yaw:Math.PI,weapon:11,aim:1,pass:0,mag:240})
 Object.assign(ally,{dead:0,x:0,y:0,z:13,pass:0})
 const fire=()=>{a.cool=0;a.pitch=-.04;a.yaw=0;g.shoot(a)}
 g.shoot(a,null,true)
 assert.equal(b.mag,240,'prediction never consumes enemy shield')
 fire();assert.equal(b.mag,223);assert.equal(b.hp,100)
 b.x=.61;fire();assert.equal(ally.hp,100);assert.equal(b.mag,206)
 b.x=0;b.yaw=0;fire();assert.equal(b.hp,83)
 b.yaw=Math.PI;b.mag=10;fire()
 assert(b.reload===3.2&&b.mag===0&&events.some(([k,d])=>k==='block'&&d.broken))
 fire();assert.equal(b.hp,66)
 g.progress(b,3.21);assert.equal(b.mag,240)
 a.weapon=6;fire();assert.equal(b.mag,0);assert.equal(b.hp,66)
 Object.assign(a,{weapon:11,mag:240,aim:1,z:17})
 fire();assert.equal(b.hp,4);assert.equal(a.mag,240)
 a.z=20;fire();assert.equal(b.hp,4)
 a.z=17;fire();assert(b.dead)
 assert(guns[12].laser&&guns[11].shield)
 console.log('PASS laser, shield protection, flank, teammate cover, break, repair and shield bash')
}
for(let id=0;id<5;id++){
 const a=api.exports.arenaFor(id)
 const g=new Match(()=>{},a),g2=new Match(()=>{},a)
 g.start(0,3);g2.start(0,3);g.bot=()=>{}
 const p=g.me
 for(const {x,lo,hi} of a.tunnels){
  const mid=(hi+lo)/2,eq=(n,want)=>assert(Math.abs(n-want)<.001,[id,x,n,want])
  eq(trace(x,-2,mid,0,-1,0,8,a.walls),2)
  eq(trace(x,-2,mid,0,1,0,8,a.walls),1.7)
  eq(trace(x,-2,mid,1,0,0,8,a.walls),1.65)
  eq(trace(x,.5,lo+4,0,-1,0,8,a.walls),2.5)
  eq(trace(x,-2,lo+8,0,0,-1,12,a.walls),4)
  for(const s of [-1,1]){
   Object.assign(p,{x,z:s===1?hi+.66:lo-.66,y:0,vy:0,yaw:s===1?0:Math.PI})
   const goal=s===1?lo-.5:hi+.5
   let deep=false
   for(let k=0;k<560&&(p.z-goal)*s>0;k++){
    const prev=p.y
    g.human(p,{...idle,z:1,fast:true},1/hz)
    assert(Math.abs(p.y-prev)<.08,'slope jump '+[id,p.x,p.z,prev,p.y])
    eq(p.y,-Math.max(0,Math.min(4,(p.z-lo)/2,(hi-p.z)/2)))
    if(p.y===-4)deep=true
   }
   assert((p.z-goal)*s<=0&&deep&&p.y===0,'portal blocked '+[id,x,p.z,p.y])
  }
 }
 for(const lift of a.lifts){
  const {x,z,top,dx,dz}=lift
  g.start(0,1)
  const q=g.me
  Object.assign(q,{x,z,y:0,vy:0,yaw:Math.atan2(dx,-dz)})
  advance(g,5*hz)
  assert(Math.abs(q.y-top)<.001,'lift ascent '+[id,q.y])
  assert.equal(g2.platforms[0].h,0)
  assert.equal(trace(x,1,z,0,1,0,8,g.arena.walls),0)
  advance(g,6*hz);assert.equal(q.y,0)
  advance(g,5*hz)
  advance(g,30,{...idle,z:1})
  advance(g,6*hz)
  assert(Math.abs(q.y-top)<.001&&(q.x-x)*dx+(q.z-z)*dz>2,'lift exit '+[id,x,z,q.x,q.y,q.z])
 }
 console.log('PASS',a.theme.name,'continuous ramps both ways, underground rays, lift cycle and dismount')
}

for(let id=0;id<5;id++)for(let i of [1,5]){
 const g=new Match(()=>{},api.exports.arenaFor(id))
 g.start(0,3)
 const a=g.actors[i];a.role='wing'
 for(const o of g.actors)if(o!==a)o.dead=100
 let depth=0
 for(let j=0;j<1200;j++){
  g.bot(a,1/60);g.time+=1/60
  depth=Math.min(depth,a.y)
  if(Math.hypot(a.x,a.z)<zonesize&&a.y===0)break
 }
 assert(depth===-4&&a.y===0&&Math.hypot(a.x,a.z)<zonesize,'bot tunnel flank '+[id,i,a.x,a.y,a.z])
}
console.log('PASS wing flank through both tunnels to every capture zone')
{
 const arena=api.exports.arenaFor(5)
 const duel=id=>{
  const impacts=[]
  const g=new Match((type,d)=>{if(type==='damage')impacts.push({...d})},arena)
  g.impacts=impacts
  g.start(id,1);g.bot=()=>{}
  assert(g.actors.every(a=>a.weapon>=7&&!a.frag&&!a.smoke&&!a.mag))
  Object.assign(g.me,{x:0,z:0,cool:0,pass:0})
  Object.assign(g.actors[4],{x:0,z:-2,pass:0})
  return g
 }
 assert.equal(duel(2).me.weapon,7)
 assert.equal(setup(7).me.weapon,0)
 for(let id=7;id<=10;id++){
  const g=duel(id),a=g.me,b=g.actors[4],w=guns[id]
  Object.assign(g.actors[5],{x:.32,z:-2.32,pass:0})
  Object.assign(g.actors[6],{x:0,z:1,pass:0})
  Object.assign(g.actors[7],{x:0,z:-4.4,pass:0})
  Object.assign(g.actors[1],{x:0,z:-1,pass:0})
  advance(g,1,{...idle,fire:true,load:true,item:1,aim:true})
  assert.equal(b.hp,100)
  advance(g,Math.ceil(w.gap*hz))
  assert.equal(b.hp,100-w.dmg)
  assert.equal(g.actors[5].hp,id===10?100:100-w.dmg)
  assert(g.impacts.length===(id===10?1:2)&&g.impacts.every(e=>!e.heavy&&!e.lethal))
  for(let i of [1,6,7])assert.equal(g.actors[i].hp,100)
  assert(!a.aim&&!a.reload&&!g.items.length)
  b.hp=100
  advance(g,1,{...idle,heavy:true})
  advance(g,hz)
  assert(b.dead&&g.score[0]===(id===10?1:2))
  assert(g.impacts.at(-1).heavy&&g.impacts.at(-1).lethal)
  g.spawn(a);assert(a.weapon===id&&!a.frag&&!a.smoke)
 }
 const block=duel(8)
 Object.assign(block.me,{x:6.38,z:5.1})
 Object.assign(block.actors[4],{x:6.38,z:2.1})
 advance(block,1,{...idle,heavy:true});advance(block,60)
 assert.equal(block.actors[4].hp,100)
 const dodge=duel(7)
 advance(dodge,1,{...idle,heavy:true});dodge.actors[4].z=-5;advance(dodge,hz)
 assert.equal(dodge.actors[4].hp,100)
 assert.equal(dodge.impacts.length+block.impacts.length,0)
 // Face a stationary scythe user at the edge of a heavy sweep. Dodge and punish.
 for(const hz of [60,90]){
  const spar=new Match(()=>{},arena)
  spar.start(8,3)
  const player=spar.me,bot=spar.actors[4]
  for(const a of spar.actors)if(a!==player&&a!==bot)a.dead=5
  Object.assign(player,{x:0,z:0,yaw:0,pass:0,cool:0})
  Object.assign(bot,{x:0,z:-4.22,yaw:Math.PI,pass:0,cool:0,weapon:7})
  let nearest=Infinity,escaped=false,counter=false
  for(let i=0;i<1.35*hz;i++){
   spar.update(1/hz,{...idle,heavy:i===0})
   const distance=Math.hypot(bot.x,bot.z)
   if(player.wind>0){
    nearest=Math.min(nearest,distance)
    if(distance>guns[8].range+.32&&nearest<guns[8].range+.32)escaped=true
   }else if(player.hp<100&&player.cool>0)counter=true
  }
  assert(escaped&&bot.hp===100&&counter,'elite should evade a scythe swing and attack during recovery')
 }
 console.log('PASS elite footwork: enter range, retreat, evade, counter at 60 and 90 Hz')
 const end=duel(8);end.score[0]=29
 advance(end,1,{...idle,heavy:true});advance(end,hz)
 assert(end.done&&end.score[0]===30)
 const timer=duel(10);advance(timer,hz*180)
 assert(timer.done&&timer.left===0&&timer.score[0]===0)
 for(let level of [0,1,2,3]){
  const g=new Match(()=>{},arena);g.start(7,level)
  while(!g.done)g.update(1/60,null,Array(8).fill(null))
  assert(Math.max(...g.score)===30&&g.actors.every(a=>!a.frag&&!a.smoke))
  console.log('PASS melee bots',level,g.score,g.time)
 }
 console.log('PASS melee damage, range, arc, wind-up, cover, locked weapons and scoring')
}
