import {V,sin,cos,PI,clamp,min,max,hypot} from './art.js'
import {swing as bladeSwing} from './blades.js'
const tau=2*PI
const ease=t=>t*t*(3-2*t)
const follow=(a,b,s,dt)=>a+(b-a)*(1-Math.exp(-s*dt))
const angle=a=>Math.atan2(sin(a),cos(a))
const mix=(a,b,t)=>a+(b-a)*t

const down=V(0,-1,0),reach=V()
function hold(arm,prop,side,flat){
 reach.set(side<0?-.087:.077,-.032,side<0?-.021:.179).applyQuaternion(prop.quaternion).add(prop.position)
 reach.x=mix(reach.x,side*.23,flat)
 reach.y=mix(reach.y,.83,flat)
 reach.z=mix(reach.z,-.136,flat)
 reach.sub(arm.position)
 arm.scale.y=clamp((reach.length()+.069)/.399,.85,1.48)
 arm.quaternion.setFromUnitVectors(down,reach.normalize())
}
export function pose(h,a,dt,t,previewSpeed){
 const yaw=a.yaw||0,first=h.x==null||a.deaths!==h.deaths||hypot(a.x-h.x,a.z-h.z)>2.4
 const dx=first?0:a.x-h.x,dz=first?0:a.z-h.z
 if(first){
  h.cycle=a.slot*.127;h.velocity=0;h.fx=h.fz=0;h.turn=0;h.legAngle=0
  h.yaw=yaw;h.air=h.crouch=h.slide=h.prone=0;h.deaths=a.deaths
 }
 h.x=a.x;h.z=a.z
 // Sample displacement, including lateral movement, instead of marching in
 // place when a character presses against an obstacle or stops.
 if(dt>0){
  const cap=1/max(dt,.004)
  h.fx=follow(h.fx,clamp(dx*cap,-10,10),17,dt)
  h.fz=follow(h.fz,clamp(dz*cap,-10,10),17,dt)
  h.turn=follow(h.turn,clamp(angle(yaw-h.yaw)*cap*.16,-1,1),9,dt)
 }
 h.yaw=yaw
 const side=h.fx*cos(yaw)+h.fz*sin(yaw),forward=previewSpeed??(h.fx*sin(yaw)-h.fz*cos(yaw))
 const wanted=a.dead?0:previewSpeed??hypot(h.fx,h.fz)
 const speed=h.velocity=follow(h.velocity,min(8.4,wanted),18,dt)
 const prone=h.prone=follow(h.prone,a.prone?1:0,16,dt)
 const slide=h.slide=follow(h.slide,a.skid>0?1:0,21,dt)
 const duck=h.crouch=follow(h.crouch,clamp((1.59-a.eye)/.68),18,dt)
 const air=h.air=follow(h.air,Math.abs(a.vy)>.32?1:0,15,dt)
 const move=clamp(speed/1.6)*(1-slide)*(1-air),run=clamp((speed-3.45)/3.8)
 let dir=forward<-.22?-1:1
 let target=speed>.28?Math.atan2(side*dir,max(.001,Math.abs(forward))):0
 if(Math.abs(target-h.legAngle)>PI*.6){target-=Math.sign(target)*PI;dir*=-1}
 h.legAngle=follow(h.legAngle,target,14,dt)
 const pace=(1.24+speed*.207)*(1-.15*duck)
 h.cycle=(h.cycle+dt*pace*clamp(speed/.88)*(1-slide)*(1-air))%1
 const phase=h.cycle*tau,weight=sin(phase),swing=cos(phase)*move*dir
 const sidestep=clamp(side/5,-1,1)
 const idle=sin(t*2.84+h.skin*.83),settle=1-move
 const stride=(.56+.36*run)*(1-.56*duck)*swing
 const bounce=cos(phase*2)
 const show=h.preview,kind=h.skin
 const rest=show?settle*(1-air):0
 const cycle=((h.age||0)+.5)%6.2
 const flourish=rest*ease(clamp((cycle-1.6)*3.2))*ease(clamp((3.25-cycle)*3.2))
 const wolf=kind===3,hop=kind===1?flourish*Math.max(0,sin((cycle-1.96)*6))**2:0
 const lean=[.008,-.034,-.12,-.129,.017,-.025][kind]*rest
 const weightShift=[.015,.033,.043,.031,.028,.032][kind]*rest*sin(t*1.62+kind)
 const height=.398+move*((.038+.045*run)*weight*weight-.017)-.2*duck-.035*slide-(wolf?.039:kind===5?.017:0)*rest
 const fallen=a.dead?ease(clamp((3-a.dead)*2.65)):0
 h.body.rotation.x=-fallen*1.53
 h.body.position.set(-.038*weight*move-.046*sidestep+weightShift,.36*fallen+.108*hop,.64*prone)
 h.hips.position.set(0,mix(height,.166,prone),.1*prone)
 h.hips.rotation.set(-1.34*prone,(-h.legAngle-.07*swing)*(1-prone),-.036*weight*move,'YXZ')
 for(const {leg,foot,i} of h.legs){
  const lift=Math.max(0,-i*weight*dir)*move
  let pitch=i*stride+i*(.042+(wolf?.37:kind===2?.22:.08)*rest)
  pitch=mix(pitch,i>0?.76:-.48,air)
  pitch=mix(pitch,i>0?1.54:1.36,slide)
  leg.rotation.x=mix(pitch,.11*i*move*weight,prone)
  leg.rotation.z=i*mix(.04+.23*duck,.245,prone)
  leg.scale.y=mix((1-.44*duck)*(1-.15*lift),1,slide+prone*(1-slide))
  leg.position.y=(.056*lift-.019*duck)*(1-slide)*(1-prone)
  // Lock the supporting sole to the ground, then roll and lift the trailing foot.
  foot.rotation.x=(-.86*leg.rotation.x-.23*lift)*(1-slide)*(1-prone)*(1-air)
  foot.rotation.y=-i*(.11+rest*.08)
  foot.rotation.z=-leg.rotation.z*.79
  const stand=clamp(1-lift*2.2)*(1-slide)*(1-air)*(1-prone)*(1-duck)
  leg.position.y+=stand*(.14+.256*cos(pitch)-height)
  if(show)leg.position.z=i*(wolf?.037:.017)*rest
 }
 h.torso.position.set(0,height-.052*duck+.009*idle+.012*hop,slide*.06)
 h.torso.rotation.set(lean+(-.038*flourish*(wolf||kind===2))+(-.061-.155*run)*move-.25*duck+.56*slide+.14*a.pitch,
  .082*swing-.089*h.turn+rest*[.02,-.061,.08,-.19,.038,.13][kind],.053*weight*move+weightShift*.87+sidestep*.095+.09*h.turn+.12*slide,'YXZ')
 h.head.position.y=mix(.953-.19*duck+.008*idle,.923,prone)
 h.flash=max(0,h.flash-dt)
 h.head.rotation.set(.61*a.pitch+.13*run*move-.57*lean+flourish*[.062,.082,-.07,-.058,.101,.184][kind]+.19*duck-.32*slide+.016*idle+.62*h.flash,
  -.084*swing-.108*h.turn+.058*sin(t*1.54+h.skin)*settle+rest*(wolf?.146:kind===5?-.14:0)+flourish*[.018,-.08,.322,.135,.05,-.054][kind],
  -.044*weight*move+.038*sin(t*2.22+h.skin)*settle-.11*h.turn-weightShift*1.1+rest*[.016,.134,-.067,-.057,.013,-.078][kind]+flourish*(kind===1?.184:-.061),'YXZ')
 h.age=(h.age||0)+dt
 const blink=(h.age+1.83+kind*.362+a.slot*.26)%(3.76+.137*kind)
 const twitch=clamp(1-Math.abs((h.age+kind*.81)%4.2-.52)*3.4)
 h.eyes.scale.y=(1-(kind===5?.76:kind===1?.28:0)*flourish)*(1-.965*clamp(1-Math.abs(blink-.36)*13.8))
 for(let j=0;j<h.ears.length;j++){
  const sign=j===0?-1:1,elastic=h.skin===1?.19:.064
  h.ears[j].rotation.z=-sign*((h.skin===1?.205:kind===5?.36:.246)+elastic*.4*idle+sign*twitch*.21+elastic*move*sin(phase*2+sign*.29))
  h.ears[j].rotation.x=-(.055+elastic*(.62+run)*move*(1+cos(phase*2-.43)))
 }
 h.tail.rotation.y=(kind===2?.36:.23)*sin(t*3.9+h.skin)+.39*move*sin(phase-.7)-.43*h.turn
 h.tail.rotation.x=-.21+.13*sin(t*4.2+h.skin)-.11*move*cos(2*phase-.43)-slide*.22
 h.silk.rotation.x=.36*settle-.28*move+.15*sin(phase*2+.1)*move
 h.silk.rotation.y=-.21-.2*run+.24*h.turn
 h.tip.rotation.x=.32*settle-.31*move+.19*sin(t*4)+.3*move*sin(phase*2-1.2)
 h.tip.rotation.y=.33*cos(t*3.1)+.37*weight*move
 h.prop.position.set(.045+.034*weight*move,.243+.021*bounce*move-.034*run-.066*duck,-.43+.037*h.flash+.038*run)
 h.prop.rotation.set(-.23*run+.35*h.flash+.052*bounce*move,-.16-.4*run+.064*weight*move,-.08*run)
 if(h.blade){
  const k=bladeSwing(a),stab=h.blade===10
  h.prop.position.x=.245-(stab?.12:.52)*k
  h.prop.position.z-=.12+(stab?.34:.15)*k
  h.prop.rotation.set(-.83-(stab?.73:.28)*k,0,-.28+(stab?.24:1.63)*k)
  h.torso.rotation.y+=.32*k
 }
 if(prone>.001){
  h.torso.position.y=mix(h.torso.position.y,.295+.015*move*weight,prone)
  h.torso.position.z=.23*prone
  h.torso.rotation.x=mix(h.torso.rotation.x,-1.31+.13*a.pitch,prone)
  h.head.rotation.x=mix(h.head.rotation.x,1.31+.54*a.pitch,prone)
  h.tail.rotation.x+=1.35*prone
  h.prop.position.x+=.416*prone;h.prop.position.y+=1.07*prone;h.prop.position.z+=.028*prone;h.prop.rotation.x+=1.31*prone
 }
 for(const {arm,elbow,i} of h.arms){
  if(show){
   const raised=kind===0&&i===1?flourish:0
   const offset=[.12,.25,.21,.24,.08,.26][kind]
   let x=.09-i*swing*(.76+.37*run)+rest*(wolf?.45*i:kind===2?.29*i:kind===5?.64:.036)
   let z=i*(offset+.14*run+.034*idle+.34*hop)
   if(kind===5){x+=.73*flourish;z-=i*.45*flourish}
   if(kind===0){x+=raised*1.69;z+=raised*.9}
   arm.position.y=.381+.082*raised
   arm.scale.y=1+.49*raised
   elbow.rotation.set(.14+.39*run*move+1.04*raised,.13*i*move,-i*(.078+.18*run*move+.53*raised+(kind===5?1.38*flourish:0)))
   if(kind===2&&i<0)x+=flourish*1.41
   if(kind===4)x+=.63*flourish
   arm.rotation.set(x,0,z)
  }
  else hold(arm,h.prop,i,prone)
 }
 if(kind===4){
  h.torso.scale.x=1.09+.021*idle+.029*move*bounce
  h.torso.scale.z=1.04+.024*idle+.05*move*sin(phase*2-.5)
  for(const [k,wing] of h.wings.entries())wing.rotation.y=(k?1:-1)*(.21*sin(5*t)+.27*move*weight)
 }
 h.shadow.material.opacity=1-air*.48-hop*.45
 h.shadow.visible=air<.66&&a.y<9.3
}
