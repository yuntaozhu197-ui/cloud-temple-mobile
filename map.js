import * as T from 'three'
import {moonCourt} from './court.js'
import {V,clamp,PI,sin,cos,abs,max,min,R,rand,pick,cyl,orb,Batch,plume,paint} from './art.js'
import {arenas,mapId} from './arenas.js'
import {district} from './district.js'
import {routesFor,opening,passages,rampTrace,vehicle} from './passages.js'
export const points=[{x:0,z:0,id:'◆',name:'中转广场'}]
export const halfWidth=48,halfDepth=48
export const sideLanes=[
 {sign:-1,mark:'W',color:0x27cabf,name:'仓库长廊'},
 {sign:1,mark:'E',color:0xff932c,name:'集装箱道'}
]
export const zonesize=8.8
export function layout(id){
 id=mapId(id)
 const theme=arenas[id]
 return {id,theme,...(theme.duel?{tunnels:[],ramps:[],lifts:[]}:routesFor(id)),walls:[],stairs:[],fires:[],sectors:new Map(),point:{...points[0],name:theme.point}}
}
const cached=[layout(0)]
export const {walls,stairs,fires}=cached[0]
export function arenaFor(id=0){
 id=mapId(id)
 const a=cached[id]??=layout(id)
 if(!a.walls.length)buildMap(null,{},a)
 return a
}
export function trace(x,y,z,dx,dy,dz,dist,walls=arenaFor().walls){
 const ix=1/(dx||1e-10),iy=1/(dy||1e-10),iz=1/(dz||1e-10)
 if(walls.ramps){
  if(y<0||y+dy*dist<=0)dist=rampTrace(walls.ramps,x,y,z,dx,dy,dz,dist)
 }else if(dy<0&&y>=0)dist=min(dist,-y*iy)
 for(let o of walls){
 let a=(o.l-x)*ix,b=(o.r-x)*ix,c=(o.f-z)*iz,d=(o.b-z)*iz
 let l=max(min(a,b),min(c,d)),h=min(max(a,b),max(c,d))
 if(l>dist||h<0||h<l)continue
 let e=(o.y-y)*iy,f=(o.h-y)*iy
 l=max(l,min(e,f));h=min(h,max(e,f))
 if(h>=max(0,l)&&l<dist)dist=max(0,l)
 }
 return dist
}
// The room server and renderer use the very same layout. Only cosmetic details
// may consume the random stream; all collidable dimensions are deterministic.
export function initCollision(){
 if(!walls.length)buildMap(null)
 return walls
}
export function buildMap(scene,m={},arena=cached[0]){
 const {walls,stairs,fires,theme,id}=arena
 const solid=(x,z,w,d,h,y=0)=>walls.push({l:x-w*.5,r:x+w*.5,f:z-d*.5,b:z+d*.5,h:y+h,y,x,z,w,d})
 arena.sectors.clear();arena.nav=null
 walls.length=0;stairs.length=0;fires.length=0
 const b=scene&&new Batch(),far=scene&&new Batch(), plane=scene&&new T.PlaneGeometry()
 const {brick,wall,asphalt,boards,metal,flat,glow,stripe,pane,ao}=m
 const B=(...a)=>b?.add(...a), F=(...a)=>far?.add(...a)
 const concrete=id?theme.wall:0xc1bbae,iron=id?theme.edge:0x4c5152,black=0x20252a,brown=0x655344,rust=0x963f24,plaster=0xe6d5ba
 const block=(mat,col,x,y,z,w,h,d)=>{B(mat,col,x,y,z,w,h,d);solid(x,z,w,d,h,y-h*.5)}
 const tube=(col,x,y,z,w,h,rx=0,rz=0)=>B(flat,col,x,y,z,w,h,w,rx,0,rz,cyl())
 function bar(col,x1,y1,z1,x2,y2,z2,w,faraway=false){
 const dx=x2-x1,dy=y2-y1,dz=z2-z1
 ;(faraway?F:B)(flat,col,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,w,w,Math.hypot(dx,dy,dz),-Math.atan2(dy,Math.hypot(dx,dz)),Math.atan2(dx,dz))
 }
 const shade=(x,z,w,d,y=.023)=>B(ao,0x96989a,x,y,z,w,d,1,-PI/2,0,0,plane)
 if(theme.duel){
  const animate=moonCourt({scene,m,B,F,block,bar,tube,shade})
  if(scene){far.finish(scene,false);b.finish(scene)}
  return animate
 }
 const blast=scene&&!id&&new T.MeshBasicMaterial({map:paint(512,512,(g,w)=>{
 let radial=g.createRadialGradient(256,256,20,256,256,245)
 radial.addColorStop(0,'#100f0dfc');radial.addColorStop(.27,'#171518c4');radial.addColorStop(.56,'#241f1e65');radial.addColorStop(1,'#1a171500');g.fillStyle=radial;g.fillRect(0,0,w,w)
 for(let j=0;j<26;j++){
 let a=rand()*PI*2,x=256,y=256,r=R(40,210)
 for(let k=0;k<r;k+=12){
 g.beginPath();g.moveTo(x,y);x+=cos(a)*13+R(-7,7);y+=sin(a)*13+R(-7,7);g.lineTo(x,y)
 g.lineWidth=(1-k/r)*R(1.2,6);g.strokeStyle='#151211bd';g.stroke()
 if(rand()<.47){g.beginPath();g.moveTo(x,y);g.lineTo(x+R(-23,23),y+R(-23,23));g.lineWidth=1.2;g.stroke()}
 }}
 for(let i=0;i<3000;i++){
 let a=rand()*PI*2,r=rand()**1.8*197,x=256+cos(a)*r,y=256+sin(a)*r,k=R(1,5)*(1-r/219)
 g.fillStyle=pick(['#2a231ca8','#120c098f','#54453b89','#3c393460']);g.fillRect(x,y,k*1.4,k)
 }
 for(let i=0;i<58;i++){
 let x=R(194,316),y=R(196,312),s=R(3,17)
 g.fillStyle=pick(['#918979','#2e2a25','#463e38']);g.fillRect(x,y,s,s*.7)
 g.fillStyle='#191714';g.fillRect(x,y,s*.9,s*.48)
 }
 }),transparent:true,depthWrite:false,side:T.DoubleSide,vertexColors:true})
 const burn=(x,y,z,size,ang=0)=>!id&&B(blast,0xffffff,x,y,z,size,size,1,0,ang,R(-.32,.32),plane)
 let nr=scene&&!id?[m.stencil('04','#eee4d6','#343c41'),m.stencil('12','#ffdb7d','#683a27')]:[]
 const moveLifts=passages({arena,m,scene,B,block,solid,bar})
 for(const s of [-1,1])vehicle({arena,m,scene,B,solid,shade,bar},s)
 for(let s of [-1,1]){
 if(!id)for(let z=-46;z<48;z+=3.5)B(wall,0xd3a857,s*3.52,.008,z,.105,.009,2.9)
 if(!id)for(let x=-23;x<26;x+=4)if(!opening(arena,x,4.7*s,1.8))B(wall,0xd1b269,x,.01,4.7*s,3.6,.007,.11)
 if(!id)for(let i=-2;i<=2;i++){
 B(metal,0x464444,3*s,.014,i*12, .46,.014,1.25)
 }
 }
 if(scene&&!id)for(let i=0;i<3200;i++){
 const x=R(-halfWidth,halfWidth),z=R(-halfDepth,halfDepth),sz=R(.018,.145)
 if(opening(arena,x,z,.08))continue
 B(flat,pick([0x575552,0x373636,0x988d7c,0x63554a,0x747573]),x,.016,z,sz,.012,sz*R(.28,1.1),0,rand()*PI)
 }
 function debris(x,z,r,n){
 if(!scene||id)return
 shade(x,z,2*r,r*1.8)
 for(let i=0;i<n;i++){
 let a=R(0,6.28),s=R(.066,.46),q=rand()*r
 B(wall,pick([0x928879,0x9c5d42,0x584e46,0xa9a290,0x56483d]),x+q*sin(a),s*.15,z+q*cos(a),s*1.45,s*.7,s,R(-.5,.5),R(0,6.28),R(-.5,.5))
 }}
 function wire(x,y,z,x2,y2,z2,sag){
 let a=x,b=y,c=z
 for(let i=1;i<=14;i++){let f=i/14,p=x+(x2-x)*f,q=y+(y2-y)*f-4*f*(1-f)*sag,r=z+(z2-z)*f
 bar(black,a,b,c,p,q,r,.028);a=p;b=q;c=r}
 }
 function fence(x,y,z,n,axis){
 for(let j=0;j<n;j++){
 let u=axis?x:x+j*2.5,v=axis?z+j*2.5:z
 B(flat,iron,u,y+1,v,.082,2.1,.082)
 if(j+1<n)for(let h of [.45,1.27,2])B(flat,iron,u+(axis?0:1.25),y+h,v+(axis?1.25:0),axis?.05:2.52,.054,axis?2.52:.05)
 }}
 function windowBay(x,y,z,side,width=2.3,height=2.5,axis=false){
 const part=(mat,c,u,v,h,w,t,d)=>B(mat,c,x+(axis?h:u),y+v,z+(axis?u:h),axis?d:w,t,axis?w:d)
 part(flat,black,0,0,side*.03,width+.28,height+.24,.14)
 part(pane,0xbdbebc,0,0,side*.115,width,height,.05)
 for(let a of [-1,1])part(wall,concrete,0,a*(height/2+.1),side*.18,width+.5,.14,.44)
 for(let i=0;i<6;i++){
 let t=R(.35,1.8);part(wall,pick([0x504941,0x6d5b50,0x736453]),R(-1,1),-height/2-t/2,side*.016,R(.018,.11),t,.04)
 }}
 function factory(x,z,sx,sz){
 const front=z-sz*6.8
 let shell=sx*sz>0?brick:wall,base=shell===brick?0xffefdb:0xbcb7a5
 // A cracked ground-floor arcade, with two side entrances
 for(let t of [-1,1]){
 let u=x+sx*4.52*t,v=z-3*sz*t
 if(t===-1){
  burn(u-sx*t*.267,R(1.4,2.45),v,R(3.15,4.5),PI/2)
  burn(u+sx*t*.267,R(1.4,2.2),v+R(-1.17,1.17),2.5,PI/2)
 }
 burn(x+4.55*t+.277*t,4.6,z+R(-3.1,3.8),.9,PI/2)
 }
 debris(x-sx*4.9,z+sz*3,1.6,51);debris(x+sx*4.12,z-sz*2,1.4,38)
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
 let u=x+4.5*i,v=z+6.7*j
 block(wall,concrete,u,2.02,v,.72,4.04,.76)
 B(wall,0x635f56,u,.38,v,.84,.76,.88);shade(u,v,2.8,2.7)
 if(i&&j){burn(u,2.15,v+j*.389,.74);burn(u+i*.37,1.62,v,.81,PI/2)}
 if(j===-sz)B(flat,0xf5b127,u,1.22,v,.74,.22,.78)
 }
 block(shell,base,x,1.96,z+6.7*sz,4.6,3.92,.55)
 // Cross passage at |z|=11.1 from the flank to the central street.
 const gate=x+sx*4.52,band=sideLanes[sx>0?1:0].color
 block(shell,base,gate,1.95,z-4.89*sz,.52,3.9,1.82)
 block(shell,base,gate,1.95,z-.61*sz,.52,3.9,.82)
 block(wall,concrete,gate,3.37,z-2.5*sz,.57,1.06,2.97)
 for(let face of [-1,1]){
  B(flat,band,gate+.293*face,3.13,z-2.5*sz,.03,.32,3.14)
  for(let edge of [-1,1])B(flat,band,gate+.28*face,1.42,z-2.5*sz+edge*1.54,.053,2.84,.15)
 }
 block(shell,base,x-sx*4.52,1.95,z+3.03*sz,.52,3.9,5.65)
 block(wall,0x998f80,x,4,z,10,.44,14.4)
 B(flat,iron,x,3.7,z,9.8,.21,.32)
 // The window recesses, stair treads, decks and roof openings share one layout
 // with collision and sightlines on the server.
 const roof=8.62,level=4.22,amber=0xffb016,u=x+sx*2.2
 const row=(axis,a,b,w,d,lo,hi,mat=shell,col=base)=>block(mat,col,a,(lo+hi)/2,b,axis?d:w,hi-lo,axis?w:d)
 function windows(axis,side,n){
  const length=axis?13.54:9.1,w=length/n,edge=axis?x+side*4.55:z+side*6.69
  const section=(offset,span,d,lo,hi,mat,col)=>row(axis,axis?edge:x+offset,axis?z+offset:edge,span,d,lo,hi,mat,col)
  section(0,length,.54,7.55,8.26)
  for(let i=0;i<=n;i++){
   const off=w*i-length/2
   section(off,i===0||i===n?.71:.64,.63,level,7.55,wall,concrete)
   if(i===n)continue
   const center=off+w/2
   if(!axis&&side===sz&&center*sx>0)continue
   section(center,w-.6,.54,level,5.02)
   section(center,w-.62,.72,5.02,5.10,wall,0xa59b87)
   B(flat,iron,axis?edge:x+center,7.5,axis?z+center:edge,axis?.62:w-.6,.10,axis?w-.6:.62)
   for(let q of [-1,1]){
    let k=center+q*(w*.5-.36)
    B(flat,iron,axis?edge:x+k,6.29,axis?z+k:edge,axis?.56:.08,2.37,axis?.08:.56)
   }
  }
 }
 for(let side of [-1,1]){windows(true,side,3);windows(false,side,2)}
 // Roof slab in four pieces with an open stairwell, from local z -2.2 to +4.8.
 const slab=(a,b,c,d)=>row(false,x+sx*(a+b)*.5,z+sz*(c+d)*.5,b-a,d-c,8.26,roof,wall,0xbdb3a4)
 slab(-5,.77,-7.2,7.2);slab(3.63,5,-7.2,7.2)
 slab(.77,3.63,-7.2,-2.2);slab(.77,3.63,4.8,7.2)
 function flight(start,end,lo,hi,count){
  const step=(hi-lo)/count,run=(start-end)/count,width=2.56
  stairs.push({x:u,start:sz*start,end:sz*end,lo,hi,width})
  for(let j=0;j<count;j++){
   const q=sz*(start-(j+.5)*run),top=lo+(j+1)*step
   row(false,u,q,width,run+.001,lo,top,metal,0x697680)
   walls[walls.length-1].step=true
   B(flat,amber,u,top+.008,q+sz*(run*.5-.053),width,.018,.105)
   for(let sign of [-1,1])B(flat,amber,u+sign*1.19,top+.008,q,.13,.018,run)
   if(j%5===0)for(let sign of [-1,1])B(flat,0xfff3cc,u+sign*.14,top-.092,q+sz*(run*.5+.007),.32,.051,.018,0,0,-sign*.39)
  }
  for(let sign of [-1,1]){
   const px=u+sign*1.27
   bar(amber,px,lo+.82,sz*start,px,hi+.82,sz*end,.065)
   for(let j=0;j<=4;j++)tube(iron,px,lo+.4+j*(hi-lo)/4,sz*(start+j*(end-start)/4),.066,.88)
  }
 }
 flight(27.8,20.8,0,level,20)
 flight(18.4,11.4,level,roof,21)
 // Broken parapets, cover and a roof vent. Keep the route from the top step clear.
 for(let sign of [-1,1]){
  row(false,x+sign*3,z-sz*6.89,3.42,.44,roof,roof+.48,wall,concrete)
  row(true,x+sign*4.66,z,6.7,.44,roof,roof+.65,wall,concrete)
  row(false,x+sign*3,z+sz*6.89,3.55,.44,roof,roof+.62,wall,concrete)
  bar(amber,u+sign*1.425,roof+.53,z+4.76*sz,u+sign*1.425,roof+.53,z-2.2*sz,.052)
  for(let h of [4.76,1.28,-2.2])tube(iron,u+sign*1.425,roof+.265,z+h*sz,.052,.53)
 }
 row(false,x-1.8*sx,z+1.75*sz,2.14,1.69,roof,roof+1.22,metal,0x566371)
 for(let i=0;i<6;i++)B(flat,black,x-1.8*sx,roof+.27+i*.145,z+.9*sz,1.8,.076,.038)
 B(flat,iron,x-1.8*sx,roof+1.25,z+1.75*sz,2.22,.09,1.8)
 tube(iron,x-3.9*sx,roof+1.96,z+5.81*sz,.077,3.92)
 for(let j=0;j<3;j++)B(flat,iron,x-3.9*sx,roof+3.7-j*.4,z+5.81*sz,1.36-j*.19,.05,.05)
 B(glow,0xff6542,x-3.9*sx,roof+3.98,z+5.81*sz,.116,.19,.116,0,0,0,cyl())
 B(nr[sx*sz>0?0:1],0xffffff,x,4.98,front-sz*.36,1.21,1.47,.09,0,sz>0?PI:0)
 B(stripe,0xfffbe5,u,7.88,z+sz*7.005,3.27,.33,.045)
 for(let j=0;j<3;j++)for(let k of [-1,1]){
  B(flat,amber,u+k*.33,.032,sz*(28.36+j*.59),.83,.025,.144,0,-sz*k*.54)
  B(flat,amber,u+k*.33,level+.022,sz*(18.81+j*.55),.83,.025,.144,0,-sz*k*.54)
 }
 for(let i of [0,.24])tube(iron,x-sx*(5.01+i),4.5,z+sz*5,.18,9.06)
 for(let j=1;j<9;j+=2)B(flat,black,x-sx*5.12,j,z+sz*5,.71,.09,.29)
 shade(x,z,16,21);debris(x-4.6*sx,front,2.4,65);debris(x+sx*4.65,z+sz*6.2,2.7,55)
 }
 if(!id)for(let sx of [-1,1])for(let sz of [-1,1]){
  factory(10*sx,13.6*sz,sx,sz)
 }
 function warehouse(side){
 let x=side*(halfWidth+.51)
 for(let i=-5;i<=5;i++){
 let z=i*9,h=side<0?9.9:5.4
 if(abs(i)==3)h+=4.1
 block(i%2?wall:brick,i%2?0xb5b09f:0xffe8d3,x,h/2,z,1.02,h,9)
 B(wall,0xab9987,x,h/2,z-4.5,1.83,h+.38,.58)
 B(wall,concrete,x,h,z,1.6,.37,9)
 for(let j=0;j<2;j++)windowBay(x-side*.54,h-2.35,z+(j-.5)*4.3,-side,3,2.5,true)
 if(h>7){
 B(metal,pick([0x6a6865,0x4c6567,0x624f45]),x-side*.58,2.32,z,.13,4.64,6)
 B(flat,iron,x-side*1.24,4.7,z,1.66,.14,6.6,0,0,side*.16)
 }
 }
 // sawtooth canopy over the warehouse
 if(side<0){
 for(let z=-8;z<=8;z+=8){
 bar(iron,x,9.8,z,-20,10.7,z,.24);bar(iron,-20,10.7,z,-14,8.85,z,.21)
 bar(iron,x,8.8,z,-14,8.8,z,.21)
 for(let j=0;j<9;j++)bar(iron,x+j*2,8.84,z,x+1+j*2,9.5,z,.09)
 }
 B(metal,0x697372,-26.3,10.29,0,12.7,.12,16,0,0,.071)
 B(metal,iron,-18,10,-4.2,5,.1,7.6,0,0,-.3)
 }
 }
 if(!id)for(let s of [-1,1]){
 warehouse(s)
 for(let j=-5;j<=5;j++){
 let x=j*10.6,z=(halfDepth+.5)*s,h=abs(j)===1?10:6.6
 block(j%2?brick:wall,j%2?0xfad4b4:0x99958a,x,h/2,z,10.6,h,1)
 B(wall,concrete,x,h,z,10.82,.26,1.3)
 for(let r of [-3.3,0,3.3])windowBay(x+r,h-2.1,z-s*.52,-s,2.25,2.4)
 B(metal,0x655f56,x,1.46,z-s*.55,7,2.92,.13)
 }
 for(let i of [-1,1]){
 let x=i*22,z=s*21
 tube(black,x,4.9,z,.24,9.8);B(flat,iron,x,9.5,z,2.8,.15,.18)
 for(let j of [-1,0,1]){tube(black,x+j,9.7,z,.19,.37);wire(x+j,9.8,z,x+j,9.8,2.4,2.45+j*.31)}
 tube(iron,x,5.05,2.4,.19,10.1)
 B(flat,iron,x,9.67,2.4,2.8,.16,.16)
 }
 for(let i of [-1,1])wire(-6+i*.22,9.14,s*12,6+i*.24,9.53,s*13,1.6+i*.44)
 wire(-22,9.6,s*21,22,9.6,s*21,2.7)
 }
 function box(x,z,y=0,w=1.5){
 const h=w*.91
 block(boards,0xb38b5c,x,y+h/2,z,w,h,w);shade(x,z,w*1.7,w*1.8)
 for(let i of [-1,1]){
 for(let j of [-1,1]){
 B(flat,0x755238,x+i*.46*w,y+h/2,z+j*.46*w,w*.107,h,w*.107)
 B(boards,0x987651,x,y+h/2+j*h*.432,z+i*w*.508,w,.14,.07)
 B(flat,black,x+i*w*.29,y+h*.5,z+j*w*.51,.067,h,.035)
 }
 B(boards,0xc69f6b,x+i*.51*w,y+h*.5,z,.08,.147,w*1.19,i*.7,0,0)
 B(flat,0xebdbb8,x,y+h*.56,z+i*.51*w,.28,.18,.018)
 }
 }
 function barrier(x,z,axis=false,w=3.4){
 let v=axis?PI/2:0
 solid(x,z,axis?.68:w,axis?w:.68,1.1)
 B(wall,concrete,x,.21,z,w,.42,.78,0,v)
 B(wall,0xb8b0a3,x,.69,z,w-.08,.82,.47,0,v)
 B(wall,0xb3aba0,x,.48,z,w-.05,.23,.65,0,v)
 for(let i of [-1,1])B(stripe,0xfffff7,x+(axis?i*.239:0),.84,z+(axis?0:i*.239),w-.21,.29,.02,0,v)
 shade(x,z,axis?2.1:w*1.68,axis?w*1.68:2.1)
 }
 function bags(x,z,n=4,axis=false){
 solid(x,z,axis?.75:3.65,axis?3.65:.75,.37+(n-1)*.266)
 for(let i=0;i<n;i++)for(let j=0;j<5;j++){
 let a=(j-2)*.72+.12*(i%2)
 B(wall,pick([0xb4a07b,0xaa986f,0xa08e6a]),x+(axis?0:a),.17+i*.266,z+(axis?a:0),.98,.4,.755,R(-.14,.14),(axis?1.57:0)+R(-.12,.12),0,orb(8))
 }shade(x,z,axis?2.5:6,axis?6:2.5)
 }
 function barrel(x,z){
 let c=pick([0x8a3623,0x3b5052,0x635948]);solid(x,z,.75,.75,1.15);tube(c,x,.58,z,.8,1.16)
 for(let h of [.04,.4,.8,1.15])tube(iron,x,h,z,.83,.045)
 tube(0xbbaf90,x,.65,z,.806,.17);shade(x,z,1.64,1.63)
 }
 function cargo(x,z,axis,co,y=0){
 let v=axis?PI/2:0
 solid(x,z,axis?2.8:6.2,axis?6.2:2.8,2.85,y)
 B(metal,co,x,y+1.42,z,6.2,2.84,2.8,0,v)
 shade(x,z,axis?5:10,axis?10:5)
 for(let i of [-1,1]){
 for(let j of [-1,1]){
 B(flat,iron,x+(axis?1.39*j:3.06*i),y+1.42,z+(axis?3.06*i:1.39*j),.13,2.87,.13)
 B(flat,iron,x+(axis?1.39*j:0),y+1.42+i*1.35,z+(axis?0:1.39*j),6.25,.13,.13,0,v)
 }
 for(let n of [-1,-.46,.46,1])B(flat,concrete,x+(axis?n:3.12*i),y+1.36,z+(axis?3.12*i:n),.055,2.65,.055)
 B(nr[0],0xffffff,x+(axis?1.43*i:1.97),y+2,z+(axis?1.97:1.43*i),1.04,.72,.02,0,v)
 }}
 function wreck(x,z){
 let c=0x3a3733;solid(x,z,2.15,4.7,1.37)
 B(wall,c,x,.74,z,2.15,.84,4.7)
 B(flat,black,x,1.39,z-.26,1.89,.67,2.56)
 B(wall,iron,x,1.78,z-.26,2,.13,2.75,.03,0,.06)
 for(let i of [-1,1]){
 B(flat,c,x+i*.955,1.39,z,.12,.69,.12)
 for(let j of [-1,1]){
 B(flat,black,x+i*1.02,.47,z+j*1.45,.93,.28,.93,0,0,PI/2,cyl(12))
 B(flat,brown,x+i*1.172,.47,z+j*1.45,.49,.03,.49,0,0,PI/2,cyl(10))
 B(flat,c,x+i*.94,1.45,z+j*1.28-.26,.1,.72,.1,-.31*j)
 }
 }
 shade(x,z,4.7,8);debris(x,z+1,2.2,49);fires.push([x,1.23,z+1.56,1])
 }
 district({scene,arena,m,B,F,block,solid,tube,bar,shade,cargo,box,barrier})
 if(!id){
 for(let i of [-1,1]){
 cargo(-19*i,i*23,false,i>0?0xa64529:0x367981)
 cargo(19*i,16.55*i,true,i>0?0x3e7376:0x9b4725)
 cargo(19*i,16.55*i,true,0x953e2a,2.85)
 box(i*6.3,23*i);box(i*7.87,23*i);box(i*6.3,23*i,1.365);barrel(5.04*i,22.7*i)
 bags(-6*i,24.45*i);barrier(2.48*i,18.7*i,false,3.15)
 box(-2.43*i,11.35*i,0,1.7);box(-2.32*i,11.35*i,1.547,1.5)
 barrel(-1.15*i,11.38*i)
 box(11*i,13*i);barrel(9.6*i,13.7*i)
 // Both approaches have full-height and lower cover inside the scoring circle.
 // The center line and the four diagonal approaches stay open.
 bags(2.62*i,5.66*i,5)
 barrier(-5.82*i,2.75*i,true)
 box(5.83*i,1.48*i,0,1.66);box(5.83*i,1.48*i,1.5106,1.66)
 box(3.21*i,.67*i,0,1.53)
 box(8.05*i,1.85*i,0,1.69);box(8.05*i,1.85*i,1.54,1.64);barrel(12.15*i,2.17*i)
 barrier(13*i,-2.75*i,true)
 wreck(23*i,7*i);bags(-17.2*i,6*i)
 box(-22*i,16*i);box(-22*i,17.57*i);box(-22*i,17.57*i,1.365)
 barrel(-16*i,21.32*i);barrel(-16.86*i,21.12*i)
 barrier(16.35*i,26*i);barrier(7.26*i,-26*i)
 debris(2.42*i,5.66*i,1.49,25);debris(-4.45*i,15.76*i,1.65,48);debris(3.42*i,18.54*i,1.34,36)
 }
 cargo(23.65,-5.6,true,0x456c70);cargo(23.65,-5.6,true,0xad4d2c,2.85)
 box(-22.3,-2.27);barrel(-22.3,2.1)
 // Each outer lane has exits at both ends, two factory passages and the plaza.
 // The short, staggered barriers leave a wide floor path through both lanes.
 for(const {sign:s,mark,color} of sideLanes){
  const signboard=scene&&m.stencil(mark,'#fff4ce',s<0?'#126260':'#ac4917')
  const coat=s<0?0x247b7b:0xcc5721
  const lane=28.5*s
  const line=(x,z,w,d)=>{if(!opening(arena,x,z,.7))B(flat,color,x,.028,z,w,.016,d)}
  const arrow=(x,z,dir)=>{
   for(let k of [-1,1])B(flat,color,x,.032,z+.26*k,.84,.02,.154,0,dir*k*.69)
  }
  for(let face of [-1,1]){
   const entrance=face*23.5
   // Heavy frames and lane letters can be seen from either spawn.
   for(let edge of [-1,1]){
    const px=lane+edge*2.98
    block(metal,iron,px,2.38,entrance,.39,4.76,.5)
    B(stripe,0xffffff,px,1.16,entrance,.405,.58,.52)
    B(flat,coat,px,3.02,entrance,.42,1.94,.52)
   }
   block(metal,coat,lane,4.44,entrance,6.49,.71,.56)
   B(flat,coat,lane,4.45,entrance,1.36,1.36,.61)
   for(let j of [-1,1])B(signboard,0xffffff,lane,4.45,entrance+j*.312,1.31,1.32,.02)
   for(let j of [-1,1])B(glow,color,lane+1.84*j,4.43,entrance,1.58,.09,.61)
   B(signboard,0xffffff,lane,3.25,47.94*face,2.28,2.31,.13)
   for(let j=0;j<3;j++)arrow(s*(4.4+1.3*j),face*27.8,s)
   for(let j=8;j<28;j+=2)line(s*j,face*27.8,1.41,.12)
   for(let j=1;j<=14;j++)line(30.45*s,face*(2*j-.72),.105,1.23)
   for(let z of [0,11.1*face]){
    if(z===0&&face===-1)continue
    for(let j=0;j<3;j++)arrow(s*(25.35-j*1.19),z,-s)
    for(let j=7;j<22;j+=2)line(s*j,z,1.28,.097)
   }
   barrier(29.95*s,face*16.35,false,3.46)
   barrier(26.75*s,face*5.5,false,3.05)
   box(30.71*s,face*20,0,1.52)
   box(30.71*s,face*20,1.3832,1.52)
   barrel(30.75*s,face*8.4)
   if(s<0){
    // Covered loading gallery with open bays and a ribbed metal roof.
    const z=face*14.05
    block(metal,0x566571,lane,4.91,z,6.73,.24,18.8)
    block(brick,0xffe6ce,s*25.55,2.42,z+face*1.37,.5,4.84,5.38)
    block(brick,0xffe6ce,s*25.55,2.42,face*6.8,.5,4.84,4.25)
    for(let d of [4.65,8.97,12.79,18.1,23.16]){
     const v=d*face
     for(let px of [-31.46,-25.55]){
      block(wall,concrete,px,2.35,v,.5,4.7,.43)
      B(flat,coat,px,1.6,v,.53,.55,.46)
     }
     B(flat,iron,lane,4.55,v,6.39,.32,.31)
     B(glow,0xffde9e,lane,4.355,v,1.9,.051,.17)
    }
    for(let px of [-31.12,-30.8])tube(iron,px,4.4,z,.163,18.9,PI/2)
    B(stripe,0xffffff,-25.26,3.62,face*11.1,.06,.36,3.6)
   }else{
    // Open container yard and overhead freight spans.
    cargo(24.64,face*15.72,true,face>0?0xb44324:0x286a75)
    cargo(24.64,face*15.72,true,face<0?0x993d1f:0x395f68,2.85)
    for(let px of [25.68,31.3]){
     block(metal,iron,px,1.9,face*9,.45,3.8,.73)
     B(stripe,0xffffff,px,1.2,face*9,.46,.6,.74)
    }
    cargo(lane,face*9,false,0xbb4d21,3.8)
    B(glow,0xffb748,lane,3.75,face*9,4.7,.066,.2)
   }
  }
 }
 }
 if(!scene){fires.length=0;return}
 for(let i=0;i<60;i++){
 let a=i*PI/30,r=zonesize+.12
 B(flat,0xffcf63,sin(a)*r,.021,cos(a)*r,.47,.02,.115,0,a)
 }
 if(!id){
 // Industrial skyline
 for(let i=0;i<68;i++){
 let a=rand()*6.28,t=R(78,101),x=t*sin(a),z=t*cos(a),h=R(7,24)
 F(wall,pick([0x81746a,0x9c9081,0x676562]),x,h*.5,z,R(6,15),h,10)
 F(flat,iron,x,h+.3,z,8,.74,7)
 F(flat,iron,x-1,h+2.6,z,.2,6,.2)
 for(let j=0;j<3;j++)F(flat,black,x,h-2.4-3*j,z-Math.sign(z)*5.04,5,.98,.12)
 }
 function stack(x,z,h){
 for(let j=0;j<9;j++){
 let w=3.6-.175*j
 F(wall,j%2?0xe2d7be:0xae4b2f,x,(j+.5)*h/9,z,w,h/9,w,0,0,0,cyl(24,(w-.175)/w))
 F(flat,iron,x,(j+.95)*h/9,z,w,.17,w,0,0,0,cyl(24))
 }
 F(flat,black,x,h,z,2.65,.6,2.65,0,0,0,cyl(24))
 for(let a of [-1,1])F(flat,iron,x+a*.38,h/2,z+1.76,.095,h,.095)
 for(let j=1;j<h;j+=.72)F(flat,iron,x,j,z+1.76,.84,.07,.08)
 fires.push([x,h,z,4.2])
 }
 stack(-6,-54,30);stack(-12,-56,23);stack(11,54,28);stack(-54,14,24)
 function crane(x,z){
 const c=0xb5692c
 for(let i of [-1,1]){
 bar(c,x+i*3.6,0,z,x+i*.77,14,z,.66,true)
 bar(c,x+i*.68,14,z,x+i*.68,24,z,.42,true)
 }
 for(let j=0;j<10;j++)bar(c,x-.7,14+j,z,x+.7,15+j,z,.15,true)
 F(flat,c,x,20,z,5.3,2.6,4);F(pane,iron,x-.48,22,z,3,1.77,2.5)
 for(let h of [0,1.23])bar(c,x+9,21+h,z,x-14,29+h,z,.27,true)
 for(let i=0;i<18;i++)bar(c,x+9-1.28*i,21+.445*i,z,x+9-1.28*(i+1),22.675+.445*i,z,.17,true)
 bar(black,x,26,z,x+8,22.6,z,.054,true);bar(black,x,26,z,x-14,30.1,z,.048,true)
 bar(black,x-12,28,z,x-12,17,z,.051,true);F(flat,iron,x-12,17,z,.56,.75,.65)
 }
 crane(18,-53);crane(-17,54);crane(55,3)
 for(let i of [-1,1]){
 fires.push([-14*i,8.8,19.45*i,1.23],[i*26,6,-19*i,2.9],[i*19,9,-36*i,6])
 }
 }
 far.finish(scene,false);b.finish(scene)
 return effects(scene,m,arena,moveLifts)
}
function effects(scene,m,arena,moveLifts){
 const {fires,id}=arena,smoke=fires.length&&plume(),puffs=[]
 for(let [x,y,z,s] of fires){
 const mobile=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches
 const clouds=mobile?5:9,flames=y>=18?0:mobile?2:4
 for(let i=0;i<clouds+flames;i++){
 let flame=i>=clouds
 let sprite=new T.Sprite(new T.SpriteMaterial({map:smoke,depthWrite:false,color:flame?0xff6510:0x24201e,blending:flame?T.AdditiveBlending:T.NormalBlending}))
 scene.add(sprite);puffs.push({sprite,x,y,z,s,flame,a:rand()*6,t:rand(),v:R(.12,.21)/Math.sqrt(s)})
 }}
 let flag=new T.Group();scene.add(flag)
 let pole=new Batch();pole.add(m.flat,0x333535,0,1.95,0,.08,3.9,.08,0,0,0,cyl())
 for(let k=0;k<3;k++)pole.add(m.flat,k===1?0xcc8822:0x252725,0,.06+k*.105,0,.9-k*.21,.115,.9-k*.21,0,0,0,cyl())
 pole.finish(flag,false)
 const mat=new T.MeshBasicMaterial({color:0xffb529,side:T.DoubleSide})
 const cloth=new T.Mesh(new T.PlaneGeometry(1.53,.94,19,8),new T.MeshLambertMaterial({color:0xffb529,side:T.DoubleSide}))
 cloth.position.set(.767,3.35,0);flag.add(cloth)
 let ring=new T.Mesh(new T.RingGeometry(zonesize-.11,zonesize,112),mat);ring.rotation.x=-PI/2;ring.position.y=.039;flag.add(ring)
 let edge=new T.Mesh(new T.CylinderGeometry(zonesize,zonesize,.5,96,1,true),new T.ShaderMaterial({uniforms:{col:{value:mat.color}},transparent:true,side:T.DoubleSide,depthWrite:false,vertexShader:'varying float t;void main(){t=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float t;uniform vec3 col;void main(){gl_FragColor=vec4(col,.37*pow(1.-t,2.));\n#include <colorspace_fragment>\n}'}))
 edge.position.y=.25;flag.add(edge)
 let dust=new T.BufferGeometry(),arr=new Float32Array(id===1?4500:1080)
 for(let i=0;i<arr.length;i+=3){arr[i]=R(-48,48);arr[i+1]=R(0,17);arr[i+2]=R(-48,48)}
 dust.setAttribute('position',new T.BufferAttribute(arr,3))
 let sparks=new T.Points(dust,new T.PointsMaterial({size:id===1?.085:id===4?.12:.034,color:id===1?0xffffff:id===4?0xffacc5:0xffd492,transparent:true,opacity:.65,depthWrite:false}));scene.add(sparks)
 return (tm,zone,color)=>{
 moveLifts(tm)
 flag.position.set(zone.x,0,zone.z);mat.color.set(color);cloth.material.color.set(color)
 let p=cloth.geometry.attributes.position
 for(let i=0;i<p.count;i++){
 let u=(i%20)/19,j=Math.floor(i/20)
 p.setZ(i,u*(sin(u*8-7*tm+j*.14)*.135+sin(u*4-tm*4.2)*.21))
 p.setY(i,(.5-j/8)*.94+u*(sin(u*6-tm*3)*.083-.12))
 }
 p.needsUpdate=true;cloth.geometry.computeVertexNormals();sparks.position.set(sin(tm*.33)*3,sin(tm*.5),cos(tm*.24)*2)
 if(id===1||id===4){
  const pos=dust.attributes.position
  for(let j=1;j<arr.length;j+=3)arr[j]=((j*1.732-tm*(1+j%7*.11))%17+17)%17
  pos.needsUpdate=true
 }
 for(let k of puffs){
 let {sprite:a,x,y,z,s,flame:f,t,v}=k,d=(tm*v*(f?6:1)+t)%1,r=s*(f?.81+d:1.8+d*3.4)
 a.position.set(x+(sin(k.a)*(f?.24:.65)+d*d*(f?.45:3.9))*s,y+s*d*(f?1.5:5),z+cos(k.a)*s*.47)
 a.material.rotation=k.a+d*1.9;a.scale.set(r,r*(f?1.65:1),1);a.material.opacity=(f?1:.88)*min(1,d*7)*(1-d)
 }}
}
