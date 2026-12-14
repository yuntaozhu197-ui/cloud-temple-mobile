import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {Batch,PI,orb,cyl,sin,cos} from './art.js'
export {guns} from './weapons.js'

const black=0x131b2d, slate=0x34435b, edge=0x9aaac1, white=0xe4edf7, gold=0xffb52d
const soft=new RoundedBoxGeometry(1,1,1,1,.12), pillow=new RoundedBoxGeometry(1,1,1,2,.3)
const donut=(radius,thickness,facets=40)=>new T.TorusGeometry(radius,thickness,8,facets)
const glassTint=[0xffbe49,0x66eaff,0x88ffd9,0x42e4f9,0xff815d,0xffb12c]
const skins=[
 // Shell and edge colours, profile, silhouette length, aperture width, viewmodel zoom
 [0xea713d,0xffc141,.138,1,.057,56],
 [0xe9f6ff,0x239dd4,.136,1.34,.074,20],
 [0x469a86,0xd0eaba,.127,1.13,.063,37],
 [0x14b8cf,0xf4ffff,.12,.741,.048,59],
 [0xc63b42,0xf2b05f,.16,.88,.062,61],
 [0xf4a32a,0xffdb80,.189,1.05,.067,58]
]

export function viewWeapon(idx,m){
 const [paint,trim,width,length,radius,aimFov]=skins[idx]
 const root=new T.Group(),b=new Batch()
 const carapace=new T.MeshStandardMaterial({vertexColors:true,roughness:.41,metalness:.21})
 const box=(col,x,y,z,w,h,d,rx=0,ry=0,rz=0,geo=soft,mat=carapace)=>b.add(mat,col,x,y,z,w,h,d,rx,ry,rz,geo)
 const glow=(col,x,y,z,w,h,d,rz=0)=>box(col,x,y,z,w,h,d,0,0,rz,soft,m.glow)
 const tube=(col,x,y,z,w,d,n=14)=>box(col,x,y,z,w,d,w,PI/2,0,0,cyl(n))
 const hand=idx===3?-.53:idx===4?-.58:-.68
 // A padded sleeve with a team stripe and rounded mitten.
 box(0x2675ba,-.25,-.339,hand+.214,.172,.579,.159,-.88,-.43,-.5,cyl(12,.85))
 box(white,-.17,-.25,hand+.108,.154,.052,.155,-.91,-.43,-.5,cyl(12))
 box(slate,-.134,-.226,hand+.077,.16,.108,.151,-.91,-.43,-.5,cyl(12))
 box(black,-.063,-.173,hand+.019,.16,.159,.194,-.48,.2,-.12,orb(12))
 for(let j=0;j<4;j++)box(j?slate:black,-.073,-.144,hand-.063+j*.039,.067,.12,.048,.12,0,-.27,orb())
 box(0x50647e,-.079,-.119,hand+.023,.059,.062,.152,.27,.02,.11,orb(12))
 box(slate,.043,-.244,-.261,.138,.247,.163,.34,-.07,-.27,orb())
 box(0x1c67a5,.13,-.392,-.132,.204,.449,.172,.73,.1,-.41,orb())
 const half=width/2,Z=idx===1?-.391:idx===4?-.467:-.353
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
 if(idx===4){
  // Warm enamel double pods with a low, open sight.
  for(let i of [-1,1]){
   tube(slate,.047*i,-.118,-.673,.094,.404)
   tube(paint,.047*i,-.118,-.821,.105,.081)
   tube(trim,.047*i,-.118,-.798,.108,.016)
   tube(black,.047*i,-.118,-.865,.099,.035)
   for(let j=0;j<4;j++)tube(j===3?trim:paint,.083*i,-.129,-.286-j*.043,.054,.036)
  }
  box(black,0,-.184,-.608,.176,.068,.22)
 }else{
  const len=length-.575
  box(idx===5?slate:paint,0,-.128,-.464-len/2,width*.85,.115,len)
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
 if(idx===5){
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
  const height=idx===4?.024:idx===3?.045:.05
  for(let i of [-1,1]){
   box(slate,i*radius,-.011,Z,.019,height+.078,.046)
   box(black,i*(radius+.014),-.024,Z,.021,.055,.052)
   glow(trim,i*radius,-.005,Z+.024,.004,.04,.004)
   if(idx===3)box(paint,i*.042,.056,Z,.026,.036,.03,0,0,-i*.47,cyl(5,.16))
   if(idx===4)glow(gold,i*radius,.025,Z+.024,.013,.01,.003)
  }
  if(idx!==4){
   box(paint,0,height+.009,Z,radius*2+.019,.019,.045)
   box(slate,0,height+.003,Z+.008,radius*2-.01,.013,.036)
  }
  box(black,0,-.052,Z,radius*2+.046,.031,.1)
  glow(glassTint[idx],0,-.049,Z+.05,.019,.004,.005)
 }
 b.finish(root,false)
 if(idx!==4){
  let lens=new T.Mesh(idx===3||idx===5?new T.PlaneGeometry(radius*1.7,.085):new T.CircleGeometry(radius-.008,40),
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
 for(let j=0;j<8;j++)b.add(m.glow,j%3?0xffb225:0xfff3bb,0,0,-.02,.031,.135+.131*sin(j*2),.028,0,0,j*PI/4,cyl(5,0))
 b.add(m.glow,0xffffed,0,0,0,.124,.13,.112,0,0,0,orb())
 b.finish(flash,false);flash.visible=false;root.visible=false
 return {root,flash,ticks,aimFov}
}
export function soldier(team,m,variant=0){
 const group=new T.Group(),body=new T.Group(),torso=new T.Group(),limbs=[],knees=[]
 group.add(body);body.add(torso);torso.position.y=.734
 const b=new Batch(),hood=team?0xe83640:0x167deb,dark=team?0x82172f:0x153779
 const stripe=m.glow.clone(),uniform=m.flat.clone()
 const fur=(team?[0xf78b36,0xe2ad79,0xda6931]:[0x63799b,0xcbd5ed,0x475981])[variant]
 const stripes=team?0xb14722:0x263a62,cream=0xfff1d7
 const part=(col,x,y,z,w,h,d,rx=0,ry=0,rz=0,g=soft,sh=uniform)=>b.add(sh,col,x,y,z,w,h,d,rx,ry,rz,g)
 const blob=(col,x,y,z,w,h,d,rx=0,rz=0,m=uniform)=>part(col,x,y,z,w,h,d,rx,0,rz,orb(12),m)
 // Two original crews: blue harbour patrol cats and red-kerchief bandits.
 const head=new T.Group(),eyes=new T.Group(),tail=new T.Group()
 head.position.set(0,.833,-.025);torso.add(head);head.add(eyes)
 const ball=new T.SphereGeometry(.5,22,15)
 part(fur,0,0,0,.805,.658,.697,0,0,0,ball)
 blob(cream,0,-.102,-.194,.70,.405,.423)
 for(let i of [-1,1]){
  part(fur,i*.277,.247,.023,.321,.36,.245,0,0,-i*.35,cyl(7,.07))
  part(0xff9b9c,i*.284,.266,-.063,.182,.225,.07,0,0,-i*.35,cyl(7,.06))
  for(let j of [0,1])blob(stripes,i*.35,.052-j*.092,.077,.124,.044,.27,0,.21*i)
  blob(cream,i*.093,-.111,-.372,.232,.148,.091)
  blob(0xff9d8b,i*.243,-.096,-.316,.102,.048,.033)
  for(let j of [-1,1])part(0x493540,i*.306,-.116+j*.032,-.339,.213,.012,.012,0,i*.3,i*j*.23)
  part(0x482634,i*.036,-.107,-.419,1,1,1,0,0,PI,new T.TorusGeometry(.036,.008,5,12,PI))
 }
 blob(0x522437,0,-.071,-.421,.081,.047,.038)
 if(team){
  // Wide dark domino mask, red knit cap and knotted scarf.
  part(black,0,.024,-.249,.789,.227,.232,0,0,0,pillow)
  for(let sign of [-1,1])blob(black,.168*sign,.017,-.33,.312,.247,.103,0,sign*.21)
  blob(hood,0,.238,.02,.708,.257,.61,-.12,.10)
  blob(dark,0,.193,-.008,.744,.129,.664,-.08,.098)
  part(gold,.055,.192,-.344,.125,.092,.024,0,0,.12)
  part(black,.055,.192,-.36,.066,.05,.015,0,0,.12)
  blob(hood,.239,.321,.17,.152,.15,.154)
  for(let i of [-1,1])blob(hood,.334,-.217,.21,.126,.151,.365,.16,i*.34)
  part(dark,0,.07,.319,.4,.16,.062,0,0,0,pillow)
 }else{
  // Patrol cap, enamel shield and headset.
  part(dark,0,.212,0,.678,.131,.666,0,0,-.04,cyl(22,1.1))
  blob(hood,0,.277,-.036,.738,.174,.66,-.1,-.045)
  blob(black,0,.155,-.292,.681,.063,.387,-.091)
  blob(gold,0,.19,-.304,.602,.034,.175)
  part(gold,0,.247,-.371,.137,.044,.141,PI/2,0,PI,cyl(5))
  part(dark,0,.251,-.399,.067,.059,.017,0,0,PI/4)
  for(let i of [-1,1]){
   part(dark,i*.37,.025,.021,.218,.084,.217,0,0,PI/2,cyl(14))
   part(0x60faff,i*.416,.025,.021,.129,.016,.13,0,0,PI/2,cyl(14),stripe)
  }
  part(slate,-.344,-.054,-.19,.023,.025,.397,-.311,.2)
  blob(black,-.298,-.123,-.371,.094,.055,.048)
 }
 b.finish(head,false)
 for(let i of [-1,1]){
  const z=team?-.382:-.339
  blob(0x211827,.15*i,.023,z,.185,.201,.064,0,i*.14)
  blob(0xfff8de,.15*i,.018,z-.019,.16,.175,.046)
  blob(team?0xffbf31:0x38cfe7,.137*i,.018,z-.046,.112,.15,.025,0,0,stripe)
  blob(black,.136*i,.021,z-.061,.069,.12,.019)
  blob(0xffffff,.136*i-.019,.055,z-.073,.039,.046,.012,0,0,stripe)
  blob(team?hood:0x192340,.15*i,.109,z-.052,.188,.041,.038,0,i*(team?.31:.17))
 }
 b.finish(eyes,false)
 tail.position.set(0,.108,.165);torso.add(tail)
 for(let j=0;j<8;j++){
  const theta=j*.28
  blob(j===7?cream:j%3===0?stripes:fur,-.17*sin(theta),-.116*sin(theta*1.76),.088+.078*j,.123,.135,.163)
 }
 b.finish(tail,false)
 // Bright team jacket and pack with paw insignia.
 blob(dark,0,.015,0,.567,.283,.422)
 part(hood,0,.274,0,.59,.649,.472,0,0,0,pillow)
 part(black,0,.093,0,.605,.097,.485)
 blob(team?hood:0x78caff,0,.543,-.048,.636,.164,.552)
 if(team){
  part(hood,0,.455,-.249,.29,.261,.042,0,0,PI/4)
  for(let j of [-1,1])part(cream,.052*j,.46,-.279,.135,.033,.015,0,0,j*.52)
 }else{
  part(gold,-.141,.39,-.251,.111,.033,.13,PI/2,0,PI,cyl(5))
  part(white,.145,.41,-.255,.127,.038,.024)
 }
 part(white,0,.117,-.238,.127,.085,.037)
 part(team?0x3d2432:slate,0,.319,.249,.515,.508,.226,0,0,0,pillow)
 part(dark,0,.227,.351,.431,.271,.081)
 part(hood,0,.442,.351,.414,.127,.069,0,0,0,soft,stripe)
 if(team){
  for(let i of [-1,1])part(cream,.068*i,.245,.401,.16,.048,.027,0,0,i*.56)
  part(cream,0,.175,.402,.19,.027,.028)
 }else{
  part(gold,0,.217,.4,.194,.036,.194,PI/2,0,PI,cyl(5))
  blob(dark,0,.212,.425,.091,.067,.016)
  for(let i=-1;i<=1;i++)blob(dark,i*.044,.263-.014*Math.abs(i),.426,.03,.032,.012)
 }
 for(let i of [-1,1]){
  part(slate,i*.183,.339,-.211,.074,.361,.054,0,0,i*.14)
  blob(hood,i*.303,.372,-.092,.244,.308,.268,.58,i*.26)
  part(hood,i*.31,.337,-.138,.255,.056,.272,.64,0,i*.15,cyl(12),stripe)
  blob(dark,i*.22,.297,-.275,.194,.417,.198,-1.65,-i*.84)
  blob(black,i<0?.007:.16,.315,i<0?-.595:-.393,.181,.182,.236)
 }
 part(slate,.098,.388,-.568,.16,.173,.614)
 part(hood,.098,.412,-.576,.171,.067,.498)
 part(black,.098,.391,-.886,.124,.178,.123,PI/2,0,0,cyl(10))
 part(gold,.098,.391,-.982,.108,.022,.11,PI/2,0,0,cyl(10))
 part(black,.098,.482,-.537,.114,.103,.108)
 b.finish(torso,false)
 for(let i of [-1,1]){
  let thigh=new T.Group(),knee=new T.Group()
  body.add(thigh);thigh.add(knee);limbs.push(thigh);knees.push(knee)
  thigh.position.set(i*.157,.71,0)
  knee.position.set(0,-.322,0)
  blob(dark,0,-.147,0,.295,.493,.306)
  part(slate,i*.106,-.189,.014,.083,.174,.212)
  b.finish(thigh,false)
  blob(hood,0,-.092,0,.251,.357,.26)
  part(black,0,-.247,-.029,.261,.274,.354,0,0,0,pillow)
  part(hood,0,-.253,-.107,.264,.084,.232)
  part(white,0,-.344,-.058,.267,.07,.384)
  b.finish(knee,false)
 }
 let shadow=new T.Mesh(new T.PlaneGeometry(1.48,1.18),m.ao.clone())
 shadow.material.vertexColors=false;shadow.rotation.x=-PI/2;shadow.position.y=.042;group.add(shadow)
 return {group,body,torso,limbs,knees,uniform,stripe,head,eyes,tail,flash:0}
}
