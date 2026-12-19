import {Batch,PI,cyl} from './art.js'

// x, inner portal, outer portal, lift x/z, landing, direction onto the deck
const routes=[
 [20,1.25,28,10,4.9,8.62,0,1],
 [-11.5,-3,34,6.425,10,5.2,1,0],
 [-15.5,0,34,4.5,17.5,4.6,0,-1],
 [-10,1,32,23,16,6.2,0,-1],
 [9.55,1.2,26,16,.5,4.2,0,1]
]
const sides=[-1,1],run=8,depth=4,half=1.65
export function routesFor(id){
 const [x,a,b,u,v,top,dx,dz]=routes[id]
 const tunnels=sides.map(s=>({x:s*x,lo:s>0?a:-b,hi:s>0?b:-a,entry:s*b,exit:s*a,s}))
 const ramps=tunnels.flatMap(({x,lo,hi})=>[{x,start:lo,dir:1},{x,start:hi,dir:-1}])
 const lifts=sides.map(s=>({x:s*u,z:s*v,top,dx:dx*s,dz:dz*s}))
 return {tunnels,ramps,lifts}
}
export function opening(arena,x,z,pad=0){
 return arena.ramps.some(r=>Math.abs(x-r.x)<half+pad&&(z-r.start)*r.dir>=-pad&&(z-r.start)*r.dir<=run+pad)
}
export function below(arena,x,z,y){
 for(const t of arena.tunnels){
  if(Math.abs(x-t.x)>half||z<t.lo||z>t.hi)continue
  const span=Math.min(z-t.lo,t.hi-z)
  if(span<run)return -span*depth/run
  if(y<-.4)return -depth
 }
 return 0
}
export function rampTrace(ramps,x,y,z,dx,dy,dz,dist){
 for(const r of ramps){
  const k=r.dir*depth/run
  const d=-(y+(z-r.start)*k)/(dy+dz*k)
  if(!(d>=0&&d<dist))continue
  const span=(z+dz*d-r.start)*r.dir
  if(span>=0&&span<=run&&Math.abs(x+dx*d-r.x)<=half)dist=d
 }
 return dist
}
export function liftHeight(time,top){
 const phase=time%11,t=Math.max(0,Math.min(1,(Math.min(phase,11-phase)-1.25)/3))
 return top*t*t*(3-2*t)
}
export function passages({arena,m,scene,B,block,solid,bar}){
 const {id,theme:t,tunnels,walls}=arena,{flat,glow,stripe}=m
 const frame=[0x354653,0x436587,0x833d28,0x382e64,0x593531][id]
 const skin=[0x788891,0xb4d6e9,0xf1aa72,0x505988,0xc39a72][id]
 const teal=0x49ffeb,amber=0xffa617
 walls.ramps=arena.ramps
 // Split the street at the mouths. Ground slabs occlude rays. Walking uses
 // the analytic floor so a foot radius cannot snag the lip of a slope.
 function slab(l,r,f,b,y=0){
  const w=r-l,d=b-f,x=(l+r)/2,z=(f+b)/2
  B(y||id?flat:m.asphalt,y?frame:t.base,x,y-.15,z,w,.3,d)
  solid(x,z,w,d,.3,y-.3);walls.at(-1).ground=true
 }
 let left=-54
 for(const {x,lo,hi} of [...tunnels].sort((a,b)=>a.x-b.x)){
  const l=x-half,r=x+half,f=lo+run,b=hi-run,mid=(f+b)/2
  slab(left,l,-55,55);slab(l,r,-55,lo);slab(l,r,hi,55)
  slab(l,r,f,b);slab(l,r,f,b,-depth);left=r
  for(const s of sides){
   const u=x+s*(half+.1)
   block(flat,skin,u,-2,mid,.2,4,hi-lo)
   for(const h of [-3.66,-1.08]){
    B(flat,frame,u-s*.12,h,mid,.07,.24,b-f)
    B(glow,h<-2?teal:t.accent,u-s*.16,h,mid,.02,.055,b-f)
   }
   B(flat,t.accent,u-s*.27,-.64,mid,.2,b-f,.2,PI/2,0,0,cyl(8))
   const start=s>0?lo:hi,z=start+run*s/2
   const angle=s*Math.atan(depth/run),len=Math.hypot(depth,run)
   B(flat,frame,x,-depth/2-.09/Math.cos(angle),z,half*2,.18,len,angle)
   for(const j of sides){
    const px=x+j*(half+.095)
    block(flat,frame,px,.35,z,.21,.7,run)
    B(glow,teal,px,.71,z,.14,.035,run)
    B(flat,skin,px,.46,z,.23,.25,run)
    B(glow,teal,x+j*1.34,-1.98,z,.075,.018,len,angle)
    for(let i=0;i<4;i++){
     const off=.9+i*1.85
     B(flat,frame,px,.46,start+off*s,.265,.79,.18)
     B(glow,teal,px,.87,start+off*s,.2,.055,.17)
     bar(teal,x+j*.51,-off*.5+.028,start+off*s,x,-off*.5-.16,start+(off+.38)*s,.08)
    }
   }
   const lip=start+run*s
   B(stripe,0xffffff,x,-.15,lip-s*.012,3.3,.29,.02)
   B(glow,teal,x,-.32,lip,2.95,.045,.08)
  }
  const n=Math.ceil((b-f)/4)
  for(let i=0;i<=n;i++){
   const z=f+.13+i*(b-f-.26)/n
   for(const j of sides){
    B(flat,frame,x+j*1.56,-2.18,z,.18,3.65,.24)
    B(glow,teal,x+j*1.45,-2.35,z,.046,1.2,.1)
    B(flat,frame,x+j*1.19,-.83,z,.2,1.14,.22,0,0,-j*.78)
    B(flat,skin,x+j*.81,-3.985,z,.09,.018,1.7)
   }
   B(flat,frame,x,-.43,z,3.28,.27,.26)
   B(glow,0xffefbf,x,-.58,z,1.48,.055,.18)
  }
 }
 slab(left,54,-55,55)
 const movers=[]
 for(const {x,z,top,dx,dz} of arena.lifts){
  for(const s of sides){
   const u=x+s*dz*1.59,v=z-s*dx*1.59
   block(flat,frame,u,top/2+.54,v,.23,top+1.08,.23)
   B(glow,amber,u,top/2+.54,v,.12,top+1.14,.25)
   B(flat,amber,u,.54,v,.39,1.08,.39)
   B(stripe,0xffffff,u,1.06,v,.41,.35,.41)
   for(let h=2;h<top+1;h+=1.5)B(flat,amber,u,h,v,.32,.17,.32)
  }
  if(!scene)continue
  const base=new Batch(),deck=new Batch()
  base.add(flat,0x212d3c,0,.5,0,2.94,1,2.94)
  for(const s of sides){
   base.add(flat,amber,1.44*s,.5,0,.13,1,3)
   for(const k of sides){
    base.add(flat,frame,.98*k,.5,s*1.49,.24,1,.095)
    base.add(flat,frame,s*1.49,.5,.98*k,.095,1,.24)
    for(const y of [.38,.52]){
     base.add(flat,amber,k*.34,y,s*1.507,.84,.052,.034,0,0,-k*.49)
     base.add(flat,amber,s*1.507,y,k*.34,.034,.052,.84,k*.49)
    }
   }
   for(let i=1;i<=8;i++){
    base.add(flat,0x657482,0,i/9,s*1.475,2.8,.012,.04)
    base.add(flat,0x657482,s*1.475,i/9,0,.04,.012,2.8)
   }
   deck.add(stripe,0xffffff,0,-.19,s*1.49,3,.35,.055)
   deck.add(stripe,0xffffff,s*1.49,-.19,0,.055,.35,3)
   deck.add(glow,amber,s*1.34,.025,0,.12,.035,2.86)
   deck.add(glow,amber,0,.025,s*1.34,2.86,.035,.12)
   for(let k of [-.28,.28]){
    const a=Math.atan2(dx,dz)
    deck.add(glow,0xffdc53,s*.38*dz+dx*k,.03,-s*.38*dx+dz*k,.92,.026,.16,0,a+s*.51)
   }
  }
  deck.add(flat,0x26394c,0,-.17,0,2.97,.37,2.97)
  const stem=base.finish(scene),car=deck.finish(scene)
  movers.push(time=>{
   const y=liftHeight(time,top)
   car.position.set(x,y,z);stem.position.set(x,0,z);stem.scale.y=Math.max(.001,y-.32)
  })
 }
 return time=>{for(const move of movers)move(time)}
}

