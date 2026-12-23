import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {Batch,PI,orb,cyl,sin,cos} from './art.js'
export {guns} from './weapons.js'

const black=0x131b2d, slate=0x34435b, edge=0x9aaac1, white=0xe4edf7, gold=0xffb52d
const soft=new RoundedBoxGeometry(1,1,1,1,.12), pillow=new RoundedBoxGeometry(1,1,1,2,.3)
const donut=(radius,thickness,facets=40)=>new T.TorusGeometry(radius,thickness,8,facets)
const glassTint=[0xffbe49,0x66eaff,0x88ffd9,0x42e4f9,0xffb12c,0x85ffda,0xffb74f]
glassTint[12]=0x4affff
const skins=[
 // Shell and edge colours, profile, silhouette length, aperture width, viewmodel zoom
 [0xea713d,0xffc141,.138,1,.057,56],
 [0xe9f6ff,0x239dd4,.136,1.34,.074,20],
 [0x469a86,0xd0eaba,.127,1.13,.063,37],
 [0x14b8cf,0xf4ffff,.12,.741,.048,59],
 [0xf4a32a,0xffdb80,.189,1.05,.067,58],
 [0x7366e5,0x7dffdc,.178,.953,.068,58],
 [0xd2294b,0xffb643,.185,.87,.066,57]
]

skins[12]=[0xe5ebff,0x40fafa,.15,1.03,.057,54]

