'use strict'
// Local smoke test for the bundled multiplayer host. Run with node work/ws-test.cjs.
const assert = require('node:assert/strict')
const {spawn}=require('node:child_process')
const fs=require('node:fs')
const path=require('node:path')
const {once}=require('node:events')
const {setTimeout:wait}=require('node:timers/promises')
const {buildSync}=require('esbuild')
const WebSocket=require('ws')
const origin='http://127.0.0.1:3997'
const hostFile=path.join(__dirname,'hosttest','host.cjs')
const page=path.join(__dirname,'烬港行动4v4.html')
const clients=[]
let host,failed,temporary=false
const deadline=async (check,label,limit=4000)=>{
  const end=performance.now()+limit
  while(performance.now()<end){
    if(failed)throw failed
    if(host.exitCode!=null)throw Error('test host exited '+host.exitCode)
    const result=check()
    if(result)return result
    await wait(5)
  }
  throw Error('timeout '+label)
}
function open(){
  let sock=new WebSocket('ws://127.0.0.1:3997/game',{origin,perMessageDeflate:false})
  const client={sock,events:[],frames:[],send:o=>sock.send(JSON.stringify(o)),take(k){
    return deadline(()=>{const n=client.events.findIndex(e=>e.k===k)
      return n>=0&&client.events.splice(n,1)[0]},k)
  }}
  clients.push(client)
  sock.on('error',e=>failed=e)
  sock.on('message',bytes=>{
    const value=JSON.parse(bytes)
    if(Array.isArray(value))client.frames.push({value,now:performance.now(),size:bytes.length})
    else client.events.push(value)
  })
  return client
}
async function join(code,gun,nick,token,skin=gun){
  const c=open()
  await once(c.sock,'open')
  c.send({k:'join',code,gun,nick,token,skin})
  return c
}
function last(c){return c.frames.at(-1)?.value}
function measure(frames){
  const elapsed=frames.at(-1).now-frames[0].now
  const gaps=frames.slice(1).map((f,i)=>f.now-frames[i].now).sort((a,b)=>a-b)
  return {fps:1000*(frames.length-1)/elapsed,p95:gaps[Math.floor(gaps.length*.95)],
    bytes:frames.reduce((sum,f)=>sum+f.size,0)/frames.length}
}
async function test(){
  buildSync({entryPoints:[path.join(__dirname,'server.js')],bundle:true,platform:'node',
    target:'node20',format:'cjs',outfile:hostFile})
  if(!fs.existsSync(page)){fs.writeFileSync(page,'',{flag:'wx'});temporary=true}
  host=spawn(process.execPath,[hostFile],{windowsHide:true,stdio:['ignore','pipe','pipe'],
    env:{...process.env,ASHPORT_PORT:'3997',ASHPORT_BIND:'127.0.0.1'}})
  host.on('error',e=>failed=e)
  host.stderr.on('data',data=>console.error(data.toString()))
  let up=false
  host.stdout.on('data',data=>{if(data.toString().includes(origin))up=true})
  await deadline(()=>up,'localhost server startup')
  const http=await fetch(origin)
  assert.equal(http.status,200)
  await http.text()
  const knife=await join('',0,3),home=await knife.take('lobby')
  knife.send({k:'map',map:5})
  assert.equal((await knife.take('lobby')).slots[0].gun,7)
  knife.send({k:'gun',gun:8})
  assert.equal((await knife.take('lobby')).slots[0].gun,8)
  knife.send({k:'gun',gun:5});knife.send({k:'run'})
  const start=await knife.take('begin')
  assert(start.map===5&&start.slots[0].gun===8&&start.slots.every(s=>s.gun>=7&&s.gun<11))
  knife.send({k:'loaded'});await knife.take('live')
  await deadline(()=>last(knife)?.[0]>350,'knife live')
  knife.send([0,0,0,0,2048|512])
  await deadline(()=>last(knife)[5][0][23]>0,'heavy')
  assert(last(knife)[5][0][21]&8)
  assert(last(knife)[5].every(r=>!(r[21]&6)&&!r[8]))
  assert(!last(knife)[8].length)
  knife.sock.close()
  console.log('PASS online duel map, no guns, heavy attack and no consumables')
  const a=await join('',0,0), first=await a.take('lobby'),code=first.code
  assert.match(code,/^\d{6}$/)
  assert.equal(first.me,0)
  assert.equal(first.slots[0].skin,0)
  a.send({k:'skin',skin:4})
  assert.equal((await a.take('lobby')).slots[0].skin,4)
  for(const skin of [-1,6,2.5,'0',null])a.send({k:'skin',skin})
  a.send({k:'side'})
  const switched=await a.take('lobby')
  assert.equal(switched.me,4)
  assert.equal(switched.slots[4].skin,4)
  assert.equal(switched.host,4)
  for(const gun of [11,12]){
   a.send({k:'gun',gun})
   assert.equal((await a.take('lobby')).slots[4].gun,gun)
  }
  a.send({k:'gun',gun:1})
  assert.equal((await a.take('lobby')).slots[4].gun,1)
  const live=[a]
  let lobby
  for(const gun of [0,2,3,4,5,6,4]){
    const c=await join(code,gun,0,undefined,gun%6)
    live.push(c)
    lobby=await c.take('lobby')
  }
  assert.equal(lobby.slots.length,8)
  assert(lobby.slots.every(p=>p&&!p.bot))
  assert.equal(new Set(lobby.slots.map(p=>p.nick)).size,8)
  a.events.length=0
  live[1].send({k:'elite',value:true})
  live[1].send({k:'ready',value:true})
  const standard=await a.take('lobby')
  assert.equal(standard.elite,false)
  assert(standard.slots.some(s=>s.ready))
  a.send({k:'elite',value:true})
  const elite=await a.take('lobby')
  assert(elite.elite&&elite.slots.every(s=>!s.ready))
  a.send({k:'elite',value:false})
  assert.equal((await a.take('lobby')).elite,false)
  console.log('PASS only the host can toggle elite bots, toggle clears readiness')
  const loadouts=lobby.slots.map(s=>s.gun)
  assert.deepEqual(loadouts,[0,2,4,6,1,3,5,4])
  const skins=lobby.slots.map(s=>s.skin)
  assert.deepEqual(skins,[0,2,4,0,4,3,5,4])
  live[1].send({k:'side'})
  assert.match((await live[1].take('note')).msg,/空位/)
  let ninth=await join(code,0,0)
  assert.match((await ninth.take('error')).msg,/满/)
  live[1].send({k:'run'})
  await wait(75)
  assert(live.every(c=>!c.events.some(m=>m.k==='begin')))
  console.log('PASS lobby, 8 unique nicknames, sides, selectable loadouts, capacity, host authority')
  a.send({k:'run'})
  assert.match((await a.take('note')).msg,/准备/)
  for(const c of live.slice(1))c.send({k:'ready',value:true})
  const everyone=()=>a.events.some(o=>o.k==='lobby'&&o.slots.every((s,i)=>s&&(i===o.host||s.ready)))
  await deadline(everyone,'server readiness')
  a.events.length=0
  live[1].send({k:'ready',value:false})
  assert.equal((await a.take('lobby')).slots[0].ready,false)
  live[1].send({k:'ready',value:true})
  lobby=await a.take('lobby')
  assert(lobby.slots[0].ready)
  a.send({k:'run'})
  const begin=await Promise.all(live.map(c=>c.take('begin')))
  for(const s of begin)assert.deepEqual(s.slots,lobby.slots)
  assert.equal(new Set(begin.map(b=>b.me)).size,8)
  for(const c of live.slice(0,7))c.send({k:'loaded'})
  await wait(100)
  assert(live.every(c=>c.frames.length===0))
  live[7].send({k:'loaded'})
  await Promise.all(live.map(c=>c.take('live')))
  await deadline(()=>live.every(c=>last(c)),'initial sync')
  assert.deepEqual(last(a)[5].map(q=>q[8]),[30,14,72,8,5,36,1,72])
  for(const c of live){c.send({k:'gun',gun:4});c.send({k:'skin',skin:1})}
  const pings=[]
  for(const c of live){
    const t=performance.now()
    c.send({k:'ping',t})
    assert.equal((await c.take('pong')).t,t)
    pings.push(performance.now()-t)
  }
  const input=()=>{
    const ms=last(a)[0]
    live[1].send([0,ms<4750?1:ms<5580?0:-1,0,0,ms<4750?1:0])
    live[0].send([0,ms<800?0:ms<5670?1:ms<6600?0:-1,Math.PI,0,1])
    live[2].send([0,0,0,0,2])
    live[3].send([0,0,Math.PI,0,256])
    live[4].send([0,0,0,0,ms<680?1024:0])
  }
  const moving=setInterval(input,50)
  try{
    await deadline(()=>last(a)[0]>550,'running')
    live[7].send([0,0,0,0,64])
    await deadline(()=>last(a)[0]>7600,'movement to extended center',10000)
  }finally{clearInterval(moving)}
  const subset=live.map(c=>c.frames.filter(f=>f.value[0]<=7400))
  const reference=subset[0].map(f=>f.value)
  for(const frames of subset){
    assert.deepEqual(frames.map(f=>f.value),reference)
    const {fps}=measure(frames)
    assert(fps>27&&fps<33,'approx 30 Hz')
  }
  const shot=reference.find(v=>v[6].some(e=>e[0]===0&&e[1]===7))
  assert(shot&&shot[5][7][8]===71)
  assert(reference.some(v=>v[5][1][5]===91))
  assert(reference.some(v=>(v[5][5][21]&1)&&v[5][5][5]===48))
  assert(reference.some(v=>!(v[5][2][21]&4)&&v[8].some(i=>i[1]===3)))
  let states=new Set()
  for(let [t,blue,red,a,b] of reference)states.add(a+','+b)
  assert.deepEqual([...states],['0,0','1,0','1,1','0,1'])
  const contested=reference.filter(v=>v[3]===1&&v[4]===1)
  assert(contested.length>=10)
  assert.deepEqual(contested[1].slice(1,3),contested.at(-2).slice(1,3))
  assert(last(a)[1]>0&&last(a)[2]>0)
  assert.deepEqual(last(a)[5].map(q=>q[8]),[30,14,72,8,5,36,1,71])
  console.log('PASS eight identical snapshots, locked loadouts, crouch, shot, both team timers, contested pause', last(a).slice(0,5))
  const metrics=subset.map(measure)
  console.log('Snapshot metrics:',metrics.map(m=>m.fps.toFixed(2)).join(', '),'Hz; max p95 interval',
    Math.max(...metrics.map(m=>m.p95)).toFixed(2),'ms; mean',metrics[0].bytes.toFixed(0),'bytes')
  const lost=live[7]
  lost.sock.close()
  await once(lost.sock,'close')
  await deadline(()=>!last(a)[5][7][17],'bot takeover')
  await wait(140)
  const resume=await join(code,1,1,begin[7].token)
  const status=await resume.take('begin')
  assert.equal(status.me,7)
  assert.equal(status.slots[7].gun,4)
  assert.deepEqual(status.slots.map(s=>s.skin),skins)
  assert.equal(status.slots[7].nick,begin[7].slots[7].nick)
  resume.send({k:'loaded'})
  await resume.take('live')
  await deadline(()=>last(resume)?.[5][7][17]&&last(a)[5][7][17],'resume')
  assert(last(resume)[0]>=last(lost)[0])
  assert(last(resume)[5][7][8]===71)
  console.log('PASS disconnect, bot takeover, reconnection same seat, name, skins, loadout, ammo and clock')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{
  for(const c of clients)if(c.sock.readyState!==WebSocket.CLOSED)c.sock.terminate()
  if(host&&host.exitCode===null&&host.signalCode===null){
    const ended=once(host,'exit')
    host.kill()
    await ended
  }
  if(temporary&&fs.statSync(page).size===0)fs.unlinkSync(page)
})