// Both the low ends and the taller cabin have their own bullet collision.
export function vehicle({arena,m,scene,B,solid,shade,bar},s){
 const {id,fires}=arena
 const [cx,cz,paint]=[
  [-2.57,4.66,0xa45131],[-2.85,5.25,0xed5e23],[-4.62,4.34,0xbb6032],
  [3.52,4.04,0xffb829],[3.64,4.99,0x8c3727]
 ][id]
 const x=cx*s,z=cz*s,cart=id===2||id===4,snow=id===1,taxi=id===3
 const h=cart?2.04:snow?2.19:1.86
 solid(x,z,2.04,4.34,cart?.95:1.13)
 solid(x,z,1.92,2.42,h)
 if(!scene)return
 const {flat,glow,boards}=m,iron=0x31373c,rubber=0x181c25
 const part=(c,u,y,v,w,t,d,tilt=0,mat=flat)=>B(mat,c,x+u*s,y,z+v*s,w,t,d,tilt*s)
 shade(x,z,4.6,7.2)
 part(iron,0,.49,0,1.8,.28,4.22)
 if(cart){
  part(paint,0,.78,0,2,.28,4.34,0,boards)
  for(const j of sides){
   for(const k of sides){
    const u=x+j*1.01,v=z+k*1.46
    B(flat,iron,u,.51,v,1.04,.19,1.04,0,0,PI/2,cyl(12))
    B(flat,0xcf8a4b,u+j*.1,.51,v,.82,.04,.82,0,0,PI/2,cyl(12))
    B(flat,iron,u+j*.15,.51,v,.24,.12,.24,0,0,PI/2,cyl(8))
    part(iron,j*.93,1.38,k*1.09,.11,1.25,.11)
    part(id===4?0xda4034:0x219c98,j*.45,1.4,k*.56,.87,.97,1.09,0,boards)
    part(0xf0cb7e,j*.45,1.4,k*.56,.079,1,1.11)
   }
   for(let i=0;i<3;i++)part(0x682f1e,j*.96,1.04+i*.23,0,.09,.18,2.34,0,boards)
   B(flat,paint,x,.95,z+j*1.66,.81,.23,.81,0,0,0,cyl(12))
  }
  for(let j=-2;j<=2;j++)part(j%2?0xffd592:paint,j*.396,1.975,0,.39,.13,2.52)
  return
 }
 part(paint,0,.86,0,2.04,.54,4.34)
 part(iron,0,1.12,0,2.07,.07,4.25)
 part(0x223442,0,(h+1.1)/2,0,1.87,h-1.1,2.4)
 part(paint,0,h-.07,0,1.99,.14,2.54,.022)
 part(iron,0,1.145,1.63,1.6,.09,.84,.08)
 for(const k of sides){
  part(iron,0,.52,k*2.17,2.15,.23,.17)
  part(iron,0,.89,k*2.18,.98,.32,.06)
  for(let j=0;j<3;j++)part(0x757371,0,.78+.095*j,k*2.22,.87,.032,.04)
  part(paint,k*.936,1.46,0,.077,.74,.12)
  part(iron,k*1.08,1.24,.88,.22,.15,.27)
  if(snow)part(rubber,k*1.02,.46,0,.35,.84,3.96)
  for(const j of sides){
   part(j>0?0xe9c58a:0x991f13,k*.782,.92,j*2.19,.32,.18,.066)
   part(paint,k*.917,(h+1.1)/2,j*1.17,.114,h-1.08,.13,-.11*j)
   part(iron,k*1.031,.95,j*.56,.044,.075,.28)
   part(taxi?0x231f32:0xe2be89,k*1.026,.752,j*.55,.04,.1,1.07)
   const u=x+k*1.04,v=z+1.43*j
   for(const [r,d,col] of [[.96,.29,rubber],[.57,.32,iron],[.34,.34,0x8c8277],[.15,.36,rubber]])
    B(flat,col,u,.48,v,r,d,r,0,0,PI/2,cyl(12))
   if(snow)for(let i=0;i<6;i++)part(iron,k*1.04,.86,j*(.15+i*.31),.41,.07,.16)
   for(let i=0;i<3;i++)bar(0x88959b,x+k*.42,1.48,z+j*1.211,x+k*(.2+.29*i),i%2?1.19:1.71,z+j*1.211,.017)
  }
 }
 if(taxi||snow){
  part(iron,0,h+.046,0,1.1,.092,.37)
  part(snow?0xff7428:0x5bfffb,0,h+.14,0,.89,.14,.29,0,glow)
 }else{
  for(let i=0;i<5;i++)part(0x5a5751,0,1.24,1.34+i*.14,1.04,.04,.06)
  fires.push([x+.3*s,1.19,z+1.7*s,.48])
 }
}
