import {hypot,clamp} from './art.js'
import {guns} from './weapons.js'
import killOgg from './kill.ogg'
import killMp3 from './kill.mp3'
export class Sound{
 setup(){
 try{
 if(!this.ctx){
 let ctx=this.ctx=new AudioContext()
 this.out=ctx.createGain();this.out.gain.value=.6;this.out.connect(ctx.destination)
 // Pre-decode once on the first user gesture, including in the standalone HTML.
 this.killReady=this.decodeKill(ctx)
 this.music=ctx.createGain();this.music.gain.value=0;this.music.connect(this.out)
 const noise=this.noiseBuffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),data=noise.getChannelData(0)
 for(let n=0;n<data.length;n++)data[n]=Math.random()*2-1
 }
 if(this.ctx.state==='suspended'||this.ctx.state==='interrupted')this.ctx.resume()
 }catch(e){}
 }
 async decodeKill(ctx){
  for(const bytes of [killOgg,killMp3]){
   try{
    this.killBuffer=await ctx.decodeAudioData(bytes.slice().buffer)
    return
   }catch{}
  }
  console.warn('无法解码击杀音效')
 }
 playKill(){
  const ctx=this.ctx
  if(!ctx||!this.out.gain.value||ctx.currentTime-(this.lastKill??-1)<.055)return
  // One cue per blast, even if several targets fall in the same frame.
  this.lastKill=ctx.currentTime
  const start=()=>{
   if(!this.killBuffer||!this.out.gain.value)return
   const source=ctx.createBufferSource()
   source.buffer=this.killBuffer
   source.connect(this.out)
   source.start()
  }
  if(this.killBuffer)start()
  else this.killReady.then(start)
 }
 volume(value,music=.24){
 this.musicLevel=music
 if(this.out)this.out.gain.value=value
 if(this.music&&this.active)this.music.gain.setTargetAtTime(music,this.ctx.currentTime,.06)
 }
 playing(active,reset=false){
 clearInterval(this.timer);this.active=active
 if(reset)this.beat=0
 if(!this.ctx||!this.music)return
 const c=this.ctx
 this.music.gain.setTargetAtTime(active?this.musicLevel:0,c.currentTime,.055)
 if(!active)return
 this.next=c.currentTime+.06
 const schedule=()=>{
 if(this.next<c.currentTime-.15)this.next=c.currentTime
 while(this.next<c.currentTime+.32){
 const i=(this.beat||0)%128,j=i%16,k=i>>4,t=this.next
 this.next+=60/104/4;this.beat=i+1
 if(!this.musicLevel||!this.out.gain.value)continue
 // An eight-bar loop in D minor. Schedule on the audio clock, independent of FPS.
 const bass=[38,34,41,36,38,34,41,33][k]
 const note=(n,d,v,tone='sine',offset=0,bend=0)=>{
  const a=c.createOscillator(),g=c.createGain(),at=t+offset,f=440*2**((n-69)/12)
  a.type=tone;a.frequency.setValueAtTime(f,at)
  if(bend)a.frequency.exponentialRampToValueAtTime(f*2**(bend/12),at+.1)
  g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(v,at+.014);g.gain.exponentialRampToValueAtTime(.0001,at+d)
  a.connect(g);g.connect(this.music);a.start(at);a.stop(at+d+.01)
 }
 if(j===0||j===8||j===11&&k%2)note(49,.26,.27,'sine',0,-15)
 if([0,6,10,14].includes(j))note(bass+(j===14?12:0),.59,.155,'triangle')
 if(j%4===0&&j!==0)note(87,.084,.019,'triangle')
 if(j===2||j===10){note(bass+19,1.4,.062);note(bass+24,1.07,.044)}
 const melody=[[69,72,77],[74,69,65],[69,72,76],[67,64,62],[65,69,72],[74,72,69],[72,76,77],[76,73,69]][k]
 const n=melody[[0,7,12].indexOf(j)]
 if(n){note(n,.89,.093);note(n,1.15,.038,'sine',.285)}
 }}
 schedule();this.timer=setInterval(schedule,105)
 }
 fanfare(count){
 const scale=count===3?[62,69,74]:count===5?[62,65,69,74,77]:[62,69,74,77,81,86]
 this.sound(157,.54,.46,0,42);this.sound(900,.45,.36,0,8300,true)
 scale.forEach((n,i)=>{const f=440*2**((n-69)/12);this.sound(f,.56,.21,.056*i,f*1.02)})
 }
 sound(freq,len,amp,delay=0,to=freq,noise=false,pan=0){
 const c=this.ctx;if(!c||!this.out.gain.value)return
 let a=noise?c.createBufferSource():c.createOscillator(),g=c.createGain(),t=c.currentTime+delay
 if(noise){
 a.buffer=this.noiseBuffer
 let filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=freq;filter.frequency.exponentialRampToValueAtTime(to,t+len)
 a.connect(filter);filter.connect(g)
 }else{
 a.type='sine';a.frequency.value=freq;a.frequency.exponentialRampToValueAtTime(to,t+len);a.connect(g)
 }
 g.gain.setValueAtTime(amp,t);g.gain.exponentialRampToValueAtTime(.0001,t+len)
 if(pan){
 let stereo=c.createStereoPanner();stereo.pan.value=clamp(pan,-1,1);g.connect(stereo);stereo.connect(this.out)
 }else g.connect(this.out)
 a.start(t);a.stop(t+len)
 }
 tap(){this.sound(638,.087,.133,0,890);this.sound(4100,.07,.11,0,230,true)}
 bladeHit(d,p,near){
  const c=this.ctx
  if(!c||!this.out.gain.value)return
  // One impact per swing, even when the scythe damages several targets.
  const now=c.currentTime
  if(near){
   if(now-(this.lastImpact??-1)<.14||now-(this.lastNear??-1)<.085)return
   const x=d.t.x-p.x,z=d.t.z-p.z,r=hypot(x,z)
   if(r>8)return
   this.lastNear=now
   const pan=(x*Math.cos(p.yaw)+z*Math.sin(p.yaw))/Math.max(1,r)
   this.sound(1600,.16,.13/(1+r*.32),0,175,true,pan)
   return
  }
  if(now-(this.lastImpact??-1)<.05)return
  this.lastImpact=now
  const s=this.sound.bind(this),heavy=d.heavy
  // A low strike and a midrange transient keep hits audible on small speakers.
  s(heavy?205:275,heavy?.32:.21,.52,0,heavy?49:76)
  s(920,.126,.59,.003,208,true)
  s(610,.097,.19,.008,195)
  if(heavy){s(118,.41,.35,.036,41);s(4400,.27,.32,.017,440,true)}
  switch(p.weapon){
   case 7:
    s(2850,.119,.19,0,780);s(690,.24,.19,.016,1280)
    s(1530,.23,.11,.043,1810);break
   case 8:
    s(306,.32,.39,.008,63);s(1260,.48,.21,.012,1100)
    s(2529,.39,.105,.011,2410);s(5600,.24,.29,.019,290,true);break
   case 9:
    s(7600,.147,.52,0,580,true);s(1810,.18,.15,.008,1440)
    s(3430,.12,.09,.012,2760);break
   case 10:
    s(3890,.065,.17,0,1630);s(1220,.127,.21,.015,1010)
    s(4300,.086,.26,.012,740,true);break
  }
 }
 play(type,d,p){
 const s=this.sound.bind(this)
 if(type==='nearClash'||type==='hit'&&guns[p.weapon].melee)return this.bladeHit(d,p,type==='nearClash')
 if(type==='block'&&(p===d.t||p===d.a)){
  s(955,.18,.23,0,531);s(2300,.11,.29,0,410,true)
  if(d.broken){s(590,.39,.37,.04,76);s(6430,.32,.47,.012,480,true)}
  return
 }
 if(type==='slide'&&d===p){s(2400,.56,.36,0,130,true);s(122,.46,.18,0,37)}
 else if(type==='medal'){this.fanfare(d)}
 else if(type==='revenge'){s(326,.24,.24,0,900);s(1370,.41,.19,.09,2130)}
 else if(type==='toss'&&d.a===p){s(1720,.31,.24,0,210,true)}
 else if(type==='puff'){
  const v=.7/(1+hypot(d.x-p.x,d.z-p.z)*.07)
  if(d.kind==='smoke')s(2600,.9,v,0,400,true)
  else if(d.kind==='comet'){s(180,.84,v,0,27);s(2900,.85,v,0,84,true);s(620,.48,.32*v,.04,70);s(89,.61,.8*v,.11,31)}
  else{s(145,.6,v,0,29);s(3600,.74,1.4*v,0,70,true);s(84,.48,v,.09,35)}
 }
 else if(type==='shot'){
 let a=d.a,dx=a.x-p.x,dz=a.z-p.z,r=hypot(dx,dz),pan=r?(dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw))/r:0,v=a===p?1:.29/(1+r*.068),q=a.weapon
 if(guns[q].shield){s(352,.24,.41*v,0,63,false,pan);s(1020,.2,.59*v,.01,130,true,pan);return}
 if(guns[q].laser){s(1420,.11,.125*v,0,425,false,pan);s(396,.15,.21*v,.004,105,false,pan);return}
 if(guns[q].melee){
  const f=[540,145,320,790][q-7]
  s(f*6,.29,.32*v,0,210,true,pan);s(f,.24,.10*v,.014,f*.29,false,pan)
  if(q===7)s(134,.37,.11*v,.016,510,false,pan)
  if(q===8)s(92,.42,.13*v,.04,37,false,pan)
  return
 }
 if(q===6){s(169,.34,.72*v,0,39,false,pan);s(5600,.24,1.28*v,0,360,true,pan);s(920,.38,.57*v,.034,96,true,pan);s(3200,.14,.25*v,.38,670,true,pan);s(590,.08,.15*v,.48,130,false,pan);return}
 if(q===5){s(383,.42,.6*v,0,55,false,pan);s(880,.44,.5*v,0,5400,true,pan);return}
 s(q?162:121,.21,.48*v,0,42,false,pan)
 s(q?8700:6300,q?.145:.195,1.15*v,0,710,true,pan)
 s(1350,.37,.65*v,.015,110,true,pan)
 if(a===p)s(3400,.069,.13,.06,1200,true)
 }else if(type==='hit'&&!d.lethal){s(1364,.061,.11,0,795);s(5800,.055,.17,0,3900,true)}
 else if(type==='hurt'){s(144,.29,.33,0,42);s(2300,.21,.49,0,440,true)}
 else if(type==='kill'&&d.a===p){
  if(guns[p.weapon].melee&&this.ctx){
   if(this.ctx.currentTime-(this.lastFinish??-1)<.055)return
   this.lastFinish=this.ctx.currentTime
   s(855,.24,.26,.078,910);s(1360,.39,.22,.158,1440);s(2730,.29,.055,.163,2880)
  }else this.playKill()
 }
 else if(type==='reload'||type==='ready'){
 s(3400,.142,.29,0,664,true);s(236,.075,.12,.03,171);s(5400,.093,.25,.14,1550,true)
 }else if(type==='zone'||type==='captured'){
 if(d===-1)return
 for(let i=0;i<3;i++)s((d===1?[550,415,330]:[392,587,784])[i],.41,.145,i*.112)
 }else if(type==='gameover'){for(let i=0;i<4;i++)s([392,493,587,784][i],.85,.175,i*.17)}
 }
 foot(){this.sound(534,.153,.15,0,130,true);this.sound(101,.09,.071,0,66)}
}
