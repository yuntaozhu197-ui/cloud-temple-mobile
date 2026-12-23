import {V,clamp,hypot,min,max,sin,cos} from './art.js'
import {LIMIT,TEAM,COUNT} from './rules.js'
import {readWorld} from './items.js'
export class Net{
 constructor(profile,onMessage){
 this.profile=profile;this.receive=onMessage;this.retries=0;this.ping=0;this.samples=[]
 this.connect()
 }
 connect(){
 let ws=this.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/game')
 this.timeout=setTimeout(()=>ws.close(),18000)
 ws.onopen=()=>{
 clearTimeout(this.timeout)
 this.send({k:'join',...this.profile})
 this.timer=setInterval(()=>this.send({k:'ping',t:performance.now()}),1200)
 this.send({k:'ping',t:performance.now()})
 }
 ws.onmessage=e=>{
 if(this.closed||ws!==this.ws)return
 const o=JSON.parse(e.data)
 if(Array.isArray(o)){this.snap(o);return}
 if(o.k==='pong'){
 let v=performance.now()-o.t
 this.samples.push(v);if(this.samples.length>5)this.samples.shift()
 const sorted=[...this.samples].sort((a,b)=>a-b)
 this.ping=Math.round(sorted[(sorted.length-1)>>1])
 }else{
 if(o.token){this.profile.code=o.code;this.profile.token=o.token}
 if(o.k==='live'){this.running=true;this.retries=0}
 if(o.k==='error')this.close()
 this.receive(o)
 }}
 ws.onclose=()=>{
 clearTimeout(this.timeout);clearInterval(this.timer)
 if(this.closed||ws!==this.ws)return
 this.running=false
 if((this.game&&!this.game.done&&this.retries<5)||(!this.game&&!this.profile.token&&this.retries<2)){
 this.retries++;this.receive({k:'note',msg:'连接中断，正在重连…'})
 this.retry=setTimeout(()=>this.connect(),450*this.retries)
 }else this.receive({k:'error',msg:'连接已断开，请检查网络后重试。'})
 }
 }
 send(d){if(this.ws?.readyState===1)this.ws.send(JSON.stringify(d))}
 close(){
 this.closed=true;this.running=false
 clearTimeout(this.retry);clearTimeout(this.timeout);clearInterval(this.timer)
 this.ws?.close()
 }
 prepare(o,g){
 if(o.slots.length!==COUNT){this.close();this.receive({k:'error',msg:'请刷新页面，更新到 4V4 版本'});return}
 let ids=Array.from({length:TEAM},(_,i)=>i),own=o.me<TEAM?0:TEAM,other=TEAM-own
 this.order=[o.me,...ids.map(i=>i+own).filter(i=>i!==o.me),...ids.map(i=>i+other)]
 this.flip=own===TEAM
 this.id=i=>g.actors[this.order.indexOf(i)]
 let slots=this.order.map(i=>o.slots[i])
 g.start(slots[0].gun,o.elite?3:1,slots[0].nick,slots)
 g.actors.forEach((a,j)=>{a.slot=this.order[j];a.faction=Number(a.slot>=TEAM)})
 this.frameTime=this.lastItem=this.jumped=this.justLoaded=0;this.game=g;this.fresh=true;this.buffer=[];this.history=[];this.errX=this.errZ=0;this.sent=0;this.lastFire=-10000
 this.lastCmd=-1;this.shown=null;this.yDrift=0;this.jitter=0;this.prevMS=null
 this.send({k:'loaded'})
 }
 snap([ms,b,r,nb,nr,rows,events,done,world=[]]){
 let g=this.game,p=g.me,now=performance.now(),old=g.owner
 g.time=ms/1000;g.left=max(0,LIMIT-g.time);g.score=this.flip?[r/1000,b/1000]:[b/1000,r/1000]
 g.syncLifts(g.time)
 g.inZone=this.flip?[nr,nb]:[nb,nr];g.contested=!!(nb&&nr)
 g.owner=g.contested?-1:g.inZone[0]?0:g.inZone[1]?1:-1
 if(old!==g.owner)g.event('captured',g.owner)
 g.ping=this.ping
 readWorld(g,world)
 for(let i=0;i<COUNT;i++){
 let a=this.id(i),v=rows[i]
 let respawn=a.dead&&v[7]===0
 a.nemesis=this.order.indexOf(v[24]);a.duty=v[25]||0
 const state=v[21]|0
 if(a!==p||respawn||this.fresh||now-(this.lastItem||-2000)>min(1100,this.ping+110)||v[20]>=this.lastItem){a.frag=(state>>1)&1;a.smoke=(state>>2)&1}
 if(a!==p){a.heavy=!!(state&8);a.prone=!!(state&1);a.aim=v[22]/100;a.kick=v[23]/100}
 a.hp=v[6];a.dead=v[7]/100;a.pass=v[11]/100;a.kills=v[12];a.deaths=v[13];a.occupy=v[14];a.streak=v[15];a.bot=!v[17]
 if(this.fresh||respawn){
 a.x=v[0]/100;a.z=v[2]/100;a.y=v[1]/100;a.yaw=v[3]/1000;a.pitch=v[4]/1000;a.vy=v[16]/100
 a.eye=v[5]/100;a.skid=v[18]/100;a.heading=v[19]/1000;a.cool=0;a.step=0;a.move=0;a.gait=0;a.prone=!!(state&1);a.throwCD=0;a.standLock=false;a.wasLow=false
 if(a===p){this.history.length=0;this.errX=this.errZ=0;this.lastFire=-10000;this.justLoaded=0;a.aim=0;a.kick=0}
 }
 if(a===p){
 // Replay displacement after the last input seen by the server, including
 // stair height, even if round-trip time changes mid-slide.
 let offX=0,offZ=0,offY=0
 const ack=v[20]||now-min(950,this.ping+12)
 for(let j=this.history.length-1;j>=0;j--){
  const step=this.history[j],f=clamp((step.end-ack)/step.ms)
  if(!f)break
  offX+=step.x*f;offZ+=step.z*f;offY+=step.y*f
 }
 this.errX=v[0]/100+offX-p.x;this.errZ=v[2]/100+offZ-p.z
 let dy=v[1]/100+offY-p.y
 if(a.dead||hypot(this.errX,this.errZ)>3.15){
  a.x=v[0]/100;a.z=v[2]/100;a.y=v[1]/100;a.vy=v[16]/100
  this.history.length=0;this.errX=this.errZ=this.yDrift=0
 }else if(Math.abs(dy)>.63){
  this.yDrift||=now
  if(now-this.yDrift>210&&now-(this.jumped||0)>315){
   a.y=v[1]/100;a.vy=v[16]/100;this.yDrift=0
   for(let step of this.history)step.y=0
  }
 }else this.yDrift=0
 if(ack>=this.lastFire-5||v[8]<p.mag)p.mag=v[8]
 if(v[9]||ack>=(this.justLoaded||0)-5)p.reload=v[9]/100
 }else{a.mag=v[8];a.reload=v[9]/100}
 }
 if(this.prevMS!=null&&ms>this.prevMS){
  const variation=Math.abs(now-this.arrival-(ms-this.prevMS))
  this.jitter=.92*this.jitter+.08*min(variation,120)
 }
 this.prevMS=ms
 this.buffer.push({ms,rows});if(this.buffer.length>10)this.buffer.shift()
 this.arrival=now;this.fresh=false
 for(let [type,i,j,k,l,m,extra] of events){
 const a=this.id(i)
 if(type===0&&a!==p){
 let end=V(j/100,k/100,l/100),src=V(a.x,a.y+a.eye,a.z)
 g.event('shot',{a,end,src,dir:end.clone().sub(src).normalize(),victim:m})
 }
 if(type===1)g.event('damage',{a,t:this.id(j),dmg:k,head:l,heavy:!!(m&1),lethal:m==null?this.id(j).hp<=0:!!(m&2)})
 if(type===2)g.event('kill',{a,t:this.id(j),head:k,streak:l,revenge:!!m,cause:extra})
 if(type===3)g.event('spawn',a)
 if(type===5)g.event('block',{a,t:this.id(j),dmg:k,broken:l})
 if(type===4)g.event('puff',{a,x:j/100,y:k/100,z:l/100,kind:m})
 }
 if(done){g.done=true;this.running=false;g.event('gameover')}
 }
 transmit(c,force=false){
 if(!this.running)return
 const a=this.game.me,now=performance.now()
 let mask=+c.fast|+c.low<<1|+c.aim<<2|+c.fire<<3|+c.jump<<4|+c.load<<5|+c.tap<<6|+c.duckTap<<7|+!!c.prone<<8|(c.item||0)<<9|+!!c.heavy<<11
 let key=mask+':'+Math.round(c.x*20)+':'+Math.round(c.z*20)
 if(!force&&now-this.sent<26&&this.lastCmd===key)return
 if(this.ws.bufferedAmount>4096&&!c.heavy&&!c.item&&!c.jump&&!c.duckTap&&!c.tap&&this.sentFire===c.fire)return
 this.sentFire=c.fire
 if(c.jump)this.jumped=now
 if(c.item)this.lastItem=now
 if(c.load)this.justLoaded=now
 this.lastCmd=key;this.sent=now
 this.send([+c.x.toFixed(3),+c.z.toFixed(3),+a.yaw.toFixed(5),+a.pitch.toFixed(5),mask,Math.max(1,Math.round(now-(this.frameTime||0))),Math.round(this.shown||0)])
 }
 update(dt,c){
 if(!this.running)return
 const g=this.game,p=g.me,now=performance.now()
 this.frameTime=dt*1000;this.transmit(c)
 if(!p.dead){
 const error=hypot(this.errX,this.errZ),f=1-Math.exp(-dt*(error>.64?10:5))
 if(error>max(.065,min(.16,this.jitter*.003))){
 g.adjust(p,this.errX*f,this.errZ*f);this.errX*=1-f;this.errZ*=1-f
 }
 const px=p.x,pz=p.z,py=p.y
 for(let i=0,n=Math.ceil(dt*70);i<n;i++){
 let mag=p.mag;g.progress(p,dt/n);g.human(p,c,dt/n,true);p.step+=dt/n*10*p.gait
 if(mag>p.mag)this.lastFire=now
 }
 this.history.push({x:p.x-px,z:p.z-pz,y:p.y-py,end:now,ms:dt*1000})
 while(this.history.length&&now-this.history[0].end>1200)this.history.shift()
 }
 if(!this.buffer.length)return
 // Interpolate other participants a short interval behind the latest authoritative tick.
 // Vary the interpolation buffer with arrival jitter. Advance on the render
 // clock so a burst of queued frames does not teleport remote players.
 const remote=g.time*1000,delay=44+min(64,this.jitter*1.5)
 const desired=remote-delay+clamp(now-this.arrival,0,delay)
 if(this.shown==null||desired-this.shown>210)this.shown=desired
 const ahead=desired-this.shown
 const target=this.shown=clamp(this.shown+dt*1000*clamp(1+(ahead-dt*1000)*.005,.78,1.25),this.buffer[0].ms,remote)
 let one=this.buffer[0],two=one
 for(let v of this.buffer){two=v;if(v.ms>=target)break;one=v}
 let k=clamp((target-one.ms)/max(1,two.ms-one.ms))
 for(let i=0;i<COUNT;i++){
 let a=this.id(i);if(a===p)continue
 let u=one.rows[i],v=two.rows[i]
 let frac=hypot(u[0]-v[0],u[2]-v[2])>260?1:k
 if(a.hp>0&&v[7]>0)continue
 const lerp=j=>(u[j]+(v[j]-u[j])*frac)/100
 a.x=lerp(0);a.y=lerp(1);a.z=lerp(2)
 let d=(v[3]-u[3])/1000
 a.yaw=u[3]/1000+Math.atan2(sin(d),cos(d))*frac;a.pitch=lerp(4)*.1
 a.vy=lerp(16);a.skid=lerp(18);a.heading=v[19]/1000;a.eye=lerp(5);a.move=lerp(10);a.step+=dt*a.move*10
 }
 }
}
