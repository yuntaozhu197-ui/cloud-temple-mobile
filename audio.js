import {hypot,clamp,min} from './art.js'
import clips from './announcer.json'
export class Sound{
 setup(){
 try{
 if(!this.ctx){
 let ctx=this.ctx=new AudioContext()
 this.out=ctx.createGain();this.out.gain.value=.6;this.out.connect(ctx.destination)
 this.music=ctx.createGain();this.music.gain.value=0;this.music.connect(this.out)
 this.clips={}
 for(const [count,data] of Object.entries(clips)){
  const bytes=atob(data),buf=ctx.createBuffer(1,bytes.length,16000),pcm=buf.getChannelData(0)
  for(let i=0;i<bytes.length;i++){
   const v=(bytes.charCodeAt(i)-128)/127
   pcm[i]=Math.sign(v)*(256**Math.abs(v)-1)/255
  }
  this.clips[count]=buf
 }
 const noise=this.noiseBuffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),data=noise.getChannelData(0)
 for(let n=0;n<data.length;n++)data[n]=Math.random()*2-1
 }
 if(this.ctx.state==='suspended')this.ctx.resume()
 }catch(e){}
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
 if(!active){this.speaker?.stop();this.speaker=null;return}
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
 announce(count){
 const c=this.ctx,clip=this.clips?.[count]
 if(!c||!clip||!this.out.gain.value)return
 const t=c.currentTime,scale=count===3?[62,69,74]:count===5?[62,65,69,74,77]:[62,69,74,77,81,86]
 this.sound(157,.54,.46,0,42);this.sound(900,.45,.36,0,8300,true)
 scale.forEach((n,i)=>{const f=440*2**((n-69)/12);this.sound(f,.56,.21,.056*i,f*1.02)})
 const voice=c.createBufferSource(),filter=c.createBiquadFilter(),echo=c.createDelay(),g=c.createGain(),wet=c.createGain()
 this.speaker?.stop()
 this.speaker=voice
 voice.buffer=clip;voice.playbackRate.value=1
 filter.type='peaking';filter.frequency.value=1700;filter.Q.value=.72;filter.gain.value=3
 g.gain.value=1.08;echo.delayTime.value=.115;wet.gain.value=.105
 voice.connect(filter);filter.connect(g);g.connect(this.out);g.connect(echo);echo.connect(wet);wet.connect(this.out)
 voice.start(t+.18)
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
 play(type,d,p){
 const s=this.sound.bind(this)
 if(type==='slide'&&d===p){s(2400,.56,.36,0,130,true);s(122,.46,.18,0,37)}
 else if(type==='medal'){this.announce(d)}
 else if(type==='revenge'){s(326,.24,.24,0,900);s(1370,.41,.19,.09,2130);if(!d)this.announce(1)}
 else if(type==='climb'&&d===p){s(520,.29,.36,0,80,true);s(140,.21,.18,.19,56)}
 else if(type==='toss'&&d.a===p){s(1720,.31,.24,0,210,true)}
 else if(type==='puff'){
  const v=.7/(1+hypot(d.x-p.x,d.z-p.z)*.07)
  if(d.kind==='smoke')s(2600,.9,v,0,400,true)
  else{s(145,.6,v,0,29);s(3600,.74,1.4*v,0,70,true);s(84,.48,v,.09,35)}
 }
 else if(type==='shot'){
 let a=d.a,dx=a.x-p.x,dz=a.z-p.z,r=hypot(dx,dz),pan=r?(dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw))/r:0,v=a===p?1:.29/(1+r*.068),q=a.weapon
 if(q===6){s(383,.42,.6*v,0,55,false,pan);s(880,.44,.5*v,0,5400,true,pan);return}
 s(q?162:121,.21,.48*v,0,42,false,pan)
 s(q?8700:6300,q?.145:.195,1.15*v,0,710,true,pan)
 s(1350,.37,.65*v,.015,110,true,pan)
 if(a===p)s(3400,.069,.13,.06,1200,true)
 }else if(type==='hit'){s(1364,.061,.11,0,795);s(5800,.055,.17,0,3900,true)}
 else if(type==='hurt'){s(144,.29,.33,0,42);s(2300,.21,.49,0,440,true)}
 else if(type==='kill'&&d.a===p){s(710,.13,.24,0,815);s(985,.29,.21,.083,1380)}
 else if(type==='reload'||type==='ready'||type==='equip'){
 s(3400,.142,.29,0,664,true);s(236,.075,.12,.03,171);s(5400,.093,.25,.14,1550,true)
 }else if(type==='zone'||type==='captured'){
 if(d===-1)return
 for(let i=0;i<3;i++)s((d===1?[550,415,330]:[392,587,784])[i],.41,.145,i*.112)
 }else if(type==='gameover'){for(let i=0;i<4;i++)s([392,493,587,784][i],.85,.175,i*.17)}
 }
 foot(){this.sound(534,.153,.15,0,130,true);this.sound(101,.09,.071,0,66)}
}
