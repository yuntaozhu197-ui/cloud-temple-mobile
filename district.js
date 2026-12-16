import {PI,sin,cos,cyl,orb} from './art.js'

// Each central pattern is repeated at 180 degrees. The north and south
// approaches meet different faces of the same cover without a spawn advantage.
const courts=[
 null,
 [[3.5,4.9,3.8,1.2,1.16],[-2.8,6,2.6,1.8,2.6],[-5.8,2.4,1.2,3.6,1],[3.3,.7,1.5,2,2.25]],
 [[2.2,5.9,2.2,1.3,1.12],[-4.9,3.6,2.4,2.4,2.85],[6.6,1.6,1.35,3,1.22],[-2.55,.8,1,2.9,1]],
 [[-3,5.1,4,1,2.3],[-5.1,3.9,1,3.4,1.21],[3.5,3.6,2.4,2.4,1.19],[6,-.9,1.5,3,2.9],[1.86,.31,1.2,1.6,1.07]],
 [[3.6,5,1,4,2.1],[-3.9,5.15,3.6,1,1.05],[6.3,1.3,2.8,1.3,1.08],[-2.6,1.15,2.4,1.3,1.2]]
]
export function district({scene,arena,m,B,F,block,solid,tube,bar,shade,cargo,box,barrier}){
 const {id,theme:t}=arena,{wall,edge,accent,dx,dz}=t,{flat,glow}=m
 const signs=[-1,1],snow=id===1,market=id===2,city=id===3,garden=id===4
 if(!id){
  for(const s of signs){
   cargo(s*37,0,true,0x38757a);cargo(s*37,0,true,0xaf482d,2.85)
   for(const j of signs){
    cargo(41*s,18*j,true,0x31677a);cargo(34*s,30*j,false,0xb75229)
    cargo(20*s,35*j,false,0x397779)
    barrier(32*s,39*j,false,6);barrier(43*s,7*j,true,5)
    box(35*s,12*j,0,2.3);box(33*s,13*j)
    for(const k of signs)block(m.metal,edge,41*s,2.6,(30+k*6)*j,.57,5.2,.57)
    block(m.metal,0x667b84,41*s,5.2,30*j,10,.25,13)
    B(glow,0xffb84f,41*s,5,30*j,.18,.18,12)
   }
  }
  return
 }
 const trim=city?glow:flat
 function cover(x,z,w,d,h){
  block(flat,city?edge:wall,x,h/2,z,w,h,d)
  shade(x,z,w+2,d+2)
  B(flat,edge,x,.16,z,w+.05,.32,d+.05)
  B(trim,accent,x,h-.24,z,w+.04,.13,d+.04)
  B(flat,snow?0xffffff:edge,x,h-.05,z,w+.13,.13,d+.13)
  if(h>2)for(let a of signs)for(let b of signs)
   B(flat,edge,x+a*(w/2-.12),h/2,z+b*(d/2-.12),.26,h,.26)
  if(snow){
   for(let a of signs){
    for(let k=0;k<3;k++)B(flat,0x326e9c,x,h*.5,z+a*(d/2+.015),.07,Math.min(h*.45,1),.035,0,0,k*PI/3)
    for(let k of signs)B(flat,edge,x+k*w*.36,h*.47,z,.085,h*.94,d+.022)
   }
  }
  if(market||garden){
   for(let a of signs){
    const sz=Math.min(.54,h*.26,w*.23)
    const v=z+a*(d*.5+.02)
    B(flat,edge,x,h*.53,v,sz,sz,.04,0,0,PI/4)
    B(flat,market?accent:0xffbc52,x,h*.53,v+a*.024,sz*.72,sz*.72,.04,0,0,PI/4)
    if(garden&&h>1.8&&a>0)B(flat,edge,x,h+.045,z, w+.24,.11,d+.21)
   }
  }
  if(city)for(let a of signs)B(glow,0xff459e,x+w*.27*a,h*.51,z,.1,h*.53,d+.04)
 }
 function tree(x,z,h){
  block(flat,0x664033,x,h*.39,z,.61,h*.78,.61);shade(x,z,5,5)
  if(!scene)return
  if(snow){
   for(let i=0;i<3;i++){
    const w=h*(.64-i*.11),y=h*(.54+i*.19)
    B(flat,0x204856,x,y,z,w,h*.55,w,0,i,0,cyl(8,.025))
    B(flat,0xf1fcff,x,y+h*.065,z,w*.87,h*.48,w*.87,0,i,0,cyl(8,.025))
   }
  }else if(market){
   for(let i=0;i<10;i++){
    const a=i*PI/5
    B(flat,i%2?0x669442:0x44745c,x+sin(a)*1.5,h*.8,z+cos(a)*1.5,1,.22,3.7,i%2?.34:-.26,a,0,orb(6))
   }
  }else{
   for(let i=0;i<7;i++){
    const a=i*2.4,u=x+2*sin(a),v=z+2*cos(a),y=h*(.65+.13*(i%3))
    bar(0x573339,x,h*.44,z,u,y,v,.3)
    B(flat,[0xf994ae,0xffc1d1,0xffdeea][i%3],u,y,v,4,2.3,3.7,0,a,0,orb(7))
   }
  }
 }
 function gate(x,z,w){
  const h=market?5.7:4.6
  for(const s of signs){
   let u=x+s*w/2
   block(flat,garden?0xbb3224:edge,u,h*.5,z,.79,h,.88)
   B(trim,accent,u,1.3,z,.83,.41,.92)
   if(market)for(let i=0;i<6;i++){
    const a=(i+.5)*PI/12
    B(flat,i%2?0xb85132:0xffdf9e,x+s*cos(a)*w*.5,h-2.2+sin(a)*2.4,z,.73,1.14,1.14,0,0,s*a)
   }
   if(garden){
    tube(0xff7140,u-s*.85,h-.9,z,.62,1.04)
    tube(0xfbc166,u-s*.85,h-.87,z,.65,.67)
    B(flat,edge,u+s*.64,h+.5,z,2,.35,1.7,0,0,s*.25)
   }
  }
  block(flat,garden?0xb03123:wall,x,h,z,w+1,.6,1)
  B(trim,accent,x,h-.31,z,w+.9,.13,1.13)
  B(flat,edge,x,h+.32,z,w+2,.23,1.68)
 }
 for(const s of signs){
  block(flat,wall,48.5*s,2.85,0,1,5.7,98)
  block(flat,wall,0,2.85,48.5*s,96,5.7,1)
  for(let y of [.45,4.9,5.7]){
   B(y===4.9?trim:flat,y===4.9?accent:edge,s*48.5,y,0,1.18,.28,98)
   B(y===4.9?trim:flat,y===4.9?accent:edge,0,y,s*48.5,97,.28,1.18)
  }
  for(let [x,z,w,d,h] of courts[id])cover(x*s,z*s,w,d,h)
  cover(s*(3+dx*.36),s*(14+dz),2.7,1.7,2.32)
  cover(-s*(3.25+dx*.55),s*21,3.1,1.2,1.16)
  cover(s*(12+dx),s*2.45,2.3,3,1.18)
  cover(-s*(17+dx),s*3,3.1,1.8,2.58)
  gate(0,s*(garden?12:25),garden?9:12)
  if(garden)tree(s*3.6,s*6.5,6.7)
  if(market)tree(s*8.7,-s*3.9,7)
  if(snow)tree(s*10,-s*4.7,8.7)
  if(city){
   // An overhead transit line on the outside of the observation decks.
   block(flat,edge,26*s,8.1,0,4.3,1.3,96)
   for(let j of signs)B(glow,j>0?accent:0xff349e,26*s+j*2.17,8.2,0,.12,.23,96)
   for(let i=-2;i<3;i++){
    block(flat,wall,26*s,3.75,i*19,1.4,7.5,1.2)
    B(glow,accent,26*s,3.77,i*19,.15,7.43,1.25)
   }
  }
  for(const j of signs){
   const x=(10+dx)*s,z=(13.6+dz)*j
   for(let y of [4,8.22]){
    const lip=garden?1.24:.45
    B(flat,edge,x,y,z-j*7,10+lip,.38,lip)
    B(trim,accent,x,y-.24,z-j*7,10+lip,.11,lip)
    for(let k of signs){
     B(flat,edge,x+k*4.92,y,z,lip,.34,14.4)
     B(trim,accent,x+k*4.92,y-.22,z,lip,.075,14.4)
     if(garden)B(flat,edge,x+k*5.1,y+.18,z-j*7,1.62,.27,1.68,0,0,k*.24)
     if(snow)B(flat,0xf9ffff,x+k*4.92,y+.2,z,.55,.15,14)
    }
   }
   if(market){
    for(let i=-5;i<=5;i++)B(flat,i%2?0xc43933:0xffdb9f,x+i*.9,3.62,z-j*7.83,.91,.135,2.1,-j*.24)
   }
   if(city){
    for(let k of signs)B(glow,s*j>0?0xff4eb4:accent,x+k*4.54,5.9,z-j*7.1,.14,3.42,.095)
   }
   const lane=[0,31,29,36,27][id]
   gate(lane*s,25*j,8)
   cover(22*s,34*j,5,2.9,2.55)
   cover(39*s,37*j,8,2,1.35)
   cover(43*s,13*j,2,8,3.7)
   cover((lane-1.7)*s,15*j,3.8,1.6,1.21)
   cover((lane+2.4)*s,6*j,2,5,2.8)
   if(city){
    cover(31*s,30*j,2,9,3.2)
    cover(21*s,8*j,2,3,1.16)
   }else{
    tree(42*s,28*j,10);tree((lane+4)*s,17*j,8);tree(23*s,6*j,8)
    if(snow){
     cover(24*s,18*j,3.7,10,3.8)
     tree(28*s,4*j,6.5);tree(39*s,3*j,9)
     B(flat,0xf0faff,24*s,6.2,18*j,5.6,5.6,5.6,0,0,0,orb(12))
     tube(edge,24*s,4.12,18*j,3.5,.8)
    }else{
     // Shaded side galleries with openings into both cross streets.
     block(flat,edge,lane*s,5,15*j,10,.32,18)
     for(let k of signs)for(let v of [7,13,21])
      block(flat,garden?0xae3725:wall,(lane+k*4)*s,2.5,v*j,.5,5,.5)
     if(garden)cover(33*s,20*j,1,8,2.75)
     else for(let k=-4;k<=4;k++)B(flat,k%2?0xfc9e33:0xcf4524,(lane+k)*s,5.22,15*j,1,.14,18)
    }
   }
   for(let i=0;i<3;i++)B(trim,accent,s*(4+i*1.4),.02,j*32,1,.02,.23,0,-.47*s*j)
  }
 }
 if(!scene)return
 // Set a distinct inlaid pattern around the flag on each court.
 for(let i=0;i<24;i++){
  const a=i*PI/12,u=sin(a),v=cos(a)
  if(snow&&i%4===0){
   B(flat,0x7db3d2,u*2,.012,v*2,.19,.009,3.4,0,a)
   for(const j of signs)B(flat,0x7db3d2,u*2.65+j*v*.36,.012,v*2.65-j*u*.36,.16,.009,1.15,0,a+j*.8)
  }
  if(market){
   for(let r=2;r<=4;r++)B(flat,(i+r)%2?0x1b9fa3:0xffe8af,u*r,.012,v*r,r*.245,.01,.88,0,a)
  }
  if(city&&i%3===0){
   B(glow,i%2?0xff459e:accent,u*2.85,.013,v*2.85,.075,.009,4.4,0,a)
   B(glow,accent,u*5.14,.013,v*5.14,1.06,.009,.13,0,a)
  }
  if(garden&&i%2===0)B(flat,0xf0dbcd,u*2.2,.011,v*2.2,1.05,.009,2.7,0,a,0,orb(7))
 }
 for(let i=-12;i<=12;i++){
  B(flat,edge,4*i,.004,0,.027,.006,96)
  B(flat,edge,0,.004,4*i,96,.006,.027)
 }
 for(let i=0;i<40;i++){
  const a=i*PI/20,x=sin(a)*(71+i%3*9),z=cos(a)*(71+i%3*9),h=11+((i*7)%13)*(city?3:1)
  if(snow){
   F(flat,0x6e90ac,x,h*.66,z,38,h*1.45,36,0,a,0,cyl(7,0))
   F(flat,0xffffff,x,h*1.13,z,15,h*.61,15,0,a,0,cyl(7,0))
  }else{
   F(flat,i%2?edge:wall,x,h/2,z,11,h,12)
   if(city)for(let k=3;k<h;k+=3)F(glow,i%3?0x54b8ee:0xff4ab1,x,k,z,11.14,.18,12.14)
   if(market){
    F(flat,accent,x,h,z,10,10,10,0,0,0,orb())
    F(flat,0xffb841,x,h+5,z,.35,4,.35)
   }
   if(garden)for(let k=0;k<3;k++)F(flat,edge,x,h-7+4*k,z,21-k*2,4,21-k*2,0,PI/4,0,cyl(4,.55))
  }
 }
}
