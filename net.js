import {V,clamp,hypot,min,max,sin,cos} from './art.js'
import {LIMIT} from './match.js'
export class Net{
 constructor(profile,onMessage){
 this.profile=profile;this.receive=onMessage;this.retries=0;this.ping=0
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
 this.ping=Math.round(this.ping?.65*this.ping+.35*v:v)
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
 if(this.game&&!this.game.done&&this.retries<5){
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
 let ids=[0,1,2],own=o.me<3?0:3,other=3-own
 this.order=[o.me,...ids.map(i=>i+own).filter(i=>i!==o.me),...ids.map(i=>i+other)]
 this.flip=own===3
 this.id=i=>g.actors[this.order.indexOf(i)]
 let slots=this.order.map(i=>o.slots[i])
 g.start(slots[0].gun,1,slots[0].nick,slots)
 g.actors.forEach((a,j)=>{a.slot=this.order[j];a.faction=Number(a.slot>=3)})
 this.game=g;this.fresh=true;this.buffer=[];this.history=[];this.errX=this.errZ=0;this.sent=0;this.lastFire=-10000
 this.bits=0;this.lastCmd=-1;this.lastPing=0
 this.send({k:'loaded'})
 }
 snap([ms,b,r,nb,nr,rows,events,done]){
 let g=this.game,p=g.me,now=performance.now(),old=g.owner
 g.time=ms/1000;g.left=max(0,LIMIT-g.time);g.score=this.flip?[r/1000,b/1000]:[b/1000,r/1000]
 g.inZone=this.flip?[nr,nb]:[nb,nr];g.contested=!!(nb&&nr)
 g.owner=g.contested?-1:g.inZone[0]?0:g.inZone[1]?1:-1
 if(old!==g.owner)g.event('captured',g.owner)
 g.ping=this.ping
 for(let i=0;i<6;i++){
 let a=this.id(i),v=rows[i]
 let respawn=a.dead&&v[7]===0
 a.hp=v[6];a.dead=v[7]/100;a.pass=v[11]/100;a.kills=v[12];a.deaths=v[13];a.occupy=v[14];a.streak=v[15];a.bot=!v[17]
 if(this.fresh||respawn){
 a.x=v[0]/100;a.z=v[2]/100;a.y=v[1]/100;a.yaw=v[3]/1000;a.pitch=v[4]/1000;a.vy=v[16]/100
 a.eye=v[5]/100;a.skid=v[18]/100;a.heading=v[19]/1000;a.cool=0;a.step=0;a.move=0
 if(a===p){this.history.length=0;this.errX=this.errZ=0;this.lastFire=-10000;this.justLoaded=0;a.aim=0;a.kick=0}
 }
 if(a===p){
 let d=hypot(a.x-v[0]/100,a.z-v[2]/100)
 if(d>Math.max(2.1,(this.ping||0)*.015)||a.dead){
 a.x=v[0]/100;a.z=v[2]/100;a.y=v[1]/100;a.vy=v[16]/100;this.history.length=0;this.errX=this.errZ=0
 }else{
 const lead=min(.31,this.ping/1000+.012)
 const delta=lead*5.3*p.move
 let offX=delta*(this.dx||0),offZ=delta*(this.dz||0)
 if(this.history.length>1){
  offX=offZ=0
  for(let i=this.history.length-1;i>=0;i--){
   const step=this.history[i],f=clamp((lead*1000-now+step.end)/step.ms)
   if(f<=0)break
   offX+=step.x*f;offZ+=step.z*f
  }
 }
 this.errX=v[0]/100+offX-p.x;this.errZ=v[2]/100+offZ-p.z
 if(Math.abs(a.y-v[1]/100)>max(.58,lead*7)&&now-(this.jumped||0)>300&&now-(this.yDrift||now)>180){a.y=v[1]/100;a.vy=v[16]/100;this.yDrift=0}
 else if(Math.abs(a.y-v[1]/100)>.58)this.yDrift||=now
 else this.yDrift=0
 }
 if(now-this.lastFire>min(300,this.ping+65)||v[8]<p.mag)p.mag=v[8]
 if(v[9]||now-(this.justLoaded||0)>this.ping+100)p.reload=v[9]/100
 }else{a.mag=v[8];a.reload=v[9]/100}
 }
 this.buffer.push({ms,rows});if(this.buffer.length>7)this.buffer.shift()
 this.arrival=now;this.fresh=false
 for(let [type,i,j,k,l,m] of events){
 const a=this.id(i)
 if(type===0&&a!==p){
 let end=V(j/100,k/100,l/100),src=V(a.x,a.y+a.eye,a.z)
 g.event('shot',{a,end,src,dir:end.clone().sub(src).normalize(),victim:m})
 }
 if(type===1)g.event('damage',{a,t:this.id(j),dmg:k,head:l})
 if(type===2)g.event('kill',{a,t:this.id(j),head:k,count:l})
 if(type===3)g.event('spawn',a)
 }
 if(done){g.done=true;this.close();g.event('gameover')}
 }
 transmit(c,force=false){
 if(!this.running)return
 const a=this.game.me,now=performance.now()
 let mask=+c.fast|+c.low<<1|+c.aim<<2|+c.fire<<3|+c.jump<<4|+c.load<<5|+c.tap<<6|+c.duckTap<<7
 let key=mask+':'+Math.round(c.x*20)+':'+Math.round(c.z*20)
 if(!force&&now-this.sent<21&&this.lastCmd===key)return
 if(this.ws.bufferedAmount>4096)return
 if(c.jump)this.jumped=now
 if(c.load)this.justLoaded=now
 this.lastCmd=key;this.sent=now
 this.send([+c.x.toFixed(3),+c.z.toFixed(3),+a.yaw.toFixed(5),+a.pitch.toFixed(5),mask])
 }
 update(dt,c){
 if(!this.running)return
 const g=this.game,p=g.me,now=performance.now()
 this.transmit(c)
 if(!p.dead){
 let f=1-Math.exp(-dt*9)
 let len=max(hypot(c.x,c.z),1)
 this.dx=(sin(p.yaw)*c.z+cos(p.yaw)*c.x)/len
 this.dz=(-cos(p.yaw)*c.z+sin(p.yaw)*c.x)/len
 if(hypot(this.errX,this.errZ)>.053){
 g.adjust(p,this.errX*f,this.errZ*f);this.errX*=1-f;this.errZ*=1-f
 }
 const px=p.x,pz=p.z
 for(let i=0,n=Math.ceil(dt*70);i<n;i++){
 let mag=p.mag;g.progress(p,dt/n);g.human(p,c,dt/n,true);p.step+=dt/n*10*p.move
 if(mag>p.mag)this.lastFire=now
 }
 this.history.push({x:p.x-px,z:p.z-pz,end:now,ms:dt*1000})
 while(this.history.length&&now-this.history[0].end>350)this.history.shift()
 }
 if(!this.buffer.length)return
 // Interpolate other participants a short interval behind the latest authoritative tick.
 let target=g.time*1000-48+clamp(now-this.arrival,0,52)
 let one=this.buffer[0],two=one
 for(let v of this.buffer){two=v;if(v.ms>=target)break;one=v}
 let k=clamp((target-one.ms)/max(1,two.ms-one.ms))
 for(let i=0;i<6;i++){
 let a=this.id(i);if(a===p)continue
 let u=one.rows[i],v=two.rows[i]
 let frac=hypot(u[0]-v[0],u[2]-v[2])>260?1:k
 if(a.hp>0&&v[7]>0)continue
 const lerp=j=>(u[j]+(v[j]-u[j])*frac)/100
 a.x=lerp(0);a.y=lerp(1);a.z=lerp(2)
 let d=(v[3]-u[3])/1000
 a.yaw=u[3]/1000+Math.atan2(sin(d),cos(d))*frac;a.pitch=lerp(4)*.1
 a.skid=lerp(18);a.heading=v[19]/1000;a.eye=lerp(5);a.move=lerp(10);a.step+=dt*a.move*10
 }
 }
}
