import {PI,sin,cos,cyl,orb} from './art.js'

// Each central pattern is repeated at 180 degrees. The north and south
// approaches meet different faces of the same cover without a spawn advantage.
const courts=[
 null,
 [[3.5,4.9,3.8,1.2,1.16],[-5.8,2.4,1.2,3.6,1],[3.3,.7,1.5,2,2.25]],
 [[2.2,5.9,2.2,1.3,1.12],[6.6,1.6,1.35,3,1.22],[-2.55,.8,1,2.9,1]],
 [[-3,5.1,4,1,2.3],[-5.1,3.9,1,3.4,1.21],[6,-.9,1.5,3,2.9],[1.86,.31,1.2,1.6,1.07]],
 [[-3.9,5.15,3.6,1,1.05],[6.3,1.3,2.8,1.3,1.08],[-2.6,1.15,2.4,1.3,1.2]]
]
export function district({scene,arena,m,B,F,block,solid,tube,bar,shade,cargo,box,barrier}){
 const {id,theme:t}=arena,{wall,edge,accent}=t,{flat,glow}=m
 const signs=[-1,1],snow=id===1,market=id===2,city=id===3,garden=id===4
 if(!id){
  for(const s of signs){
   // Spreader crane across the courtyard. Low side containers are open-ended.
   const steel=0x304558,ochre=0xf19422
   for(const j of signs){
    const x=s*17,z=j*2.25
    block(m.metal,steel,x,1.1,z,1.7,2.2,1.7)
    block(flat,ochre,x,7.5,z,.83,11,.83)
    B(flat,steel,x,12.8,z,1.2,.82,1.2)
    B(glow,0xff8028,x,13.41,z,.45,.45,.45)
    for(let i=0;i<4;i++)B(flat,0xffdd6a,x,.4+i*.43,z,1.75,.2,1.75)
    for(let i=0;i<2;i++)bar(ochre,x,8.8+i*2.38,z,x,11.18+i*2.38,-z,.34)
   }
   for(const k of signs){
    const x=s*8.7+k*1.92,z=s*33.5
    block(m.metal,s>0?0x177f8c:0xc94a23,x,1.58,z,.24,3.16,7)
    B(flat,steel,x,1.55,z,.29,.17,7.1)
    for(const j of signs)B(flat,ochre,x,1.55,z+3.45*j,.34,3.1,.2)
   }
   block(m.metal,steel,s*8.7,3.21,s*33.5,4.1,.23,7)
   shade(8.7*s,33.5*s,6,9)
   box(s*10.95,s*35);box(s*11,s*33.45)
   const z=2.25*s
   for(let i=0;i<2;i++)block(flat,ochre,0,11+i*2.16,z,41,.42,.49)
   for(let i=-10;i<10;i++)bar(ochre,i*2,11+(i&1)*2.16,z,i*2+2,13.16-(i&1)*2.16,z,.24)
   for(const j of signs)bar(steel,2.73*s,8.5,j*1.22,2.73*s,11,j*1.22,.085)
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
  cargo(0,0,false,0xb54629,5.75)
  block(flat,0xfcb435,0,8.71,0,6.55,.28,3.07)
  return
 }
 const trim=city?glow:flat
 function cover(x,z,w,d,h){
  if(snow&&h>2){cliff(x,z,w,d,h);return}
  if(market&&h>2){
   // Terracotta cisterns on octagonal tiled plinths.
   deck(x,z,w,d,.58,.58,accent)
   for(let n=0;n<4;n++){
    const r=[.72,.97,1,.66][n]
    const v=(h-.58)/4
    B(flat,n===2?0xe27a38:0xb74828,x,.58+(n+.5)*v,z,w*r,v,d*r,0,0,0,cyl(10,[1.34,1,.66,.76][n]))
    solid(x,z,w*r*.86,d*r*.86,v,.58+n*v)
   }
   tube(0xffc85e,x,h,z,w*.59,.12)
   tube(0x4b2a23,x,h+.062,z,w*.46,.04)
   return
  }
  if(garden){
   deck(x,z,w,d,h,h,0x747878,m.wall)
   B(flat,edge,x,h-.1,z,w+.18,.21,d+.18)
   if(h>2){
    B(flat,0xffdfab,x,h*.55,z,w+.05,h*.54,d+.05)
    for(let j=-3;j<=3;j++)B(flat,0x973220,x,h*.55,z+j*d*.145,w+.12,h*.56,.086)
    B(flat,0xa33626,x,h*.56,z,w+.12,.07,d+.04)
   }
   return
  }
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
 // The stair records are also the server's navigation targets and radar marks.
 function deck(x,z,w,d,top,h,col,mat=flat){
  block(mat,col,x,top-h/2,z,w,h,d)
  if(h===top)shade(x,z,w+2,d+2)
 }
 function ascent(x,start,end,h,w,postX,postZ,ice=false){
  const count=Math.ceil(h/.2),step=(end-start)/count,dir=Math.sign(step)
  arena.stairs.push({x,start,end,width:w,lo:0,hi:h,postX,postZ,entry:start-dir*1.35,landing:end+dir*1.25})
  for(let i=0;i<count;i++){
   const z=start+(i+.5)*step,y=h*(i+1)/count
   deck(x,z,w,Math.abs(step)+.002,y,y,ice?0xb8e6f9:city?0x373758:market?0xdd9961:0x98513e)
   arena.walls.at(-1).step=true
   for(const k of signs)B(city?glow:flat,0xffb62c,x+k*(w/2-.17),y+.012,z,.23,.02,Math.abs(step))
   B(flat,ice?0xffffff:wall,x,y+.009,z-step*.4,w-.6,.015,.065)
  }
 }
 function cliff(x,z,w,d,h){
  const n=4
  for(let j=0;j<n;j++){
   const f=1-j*.089,y=(j+1)*h/n
   deck(x,z,w*f,d*f,y,h/n,[0x3e799e,0x549ec9,0x83c9eb,0xb3e6fa][j])
   B(flat,j===3?0xf8ffff:0xd4f4ff,x,y,z,w*f+.12,.12,d*f+.12)
  }
  for(let k of signs)for(let i=0;i<4;i++)
   B(flat,0xdefaff,x+w*(i-1.5)*.18,h-.28-i%2*.19,z+k*d*.369,.23,.76+i%2*.38,.23,PI,0,0,cyl(5,.05))
 }
 function radar(x,z,y){
  deck(x,z,4.2,4.2,y+3,3,edge)
  B(flat,accent,x,y+2.5,z,4.3,.42,4.3)
  B(flat,0xf2fcff,x,y+5.45,z,6.4,6.4,6.4,0,0,0,orb(12))
  for(let i=-2;i<3;i++){
   const w=Math.sqrt(10.24-i*i)*2
   B(flat,0xbae0ed,x,y+5.45+i,z,w,.065,w,0,0,0,cyl(12))
   solid(x,z,w*.86,w*.86,1.02,y+4.95+i)
  }
  tube(accent,x,y+9,z,.14,1.7)
  B(glow,0xff5220,x,y+9.94,z,.39,.39,.39,0,0,0,orb())
 }
 function glacier(s){
  // The two snowfields rise to opposite shoulders of a winding ravine.
  const h=5.2,x=15*s
  deck(x,14*s,14,14,h,h,0x7fbad9)
  deck(x,14*s,14.15,14.15,h,.52,0xffffff)
  for(let k=1;k<5;k++)B(flat,0xb2def4,x,k,14*s,14.04,.12,14.04)
  ascent(x,34*s,21*s,h,5,11*s,8.5*s,true)
  radar(19*s,16*s,h)
  deck(13*s,7.46*s,6,.9,h+.8,.8,0xe9fcff)
  cliff(24*s,13*s,5,12,7)
  cliff(-11*s,21*s,9,8,6.2)
  cliff(-17*s,16*s,6,12,3.3)
  cliff(6*s,26*s,4,5,2.5)
  cliff(-5*s,10*s,3,4,2.5)
  cliff(4*s,16*s,3,6,1.18)
  cliff(33*s,22*s,6,11,8)
  cliff(-36*s,6*s,7,10,5)
  cliff(41*s,32*s,8,15,6)
  cliff(43*s,0,7,15,9)
  cliff(24*s,39*s,11,5,3.8)
  cliff(-29*s,30*s,8,5,4)
  for(const [u,v,H] of [[-9,12,7],[7,7,8],[24,4,11],[-14,27,10],[30,27,9],[33,9,8],[-38,25,12],[21,35,6],[9,29,7],[-27,6,9]])tree(s*u,s*v,H)
  // Ice arches over the flank.
  for(const u of [28,37])cliff(s*u,-s*15,4,5,6)
  deck(s*32.5,-s*15,10,4,7,1.6,0x83d2f2)
  deck(s*32.5,-s*15,10,4,7.3,.3,0xffffff)
  for(let i=0;i<8;i++)B(flat,0xbceeff,s*(30+i*.7),5.1,-15*s,.43,1+i%3*.43,.43,PI,0,0,cyl(6,0))
  // A covered ice shelf with transverse exits and a stepped crest.
  const icicle=(x,z,y,h,w)=>{
   const lean=.08*sin(x+z)
   B(flat,0x1778af,x,y+h*.33,z,w,h*.72,w,0,.45,lean,cyl(5,.74))
   B(flat,0x78e6ff,x-lean*h*.26,y+h*.835,z,w*.74,h*.33,w*.74,0,.45,lean,cyl(5,.03))
   for(let k of signs){
    const u=x+k*w*.38
    B(flat,k>0?0x37b7ea:0xbaf9ff,u,y+h*.27,z+.22*w,.54*w,h*.61,.51*w,0,.17,-k*.31,cyl(5,.65))
    B(flat,0xa1f5ff,u+k*h*.136,y+h*.639,z+.22*w,.35*w,h*.21,.335*w,0,.17,-k*.31,cyl(5,.01))
   }
   solid(x,z,w*.78,w*.78,h*.84,y)
  }
  for(let j=0;j<3;j++){
   const z=(j*6-5)*s
   cliff(s*(25+j%2),z,3,3.7,4.65)
   cliff(s*(17+j%2),z,3,3.7,4.65)
   if(j!==2){
    deck(s*21.5,z,11.7,6.04,5.2,1.12,0x468db7)
    deck(s*21.5,z,11.9,6.05,5.42,.22,0xf1ffff)
    for(let i=0;i<7;i++)B(flat,0x9ce8ff,s*(18.5+i),3.97,z-2.93*s,.42,.65+i%3*.38,.42,PI,0,0,cyl(5,0))
    icicle(s*24,z,5.42,7-j*3,2.75)
    icicle(s*22,z+s,5.42,4-j,1.72)
   }
  }
  for(let i=0;i<3;i++){
   const u=s*(8+i*2),v=s*(-9+i*.72)
   icicle(u,v,0,4+i*1.4,2.46)
  }
  for(let i=0;i<9;i++){
   const v=(32-i*.78)*s,u=-s*5
   deck(u,v,3.46,.79,(i+1)*.2,(i+1)*.2,0xb2e9ff)
   arena.walls.at(-1).step=true
  }
  deck(-s*5,s*21.99,3.5,6,1.8,1.8,0xcaefff)
  // Mark the edge of the frozen lake with fracture lines.
  for(let i=0;i<7;i++){
   const a=i*.45,r=10+i%3
   bar(0xa4d6ed,s*cos(a)*r,.018,s*sin(a)*r,s*cos(a+.25)*(r+3),.018,s*sin(a+.25)*(r+3),.035)
  }
 }
 function dome(x,z,r,y){
  tube(0xffc065,x,y+.2,z,r*2+.21,.48)
  B(flat,0x0c9f9f,x,y+.42,z,r*2,r*1.96,r*2,0,0,0,orb(16))
  tube(0xefa046,x,y+r+.77,z,.13,1.75)
  B(flat,0xffc45d,x,y+r+1.5,z,.53,.53,.53,0,0,0,orb())
 }
 function stall(x,z,c){
  deck(x,z,4.8,2.25,1.1,1.1,0xa7572b,m.boards)
  for(let k of signs)block(flat,0x77391d,x+k*2.3,1.7,z,.18,3.4,.18)
  for(let i=-4;i<=4;i++){
   const color=i%2?c:0xffedb0
   B(flat,color,x+i*.64,3.28,z,.644,.13,3.85,.13)
   for(let k of signs)B(flat,color,x+i*.64,3.1-k*.24,z+k*1.9,.645,.42,.1)
   for(let j=0;j<3;j++)B(flat,[0xcd3326,0xfc922a,0x91ad32][j],x+i*.48,1.22,z+(j-1)*.55,.36,.33,.37,0,i,0,orb(6))
  }
  solid(x,z,5.7,3.7,.2,3.16)
 }
 function bazaar(s){
  // A roof street crosses the main approach. Three open arches lead under it.
  const y=4.6
  deck(0,13*s,31,6,y,.64,0xd87a43)
  for(let i of [-1,0,1]){
   const u=8*i
   for(let k of signs){
    if(k===1||i===-1){
     deck(u+k*4,13*s,1.25,6,4,4,wall)
     for(let h of [.42,2.7])B(flat,edge,u+k*4,h,13*s,1.41,.29,6.14)
    }
    for(let j=0;j<7;j++){
     const a=(j+.5)*PI/14
     B(flat,j%2?0xffde98:0xad4930,u+k*cos(a)*3.56,2.18+sin(a)*1.9,10*s,.83,.94,.52,0,0,k*a)
    }
   }
   for(let k of signs)deck(u+k*2.5,10.35*s,2.4,.66,y+.83,.83,wall)
   B(flat,accent,u,4.36,9.9*s,7.9,.19,.17)
   tube(0xe4a234,u,3.63,10*s,.18,1.07)
   B(glow,0xffbe4c,u,3.08,10*s,.46,.69,.46,0,0,0,cyl(6,.7))
  }
  ascent(-10*s,24*s,16*s,y,3.5,-8*s,11.5*s)
  for(const k of signs){
   const x=k*16*s
   deck(x,13*s,6,8,8.3,8.3,k>0?0xe48a48:0xfac782)
   for(let i=0;i<4;i++)B(flat,0xffce88,x+(i-1.5)*1.62,8.62,9.3*s,.96,.8,.8)
   for(let i=-1;i<2;i++)B(flat,0x63322e,x+i*1.36,5.86,8.975*s,.55,1.41,.09)
   dome(x,13*s,2.9,8.38)
   tree(k*20.5*s,9*s,9)
   stall(k*(k>0?8:9.35)*s,5.8*s,k>0?0xef5337:accent)
   if(k>0)stall(k*24*s,23*s,0xbb2648)
   stall(k*34*s,4*s,accent)
   deck(k*35*s,18*s,9,15,6,6,0xe39158)
   dome(k*35*s,18*s,4,6)
   for(let j=0;j<3;j++)deck(k*(29+j*5)*s,37*s,4.85,6,4+j*1.6,4+j*1.6,wall)
  }
  // A cut-through between staggered fabric shops and stepped tiled balconies.
  for(let j=0;j<3;j++){
   const x=(j%2?21:29)*s,z=(5+6*j)*s,h=j%2?3.8:5.2
   deck(x,z,4,4,h,h,j%2?0xc2623a:0xf2af68)
   B(flat,0xffda93,x,h,z,4.23,.32,4.23)
   for(let k=-1;k<=1;k++){
    B(flat,0x772e2c,x,2.3,z+1.2*k,4.04,1.22,.67)
    B(flat,0xffd27d,x,1.62,z+1.2*k,4.15,.14,.93)
    for(let side of signs)B(flat,0x522922,x+.8*k,2.83,z+side*2.035,.47,.89,.086)
   }
   for(const side of signs){
    const front=z+side*2.09
    B(flat,0x803f2e,x,1.12,front,1.34,2.22,.17)
    B(flat,0x0a8584,x,1.09,front+side*.1,1.09,2.12,.08)
    for(let n=-3;n<=3;n++)B(flat,0xffce75,x+.52*n,3.61,front,.54,.17,.79,.24*side)
    for(let k of signs)B(flat,0xffc67e,x+1.76*k,h*.5,front,.23,h,.13)
   }
   for(const k of signs)bar(0x79341f,x+k*1.83,h,z-1.9,x+k*1.83,h+1.1,z-1.9,.12)
  }
  for(let i=0;i<2;i++){
   const z=(6+i*9)*s
   for(let j=-6;j<=6;j++){
    const x=(25+j*.78)*s,dy=.032*j*j
    const col=(j+i)%3?(i?0xf0414d:0x009e9f):0xffce6d
    B(flat,col,x,4.56+dy,z,.85,.11,6.52,.085,0,s*j*.082)
    for(let k of signs)B(flat,col,x,4.36+dy-k*.274,z+k*3.26,.823,.44,.1,0,0,s*j*.082)
   }
   bar(0x953a2a,s*20,5.7,z,s*30,5.7,z,.078)
   for(let j=-2;j<3;j++){
    const x=(25+1.4*j)*s,y=3.25+j*j*.15
    tube(0x792924,x,y+.57,z,.055,1.23)
    B(glow,0xffb642,x,y,z,.56,.8,.56,0,.28,0,cyl(6,.62))
   }
  }
  for(let j=0;j<8;j++){
   const x=-(18+j*.69)*s
   deck(x,24*s,.7,3,(j+1)*.19,(j+1)*.19,0xf1a158)
   arena.walls.at(-1).step=true
  }
  deck(-s*25,24*s,3.86,5,1.52,1.52,0xbc6039)
  B(flat,0x0c999e,-s*25,1.52,24*s,3.86,.04,5)
  stall(s*4,26*s,0xc83632)
  gate(-s*15,30*s,8)
  gate(27*s,0,7)
  deck(s*11,22*s,6,7,4,4,0xca6832)
  dome(s*11,22*s,2.6,4)
  for(let i=-2;i<=2;i++){
   const v=(19+i*1.26)*s
   bar(0x633528,-7,7.45,v,7,7.45,v,.042)
   for(let j=-5;j<=5;j++)B(flat,[accent,0xdf5137,0xffae32][(j+5)%3],j*1.17,7.15,v,.59,.62,.048,0,0,.23)
  }
 }
 function spire(x,z,w,d,h){
  deck(x,z,w,d,h,h,0x252540)
  for(let i=2;i<h;i+=2){
   B(flat,0x474e78,x,i,z,w+.2,.34,d+.2)
   for(let k of signs){
    B(glow,i%6?0x329ed2:0xff48ad,x+k*w*.38,i+.57,z,w*.16,.29,d+.03)
    B(glow,accent,x,i+.49,z+k*d*.34,w+.04,.09,d*.23)
   }
  }
  B(glow,0xff4397,x,h,z,w+.24,.21,d+.24)
 }
 function skywalk(s){
  // Two elevated rails and connecting station bridges form a walkable loop.
  const y=6.2,x=13*s
  deck(x,0,5,34,y,.71,edge)
  deck(0,s*14.5,21,5,y,.71,edge)
  ascent(x,29*s,17*s,y,4,x,4*s)
  for(const k of signs){
   B(glow,accent,x+k*2.51,y-.36,0,.08,.14,34)
   B(glow,0xff48b8,0,y-.36,14.5*s+k*2.51,21,.14,.08)
   for(let i=-2;i<=2;i++){
    deck(x+k*2.28,i*6, .36,3.1,y+.82,.82,0x455477)
    B(glow,accent,x+k*2.28,y+.81,i*6,.39,.076,3.14)
    deck(i*4,14.5*s+k*2.28,2.5,.36,y+.76,.76,0x43405b)
   }
  }
  for(let i of [-1,1]){
   deck(x,10*i,2.15,2.3,y-.7,y-.7,0x333255)
   B(glow,accent,x,2.46,i*10,.27,4.9,2.32)
   deck(7*i,s*14.5,1.32,2.2,5.5,5.5,edge)
  }
  for(let i=-4;i<=4;i++)B(glow,0x84eaff,x,5.46,i*3.8,3,.05,.23)
  // Train cabins, recessed windows and central doors at street level.
  for(let i of [-1,1]){
   const u=s*23,v=i*8
   deck(u,v,3.8,13,3.75,3.75,0x5c6597)
   B(flat,edge,u,3.79,v,3.85,.27,13.18)
   for(const t of signs){
    B(glow,0x59dcee,u,1.26,v,3.84,.15,13.06)
    B(glow,0xff598b,u+t*1.59,1,v,.28,.28,13.1)
    for(let j=1;j<=3;j++)B(flat,0x141e3b,u,2.38,v+t*j*1.72,3.87,1.3,1.52)
    B(flat,edge,u,1.72,v+t*.49,3.86,3.28,.94)
    B(glow,0x85dfff,u,2.49,v+t*.5,3.9,.76,.53)
   }
  }
  for(let i of [-1,1]){
   spire(s*34,22*i,10,17,22+6*s*i)
   spire(s*24,36*i,8,9,12)
   deck(s*6.3,22*i,3.2,6.5,2.6,2.6,edge)
   B(glow,0xff53b7,s*6.3,2.2,22*i,3.24,.29,6.57)
   cover(s*17,32*i,4.6,1.7,1.2)
  }
  spire(s*40,0,8,9,34)
  for(let k of signs){
   B(glow,accent,x+k*6,.016,0,.083,.015,84)
   B(glow,0xc13792,x+k*6+.23,.016,0,.049,.015,84)
  }
  for(let i=0;i<6;i++)B(flat,0x97a9dc,(i-2.5)*1.38,.017,28*s,.79,.02,4)
  // Two new station galleries feed into the elevated loop via gaps in its guardrails.
  const u=s*23
  deck(u,0,5.4,28,y,.52,0x494075)
  deck(u,14.25*s,3,.5,y,.52,0x494075)
  for(const k of signs){
   const v=k*9
   deck(s*17.9,v,5.36,2.58,y,.49,edge)
   for(const j of signs)B(glow,0xfe3e9c,s*17.9,y-.09,v+j*1.29,5.35,.14,.08)
   for(let i=1;i<5;i++){
    const z=k*i*3
    B(glow,accent,u,y+.017,z,1.2,.03,.12)
    deck(25.5*s,z,.36,2.79,y+.89,.89,edge)
    B(glow,0xff4acc,25.5*s,y+.89,z,.38,.09,2.8)
   }
   deck(u,k*10,1.9,1.56,y-.5,1.8,edge)
   for(const j of signs)bar(0x564f90,u+j*1.6,4,k*2,u+j*1.6,5.8,k*5,.28)
   B(glow,accent,u,y-.37,k*7,5.46,.12,13.97)
  }
  // Suspended faceted power cell, with asymmetric luminous fins.
  B(flat,0x261747,0,11+s*1.42,0,4.75,2.8,4.75,s<0?PI:0,.4,0,cyl(6,.08))
  B(glow,accent,0,11,0,4.83,.26,4.83,0,.4,0,cyl(6))
  for(let j=0;j<3;j++){
   const a=j*PI/3+.4,dx=sin(a)*s,dz=cos(a)*s
   bar(0x4d4689,dx*4,8,dz*4,dx*2,14,dz*2,.53)
   for(const k of signs)B(glow,k>0?0xff45b8:accent,dx*3+k*.2,11,dz*3,.18,6.45,.18,-s*.32,a)
  }
  // Holographic rings above the plaza, leaving its floor open.
  for(let i=0;i<16;i++){
   const a=i*PI/8
   B(glow,s>0?accent:0xf745a9,4.75*sin(a),9+s*.55,4.75*cos(a),1.7,.13,.17,0,a)
  }
 }
 function eaves(x,y,z,w,d){
  for(let i=0;i<4;i++){
   const ww=w-i*w*.164,dd=d-i*d*.164
   B(flat,i===0?0x184047:0x236160,x,y+.39*i,z,ww,.44,dd)
   for(const k of signs){
    B(flat,0xe6ae55,x,y+.39*i-.145,z+k*dd*.5,ww,.07,.09)
    for(const j of signs)B(flat,edge,x+j*ww*.46,y+.39*i+.17,z+k*dd*.46,ww*.19,.27,dd*.16,-k*.28,0,j*.32)
   }
  }
  tube(0xffbe59,x,y+2,z,.24,1.1)
 }
 function pagoda(s){
  const x=16*s,z=7*s,y=4.2
  deck(x,z,10,10,y,.55,0x6b3024,m.boards)
  ascent(x,20*s,12*s,y,3.4,13*s,4*s)
  for(let k of signs)for(let j of signs){
   const u=x+k*4.16,v=z+j*4.16
   deck(u,v,.6,.6,8.5,8.5,0xc03622)
   for(let h of [.35,3.27,5.13,8])B(flat,0xe9a43b,u,h,v,.67,.23,.67)
   tube(0xdd3a19,u-k,7.4,v,.79,1.34)
   tube(0xffb348,u-k,7.4,v,.84,.86)
  }
  for(const k of signs){
   deck(x+k*4.62,z,.42,8.5,5,.8,0xa63121)
   deck(x+k*3,z-s*4.61,3.4,.42,5,.8,0xa63121)
   B(flat,0xe4ac51,x+k*4.62,5,z,.5,.09,8.54)
  }
  deck(x,z,12,12,8.88,.46,edge)
  eaves(x,8.96,z,13,13)
  deck(x,z,5.2,5.2,12.1,2.04,0x93271f)
  for(let k of signs)for(let i=-2;i<=2;i++)B(glow,0xffc772,x+i*.94,11.26,z+k*2.62,.61,1,.12)
  eaves(x,12.23,z,8,8)
  // Shallow ponds flank a raised wooden crossing. Stepped ends allow either approach.
  for(let k of signs){
   const pond=k===s?5:9
   B(flat,0x428e95,k*(2.5+pond/2),.015,21*s,pond,.015,12)
   for(let j=0;j<20;j++){
    const a=j*2.4
    B(flat,j%3?0x7bb189:0x96c5bc,k*(2.5+pond/2)+sin(a)*(pond/2-.7),.032,21*s+cos(a)*5,.42+j%3*.16,.012,.46,0,a,0,cyl(7))
   }
  }
  for(let j=-7;j<=7;j++){
   const h=(8-Math.abs(j))*.18,v=(21+j*.94)*s
   deck(0,v,5,.94,h,h,0xbc6542,m.boards);arena.walls.at(-1).step=true
   for(let k of signs){
    deck(k*2.4,v,.16,.945,h+.84,.13,0xb52e22)
    if(j%2===0){
     deck(k*2.4,v,.21,.21,h+1,1,0xb52e22)
     tube(0xffbc52,k*2.4,h+1.06,v,.25,.23)
    }
   }
  }
  gate(0,12*s,8.3)
  for(let k of signs){
   for(let j=0;j<3;j++){
    const u=k*(10+j*5.6),v=s*(29+(j%2)*3)
    deck(u,v,5.5,1,2.49,2.49,wall)
    B(flat,edge,u,2.53,v,5.76,.26,1.42)
    tree(u, v+s*2,7+j)
   }
   deck(k*31,21*s,2,16,2.7,2.7,wall)
   B(flat,edge,k*31,2.8,21*s,2.46,.34,16.5)
   tree(k*35,s*11,10);tree(k*41,s*28,8)
   for(let j=0;j<10;j++){
    const u=k*(37+sin(j*1.4)*2),v=s*(16+j*.8),h=6+j%4
    tube(0x42764c,u,h/2,v,.21,h)
    for(let i=3;i<h;i+=1.5)B(flat,0x679454,u+.47,i,v,2.1,.34,.68,0,j,.4,orb(6))
   }
  }
  tree(s*5.9,s*7.8,6.7);tree(-s*11,14*s,8)
  // Koi shallows and a raised dogleg path cut through the bamboo.
  B(flat,0x388b8a,23*s,.019,0,13,.021,27)
  for(let j=-4;j<=4;j++){
   const x=(23-sin(j*.66)*1.9)*s,z=j*1.55*s
   const h=(5-Math.abs(j))*.19
   deck(x,z,4.85,1.57,h,h,0xbf744b,m.boards)
   arena.walls.at(-1).step=true
   for(const k of signs){
    const u=x+k*2.26
    deck(u,z,.21,.22,h+.71,.71,0x97352c)
    tube(0xffce78,u,h+.75,z,.27,.17)
    B(flat,0xffcc80,u,h+.57,z,.29,.08,.29)
   }
  }
  for(let i=0;i<4;i++){
   const u=s*(26.6+i%2*1.4),v=(i*5-8)*s,h=1.4+i%3
   deck(u,v,2.42,2.94,h,h,0x657274,m.wall)
   B(flat,0x859852,u,h,v,2.49,.18,3.05)
   for(let j=-2;j<=2;j++){
    const a=u+j*.37,b=v+sin(j*4),H=4.8+cos(i+j)*1.33
    tube(0x508345,a,h+H/2,b,.13,H)
    for(let n=1;n<4;n++){
     tube(0xb2c568,a,h+n,b,.17,.091)
     B(flat,0x78a851,a+.37,h+n+.28,b,1.58,.17,.53,0,n*2,.48,orb(6))
    }
   }
  }
  for(let i=0;i<30;i++){
   const u=s*(22+sin(i*1.6)*5),v=s*cos(i*4.5)*12
   B(flat,0x84af75,u,.045,v,.71,.016,.62,0,i,0,cyl(8))
   if(i%3===0)B(flat,0xffa1b9,u,.117,v,.32,.23,.31,0,0,0,orb(6))
  }
  gate(-s*23,10*s,6.4)
  deck(-s*17,18*s,5,1,1.14,1.14,0x887d6f)
  for(let i=0;i<5;i++){
   const u=-s*(13+i*2),v=s*(7+i%2*2)
   deck(u,v,1.6,1.76,1.1+i%3*.52,1.1+i%3*.52,0x777b78,m.wall)
  }
 }
 for(const s of signs){
  const rim=city?edge:snow?0x9bcde4:wall,h=garden?3.4:city?2.8:6
  deck(48.5*s,0,1,98,h,h,rim)
  deck(0,48.5*s,96,1,h,h,rim)
  B(trim,snow?0xffffff:city?accent:edge,s*48.5,h,0,1.42,.3,98)
  B(trim,snow?0xffffff:city?accent:edge,0,h,s*48.5,97,.3,1.42)
  for(let [x,z,w,d,h] of courts[id])cover(x*s,z*s,w,d,h)
  if(snow)glacier(s)
  else if(market)bazaar(s)
  else if(city)skywalk(s)
  else pagoda(s)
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
 if(!snow)for(let i=-12;i<=12;i++){
  for(const flip of [true,false]){
   let start=-48
   const line=end=>{
    const p=(start+end)/2,d=end-start
    B(flat,edge,flip?4*i:p,.004,flip?p:4*i,flip?.027:d,.006,flip?d:.027)
   }
   for(const r of arena.ramps.map(o=>[flip?o.x:o.start+4*o.dir,flip?o.start+4*o.dir:o.x]).sort((a,b)=>a[1]-b[1])){
    if(Math.abs(4*i-r[0])>(flip?1.67:4.02))continue
    line(r[1]-(flip?4:1.65));start=r[1]+(flip?4:1.65)
   }
   line(48)
  }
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
