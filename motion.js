import {sin,cos,PI,clamp,min,max,hypot} from './art.js'
const tau=2*PI
const ease=t=>t*t*(3-2*t)
const follow=(a,b,s,dt)=>a+(b-a)*(1-Math.exp(-s*dt))
const angle=a=>Math.atan2(sin(a),cos(a))
const mix=(a,b,t)=>a+(b-a)*t

// A stance followed by a swinging foot. Both phases meet at the same position
// and velocity. During stance the foot travels against ground motion.
function footPath(phase,stance,span){
 if(phase<stance)return [span*(2*phase/stance-1),0,0]
 const t=(phase-stance)/(1-stance),lift=sin(PI*t),q=t*(1-t)
 const rollout=2*(1-stance)/stance*q*(1-2*t)*Math.exp(-8*q)
 return [span*(1-2*ease(t)+rollout),lift*lift*(1+.29*cos(PI*t)),lift*lift*(.06-.65*cos(PI*t))]
}
function bendLeg(leg,y,z,lift,pitch){
 const drop=max(.08,y-.13-lift),d=hypot(z,drop)
 const bend=Math.acos(clamp(d/.668,0,1))
 const hip=Math.atan2(-z,drop)+bend
 leg.thigh.rotation.x=hip
 leg.shin.rotation.x=-2*bend
 leg.foot.rotation.x=pitch-hip+2*bend
}
function reach(arm,x,y,z){
 const dx=x-arm.upper.position.x,dy=y-arm.upper.position.y
 const length=hypot(dx,dy,z),bend=Math.acos(clamp(length/.552))
 arm.upper.rotation.set(Math.atan2(hypot(dx,z),-dy)-bend,Math.atan2(-dx,-z),0,'YXZ')
 arm.lower.rotation.x=bend*2
 arm.lower.position.y=-.276;arm.hand.position.y=-.276
}
export function pose(h,a,dt,t,previewSpeed){
 const yaw=a.yaw||0,first=h.x==null||a.deaths!==h.deaths||hypot(a.x-h.x,a.z-h.z)>2.4
 const dx=first?0:a.x-h.x,dz=first?0:a.z-h.z
 if(first){
  h.cycle=a.slot*.127;h.velocity=0;h.fx=h.fz=0;h.turn=0;h.legAngle=0
  h.yaw=yaw;h.air=h.crouch=h.slide=h.prone=h.climb=0;h.deaths=a.deaths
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
 const climb=h.climb=follow(h.climb,a.climbing||a.hang?1:0,20,dt)
 const slide=h.slide=follow(h.slide,a.skid>0?1:0,21,dt)
 const duck=h.crouch=follow(h.crouch,clamp((1.59-a.eye)/.68),18,dt)
 const air=h.air=follow(h.air,Math.abs(a.vy)>.32?1:0,15,dt)
 const move=clamp(speed/1.6)*(1-slide)*(1-air),run=clamp((speed-3.45)/3.8)
 let dir=forward<-.22?-1:1
 let target=speed>.28?Math.atan2(side*dir,max(.001,Math.abs(forward))):0
 if(Math.abs(target-h.legAngle)>PI*.6){target-=Math.sign(target)*PI;dir*=-1}
 h.legAngle=follow(h.legAngle,target,14,dt)
 const pace=(1.12+speed*.197)*(1-.13*duck)
 h.cycle=(h.cycle+dt*pace*clamp(speed/.88)*(1-slide)*(1-air))%1
 const span=mix(.195,.312,clamp(speed/5))*(1-.36*duck)*move
 const stance=clamp(2*span*pace/max(.1,speed),.2,.57)
 // Match the center of the planted-foot interval and let arms trail the hips.
 const phase=h.cycle*tau+PI*(.5-stance),weight=sin(phase),bounce=cos(phase*2),sidestep=clamp(side/5,-1,1)
 const swing=cos(phase-.14)*move*dir
 const idle=sin(t*2.84+h.skin*.83),settle=1-move
 const sway=-.045*weight*move
 const height=.729+(.019*bounce-.017-.042*run)*move+(.041*(1-duck)+.006*idle)*settle-.393*duck-.091*slide
 const fallen=a.dead?ease(clamp((3-a.dead)*2.65)):0
 h.body.rotation.x=-fallen*1.5
 h.body.position.set(sway-.046*sidestep,.23*fallen,.64*prone)
 h.hips.position.y=height
 h.hips.rotation.y=-h.legAngle-.072*swing
 h.hips.rotation.z=-.042*weight*move
 for(const leg of h.legs){
  let [z,lift,pitch]=footPath((h.cycle+(leg.i>0?.5:0))%1,stance,span)
  z=z*dir+.029*leg.i*settle+.076*duck
  z=mix(z,leg.i>0?-.223:.202,air)
  z=mix(z,leg.i>0?-.589:-.306,slide)
  const rise=lift*(.137+.14*run)*move*(1-.39*duck)+air*(leg.i>0?.104:.177)
  bendLeg(leg,height+leg.i*.147*sin(h.hips.rotation.z),z,rise,mix(pitch*move*dir+.21*air,.45,slide))
 }
 h.torso.position.set(0,height+.013-.18*duck+.007*idle-.019*settle,slide*.075)
 h.torso.rotation.set(-(.065+.183*run)*move-.15*duck+.32*slide+.34*a.pitch,
  .106*swing-.105*h.turn,.052*weight*move+sidestep*.11+.1*h.turn+.15*slide,'YXZ')
 h.flash=max(0,h.flash-dt)
 h.head.rotation.set(.57*a.pitch+.13*run*move+.095*duck-.22*slide+.016*idle+.62*h.flash,
  -.084*swing-.108*h.turn+.058*sin(t*1.54+h.skin)*settle,
  -.044*weight*move+.038*sin(t*2.22+h.skin)*settle-.11*h.turn,'YXZ')
 h.age=(h.age||0)+dt
 const blink=h.preview?(h.age+1.83)%3.86:(t+h.skin*.605+a.slot*.26)%3.86
 h.eyes.scale.y=1-.965*clamp(1-Math.abs(blink-.36)*13.8)
 for(let j=0;j<h.ears.length;j++){
  const sign=j===0?-1:1,elastic=h.skin===1?.19:.064
  h.ears[j].rotation.z=-sign*((h.skin===1?.24:.35)+elastic*.4*idle+elastic*move*sin(phase*2+sign*.29))
  h.ears[j].rotation.x=-(.055+elastic*(.62+run)*move*(1+cos(phase*2-.43)))
 }
 h.tail.rotation.y=.27*sin(t*3.9+h.skin)+.39*move*sin(phase-.7)-.43*h.turn
 h.tail.rotation.x=-.21+.13*sin(t*4.2+h.skin)-.11*move*cos(2*phase-.43)-slide*.22
 h.silk.rotation.x=.36*settle-.28*move+.15*sin(phase*2+.1)*move
 h.silk.rotation.y=-.21-.2*run+.24*h.turn
 h.tip.rotation.x=.32*settle-.31*move+.19*sin(t*4)+.3*move*sin(phase*2-1.2)
 h.tip.rotation.y=.33*cos(t*3.1)+.37*weight*move
 h.prop.position.set(.062+.044*weight*move,.291+.031*bounce*move-.056*run,-.432+.037*h.flash+.047*run)
 h.prop.rotation.set(-.27*run+.45*h.flash+.055*bounce*move,-.16-.47*run+.068*weight*move,-.08*run)
 for(const arm of h.arms){
  if(h.preview){
   arm.upper.rotation.set(-.164-.38*run+arm.i*swing*(.55+.36*run),0,arm.i*(.185+.116*run+.035*idle))
   arm.lower.rotation.x=.414+.64*run+.14*weight*arm.i*move
  }else{
   const left=arm.i<0,hand=left?-.035:.154
   const v=arm.hand.position
   v.set(0,-.085,hand).applyQuaternion(h.prop.quaternion).add(h.prop.position)
   reach(arm,v.x,v.y,v.z)
   v.x=v.z=0
  }
 }
 if(prone>.001){
  // Pivot hips and chest separately so the face stays level on the ground.
  h.hips.position.y=mix(height,.215,prone)
  h.hips.position.z=.16*prone
  h.hips.rotation.y*=1-prone;h.hips.rotation.x=-1.53*prone
  h.torso.position.y=mix(h.torso.position.y,.28+.021*move*weight,prone)
  h.torso.position.z=.2*prone
  h.torso.rotation.x=mix(h.torso.rotation.x,-1.33+.16*a.pitch,prone)
  h.head.rotation.x+=1.33*prone
  h.tail.rotation.x+=1.36*prone
  for(const leg of h.legs){
   leg.thigh.rotation.x=mix(leg.thigh.rotation.x,-.075+.16*move*weight*leg.i,prone)
   leg.thigh.rotation.z=leg.i*.22*prone
   leg.shin.rotation.x=mix(leg.shin.rotation.x,-.31-.12*leg.i*move*weight,prone)
   leg.foot.rotation.x=mix(leg.foot.rotation.x,.65,prone)
  }
  h.prop.position.x+=.31*prone;h.prop.position.y+=1.02*prone;h.prop.position.z-=.005*prone;h.prop.rotation.x+=1.33*prone
  for(const arm of h.arms)if(!h.preview)reach(arm,arm.i*.19,.93+.05*arm.i*weight*move,-.17)
 }else{
  h.hips.position.z=0;h.hips.rotation.x=0
  for(const leg of h.legs)leg.thigh.rotation.z=0
 }
 if(climb>.005){
  h.torso.rotation.x-=.25*climb
  for(const arm of h.arms){arm.upper.rotation.x=mix(arm.upper.rotation.x,2.46,climb);arm.lower.rotation.x*=1-climb}
 }
 h.prop.visible=climb<.23
 h.shadow.visible=air<.66&&a.y<9.3&&climb<.21
}
