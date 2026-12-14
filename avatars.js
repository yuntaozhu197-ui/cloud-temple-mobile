import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {Batch,cyl,PI,sin,cos,paint} from './art.js'
import {crew} from './crew.js'
const ink=0x161934,milk=0xfff9ef,metal=0x454865,gold=0xffba39,rose=0xff817e
const oval=new T.SphereGeometry(.5,18,12),globe=new T.SphereGeometry(.5,36,24)
const soft=new RoundedBoxGeometry(1,1,1,2,.23),loft=new RoundedBoxGeometry(1,1,1,2,.38)
// Lower tessellation for the ten in-match characters. Keep the display model detailed.
const fieldShapes=new Map([[oval,new T.SphereGeometry(.5,12,8)],[globe,new T.SphereGeometry(.5,22,15)],
 [soft,new RoundedBoxGeometry(1,1,1,1,.23)],[loft,new RoundedBoxGeometry(1,1,1,1,.38)]])
const rim=new T.TorusGeometry(.44,.058,7,30),fine=new T.TorusGeometry(.476,.024,6,30)
const cone=cyl(10,.05)
const node=(parent,x=0,y=0,z=0)=>{
 const o=new T.Group();o.position.set(x,y,z);parent?.add(o);return o
}
let atlas,shade
function fabric(){
 if(atlas)return atlas
 const img=document.getElementById('crewAtlas')
 atlas=new T.Texture(img);atlas.colorSpace=T.SRGBColorSpace
 if(img.complete)atlas.needsUpdate=true
 else img.addEventListener('load',()=>{atlas.needsUpdate=true},{once:true})
 return atlas
}
function crest(skin){
 const g=new T.PlaneGeometry(),uv=g.attributes.uv
 for(let j=0;j<uv.count;j++){
  uv.setXY(j,(skin%3+.008+uv.getX(j)*.984)/3,(1-Math.floor(skin/3)+.008+uv.getY(j)*.984)/2)
 }
 return g
}
const starShape=()=>{
 const shape=new T.Shape()
 for(let j=0;j<10;j++){
  const a=j*PI/5,r=j%2?.23:.5
  shape[j?'lineTo':'moveTo'](r*sin(a),r*cos(a))
 }
 shape.closePath()
 return new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:true,bevelSize:.023,bevelThickness:.025,bevelSegments:2})
}
const star=starShape()
function makeDinoTail(){
 const form=[new T.Vector2(0,-.125),new T.Vector2(.087,-.103),new T.Vector2(.128,-.065),new T.Vector2(.145,-.022)]
 for(let j=0;j<=24;j++){
  const t=j/24
  form.push(new T.Vector2(.146*Math.pow(1-t,.71),.648*t))
 }
 const g=new T.LatheGeometry(form,18),p=g.attributes.position
 for(let j=0;j<p.count;j++){
  const t=Math.max(0,p.getY(j)/.648)
  p.setX(j,p.getX(j)-.076*sin(PI*t))
  p.setZ(j,p.getZ(j)+.063-.199*t*t)
 }
 g.computeVertexNormals()
 return g
}
const dinoTail=makeDinoTail()
export function avatar(skin,faction,preview=false){
 const s=crew[skin],{fur,light,coat,trim}=s
 const team=faction?0xf24042:0x148afb,deep=faction?0x942638:0x13428c
 const cat=skin===0,bun=skin===1,avi=skin===2,wolf=skin===3,dino=skin===4,panda=skin===5
 const group=node(),body=node(group),hips=node(body),torso=node(body,0,.73,0),head=node(torso,0,.837,-.024),eyes=node(head,0,dino?.079:.038,0)
 head.scale.set(dino?1.14:1.08,bun?1:1.052,1.06)
 const tail=node(hips,0,.012,.166),silk=node(torso,-.226,.541,.205),tip=node(silk,-.18,0,.22)
 const ears=[],legs=[],arms=[],batch=new Batch()
 const uniform=new T.MeshStandardMaterial({roughness:.76,metalness:.025,vertexColors:true})
 const stripe=new T.MeshBasicMaterial({vertexColors:true})
 const sewn=new T.MeshBasicMaterial({map:fabric(),vertexColors:true})
 const mats=[uniform,stripe,sewn]
 const piece=(color,x,y,z,w,h,d,rx=0,ry=0,rz=0,geometry=soft,m=uniform)=>batch.add(m,color,x,y,z,w,h,d,rx,ry,rz,preview?geometry:fieldShapes.get(geometry)||geometry)
 const ball=(color,x,y,z,w,h,d,rz=0,rx=0,m=uniform)=>piece(color,x,y,z,w,h,d,rx,0,rz,oval,m)
 const pipe=(color,x,y,z,w,h,d,rx=0,rz=0,geo=cyl(24))=>piece(color,x,y,z,w,h,d,rx,0,rz,geo)
 const ring=(color,x,y,z,w,h,d,rx=0,ry=0,rz=0,geo=rim)=>piece(color,x,y,z,w,h,d,rx,ry,rz,geo)
 const finish=part=>batch.finish(part,false)
 const glint=(x,y,z,w,h=w)=>ball(0xffffff,x,y,z,w,h,.011,0,0,stripe)
 // Soft sculpted face. The head, blinking eyes and ears have independent pivots.
 piece(fur,0,.006,0,dino?.81:.847,dino?.764:.726,.75,0,0,0,globe)
 if(dino){
  piece(light,0,-.148,-.094,.816,.464,.651,0,0,0,globe)
  ball(light,0,-.19,-.297,.487,.291,.419)
  ball(0x792043,0,-.165,-.402,.371,.243,.244)
  ball(0xff6993,0,-.215,-.473,.22,.093,.105)
  for(let i of [-1,1]){
   ball(fur,i*.244,-.064,-.177,.356,.25,.283)
   piece(0xff9fb3,i*.281,-.058,-.309,.146,.081,.029,0,-i*.23,0,oval)
   for(let j=0;j<3;j++)ball(0xe35c88,i*(.256+.032*j),-.068+.023*(j%2),-.327+.007*j,.016,.017,.009)
   ball(milk,i*.1,-.154,-.502,.055,.076,.056)
   ball(0xffe8c5,.155*i,.315,-.147,.113,.12,.118,-.19*i)
  }
  piece(fur,0,-.043,-.404,.519,.264,.366,0,0,0,globe)
  for(let i of [-1,1]){
   ball(0xff80ac,i*.106,.013,-.541,.073,.068,.042)
   ball(0xb53261,i*.106,.014,-.557,.037,.028,.015,-i*.41)
  }
  for(let j=0;j<6;j++){
   const a=j*.467+.055
   ball(0xdf346b,0,.376*cos(a),.37*sin(a),.141,.226-.01*j,.164,0,a)
  }
 }else{
  ball(light,0,-.123,-.171,.776,.452,.498)
  for(let i of [-1,1]){
   if(avi||wolf){
    const tuft=avi?light:0x8d95b9
    for(let j=0;j<2;j++)piece(tuft,i*(.36-.015*j),-.022-.083*j,-.059,.182,.215,.238,.01,0,-i*(1.32+.4*j),cone)
    ball(light,i*.274,-.062,-.234,.24,.221,.208,-i*.28)
   }
   if(panda)ball(0x202033,i*.193,.024,-.303,.286,.322,.151,i*.53)
   if(avi){
    ball(0xad3317,i*.208,.011,-.295,.247,.278,.164,i*.44)
    ball(light,.18*i,.153,-.302,.157,.087,.107,-i*.43)
    ball(fur,i*.232,-.071,-.29,.105,.181,.127,i*.25)
   }
   if(cat){
    for(let j=0;j<2;j++)ball(0xbd4e18,i*.337,.049-j*.084,-.192,.152,.047,.156,-i*.27)
    for(let j of [-1,1])piece(0xffedba,i*.301,-.106+j*.033,-.355,.278,.009,.011,0,i*.37,i*j*.19)
   }
   if(!avi&&!panda&&!wolf)ball(bun?0xff9db3:0xffab83,i*.252,-.076,-.345,.117,.059,.021,0,0)
  }
  if(bun){
   ball(0x75213b,0,-.145,-.413,.196,.17,.082)
   ball(0xff708e,0,-.194,-.445,.114,.067,.025)
   piece(milk,0,-.121,-.458,.074,.064,.022)
   for(let j=-1;j<2;j++)ball(0xfff9f0,j*.057,.252-.019*Math.abs(j),-.24,.099,.168,.102,j*.43)
  }else for(let i of [-1,1])piece(0x582d35,i*.049,-.117,-.449,1,1,1,0,0,PI,new T.TorusGeometry(.049,.0075,5,13,PI))
  for(let i of [-1,1])ball(light,.073*i,-.088,-.392,.187,.116,.115,i*.06)
  ball(bun||cat?0xe56879:wolf?0x252237:0x492327,0,-.054,-.452,wolf?.107:.084,.056,.053)
  glint(.012,-.043,-.477,.019,.009)
 }
 // Distinct headgear and profiles, including rear views.
 if(cat){
  pipe(0x172548,0,.262,-.008,.661,.12,.665,0,-.04,cyl(32,1.11))
  ball(0x143a89,0,.316,-.043,.782,.226,.676,-.04,-.052)
  ball(0x101a37,0,.202,-.303,.576,.062,.356,-.025,-.125)
  ball(gold,0,.239,-.329,.537,.033,.108,-.044)
  for(let i of [-1,1])ball(gold,i*.241,.228,-.323,.046,.058,.053)
  piece(0x9a5413,0,.32,-.383,.134,.141,.045,0,0,PI/4)
  piece(gold,0,.32,-.399,.123,.125,.047,0,0,PI/4)
  piece(0xffe897,.019,.342,-.426,.056,.056,.008,0,0,PI/4,soft,stripe)
 }else if(bun){
  piece(0x23b7af,0,.045,.001,1,1,1,0,0,0,new T.TorusGeometry(.404,.039,10,36,PI))
  for(const i of [-1,1]){
   pipe(ink,i*.39,.013,0,.339,.079,.339,0,PI/2)
   pipe(coat,i*.443,.013,0,.354,.093,.354,0,PI/2)
   pipe(0x7cfbe1,i*.491,.013,0,.267,.018,.267,0,PI/2)
   piece(gold,i*.506,.013,0,.206,.206,.079,0,i*PI/2,.11,star)
   piece(milk,i*.387,.144,.004,.085,.102,.107,0,0,i*.27)
  }
 }else if(avi){
  ball(0x54261d,0,.188,.013,.857,.181,.691)
  piece(0x754328,0,.244,-.286,.136,.058,.06)
  for(let i of [-1,1]){
   ball(0x623422,i*.168,.275,-.231,.311,.258,.208,i*.32)
   ring(gold,i*.168,.282,-.28,.281,.234,.312,.42,-.36*i,-.32*i)
   ball(0xd86c0a,i*.169,.289,-.297,.235,.188,.117,-i*.32,.51)
   ball(0xffb820,i*.164,.277,-.32,.18,.123,.084,-i*.32,.42)
   glint(i*.166+.039,.304,-.362,.056,.026)
   piece(0x623526,i*.394,.09,.059,.055,.197,.127,0,0,i*.12)
   ball(gold,i*.426,.057,.061,.026,.058,.055)
  }
 }else if(wolf){
  ball(0x141e44,0,.206,.008,.812,.149,.728)
  ball(0x1d2a52,0,.221,-.116,.662,.122,.481)
  for(let j=-1;j<=1;j++)piece(0xaab7df,-.104+j*.109,.328+.008*j,-.085,.164,.273,.226,.16,0,.85+j*.34,cone)
  for(let i of [-1,1])piece(0x4cffff,-.016*i,.214+i*.027,-.355,.032,.087,.014,0,0,-.6,soft,stripe)
  piece(0x4cffff,0,.213,-.356,.081,.021,.015,0,0,.1,soft,stripe)
  for(let i of [-1,1])ball(0x242344,i*.069,.191,.371,.113,.129,.36,i*.29)
 }else if(panda){
  pipe(0xdc9138,0,.312,0,1.066,.273,1.066,0,0,cyl(36,.16))
  ring(0xffbf64,0,.178,0,1.09,1.09,.47,PI/2,0,0,fine)
  pipe(0x116659,0,.322,0,.639,.075,.639,0,0,cyl(36,.634))
  for(let j=0;j<18;j++){
   const a=j*PI/9
   piece(0xf6ba63,.42*sin(a),.245,.42*cos(a),.012,.015,.244,.54,a,0)
  }
  for(let i of [-1,1]){
   ball(i>0?0x7fd435:0x45b849,.076*i,.497,.005,.101,.209,.053,-i*.98)
   piece(0xbde35e,.076*i,.492,-.021,.008,.168,.012,0,0,-i*.98)
  }
 }
 finish(head)
 if(!dino)for(let i of [-1,1]){
  const ear=node(head,i*(bun?.194:.292),bun?.268:.209,bun?.082:.034);ears.push(ear)
  if(bun){
   const bent=i===-1
   ball(fur,0,.201,0,.188,bent?.41:.563,.148)
   ball(0xffabbb,0,.204,-.045,.115,bent?.292:.437,.082)
   if(bent){
    ball(fur,-.089,.323,-.049,.299,.162,.167,.16)
    ball(fur,-.17,.263,-.105,.163,.241,.143,-.32)
   }
  }else if(avi||panda){
   ball(panda?ink:light,i*.028,.065,.015,.278,.277,.172)
   ball(panda?0x28263b:0x75322a,i*.039,.066,-.031,.191,.189,.105)
  }else{
   pipe(fur,0,.081,0,.316,wolf?.387:.323,.237,0,0,cyl(9,.084))
   pipe(wolf?0xa66a91:0xff96a0,0,.091,-.062,.194,wolf?.24:.205,.119,0,0,cyl(9,.064))
  }
  finish(ear)
 }
 // Layered irises, warm sclera and two separate highlights stay legible at distance.
 for(let i of [-1,1]){
  const eye=node(eyes,(dino?.198:.167)*i,0,panda||avi?-.37:dino?-.322:-.344)
  eye.rotation.y=-i*(panda||avi?.21:dino?.405:.34)
  const x=0,z=0
  if(dino)eye.scale.set(1.13,1.09,.56)
  else eye.scale.z=.62
  const rot=(wolf||cat)?.18*i:-.07*i,h=wolf?.18:.206
  ball(ink,x,.012,z,.19,h+.023,.074,rot)
  ball(milk,x,0,z-.014,.177,h,.078,rot)
  ball(ink,x-.02*i,0,z-.041,.148,h*.94,.056)
  ball(s.eye,x-.02*i,-.009,z-.052,.132,h*.81,.053,0,0,stripe)
  ball(ink,x-.021*i,.014,z-.068,.103,.133,.046)
  ball(new T.Color(s.eye).lerp(new T.Color(0xffffff),.3),x-.021*i,-.063,z-.07,.063,.024,.012,0,0,stripe)
  glint(x-.021*i+.019,.045,z-.091,.043)
  glint(x-.021*i-.03,-.028,z-.087,.019)
  if(cat||wolf)ball(wolf?0xbdc6e3:0x843617,x,.095,z-.047,.185,.04,.035,i*.35)
  if(bun||dino)for(let n=0;n<2;n++)ball(ink,x+i*(.079-.02*n),.076+n*.019,z-.015,.054,.018,.023,(.58+n*.31)*i)
  finish(eye)
 }
 // A colored field jacket and matching shoulder tabs identify the faction.
 piece(coat,0,.267,0,.592,.59,.446,0,0,0,loft)
 piece(team,0,.338,-.055,.599,.283,.385,0,0,0,loft)
 piece(ink,0,.112,0,.602,.102,.455)
 piece(gold,0,.112,-.235,.119,.078,.018)
 piece(ink,0,.112,-.248,.074,.042,.008)
 piece(0xeadfc9,0,.307,-.249,.018,.278,.021)
 for(let i of [-1,1]){
  piece(ink,i*.21,.307,-.187,.067,.388,.084,0,0,i*.19)
  piece(metal,i*.166,.213,-.232,.112,.1,.062)
  piece(0xadc3d5,i*.166,.22,-.266,.063,.022,.008)
  piece(team,i*.25,.466,-.065,.121,.072,.254,0,0,-.22*i)
 }
 // Patch on the back uses this character's actual portrait from the shared atlas.
 piece(ink,0,.282,.247,.51,.527,.248)
 piece(team,0,.277,.353,.465,.459,.081)
 piece(deep,0,.27,.401,.312,.315,.023)
 piece(0xffffff,0,.274,.415,.266,.266,1,0,0,0,crest(skin),sewn)
 for(let i of [-1,1]){
  piece(0xf7f3d9,.183*i,.39,.402,.039,.093,.013)
  piece(metal,.262*i,.234,.296,.071,.207,.11)
 }
 if(faction){
  for(let i of [-1,1])piece(0xffe6bf,i*.028,.408,-.254,.092,.023,.022,0,0,i*.64)
 }else pipe(gold,.123,.358,-.25,.086,.017,.092,PI/2,PI,cyl(5))
 if(avi)for(let j=0;j<15;j++)ball(light,.291*cos(j*.419),.475,.242*sin(j*.419),.172,.164,.173)
 // Fold the scarf across the collar. Colors and the clasp remain visible from the front.
 ball(trim,0,.503,0,.727,.191,.61)
 ball(trim,.016,.48,-.216,.557,.161,.239,.184)
 ball(trim,-.077,.483,-.213,.485,.16,.218,-.22)
 ball(trim,-.263,.515,.169,.18,.17,.194)
 if(bun)piece(gold,-.14,.428,-.326,.11,.11,.11,0,PI,-.18,star)
 if(panda){
  pipe(gold,-.128,.427,-.329,.105,.026,.105,PI/2)
  ball(0x27e1a1,-.128,.427,-.342,.077,.077,.032)
 }
 if(dino){
  ball(0xff6695,-.144,.438,-.324,.097,.098,.047)
  for(let i of [-1,1])ball(0x7ed88a,-.144+.025*i,.482,-.339,.035,.066,.031,-i*.9)
 }
 if(wolf){
  for(let i of [-1,1])piece(0x4cffff,-.14-.012*i,.425+i*.022,-.331,.026,.067,.013,0,0,-.6,soft,stripe)
  piece(0x4cffff,-.14,.425,-.333,.059,.016,.012,0,0,.1,soft,stripe)
 }
 finish(torso)
 piece(trim,-.078,0,.116,.192,.074,.346,.07,-.61,-.12,loft)
 piece(trim,-.03,-.034,.132,.166,.059,.376,.29,-.27,.19,loft)
 finish(silk)
 piece(trim,-.077,.006,.114,.173,.057,.33,.02,-.55,-.16,loft)
 piece(light,-.145,.008,.211,.176,.061,.031,.02,-.55,-.16)
 finish(tip)
 if(bun||panda){
  ball(fur,0,0,.12,.218,.201,.212)
 }else if(dino){
  piece(fur,0,0,0,1,1,1,PI/2,0,0,dinoTail)
  for(let j=0;j<4;j++){
   const t=.34+j*.16
   ball(0xe03971,-.076*sin(PI*t),-.063+.199*t*t+.142*Math.pow(1-t,.71),.648*t,.08-.009*j,.127-.019*j,.109-.012*j,0,-.39)
  }
 }else{
  for(let j=0;j<8;j++){
   const w=avi?.203:((wolf?.116:.091)+.07*sin(j*.45))
   const color=j===7||wolf&&j>4?light:avi||cat?(j>>1)%2?fur:avi?0x743322:0xd96818:fur
   const y=-.056+.17*(j/7)**2
   ball(color,-.09*sin(j*.39),y,.08+j*.068,w,w,.172)
  }
 }
 finish(tail)
 // Separated arm segments and boots allow wrist follow-through and ankle roll.
 ball(ink,0,0,0,.552,.249,.396);finish(hips)
 for(let i of [-1,1]){
  const thigh=node(hips,i*.147,0,0),shin=node(thigh,0,-.334,0),foot=node(shin,0,-.334,0)
  legs.push({thigh,shin,foot,i})
  ball(0x273550,0,-.167,0,.256,.454,.271)
  piece(coat,i*.108,-.163,0,.061,.169,.19)
  piece(trim,i*.144,-.156,.007,.017,.052,.132)
  finish(thigh)
  piece(ink,0,-.154,0,.214,.346,.23,0,0,0,loft)
  piece(coat,0,-.148,-.001,.238,.16,.26,0,0,0,loft)
  piece(metal,0,-.035,-.082,.215,.207,.152,0,0,0,loft)
  piece(team,0,-.011,-.157,.124,.024,.016)
  finish(shin)
  piece(ink,0,-.012,-.043,.259,.205,.371,0,0,0,loft)
  piece(coat,0,-.014,-.129,.265,.136,.238,0,0,0,loft)
  piece(0xe6e4d8,0,-.101,-.049,.265,.057,.392)
  for(let j=0;j<2;j++)piece(light,0,.059,-.122-.047*j,.123,.024,.022,.28)
  finish(foot)
  const upper=node(torso,i*.299,.433,0),lower=node(upper,0,-.266,0),hand=node(lower,0,-.255,0)
  arms.push({upper,lower,hand,i})
  ball(coat,0,-.091,0,.225,.369,.233)
  piece(team,0,-.065,0,.24,.128,.25,0,0,0,loft)
  piece(0xfffdec,0,-.075,0,.243,.026,.252,0,0,0,loft)
  finish(upper)
  piece(coat,0,-.113,0,.205,.304,.202,0,0,0,loft)
  pipe(trim,0,-.196,0,.217,.056,.211)
  finish(lower)
  ball(ink,0,-.013,0,.194,.203,.185)
  ball(metal,-i*.075,-.013,-.046,.077,.123,.086)
  finish(hand)
 }
 const prop=node(torso,.076,.275,-.448)
 if(!preview){
  piece(ink,0,0,0,.169,.169,.609)
  piece(team,0,.034,-.014,.181,.085,.417)
  pipe(metal,0,0,-.376,.109,.177,.112,PI/2)
  pipe(gold,0,0,-.462,.097,.028,.097,PI/2)
  piece(ink,0,.106,.015,.082,.081,.1)
  piece(metal,0,-.103,.191,.098,.176,.087,.25)
  finish(prop)
 }
 shade??=paint(96,96,g=>{
  const r=g.createRadialGradient(48,48,0,48,48,47)
  r.addColorStop(0,'#081321c7');r.addColorStop(1,'#08132100');g.fillStyle=r;g.fillRect(0,0,96,96)
 })
 const shadow=new T.Mesh(new T.PlaneGeometry(1.37,1.21),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
 shadow.rotation.x=-PI/2;shadow.position.y=.035;group.add(shadow)
 function dispose(){
  group.removeFromParent()
  group.traverse(o=>{if(o.isMesh)o.geometry.dispose()})
  for(const mat of [...mats,shadow.material])mat.dispose()
 }
 return {skin,faction,group,body,hips,torso,head,eyes,ears,legs,arms,tail,silk,tip,prop,uniform,stripe,mats,shadow,dispose,flash:0,preview}
}
