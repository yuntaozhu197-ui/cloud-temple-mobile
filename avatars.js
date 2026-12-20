import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {cyl,PI,sin,cos,paint,clamp} from './art.js'
import {crew} from './crew.js'
import {studio,node,wash,spot,edge} from './sculpt.js'
const ink=0x181b30,milk=0xfffbf0,gold=0xffbd48,silver=0xbfcfe7
const ellipses=[new T.SphereGeometry(.5,12,8),new T.SphereGeometry(.5,28,18)]
const boxes=[new RoundedBoxGeometry(1,1,1,1,.23),new RoundedBoxGeometry(1,1,1,3,.23)]
const bolt=new T.Shape()
;[[.06,.52],[-.33,-.05],[-.066,-.05],[-.147,-.49],[.32,.12],[.043,.12],[.21,.52]].forEach(([x,y],i)=>bolt[i?'lineTo':'moveTo'](-x,y))
const spark=new T.Shape()
for(let j=0;j<10;j++){
 const a=j*PI/5,r=j%2?.24:.5
 spark[j?'lineTo':'moveTo'](r*sin(a),r*cos(a))
}
const [lightning,star]=[bolt,spark].map(shape=>new T.ExtrudeGeometry(shape,{depth:.08,bevelEnabled:true,bevelSegments:2,bevelSize:.022,bevelThickness:.02}))
let shade
const signs=[-1,1]
export function avatar(skin,faction,preview=false,unarmed=false){
 const {fur,light,coat,trim}=crew[skin]
 const cat=skin===0,bun=skin===1,avi=skin===2,wolf=skin===3,dino=skin===4,panda=skin===5
 const team=faction?0xf24042:0x148afb,deep=faction?0x942638:0x13428c
 const {put,loft,sweep,finish,mats,furMat,cloth,leather,brass,rubber,glass,stripe,lens}=studio(preview,skin)
 const group=node(),body=node(group),hips=node(body),torso=node(body,0,.398,0),head=node(torso,0,1.006,-.016)
 torso.scale.set(1.09,1,1.04)
 const eyeY=[.008,.013,.016,.022,.067,.005][skin],eyes=node(head,0,eyeY)
 const tail=node(hips,0,.035,.142),silk=node(torso,-.21,.482,.164),tip=node(silk,-.152,0,.206)
 const ears=[],legs=[],arms=[],wings=[]
 head.scale.set([1.48,1.37,1.4,1.39,1.46,1.49][skin],bun?1.19:1.29,1.34)
 const sphere=ellipses[+preview],box=boxes[+preview]
 const ball=(col,x,y,z,w,h,d,rz=0,rx=0,m=furMat,ry=0)=>put(sphere,col,m,x,y,z,w,h,d,rx,ry,rz)
 const patch=(col,x,y,z,w,h,d,rz=0,rx=0,m=cloth,ry=0)=>put(box,col,m,x,y,z,w,h,d,rx,ry,rz)
 const thread=(col,pts,w=.006,m=cloth)=>sweep(pts.map(p=>[...p,w]),col,m,null,preview?7:5,preview?3:1)
 const rim=(col,x,y,z,w,h,d,m=cloth)=>loft([[-.5,.93],[-.38,1],[.28,1],[.5,.93]].map(([a,k])=>[y+h*a,w*k,d*k,x,z]),col,m)
 const badge=(shape,col,x,y,z,size,m=brass,ry=0,rz=0)=>put(shape,col,m,x,y,z,size,size,size,0,ry,rz)
 const glint=(x,y,z,w,h)=>ball(0xffffff,x,y,z,w,h,.005,0,0,stripe)
 const faceWidth=[1.04,.962,.994,.965,1,1.04][skin]
 const cheeks=[.015,.006,.009,.006,.018,.012][skin]
 // Broad temples, cheek pads, projected nose bridge and a tucked chin.
 const skull=[[-.356,.001,.002,0,-.026],[-.339,.145,.149,0,-.039],[-.29,.269,.258,0,-.036],
 [-.219,.347,.315,0,-.023],[-.132,.396+cheeks,.355,0,-.011],[-.039,.412,.375,0,-.003],
 [.059,.399,.375,0,.003],[.16,.373,.35,0,.011],[.252,.319,.3,0,.016],[.323,.214,.216,0,.019],[.357,.117,.127,0,.02],[.368,.001,.002,0,.02]]
 loft(skull,0xffffff,furMat,(c,p,a)=>{
  p[0]*=faceWidth
  const x=Math.abs(p[0]),y=p[1],front=clamp(cos(a)*2),back=1-front
  const pad=spot(x-.062,y+.107,wolf?.112:.099,.078)
  if(bun)p[2]-=.021*front*spot(x,y+.186,.147,.082)
  p[2]-=front*((wolf?.139:bun?.071:dino?0:.102)*pad+.027*spot(x-.255,y+.099,.092,.083))
  c.set(fur)
  if(wolf){
   wash(c,0x7889a6,.83*spot(x-.307,y+.01,.13,.22))
   wash(c,0xb5c4db,front*edge(.16-y-1.4*x,.14)*.78)
   const border=-.09+.092*spot(x,y,.085,1)+.079*spot(x-.34,y,.088,1)-.105*back
   wash(c,light,edge(border-y,.036))
  }
  if(cat){
   const band=.058*spot(x,y,.128,1)-.102+.04*spot(x-.304,y,.113,1)
   wash(c,light,edge(band-y-.068*back,.028))
   for(let k=0;k<3;k++){
    const side=spot(x-.341-.055*back,y-.121+.068*k+.15*(.365-x),.065,.021)
    wash(c,0xba4821,side*.93)
   }
   const blaze=spot(x-.097,y-.213-.38*x,.021,.135)+spot(x,y-.184,.023,.115)
   wash(c,0xb14f20,.89*blaze)
  }else if(bun){
   wash(c,0xf4d9df,.4*back)
   wash(c,0xffb0b8,.48*spot(x-.236,y+.09,.092,.054)*front)
  }else if(avi){
   const curve=-.126+.047*spot(x,y,.15,1)+.17*spot(x-.352,y,.079,1)
   const under=spot(x-.215+.27*y,y+.025,.128,.14)
   wash(c,0x8e2c21,edge(under-.3,.18)*front)
   wash(c,light,edge(curve-y-.148*back,.036))
   wash(c,light,edge(.045-x+.09*y,.025)*front*edge(.178-y,.028))
   wash(c,light,edge(spot(x-.163,y-.143+.29*(x-.16),.077,.033)-.48,.27)*front)
  }else if(panda){
   const mask=spot(x-.189+.426*y,y+.019,.125,.151)
   wash(c,0x202037,edge(mask-.356,.125)*front)
   wash(c,0x494558,.55*mask*front)
  }else if(dino){
   wash(c,light,edge(-.135-y-.063*back+.024*cos(22*x),.024))
   for(let k=0;k<3;k++)wash(c,0xe74383,edge(spot(x-.286-.031*k,y+.056-.021*(k%2),.013,.016)-.42,.38)*front)
  }
  const blush=spot(x-(dino?.287:.268),y+(dino?.055:.092),.067,.038)
  wash(c,bun?0xff759c:0xff947c,front*blush*(wolf?.21:panda?.045:.6))
  c.multiplyScalar((1-.19*spot(x-.181,y-eyeY,.102,.097)*front)*(1-.29*edge(y-.168,.21)*(bun||dino?.18:1))*(1-.19*edge(-.223-y,.15)))
 },preview?136:60,preview?8:3)
 // Silhouette, coat markings, brows and headgear are specific to each species.
 if(wolf){
  for(const i of signs){
   for(let j=0;j<3;j++){
    const y=.018-j*.062,z=-.065+j*.036
    sweep([[i*.257,y-.05,z,.032],[i*.321,y-.025,z,.089,.132],[i*.393,y-.023,z+.051,.057,.098],[i*(.486-j*.031),y+.052-.045*j,z+.199,.001]],j===0?0x7e93ae:j===1?0xc6d6ee:light,furMat,(c,v)=>c.multiplyScalar(.75+.39*v))
   }
   sweep([[i*.094,.096,-.36,.002],[i*.155,.13,-.348,.017],[i*.219,.151,-.304,.014],[i*.265,.154,-.264,.001]],0xc8dcf1)
  }
  loft([[.155,.389,.362,0,.005],[.165,.397,.371,0,.005],[.229,.365,.339,0,.005],[.251,.345,.323,0,.005],[.255,.335,.312,0,.005]],0x15274b,cloth,(c,p,a,v)=>{
   p[1]+=.019*cos(a*2)
   if(v<.15)wash(c,0x4869ae,.91)
  })
  for(const i of signs){
   thread(0x40cfea,[[i*.076,.204,-.359],[i*.19,.181,-.317],[i*.305,.167,-.236],[i*.37,.162,-.127]],.005)
   for(let j=0;j<2;j++)patch(0x2587bf,i*(.24+j*.029),.201,-.28+j*.027,.017,.045,.013,-i*.48,0,cloth,-i*.81)
   sweep([[0,.19,.32,.034],[i*.087,.16,.385,.069],[i*.157,.035,.443,.042],[i*.243,.008,.46,.002]],coat,cloth)
  }
  badge(lightning,0x0f1634,.007,.22,-.364,.158,leather)
  badge(lightning,trim,0,.22,-.379,.15,stripe)
  for(let j=0;j<4;j++){
   const x=-.19+.101*j,h=.42-.033*Math.abs(j-1)
   sweep([[x+.062,.267,-.095,.022],[x+.004,.323,-.13,.085,.119],[x-.046,h-.046,-.176,.065,.082],[x-.161,h+.02,-.139,.001]],j===0?0x9aabc8:0xe3ebfa,furMat,(c,v,a)=>c.multiplyScalar(.63+.43*v+.04*cos(a)))
  }
 }
 if(cat){
  // Officer cap with a raised rope band, sculpted peak and anchor.
  loft([[.224,.274,.251],[.24,.325,.311],[.287,.331,.326],[.327,.373,.351],[.376,.37,.341],[.431,.298,.27],[.46,.16,.139],[.464,.001,.001]].map(([y,w,d])=>[y,w,d,0,-.046]),0x193472,cloth,(c,p,a,v)=>{
   p[1]+=.056*p[0]+.042*cos(a)*v*clamp(6*(1-v))
   if(v<.36)wash(c,0x12203c,1)
  })
  ball(0x111830,0,.214,-.307,.619,.066,.327,.04,-.097,leather)
  for(const i of signs){
   thread(gold,[[0,.267,-.374],[i*.15,.268+i*.009,-.346],[i*.273,.29+i*.016,-.241]],.011,brass)
   ball(gold,i*.27,.29+i*.016,-.245,.047,.05,.041,0,0,brass)
   for(let j=0;j<2;j++)sweep([[i*.263,-.096-j*.043,-.318,.004],[i*.354,-.086-j*.052,-.313,.006],[i*(.467-j*.026),-.063-j*.083,-.331,.001]],0x6b362a)
  }
  patch(0x132040,0,.356,-.38,.137,.136,.062,PI*.25,0,leather)
  patch(gold,0,.358,-.403,.144,.144,.025,PI*.25,0,brass)
  patch(0x102655,0,.358,-.419,.116,.116,.017,PI*.25)
  thread(gold,[[0,.389,-.436],[0,.33,-.436]],.008,brass)
  thread(gold,[[-.038,.352,-.436],[0,.328,-.436],[.038,.352,-.436]],.009,brass)
  ball(gold,0,.394,-.435,.031,.031,.019,0,0,brass)
 }else if(bun){
  for(const i of signs){
   const side=i*PI/2
   sweep([[-i*.023,.393,.011,.031,.046],[i*.247,.342,.01,.035,.066],[i*.393,.203,0,.037,.074],[i*.423,.043,0,.021,.066]],0x41cdbc,leather)
   for(let j=0;j<3;j++)put(cyl(preview?40:18),[0x273650,0x42cdbd,0x9afce0][j],j===0?rubber:leather,i*[.38,.436,.483][j],.016,0,[.328,.341,.257][j],[.093,.079,.026][j],[.328,.341,.257][j],0,0,side)
   badge(star,gold,i*.51,.014,0,.189,brass,side,.25)
   for(let k=-1;k<=1;k++)ball(milk,i*.451,-.009+k*.024,-.171,.016,.012,.011)
  }
  for(let j=-1;j<=1;j++)sweep([[j*.052,.255,-.192,.056],[j*.057,.301,-.213,.042],[j*.064-.051,.378-.023*Math.abs(j),-.17,.001]],milk)
 }else if(avi){
  loft([[.148,.391,.362],[.158,.396,.37],[.198,.38,.356],[.225,.367,.341]],0x613422,leather)
  for(let i of signs){
   const x=.158*i
   ball(0x502921,x,.276,-.253,.335,.262,.177,-i*.15,.4,leather,-i*.34)
   put(new T.TorusGeometry(.445,.061,8,preview?40:20),gold,brass,x,.289,-.315,.299,.24,.317,.42,-i*.34,-i*.145)
   ball(0xee863e,x,.286,-.32,.27,.217,.124,-i*.159,.44,glass,-i*.34)
   ball(0xffcd76,x+.003,.261,-.375,.123,.042,.017,-i*.1,.33,brass,-i*.34)
   glint(x-i*.049,.326,-.388,.063,.027)
   patch(gold,i*.376,.165,-.071,.022,.076,.048,0,0,brass)
   for(let k=0;k<2;k++)sweep([[i*.316,-.088-.078*k,-.092,.042],[i*.382,-.073-.078*k,-.094,.061,.095],[i*(.485-.03*k),-.029-.103*k,.017,.001]],light)
  }
  patch(0x542c25,0,.26,-.346,.088,.046,.059,0,0,leather)
 }else if(dino){
  loft([[-.306,.004,.006],[-.284,.123,.125],[-.238,.184,.163],[-.169,.205,.158],[-.13,.175,.135]].map(([y,w,d])=>[y,w,d,0,-.305]),light)
  ball(0x6e2544,0,-.184,-.396,.343,.206,.19)
  ball(0xff7395,0,-.226,-.456,.217,.087,.092)
  loft([[-.184,.012,.024],[-.165,.159,.117],[-.12,.249,.173],[-.057,.256,.171],[.004,.192,.124],[.023,.109,.066],[.027,.001,.002]].map(([y,w,d])=>[y,w,d,0,-.375]),0xff91ae,furMat,(c,p)=>wash(c,0xffbdc8,edge(p[1]+.055,.12)*.66))
  for(const i of signs){
   ball(0xae4358,i*.102,-.025,-.503,.041,.024,.023,-i*.23)
   loft([[-.211,.002,.001],[-.197,.019,.017],[-.164,.026,.024],[-.144,.023,.024]].map(([y,w,d])=>[y,w,d,i*.106,-.473]),milk)
   sweep([[i*.166,.282,-.067,.071],[i*.183,.362,-.079,.053],[i*.206,.426,-.044,.017],[i*.207,.427,-.029,.002]],0xffdda2)
  }
  for(let j=0;j<5;j++){
   const a=j*.51+.025
   sweep([[0,.306*cos(a),.313*sin(a),.065],[0,.397*cos(a),.405*sin(a),.072],[0,.44*cos(a+.13),.46*sin(a+.13),.001]],0xef4878)
  }
 }else if(panda){
  put(cyl(48),0x9e5c31,leather,0,.19,0,1.093,.016,1.093)
  loft([[.186,.535,.535],[.195,.552,.552],[.213,.548,.548],[.263,.427,.427],[.385,.209,.209],[.448,.115,.115],[.456,.001,.001]],0xe4a157,cloth,(c,p,a,v)=>{
   c.multiplyScalar((.85+.1*cos(48*a)+.07*cos(v*117))*(v<.22?.62:1))
  },preview?144:48,preview?10:3)
  rim(0x784328,0,.192,0,.555,.018,.555,leather)
  rim(coat,0,.389,0,.209,.042,.209)
  for(let j=0;j<24;j++){
   const a=j*PI/12
   thread(0xfed994,[[.539*sin(a),.207,.539*cos(a)],[.409*sin(a),.274,.409*cos(a)],[.211*sin(a),.386,.211*cos(a)]],.0045)
  }
  for(const i of signs)sweep([[0,.437,0,.006],[i*.064,.496,-.034,.042,.019],[i*.155,.52+i*.044,-.065,.002]],i>0?0x8bc449:0x47a45e)
 }
 if(!dino){
  const z=wolf?-.497:bun?-.431:-.454
  const nose=bun||cat?0xe56e79:avi?0x442637:0x1e1b31
  const size=bun?.031:cat?.039:.05
  loft([[-.034,.002,.004],[-.019,.62,.016],[.002,1,.028],[.018,.92,.024],[.026,.37,.016],[.027,0,.002]].map(([y,w,d])=>[y-.071,w*size,d,0,z]),nose,leather)
  glint(.012,-.059,z-.027,.024,.008)
  if(wolf){
   sweep([[-.14,-.126,-.432,.003],[-.097,-.152,-.464,.014],[-.046,-.158,-.465,.011],[.009,-.145,-.468,.005],[.06,-.155,-.469,.006],[.1,-.139,-.452,.001]],0x382335)
   loft([[-.193,.001,.001,-.093,-.463],[-.171,.012,.011,-.088,-.47],[-.152,.019,.014,-.087,-.47]],milk)
  }
  if(cat||avi){
   for(let i of signs){
    sweep([[0,-.109,-.458,.005],[i*.038,-.15,-.437,.008],[i*.085,-.15,-.438,.009],[i*.119,-.124,-.427,.002]],0x58222a)
    if(cat)for(let j=0;j<3;j++)ball(0xa86144,i*(.096+.018*j),-.093-.016*(j%2),-.468+.012*j,.01,.011,.008)
   }
   if(avi)loft([[-.19,.001,.002,.09,-.436],[-.164,.016,.014,.087,-.443],[-.14,.021,.016,.086,-.434]],milk)
  }else if(bun){
   ball(fur,0,-.165,-.312,.311,.197,.182)
   ball(0x722339,0,-.157,-.405,.17,.137,.072)
   ball(0xff7992,0,-.185,-.428,.105,.057,.032)
   for(let i of signs)patch(milk,i*.021,-.132,-.446,.04,.048,.026)
  }else if(panda){
   thread(ink,[[-.111,-.138,-.437],[-.072,-.155,-.441],[.01,-.159,-.443],[.063,-.144,-.445]],.006)
   sweep([[-.083,-.151,-.448,.004],[-.163,-.166,-.472,.028,.008],[-.277,-.116,-.472,.001]],0x51a651)
   thread(0xadd66e,[[-.086,-.148,-.451],[-.163,-.166,-.483],[-.26,-.126,-.478]],.003)
  }
 }
 finish(head)
 for(const i of signs){
  const ear=node(head,i*(bun?.162:.291),bun?.29:cat?.23:.213,bun?.076:cat?-.115:.036);ears.push(ear)
  if(wolf||cat){
   const h=wolf?.315:.249
   for(const inside of [false,true]){
    const k=inside?.65:1,b=inside?-.059:0
    loft([[-.095,.12,.081],[.01,.156,.111],[.111,.129,.089],[h*.81,.063,.046],[h,.025,.022],[h+.008,.001,.001]].map(([y,w,d])=>[y*k+(inside?.029:0),w*k,d*k,i*y*.112,b+y*.065]),inside?0xf8a1ac:fur,furMat,(c,p,a,v)=>{
     if(inside)wash(c,0x663e58,clamp(.89-v))
     else if(wolf)wash(c,0x1d2848,.82*v*v)
    })
   }
   if(wolf)for(let j=0;j<2;j++)sweep([[i*.016,.014,-.089,.011],[i*(.035-j*.034),.058,-.122,.028],[i*(.074-j*.061),.102+j*.038,-.117,.001]],light)
  }
  if(bun){
   const bent=i<0
   const path=bent?[[0,-.05,0,.06,.054],[0,.122,.012,.089,.064],[.002,.273,.012,.092,.074],[-.072,.371,-.042,.091,.074],[-.186,.349,-.102,.079,.056],[-.207,.26,-.145,.052,.052],[-.209,.23,-.148,.001,.001]]:[[0,-.056,0,.068,.052],[0,.153,0,.104,.075],[.014,.334,.034,.093,.065],[.014,.431,.036,.054,.043],[0,.458,.031,.001,.001]]
   sweep(path,milk,furMat,(c,v,a)=>wash(c,0xff99b1,edge(.69-Math.abs(a),.41)*edge(v-.21,.07)*edge((bent?.57:.8)-v,.096)),preview?36:18)
  }
  if(avi||panda){
   const h=panda?.127:.108
   ball(panda?ink:light,i*.037,h,.011,.287,.275,.172)
   ball(panda?0x39334a:0x743321,i*.042,h+.001,-.051,.202,.193,.093)
  }
  finish(ear)
 }
 const [x0,w,h,z,tilt,curve]=[[.171,.083,.087,-.368,.05,-.035],[.15,.077,.096,-.363,.018,.04],[.173,.079,.078,-.365,.145,.1],[.167,.087,.077,-.363,.176,.14],[.174,.078,.092,-.348,-.02,.04],[.172,.075,.055,-.367,.02,0]][skin]
 for(const i of signs){
  const x=i*x0
  ball(ink,x,0,z+.01,w*2.15,h*1.94,.057,tilt*i,0,leather,-.4*i)
  lens(i,x,0,z,w,h,tilt,curve)
  const lid=[]
  for(let j=0;j<=7;j++){
   const a=PI*(1-j/7),r=cos(a),dx=i*w*r
   lid.push([x+dx,h*sin(a)*(1+curve*r)+tilt*w*r,z+dx*i*.43-.006,j===0?.002:.005+.009*j/7])
  }
  lid.push([x+i*(w+.023),tilt*w+.027,z+w*.43+.013,.001])
  sweep(lid,ink,leather)
 }
 finish(eyes)
 const dark=wolf?0x111c36:panda?0x102c3b:avi?0x51262a:bun?0xd6537b:0x162645
 const paws=cat?fur:bun?milk:avi?0x542c25:wolf?0x94a8c3:panda?ink:fur
 const bodyWidth=dino?.351:panda?.333:.291
 const jacket=dino?0xffffff:coat
 const shell=[[0,.001,.001],[.034,.216,.177],[.107,.286,.232],[.196,.292,.245],[.313,.271,.224],[.401,.24,.191],[.498,.166,.148],[.551,.001,.001]]
 loft(shell.map(([y,x,z])=>[y,x*bodyWidth/.29,z*(dino?1.24:1)]),jacket,dino?furMat:avi?leather:cloth,(c,p,a,v)=>{
  if(dino){c.set(fur);wash(c,light,edge(1.09-Math.abs(a),.08))}
  else if(panda)wash(c,0x2b9991,edge(p[1]-.19-.41*p[0])*.63)
  c.multiplyScalar(.63+.42*sin(v*PI))
 })
 if(!dino){
  rim(dark,0,.089,0,bodyWidth,.062,.237)
  rim(trim,0,.104,0,bodyWidth+.003,.011,.238)
  if(wolf||bun||avi){
   thread(dark,[[0,.076,-.228],[0,.188,-.247],[0,.32,-.223],[0,.463,-.175]],.019)
   thread(silver,[[0,.092,-.242],[0,.188,-.26],[0,.32,-.24],[0,.463,-.19]],.005,brass)
   patch(silver,.002,.278,-.255,.033,.064,.017,.1,.19,brass)
   patch(dark,.001,.264,-.268,.014,.015,.004)
   for(const i of signs){
    thread(wolf?trim:dark,[[i*.219,.122,-.163],[i*.169,.196,-.209],[i*.152,.222,-.213]],.009)
    if(preview)for(let j=0;j<6;j++)patch(0xcac5bc,i*.036,.13+j*.021,-.245+.001*Math.abs(j-3),.003,.009,.004)
   }
  }
  if(cat){
   for(let i of signs){
    sweep([[i*.243,.38,-.065,.048],[i*.161,.389,-.179,.062],[i*.036,.238,-.245,.02]],0x152751,cloth)
    thread(gold,[[i*.204,.401,-.177],[i*.145,.346,-.239],[i*.022,.209,-.251]],.007,brass)
    for(let k=0;k<2;k++)ball(gold,i*.094,.152+.079*k,-.236,.035,.038,.019,0,0,brass)
    patch(gold,i*.257,.419,0,.117,.031,.218,-i*.14,0,brass)
   }
  }else if(panda){
   sweep([[-.19,.444,-.143,.038],[-.091,.335,-.222,.031],[.059,.182,-.241,.023]],0x112e36,cloth)
   sweep([[.205,.431,-.139,.033],[.139,.351,-.203,.044],[-.084,.152,-.245,.026]],0x174541,cloth)
   thread(0xffda84,[[.203,.426,-.176],[.137,.338,-.246],[-.067,.153,-.265]],.007)
   rim(ink,0,.16,0,.345,.085,.255)
   patch(0x336b60,0,.161,-.26,.112,.073,.057,.21)
   badge(star,gold,0,.168,-.298,.058)
  }else if(avi){
   for(let i of signs){
    sweep([[i*.198,.425,-.101,.052],[i*.154,.361,-.191,.069],[i*.062,.274,-.241,.009]],0xffdda4)
    patch(0x603125,i*.143,.16,-.218,.112,.095,.036,0,0,leather,-i*.55)
    ball(gold,i*.146,.177,-.239,.021,.021,.012,0,0,brass)
   }
  }else if(bun){
   thread(0x24998e,[[.204,.426,-.135],[.112,.329,-.211],[-.019,.227,-.251],[-.182,.132,-.212]],.025)
   patch(0x25bfaa,-.154,.165,-.216,.221,.184,.089,.11,0,leather,.41)
   patch(0x7aefcb,-.154,.201,-.245,.212,.083,.059,.11,0,leather,.41)
   badge(star,gold,-.177,.176,-.292,.073,brass,.41)
  }
  if(wolf){
   rim(dark,0,.487,0,.274,.147,.215)
   for(const i of signs){
    sweep([[i*.243,.36,-.078,.035],[i*.198,.47,-.127,.069],[i*.116,.383,-.216,.059],[i*.064,.324,-.238,.007]],0x335788,cloth)
    thread(trim,[[i*.248,.407,-.134],[i*.154,.395,-.246],[i*.07,.323,-.248]],.011)
    sweep([[i*.063,.457,-.185,.069],[i*.04,.39,-.203,.062],[i*.012,.292+i*.022,-.254,.002]],light)
   }
   badge(lightning,trim,-.145,.281,-.211,.087,stripe,.45)
  }
  // The backpack and armbands always identify faction in a match.
  patch(preview?dark:deep,0,.25,.228,.382,.369,.169,0,0,leather)
  patch(preview?coat:team,0,.241,.296,.344,.316,.098)
  patch(preview?dark:deep,0,.293,.349,.353,.096,.039,0,0,leather)
  for(const i of signs)patch(silver,.116*i,.251,.373,.031,.066,.019,0,0,brass)
  badge(wolf?lightning:star,trim,0,.218,.358,.108,brass,PI)
 }
 if(!wolf){
  loft([[.404,.229,.204],[.429,.314,.25],[.473,.32,.254],[.522,.281,.234],[.553,.195,.18],[.568,.03,.03]],trim,cloth,(c,p,a,v)=>{
   p[1]+=.013*sin(a*2+.7)
   c.multiplyScalar(.76+.22*sin(v*PI))
  })
  ball(trim,-.21,.478,.164,.154,.126,.146)
  ball(trim,0,.498,0,.525,.184,.427,0,0,cloth)
 }
 if(panda){
  sweep([[-.426,-.044,.267,.026],[.034,.297,.283,.029],[.516,.676,.282,.025]],0x708039)
  for(let i=0;i<6;i++)patch(0xaabd61,-.368+i*.16,-.001+.122*i,.278,.025,.07,.065,.657)
 }
 if(dino){
  for(let i=0;i<3;i++)ball(0xe04676,0,.187+.116*i,.281-.038*i,.115,.147,.142)
  finish(torso)
  for(const i of signs){
   const wing=node(torso,i*.232,.288,.162)
   wings.push(wing)
   for(let j=0;j<3;j++){
    sweep([[0,-.016,0,.052],[i*.127,.065-j*.036,.109,.066,.038],[i*(.225-j*.019),.152-j*.078,.186,.026,.023],[i*(.295-j*.018),.181-j*.085,.204,.002]],j===0?0xff7495:0xffbaca)
   }
   finish(wing)
  }
  ball(0xed396d,-.132,.433,-.257,.102,.099,.081)
  for(let i of signs)ball(0x64cb7a,-.13+i*.027,.48,-.279,.035,.08,.029,-i*.8)
  if(!preview)rim(team,0,.397,0,.328,.045,.27)
 }else if(!wolf){
  ball(trim,0,.443,-.179,.524,.131,.252,.087,0,cloth)
  if(!panda)badge(star,gold,-.145,.431,-.303,.092)
 }
 finish(torso)
 if(!wolf){
  sweep([[0,0,0,.045,.025],[-.072,-.008,.09,.072,.032],[-.16,0,.228,.064,.023]],trim,cloth)
  finish(silk)
  sweep([[.021,.002,-.036,.063,.024],[-.06,-.007,.12,.076,.025],[-.145,.04,.253,.048,.009],[-.151,.043,.265,.001,.001]],trim,cloth,(c,v)=>{if(v>.69&&v<.8)wash(c,light,.89)})
  finish(tip)
 }
 if(wolf){
  sweep([[0,0,0,.065],[-.076,-.063,.166,.11],[-.219,-.052,.362,.167],[-.388,.053,.495,.15],[-.512,.215,.527,.082],[-.556,.311,.494,.002]],0xffffff,furMat,(c,v,a)=>{
   c.set(fur);wash(c,0x92abc5,v);wash(c,light,edge(v-.68+.047*cos(5*a),.07))
  },preview?28:14,preview?6:3)
 }
 if(cat||avi){
  const path=cat?[[0,0,0,.064],[-.16,-.084,.184,.086],[-.449,-.052,.283,.095],[-.631,.134,.302,.098],[-.615,.333,.289,.092],[-.532,.398,.298,.065],[-.492,.413,.296,.001]]:
   [[0,0,0,.077],[-.133,-.067,.208,.147],[-.326,-.058,.377,.188],[-.552,.077,.458,.199],[-.657,.244,.448,.175],[-.689,.384,.397,.098],[-.671,.443,.343,.002]]
  sweep(path,0xffffff,furMat,(c,v,a)=>{
   c.set(fur);wash(c,avi?0x663329:0xbc5122,edge(sin(8*PI*v+.17*cos(5*a))-.13,.18))
   wash(c,light,edge(v-.84,.039))
  },preview?28:14,preview?8:5)
 }else if(bun||panda)ball(bun?milk:ink,0,-.01,.124,.263,.257,.228)
 else if(dino){
  sweep([[0,.069,0,.157],[-.043,.022,.177,.157],[-.194,-.04,.381,.127],[-.327,.033,.556,.071],[-.372,.16,.61,.002]],0xffffff,furMat,(c,v,a)=>{c.set(fur);wash(c,light,edge(-.46-Math.sin(a),.16)*.56)})
  for(let j=0;j<3;j++)ball(0xeb467c,-.04-.111*j,.182-.043*j,.194+.141*j,.08,.127,.126,-.24)
 }
 finish(tail)
 for(const i of signs){
  const leg=node(hips,i*(dino?.185:.157),0,0),foot=node(leg,0,-.257,0)
  legs.push({leg,foot,i})
  loft([[-.306,.078,.084,0,-.017],[-.239,.103,.098,0,-.004],[-.164,.101,.106,0,-.016],[-.061,.129,.127,0,.008],[.052,.118,.106,0,.012],[.112,.043,.05,0,0]],wolf?dark:paws,wolf?cloth:furMat,(c,p,a,v)=>c.multiplyScalar(.61+.38*sin(PI*v)))
  if(wolf)rim(coat,0,-.181,-.01,.114,.075,.111)
  finish(leg)
  const shoe=wolf||avi,f=shoe?1:dino?1.11:.96
  const sole=[[-.14,.001,.001,-.063],[-.14,.078,.129,-.063],[-.128,.126,.181,-.066],[-.091,.142,.196,-.069],[-.046,.137,.189,-.061],[.015,.12,.146,-.028],[.062,.095,.093,.003],[.074,.003,.004,.003]]
  loft(sole.map(([y,w,d,z])=>[y,w*f,d*f,0,z]),shoe?coat:paws,shoe?leather:furMat,(c,p,a,v)=>{
   if(shoe){
    wash(c,wolf?milk:0xdd9454,edge(-.081-p[1],.01))
    wash(c,dark,edge(-.121-p[1],.01))
   }else c.multiplyScalar(.72+.29*sin(v*PI))
  })
  if(shoe){
   if(preview)for(let j=-2;j<=2;j++)patch(0x3b4665,0,-.141,-.061+.048*j,.164,.009,.029,0,0,rubber)
   rim(dark,0,.031,-.001,.119,.064,.119)
   for(let j=0;j<3;j++)patch(wolf?milk:0xedac60,0,.037-j*.022,-.146-j*.029,.139,.014,.022,i*.055,-.53)
   thread(wolf?trim:gold,[[i*.126,-.018,.027],[i*.144,-.058,-.026],[i*.131,-.032,-.135]],.014)
  }else{
   for(let j=-1;j<2;j++)ball(cat?0xffa23c:paws,j*.071*f,-.076,(-.221+.021*j*j)*f,.107*f,.119,.107*f)
   if(preview){
    ball(0xe78b94,0,-.14,-.026,.124,.021,.091)
    for(let j=-1;j<2;j++)ball(0xf3969e,.053*j,-.138,-.136+.014*j*j,.042,.022,.055)
   }
  }
  finish(foot)
  const arm=node(torso,i*(bodyWidth-.018),.381,0),elbow=preview?node(arm,0,-.192,.009):null
  arms.push({arm,elbow,i})
  loft([[-.281,.072,.071],[-.211,.103,.103],[-.158,.109,.11],[-.074,.12,.13],[.002,.106,.11],[.065,.065,.07],[.081,.002,.002]].map(([y,w,d])=>[y,w,d,0,Math.max(0,-y)*.065]),dino?fur:coat,dino?furMat:avi?leather:cloth,(c,p,a,v)=>{
   if(!preview)wash(c,team,edge(.044-Math.abs(p[1]+.09)))
   c.multiplyScalar(.78+.21*sin(PI*v))
  })
  if(elbow)finish(arm)
  if(!dino){
   rim(dark,0,-.231,.01,.105,.076,.108,wolf?rubber:cloth)
   rim(preview?trim:team,0,-.21,.01,.109,.021,.111)
   if(wolf)patch(silver,i*.103,-.23,.008,.019,.067,.074,0,0,brass)
  }
  loft([[-.425,.002,.002],[-.405,.069,.069],[-.35,.093,.106],[-.299,.092,.095],[-.229,.061,.061]].map(([y,w,d])=>[y,w,d,0,-.039-(y+.37)*-.23]),paws)
  for(let j=-1;j<2;j++)ball(paws,i*.029,-.384+.009*j*j,-.046+j*.06,.136,.105,.079)
  ball(paws,-i*.06,-.325,-.096,.09,.113,.083)
  if(preview)ball(cat||bun?0xff999b:0x684050,-i*.09,-.343,-.023,.012,.085,.084)
  if(elbow){finish(node(elbow,0,.192,-.009))}else finish(arm)
 }
 const prop=node(torso,.076,.275,-.448)
 if(!preview&&!unarmed){
  patch(ink,0,0,0,.169,.169,.609);patch(team,0,.034,-.014,.181,.085,.417)
  put(cyl(12),0x454865,rubber,0,0,-.376,.109,.177,.112,PI/2)
  put(cyl(12),gold,brass,0,0,-.462,.097,.028,.097,PI/2)
  patch(ink,0,.106,.015,.082,.081,.1);patch(ink,0,-.103,.191,.098,.176,.087,0,.25)
  finish(prop)
 }
 shade??=paint(128,128,g=>{
  const r=g.createRadialGradient(64,64,0,64,64,63)
  r.addColorStop(0,'#081321d0');r.addColorStop(.48,'#08132180');r.addColorStop(1,'#08132100');g.fillStyle=r;g.fillRect(0,0,128,128)
 })
 const shadow=new T.Mesh(new T.PlaneGeometry(1.47,1.07),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
 shadow.rotation.x=-PI/2;shadow.position.y=.022;group.add(shadow)
 function dispose(){
  group.removeFromParent();group.traverse(o=>{if(o.isMesh)o.geometry.dispose()})
  for(const mat of [...mats,shadow.material])mat.dispose()
 }
 return {skin,faction,group,body,hips,torso,head,eyes,ears,legs,arms,tail,silk,tip,prop,wings,uniform:furMat,mats,shadow,dispose,flash:0,preview}
}
