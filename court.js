import * as T from 'three'
import {PI,cos,sin,cyl,orb} from './art.js'
// The courtyard has its own compact boundaries and no capture volume.
export function moonCourt({scene,m,B,F,block,bar,tube,shade}){
 const {flat,glow,boards}=m,ink=0x191531,gold=0xe5a251,rose=0xcc3150,ivory=0xffde8c
 const signs=[-1,1]
 function roof(x,y,z,w,d,far=false){
  const add=far?F:B
  for(let i=0;i<4;i++){
   const u=w-i*w*.13,v=d-i*d*.14
   add(flat,ink,x,y+i*.34,z,u,.4,v)
   add(flat,i?0x444066:gold,x,y+i*.34-.2,z,u+.04,.08,v+.04)
   if(!i)for(const k of signs)for(const j of signs)
    add(flat,ink,x+k*u*.477,y+.22,z+j*v*.46,u*.15,.34,v*.14,0,0,k*.45)
  }
  add(flat,gold,x,y+1.34,z,w*.7,.17,.26)
 }
 function lamp(x,y,z,col){
  tube(ink,x,y+.66,z,.055,.73)
  B(glow,col,x,y,z,.57,.83,.57,0,0,0,orb(10))
  for(const s of signs)tube(gold,x,y+s*.374,z,.405,.085)
  tube(rose,x,y-.63,z,.082,.44)
  tube(ivory,x,y,z,.58,.032)
 }
 B(flat,0x24283e,0,-.18,0,34,.36,38)
 for(let i=-8;i<=8;i++)for(let j=-9;j<=9;j++){
  B(flat,[(0x444561),0x484965,0x414560][Math.abs(3*i+j*7+i*j)%3],i*2,-.045,j*2,1.97,.106,1.97)
 }
 for(const s of signs){
  const hue=s>0?0x36ceff:0xff4166
  block(flat,ink,0,1.74,s*18.5,34,3.48,1)
  block(flat,ink,16.5*s,1.74,0,1,3.48,36)
  for(let j=-4;j<=4;j++){
   const x=j*3.9
   B(flat,0x65304c,x,1.81,s*18,3.75,2.8,.15)
   B(flat,0x65304c,s*16,1.81,x, .15,2.8,3.75)
   for(let i=-2;i<=2;i++){
    B(glow,ivory,x+i*.51,2.06,s*17.9,.36,1.23,.095)
    B(glow,ivory,s*15.9,2.06,x+i*.51,.095,1.23,.36)
   }
   for(const y of [1.74,2.29]){
    B(flat,ink,x,y,s*17.8,3,.07,.14)
    B(flat,ink,s*15.8,y,x,.14,.07,3)
   }
   B(flat,rose,x+1.94,1.9,s*17.96,.22,3.8,.41)
   B(flat,rose,s*15.96,1.9,x+1.94,.41,3.8,.22)
  }
  roof(0,3.65,s*19,35,5)
  B(flat,ink,s*17,3.66,0,5,.43,38)
  B(flat,gold,s*14.55,3.59,0,.15,.17,38)
  for(let j=-4;j<=4;j++)lamp(s*14.8,2.96,j*3.95,j%2?hue:0xff7946)
  // Spawn gates, with openings on the centreline and behind the two side screens.
  for(const k of signs){
   const x=k*4.4,z=s*11.45
   block(flat,rose,x,2.65,z,.73,5.3,.73)
   block(flat,ink,x,.48,z,1.12,.96,1.12)
   for(const y of [.99,3.8,4.6,5.19])tube(gold,x,y,z,1.14,.14)
   lamp(x-k*.91,3.54,z,hue)
   B(flat,ink,x+k*.68,4.9,z,2.85,.39,1.12,0,0,k*.21)
   block(boards,0x943146,k*9.27,1.21,s*8.4,5.75,2.42,.58)
   B(flat,ink,k*9.27,2.5,s*8.4,6.31,.24,.95)
   B(glow,hue,k*9.27,2.36,s*8.4,5.78,.055,.62)
   for(let j=-2;j<=2;j++)B(flat,gold,k*9.27+j,1.27,s*8.4,.066,2.11,.64)
   const u=k*6.38,v=s*3.63
   block(flat,ink,u,.32,v,1.82,.64,1.82)
   block(flat,0x71324d,u,2,v,1.3,3.3,1.3)
   B(flat,gold,u,3.66,v,1.58,.22,1.58)
   roof(u,3.97,v,2.68,2.68)
   for(let side of signs)B(glow,0xffad54,u+side*.51,2,v,.08,2.43,1.32)
   shade(u,v,4.4,4.4)
   for(let j=0;j<3;j++){
    const a=k*(13+j*.67),b=s*(12.6+j%2*1.47)
    block(flat,0x463358,a,1.5,b,.6,3,.6)
    for(let n=0;n<5;n++)B(flat,[0xff7597,0xca4791,0xffb091][(n+j)%3],a+sin(n*2),3.51+.62*cos(n*2),b+cos(n*2),2.7,1.73,2.5,0,n,0,orb(7))
   }
  }
  B(flat,ink,0,4.86,s*11.45,10.4,.39,1.07)
  B(glow,hue,0,4.66,s*11.45,10.35,.085,1.1)
  B(flat,rose,0,4.23,s*11.45,11.5,.24,.42)
  B(flat,gold,0,4.44,s*11.45,.82,1.27,.55)
  for(let j=0;j<3;j++)B(glow,hue,0,.017,s*(10+j*.4),7-j,.012,.066)
  block(flat,ink,10.8*s,.89,0,1.25,1.78,4.54)
  B(flat,gold,10.8*s,1.82,0,1.37,.085,4.64)
  for(let i=-2;i<=2;i++)lamp(10.8*s,2.26,i*.89,0xff564e)
 }
 if(!scene)return
 // Inlaid compass rose.
 for(let i=0;i<96;i++){
  const a=i*PI/48
  for(const r of [1.15,4.72,5.06,5.4]){
   B(r===5.4?glow:flat,r===5.4?0xf8b758:gold,r*sin(a),.019,r*cos(a),r*.067,.012,.044,0,a)
  }
  B(flat,ivory,4.91*sin(a),.02,4.91*cos(a),.045,.01,i%4?.09:.25,0,a)
  if(i%6===0){
   const len=i%12?2:3.25
   for(let j of signs)bar(gold,1.14*sin(a+j*.16),.022,1.14*cos(a+j*.16),len*sin(a),.022,len*cos(a),.047)
  }
 }
 for(let i=0;i<32;i++){
  const a=i*PI/16,x=sin(a)*(36+i%3*6),z=cos(a)*(36+i%3*6)
  const n=1+(i*7%4)
  for(let j=0;j<n;j++){
   const y=j*3.68,w=8-j*.98
   F(flat,0x241935,x,y+1.77,z,w,3.55,w)
   for(const s of signs)for(let k=-2;k<=2;k++){
    F(glow,0xffac67,x+k*w*.17,y+2,z+s*w*.5,.45,1.13,.04)
    F(glow,0xffac67,x+s*w*.5,y+2,z+k*w*.17,.04,1.13,.45)
   }
   roof(x,y+3.42,z,w+3,w+3,true)
  }
 }
 const moon=new T.Mesh(new T.CircleGeometry(11,80),new T.MeshBasicMaterial({color:0xffde94,fog:false}))
 moon.position.set(-13,24,-63);scene.add(moon)
 const disc=new T.Mesh(new T.CircleGeometry(10.4,80),new T.MeshBasicMaterial({color:0x37244e,fog:false}))
 disc.position.set(-12.2,24.8,-62.85);scene.add(disc)
 const dust=new T.BufferGeometry(),xyz=new Float32Array(720)
 dust.setAttribute('position',new T.BufferAttribute(xyz,3))
 const sparks=new T.Points(dust,new T.PointsMaterial({size:.07,color:0xffca95}))
 sparks.frustumCulled=false;scene.add(sparks)
 return time=>{
  for(let i=0;i<xyz.length;i+=3){
   xyz[i]=sin(i*24.1)*15+sin(i+time*.65)
   xyz[i+1]=(i*4.89+time*.66)%9
   xyz[i+2]=cos(i*8.41)*16
  }
  dust.attributes.position.needsUpdate=true
 }
}