// The same beveled energy frame is used in both views.
export function panel(metal,glow,glass){
 const b=new Batch(),root=new T.Group()
 const rail=(color,x,y,w,h,z=0,angle=0,mat=metal)=>b.add(mat,color,x,y,z,w,h,.042,0,0,angle,soft)
 for(const s of [-1,1]){
  rail(black,s*.43,0,.064,.43)
  rail(0x368da8,s*.43,0,.045,.39,.008)
  rail(0x48faff,s*.402,0,.007,.367,.018,0,glow)
  rail(black,0,s*.256,.74,.045)
  rail(0x69ffff,0,s*.238,.68,.006,.01,0,glow)
  for(const k of [-1,1]){
   rail(slate,s*.393,k*.224,.113,.055,.008,-s*k*.72)
   rail(gold,s*.394,k*.224,.047,.012,.021,-s*k*.72)
  }
  for(let j=0;j<5;j++)rail(j===4?gold:0x9efaff,s*.376,(j-2)*.041,j===2?.031:.015,.004,.004,0,glow)
  rail(black,s*.23,-.204,.16,.096,.026)
  for(let j=0;j<3;j++)rail(edge,s*(.205+j*.027),-.196,.009,.04,.035,-s*.5)
 }
 rail(slate,0,-.235,.44,.101,.02)
 rail(black,0,-.216,.23,.045,.03)
 for(let i=-4;i<=4;i++)rail(0x53faff,i*.021,-.212,.015,.016,.045,-.24,glow)
 b.finish(root,false)
 if(glass)root.add(new T.Mesh(new T.PlaneGeometry(.84,.49),glass))
 return root
}
function viewShield(m){
 const sleeve=new T.MeshStandardMaterial({vertexColors:true}),cuff=sleeve.clone()
 const glass=new T.MeshBasicMaterial({color:0x4adeff,transparent:true,opacity:.085,depthWrite:false})
 const root=panel(new T.MeshStandardMaterial({vertexColors:true}),m.glow,glass)
 const b=new Batch()
 for(const s of [-1,1]){
  b.add(sleeve,white,s*.25,-.316,.18,.117,.28,.124,-.71,0,s*.32,cyl(12))
  b.add(cuff,white,s*.229,-.246,.118,.124,.04,.13,-.71,0,s*.32,cyl(12))
  b.add(m.flat,black,s*.215,-.206,.074,.133,.134,.131,0,0,0,orb(12))
 }
 b.finish(root,false)
 return {root,flash:new T.Group(),ticks:new T.Group(),aimFov:61,sleeve,cuff}
}
export function viewWeapon(idx,m){
 if(idx===11)return viewShield(m)
 const [paint,trim,width,length,radius,aimFov]=skins[idx]
 const root=new T.Group(),b=new Batch()
 const carapace=new T.MeshStandardMaterial({vertexColors:true,roughness:.41,metalness:.21})
 const box=(col,x,y,z,w,h,d,rx=0,ry=0,rz=0,geo=soft,mat=carapace)=>b.add(mat,col,x,y,z,w,h,d,rx,ry,rz,geo)
 const glow=(col,x,y,z,w,h,d,rz=0)=>box(col,x,y,z,w,h,d,0,0,rz,soft,m.glow)
 const tube=(col,x,y,z,w,d,n=14)=>box(col,x,y,z,w,d,w,PI/2,0,0,cyl(n))
 const hand=idx===3?-.53:-.68
 const sleeve=carapace.clone(),cuff=carapace.clone()
 // A padded sleeve with a team stripe and rounded mitten.
 box(0xffffff,-.25,-.339,hand+.214,.172,.579,.159,-.88,-.43,-.5,cyl(12,.85),sleeve)
 box(0xffffff,-.17,-.25,hand+.108,.154,.052,.155,-.91,-.43,-.5,cyl(12),cuff)
 box(slate,-.134,-.226,hand+.077,.16,.108,.151,-.91,-.43,-.5,cyl(12))
 box(black,-.063,-.173,hand+.019,.16,.159,.194,-.48,.2,-.12,orb(12))
 for(let j=0;j<4;j++)box(j?slate:black,-.073,-.144,hand-.063+j*.039,.067,.12,.048,.12,0,-.27,orb())
 box(0x50647e,-.079,-.119,hand+.023,.059,.062,.152,.27,.02,.11,orb(12))
 box(slate,.043,-.244,-.261,.138,.247,.163,.34,-.07,-.27,orb())
 box(0xffffff,.13,-.392,-.132,.204,.449,.172,.73,.1,-.41,orb(),sleeve)
 const half=width/2,Z=idx===1?-.391:-.353
 box(black,0,-.134,-.333,width,.151,.426)
 box(paint,0,-.119,-.33,width+.006,.104,.384)
 box(slate,0,-.085,-.346,width*.95,.052,.371)
 box(black,0,-.061,-.33,width*.69,.032,.33)
 box(black,0,-.137,-.185,width+.01,.121,.092)
 box(trim,0,-.127,-.183,width+.014,.038,.023)
 box(slate,0,-.113,-.134,width*.82,.085,.014)
 box(black,0,-.113,-.126,width*.59,.053,.008)
 for(let j=-1;j<=1;j++)glow(j===0?glassTint[idx]:trim,j*width*.14,-.109,-.121,.012,.012,.004)
 for(let side of [-1,1]){
  box(black,side*half,-.117,-.311,.012,.052,.145)
  for(let j=0;j<3;j++)box(j===1?trim:edge,side*(half+.006),-.116,-.266-j*.032,.007,.031,.016,.25)
  tube(edge,side*half*.75,-.093,-.135,.014,.014,8)
 }
 if(idx===12){
  tube(black,0,-.13,-.746,.106,.57)
  tube(trim,0,-.13,-.764,.11,.49)
  for(let j=0;j<6;j++)tube(j%2?slate:paint,0,-.13,-.559-j*.078,.145,.033)
  for(const side of [-1,1]){
   box(paint,side*.086,-.126,-.685,.066,.127,.452)
   box(0x393376,side*.085,-.066,-.68,.047,.038,.38)
   glow(trim,side*.085,-.044,-.68,.018,.009,.301)
   for(let j=0;j<4;j++)glow(trim,side*.077,-.126,-.23-j*.042,.012,.035,.016)
  }
  tube(black,0,-.13,-.981,.172,.092)
  tube(trim,0,-.13,-1.019,.177,.022)
 }else if(idx===6){
  // Twin crimson shrouds and an illuminated amber ridge.
  for(const side of [-1,1]){
   const x=side*.049
   tube(black,x,-.124,-.686,.108,.411,16)
   tube(paint,x,-.124,-.656,.112,.29,16)
   for(const z of [-.83,-.8,-.559])tube(trim,x,-.124,z,.117,.018)
   box(slate,side*.083,-.15,-.62,.072,.09,.176,0,0,0,pillow)
   for(let j=0;j<5;j++)box(j===2?trim:black,side*.119,-.15,-.558-.03*j,.009,.064,.015,-.3)
   for(let j=0;j<3;j++){
    box(trim,side*.102,-.137,-.343+.038*j,.032,.087,.032,.2,0,0,cyl(10))
    box(0x971f33,side*.102,-.118,-.34+.038*j,.033,.054,.033,.2,0,0,cyl(10))
   }
  }
  box(slate,0,-.083,-.64,.06,.049,.36)
  glow(trim,0,-.056,-.79,.02,.02,.05)
 }else if(idx===5){
  // Comet arcade skin, with orbit bands and a luminous star panel.
  tube(black,0,-.188,-.546,.292,.69,24)
  tube(paint,0,-.188,-.577,.307,.541,24)
  for(let j=0;j<4;j++){
   tube(j%2?trim:slate,0,-.188,-.303-.159*j,.322,.033,24)
  }
  tube(black,0,-.188,-.868,.352,.121,16)
  tube(trim,0,-.188,-.941,.354,.027,16)
  for(let i of [-1,1]){
   box(0x4134a8,i*.123,-.12,-.44,.121,.17,.317,.02,0,0,pillow)
   for(let j=0;j<3;j++)glow(trim,.145*i,-.138,-.274-.01*j,.014,.054,.009,.5*j)
  }
 }else{
  const len=length-.575
  box(idx===4?slate:paint,0,-.128,-.464-len/2,width*.85,.115,len)
  box(black,0,-.081,-.453-len/2,width*.66,.028,len)
  tube(slate,0,-.129,-length+.08,width*.43,.188)
  tube(black,0,-.129,-length+.026,width*.55,.099)
  tube(trim,0,-.129,-length+.054,width*.57,.012)
  for(let i of [-1,1]){
   box(slate,.415*i*width,-.139,-.46-len*.5,.015,.04,len*.92)
   for(let j=0;j<Math.floor(len/.046);j++)box(black,.413*i*width,-.1,-.494-j*.046,.015,.035,.024,.36)
   box(trim,.25*i*width,-.067,-.459-len*.5,.011,.006,len*.92)
  }
 }
 if(idx===4){
  box(slate,-.092,-.193,-.372,.143,.159,.237,0,0,.05)
  box(paint,-.154,-.176,-.377,.036,.131,.202)
  for(let j=0;j<7;j++)box(j%2?black:gold,-.117,-.11,-.295-j*.026,.099,.041,.024,0,0,-.4)
 }
 if(idx===1||idx===2||idx===0){
  // Luminous concentric rings are readable at both hip and zoom scale.
  const n=idx===1?9:idx===2?5:3
  for(let i=0;i<n;i++){
   let geo=donut(radius,i===0?.011:.0085,idx===2?8:48)
   box(i===1?trim:i===2?paint:i===0?black:slate,0,0,Z-i*.013,1,1,1,0,0,idx===2?PI/8:0,geo)
  }
  for(let i of [-1,1]){
   box(paint,i*(radius+.012),0,Z-.015,.043,.045,.04,0,0,PI/2,cyl(16))
   box(slate,i*(radius+.032),0,Z-.015,.048,.014,.048,0,0,PI/2,cyl(16))
   box(black,i*radius*.7,-radius*.75,Z-.02,.036,.036,.081)
  }
  box(slate,0,radius+.012,Z-.019,.049,.024,.049,0,0,0,cyl(12))
  for(let j=0;j<12;j++)glow(j%3===0?glassTint[idx]:edge,radius*sin(j*PI/6),radius*cos(j*PI/6),Z+.011,.0017,j%3===0?.008:.004,.002,-j*PI/6)
 }else{
  const height=idx===3?.045:.05
  for(let i of [-1,1]){
   box(slate,i*radius,-.011,Z,.019,height+.078,.046)
   box(black,i*(radius+.014),-.024,Z,.021,.055,.052)
   glow(trim,i*radius,-.005,Z+.024,.004,.04,.004)
   if(idx===3)box(paint,i*.042,.056,Z,.026,.036,.03,0,0,-i*.47,cyl(5,.16))
  }
  {
   box(paint,0,height+.009,Z,radius*2+.019,.019,.045)
   box(slate,0,height+.003,Z+.008,radius*2-.01,.013,.036)
  }
  box(black,0,-.052,Z,radius*2+.046,.031,.1)
  glow(glassTint[idx],0,-.049,Z+.05,.019,.004,.005)
 }
 b.finish(root,false)
 {
  let lens=new T.Mesh(idx===3||idx===4?new T.PlaneGeometry(radius*1.7,.085):new T.CircleGeometry(radius-.008,40),
   new T.MeshBasicMaterial({color:glassTint[idx],transparent:true,opacity:.062,depthWrite:false}))
  lens.position.set(0,0,Z);root.add(lens)
 }
 const ticks=new T.Group()
 if(idx===1||idx===2){
  for(let j=0;j<4;j++){
   let a=j*PI/2
   b.add(m.glow,black,.031*sin(a),.031*cos(a),Z+.013,.00043,.051,.00015,0,0,-a)
   for(let k=1;k<5;k++)b.add(m.glow,black,.012*k*sin(a),.012*k*cos(a),Z+.013,k===2?.005:.003,.00043,.0002,0,0,-a)
  }
  b.finish(ticks,false);root.add(ticks)
 }
 let flash=new T.Group();root.add(flash);flash.position.set(0,-.128,-length-.039)
 for(let j=0;j<8;j++)b.add(m.glow,idx===12?0x65ffff:j%3?0xffb225:0xfff3bb,0,0,-.02,.031,.135+.131*sin(j*2),.028,0,0,j*PI/4,cyl(5,0))
 b.add(m.glow,0xffffed,0,0,0,.124,.13,.112,0,0,0,orb())
 b.finish(flash,false);flash.visible=false;root.visible=false
 return {root,flash,ticks,aimFov,sleeve,cuff}
}
