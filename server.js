import http from 'node:http'
import os from 'node:os'
import {brotliCompressSync, gzipSync, constants} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {randomInt,randomBytes} from 'node:crypto'
import {WebSocketServer} from 'ws'
import {mapId,validMap,DUEL} from './arenas.js'
import {arenaFor} from './map.js'
import {Match} from './match.js'
import {outfits,skinId,validSkin} from './crew.js'
import {packWorld} from './items.js'
import {TEAM,COUNT,entries,preset,duty} from './rules.js'
import {guns,names,weaponFor} from './weapons.js'
const page=readFileSync(join(__dirname,'..','烬港行动4v4.html'))
const cloud=!!process.env.RENDER
const br=brotliCompressSync(page,{params:{[constants.BROTLI_PARAM_QUALITY]:4}}),gz=gzipSync(page)
const port=Number(process.env.ASHPORT_PORT||process.env.PORT||3217)
const linkRank=n=>/^(WLAN|Wi-Fi|无线)/i.test(n)?0:/vmware|virtual|vEthernet/i.test(n)?3:/tailscale|zerotier/i.test(n)?2:1
const addresses=cloud?[]:Object.entries(os.networkInterfaces()).sort(([a],[b])=>linkRank(a)-linkRank(b)).flatMap(([name,rows])=>rows||[]).filter(n=>n?.family==='IPv4'&&!n.internal&&/^(192\.168\.|10\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address)).map(n=>'http://'+n.address+':'+port+'/')
const httpd=http.createServer((req,res)=>{
 res.setHeader('Cache-Control','no-cache')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 if(cloud&&process.env.RENDER_EXTERNAL_HOSTNAME==='ashport-3v3.onrender.com'&&['/','/index.html'].includes(req.url.split('?')[0])){
  res.writeHead(302,{Location:'https://ashport-4v4.onrender.com/'});return res.end()
 }
 if(req.url==='/healthz'){res.setHeader('Content-Type','text/plain');return res.end('ok')}
 if(req.url==='/manifest.webmanifest'){
   res.setHeader('Content-Type','application/manifest+json')
   return res.end(JSON.stringify({name:'烬港行动 · 4V4',short_name:'烬港行动',start_url:'/',display:'fullscreen',orientation:'landscape',background_color:'#0a1117',theme_color:'#0a1117'}))
 }
 if(req.url==='/favicon.ico'){res.writeHead(204);return res.end()}
 if(['/', '/index.html'].includes(req.url.split('?')[0])){
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.setHeader('Vary','Accept-Encoding')
 const alg=req.headers['accept-encoding']||''
 let body=page
 if(/\bbr\b/.test(alg)){res.setHeader('Content-Encoding','br');body=br}
 else if(/\bgzip\b/.test(alg)){res.setHeader('Content-Encoding','gzip');body=gz}
 res.setHeader('Content-Length',body.length);res.end(body)
 }else if(!cloud&&req.url==='/lan'&&['127.0.0.1','::ffff:127.0.0.1','::1'].includes(req.socket.remoteAddress)){
 res.setHeader('Content-Type','application/json');res.end(JSON.stringify(addresses))
 }else{res.writeHead(404);res.end()}
})
const wss=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false})
httpd.on('upgrade',(req,socket,head)=>{
 let origin
 try{origin=new URL(req.headers.origin)}catch{return socket.destroy()}
 const same=origin.host===req.headers.host||cloud&&origin.hostname===process.env.RENDER_EXTERNAL_HOSTNAME
 if(!['http:','https:'].includes(origin.protocol)||!same||req.url!=='/game'||wss.clients.size>=72)return socket.destroy()
 socket.setNoDelay(true)
 wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req))
})
const rooms=new Map(),send=(ws,msg)=>{if(ws?.readyState===1)ws.send(JSON.stringify(msg))}
const person=(r,p)=>r.seats.indexOf(p),connected=r=>r.seats.filter(s=>s?.ws)
const empty=()=>({x:0,z:0,fast:false,low:false,jump:false,aim:false,tap:false,fire:false,load:false})
const reject=(ws,msg)=>{send(ws,{k:'error',msg});ws.close()}
const seatInfo=s=>s?{nick:s.nick,gun:s.gun,skin:s.skin,bot:!s.ws,ready:!!s.ready,result:!!s.result}:null
function lobby(r){
 if(!r.host?.ws)r.host=connected(r)[0]
 for(let p of connected(r))if(!p.result)send(p.ws,{k:'lobby',elite:r.elite,map:r.map,code:r.code,me:person(r,p),token:p.token,host:person(r,r.host),slots:r.seats.map(seatInfo)})
}
function add(r,ws,info){
 let pos=entries.find(i=>!r.seats[i])
 if(pos==null)return reject(ws,'房间已满，最多 8 位玩家')
 let nick=info.nick
 while(r.seats.some(p=>p?.nick===nick))nick=(nick+1)%names.length
 const p={ws,ready:false,gun:weaponFor(r.map,info.gun),skin:skinId(info.skin),nick,token:randomBytes(16).toString('hex'),cmd:empty(),loaded:false}
 r.rematch=false;r.seats[pos]=p;ws.room=r;ws.p=p
 lobby(r)
}
function begin(r,p){
 send(p.ws,{k:'begin',elite:r.elite,map:r.map,me:person(r,p),slots:r.seats.map(seatInfo),code:r.code,token:p.token})
}
function prepare(r){
 const bag=names.map((_,i)=>i).filter(i=>!r.seats.some(q=>q?.nick===i))
 const choices=outfits(r.seats.filter(Boolean).map(q=>q.skin),COUNT-connected(r).length)
 const missing=[0,0]
 for(let i=0;i<COUNT;i++)if(!r.seats[i])r.seats[i]={skin:choices.splice(randomInt(choices.length),1)[0],nick:bag.splice(randomInt(bag.length),1)[0],gun:r.map===DUEL?7+i%TEAM:r.elite?missing[+(i>=TEAM)]++:preset[i]}
 r.phase='loading';r.deadline=performance.now()+15000;r.events=[]
 let m=r.match=new Match((type,d)=>{
 const E=r.events
 switch(type){
 case 'shot':E.push([0,d.a.id,pack(d.end.x),pack(d.end.y),pack(d.end.z),!!d.victim]);break
 case 'damage':E.push([1,d.a.id,d.t.id,d.dmg,d.head,+!!d.heavy|+d.lethal<<1]);break
 case 'kill':E.push([2,d.a.id,d.t.id,d.head,d.streak,+d.revenge,d.cause]);break
 case 'puff':E.push([4,d.a.id,pack(d.x),pack(d.y),pack(d.z),d.kind]);break
 case 'spawn':E.push([3,d.id]);break
 case 'block':E.push([5,d.a.id,d.t.id,d.dmg,d.broken]);break
 }
 },arenaFor(r.map))
 m.start(0,r.elite?3:1,0,r.seats);r.events=[]
 for(let p of connected(r))begin(r,p)
}
function run(r,now){
 r.phase='live';r.at=now;r.step=0
 for(let p of connected(r))send(p.ws,{k:'live'})
 publish(r)
}
const pack=v=>Math.round(v*100)
function publish(r){
 let m=r.match
 let state=JSON.stringify([Math.round(m.time*1000),...m.score.map(t=>Math.round(t*1000)),...m.inZone,m.actors.map(a=>[
 pack(a.x),pack(a.y),pack(a.z),Math.round(a.yaw*1000),Math.round(a.pitch*1000),pack(a.eye),Math.ceil(a.hp),pack(a.dead),a.mag,pack(a.reload),pack(a.move),pack(a.pass),a.kills,a.deaths,Math.floor(a.occupy),a.streak,pack(a.vy),+!!r.seats[a.id].ws,pack(a.skid),a.skid>0?Math.round(a.heading*1000):0,r.seats[a.id].cmd?.ack||0,
 +a.prone|a.frag<<1|a.smoke<<2|+!!a.heavy<<3,pack(a.aim),pack(a.kick),a.nemesis,r.elite&&!r.seats[a.id].ws?duty(a,m.time):0]),r.events,m.done,packWorld(m)])
 r.events=[]
 for(let p of connected(r))if((p.loaded||m.done)&&p.ws.readyState===1&&(p.ws.bufferedAmount<16384||m.done))p.ws.send(state)
 if(m.done){
 r.phase='lobby';r.match=null;r.rematch=true
 r.seats=r.seats.map(p=>p.ws?Object.assign(p,{cmd:empty(),last:0,loaded:false,ready:false,result:true,resultMap:r.map,resultElite:r.elite,again:false}):null)
 if(!connected(r).length)rooms.delete(r.code)
 else lobby(r)
 }
}
function handle(ws,o){
 if(!o||typeof o!=='object')return
 if(o.k==='ping'&&Number.isFinite(o.t)){send(ws,{k:'pong',t:o.t});return}
 let r=ws.room,p=ws.p
 if(!r){
 if(o.k!=='join'||!Number.isInteger(o.gun)||!guns[o.gun]||!Number.isInteger(o.nick)||!names[o.nick])return reject(ws,'请重新选择武器和昵称')
 if(o.code){
 if(typeof o.code!=='string'||!/^\d{6}$/.test(o.code))return reject(ws,'请输入 6 位房间号')
 r=rooms.get(o.code)
 if(!r)return reject(ws,'找不到房间，请确认房间号或重新邀请')
 let old=o.token&&r.seats.find(a=>a?.token&&a.token===o.token)
 if(old&&r.phase!=='lobby'){
  const prev=old.ws
  ws.room=r;ws.p=old;old.ws=ws;old.cmd=empty();old.loaded=false
  if(prev&&prev!==ws){prev.room=null;prev.close()}
  begin(r,old);return
 }
 if(r.phase!=='lobby')return reject(ws,'此房间已经开局')
 }else{
 if(rooms.size>=12)return reject(ws,'房间已满，请稍后再试')
 let code;do{code=String(randomInt(100000,1000000))}while(rooms.has(code))
 r={code,elite:false,map:mapId(o.map),seats:Array(COUNT).fill(null),phase:'lobby'}
 rooms.set(code,r)
 }
 return add(r,ws,o)
 }
 if(r.phase==='lobby'){
 if(p.result){
  if(!['again','return'].includes(o.k))return
  p.result=false
  p.again=p.ready=o.k==='again'&&r.map===p.resultMap&&r.elite===p.resultElite
  if(o.k==='again'&&!p.again)send(ws,{k:'note',msg:'房间设置已变化，请重新准备'})
  if(!p.again)r.rematch=false
  if(r.rematch&&connected(r).every(q=>q.again))prepare(r)
  else lobby(r)
  return
 }
 const mapChange=o.k==='map'&&validMap(o.map)&&o.map!==r.map
 const botChange=o.k==='elite'&&typeof o.value==='boolean'&&o.value!==r.elite
 if(r.host===p&&(mapChange||botChange)){
  if(mapChange){
   r.map=o.map
   for(const q of connected(r))q.gun=weaponFor(r.map,q.gun)
  }
  else r.elite=o.value
  r.rematch=false
  for(const q of connected(r))q.ready=q.again=false
  lobby(r)
  return
 }
 if(o.k==='run'&&r.host===p){
  if(connected(r).some(q=>q!==p&&!q.ready))return send(ws,{k:'note',msg:'请等其他玩家准备好'})
  prepare(r)
 }
 else if(o.k==='ready'&&r.host!==p&&typeof o.value==='boolean'){r.rematch=false;p.ready=o.value;lobby(r)}
 else if(o.k==='side'){
 let i=person(r,p),j=r.seats.findIndex((q,b)=>!q&&(i<TEAM)!==(b<TEAM))
 if(j>=0){r.rematch=false;p.ready=false;r.seats[i]=null;r.seats[j]=p;lobby(r)}
 else send(ws,{k:'note',msg:'另一队没有空位'})
 }else if(o.k==='skin'&&validSkin(o.skin)){if(p.skin!==o.skin)r.rematch=p.ready=false;p.skin=o.skin;lobby(r)}
 else if(o.k==='gun'&&Number.isInteger(o.gun)&&guns[o.gun]&&weaponFor(r.map,o.gun)===o.gun){if(p.gun!==o.gun)r.rematch=p.ready=false;p.gun=o.gun;lobby(r)}
 return
 }
 if(o.k==='loaded'){
 if(p.loaded)return
 p.loaded=true
 if(r.phase==='live'){send(ws,{k:'live'});publish(r)}
 return
 }
 if(r.phase!=='live'||!p.loaded||!Array.isArray(o)||![5,7].includes(o.length)||!o.every(Number.isFinite))return
 const [x,z,yaw,pitch,b,stamp,view]=o
 if(Math.abs(x)>1.02||Math.abs(z)>1.02||Math.abs(yaw)>1e5||Math.abs(pitch)>1.5)return
 const a=r.match.actors[person(r,p)]
 if(a.dead)return
 a.yaw=yaw;a.pitch=pitch;p.last=performance.now()
 let c=p.cmd;c.x=x;c.z=z;c.fast=!!(b&1);c.low=!!(b&2);c.aim=!!(b&4);c.fire=!!(b&8)
 // Echo the input clock to let the sender reconcile only acknowledged movement.
 if(Number.isSafeInteger(stamp)&&stamp>0&&stamp<1e11){
  c.ack=stamp;c.since=r.step
  c.view=Math.min(r.match.time,Math.max(r.match.time-.32,view*.001))
 }
 c.prone=!!(b&256)
 if((b&1536)&&!c.item)c.item=b&512?1:2
 c.heavy||=!!(b&2048);c.duckTap||=!!(b&128);c.jump||=!!(b&16);c.load||=!!(b&32);c.tap||=!!(b&64)
}
wss.on('connection',ws=>{
 ws.active=true;ws.start=performance.now();ws.count=0
 ws.on('error',()=>ws.terminate())
 ws.on('pong',()=>{ws.active=true})
 ws.on('message',(raw,binary)=>{
 if(binary)return ws.close()
 const now=performance.now()
 if(now-ws.start>1000){ws.start=now;ws.count=0}
 if(++ws.count>160)return ws.close()
 let o;try{o=JSON.parse(raw.toString())}catch{return ws.close()}
 handle(ws,o)
 })
 ws.on('close',()=>{
 const r=ws.room,p=ws.p;if(!r||!p||p.ws!==ws)return
 p.ws=null;p.cmd=empty()
 if(r.phase==='lobby'){r.rematch=false;r.seats[person(r,p)]=null}
 if(!connected(r).length){if(r.phase==='lobby')rooms.delete(r.code);else r.emptySince=performance.now()}
 else if(r.phase==='lobby')lobby(r)
 })
})
const tick=1000/60
setInterval(()=>{
 const now=performance.now()
 for(let r of rooms.values()){
 if(r.phase==='lobby')continue
 let players=connected(r)
 if(!players.length&&now-r.emptySince>12000){rooms.delete(r.code);continue}
 if(r.phase==='loading'){
 if(now>=r.deadline||players.length&&players.every(p=>p.loaded))run(r,now)
 continue
 }
 if(now-r.at>250)r.at=now-250
 while(r.phase==='live'&&now-r.at>=tick){
 r.at+=tick;r.step++
 let inputs=r.seats.map((p,i)=>{
 if(!p.loaded||!p.ws)return null
 if(r.match.actors[i].dead||now-(p.last||0)>400)p.cmd=empty()
 const c=p.cmd
 if(c.since!=null){
  const delta=r.step-c.since
  c.ack+=Math.round(delta*tick)-Math.round((delta-1)*tick)
  c.view+=1/60
 }
 return c
 })
 r.match.update(1/60,null,inputs)
 for(let c of inputs)if(c){c.heavy=c.jump=c.load=c.tap=c.duckTap=false;c.item=0}
 if(!(r.step%2)||r.match.done){r.match.remember();publish(r)}
 }
 }
},5).unref()
setInterval(()=>{
 for(let ws of wss.clients){
 if(!ws.active||!ws.room){ws.terminate();continue}
 ws.active=false;ws.ping()
 }
},6000).unref()
httpd.on('error',e=>{console.error(e.code==='EADDRINUSE'?'端口已使用，请检查是否已经启动了联机窗口。':e.message);process.exitCode=1})
httpd.listen(port,process.env.ASHPORT_BIND||'0.0.0.0',()=>{
 if(cloud){console.log('Ashport 4v4 listening on port '+port);return}
 console.log('烬港行动 · 4v4    房主打开 http://127.0.0.1:'+port+'/')
 console.log('同一网络的手机 / 电脑可用以下地址，或扫描房间二维码：')
 for(let a of addresses)console.log('   '+a)
 console.log('对战期间请保持此窗口开启。关闭窗口或按 Ctrl+C 即可停止服务。')
 if(process.argv.includes('--open')&&process.platform==='win32'){
 require('node:child_process').spawn('explorer.exe',['http://127.0.0.1:'+port+'/#online'],{detached:true,stdio:'ignore',windowsHide:true}).unref()
 }
})

