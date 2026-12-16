import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {Batch,cyl,PI,sin,cos,paint} from './art.js'
import {crew} from './crew.js'
const ink=0x161934,milk=0xfff9ef,metal=0x454865,gold=0xffba39
const oval=new T.SphereGeometry(.5,18,12),globe=new T.SphereGeometry(.5,36,24)
const soft=new RoundedBoxGeometry(1,1,1,2,.23),loft=new RoundedBoxGeometry(1,1,1,2,.38)
// A softly rounded cylinder, flat at the base. Each limb is one solid piece.
function stub(segments){
 const edge=[[0,-.5],[.28,-.5],[.388,-.488],[.462,-.45],[.5,-.382],[.5,.238],[.472,.335],[.385,.418],[.23,.482],[0,.5]]
 return new T.LatheGeometry(edge.map(([r,y])=>new T.Vector2(r,y)),segments)
}
const paw=stub(24)
const earTip=new T.LatheGeometry([[0,-.5],[.39,-.48],[.485,-.412],[.496,-.32],[.443,-.14],[.264,.23],[.143,.422],[.08,.487],[0,.5]].map(([x,y])=>new T.Vector2(x,y)),20)
const fieldShapes=new Map([[paw,stub(12)],[oval,new T.SphereGeometry(.5,12,8)],[globe,new T.SphereGeometry(.5,22,15)],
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
 const group=node(),body=node(group),hips=node(body),torso=node(body,0,.398,0),head=node(torso,0,1.006,-.016),eyes=node(head,0,dino?.113:.018,0)
 head.scale.set(dino?1.53:1.52,bun?1.29:dino?1.32:1.38,1.37)
 const tail=node(hips,0,.031,.15),silk=node(torso,-.226,.494,.19),tip=node(silk,-.18,0,.22)
 tail.scale.setScalar(.86);silk.scale.setScalar(.82)
 const ears=[],legs=[],arms=[],batch=new Batch()
 const uniform=new T.MeshLambertMaterial({vertexColors:true})
 // Soft two-tone shading with a fine ink rim. The match uses one draw per color batch.
 uniform.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 n=normalize(normal);
   float key=dot(n,vec3(-.45,.72,.52));
   float light=.69+.19*smoothstep(-.17,.025,key)+.15*smoothstep(.38,.96,key);
   outgoingLight=mix(diffuseColor.rgb*vec3(light,light,light+.035),outgoingLight,.23);
   outgoingLight=mix(vec3(.014,.013,.04),outgoingLight,smoothstep(.015,.20,abs(dot(n,normalize(vViewPosition)))));
   #include <opaque_fragment>`)
 }
 const line=preview?new T.MeshBasicMaterial({color:0x261d37,side:T.BackSide}):null
 const stripe=new T.MeshBasicMaterial({vertexColors:true})
 const sewn=new T.MeshBasicMaterial({map:fabric(),vertexColors:true})
 const mats=[uniform,stripe,sewn]
 if(line)mats.push(line)
 const piece=(color,x,y,z,w,h,d,rx=0,ry=0,rz=0,geometry=soft,m=uniform)=>batch.add(m,color,x,y,z,w,h,d,rx,ry,rz,preview?geometry:fieldShapes.get(geometry)||geometry)
 const ball=(color,x,y,z,w,h,d,rz=0,rx=0,m=uniform)=>piece(color,x,y,z,w,h,d,rx,0,rz,oval,m)
 const pipe=(color,x,y,z,w,h,d,rx=0,rz=0,geo=cyl(24))=>piece(color,x,y,z,w,h,d,rx,0,rz,geo)
 const ring=(color,x,y,z,w,h,d,rx=0,ry=0,rz=0,geo=rim)=>piece(color,x,y,z,w,h,d,rx,ry,rz,geo)
 const finish=(part,outline=0)=>{
  const root=batch.finish(part,false)
  if(!outline||!line)return
  const src=root.children.find(o=>o.material===uniform)
  if(!src)return
  const shell=src.geometry.clone(),{position:p,normal:n}=shell.attributes
  for(let k=0;k<p.count;k++)p.setXYZ(k,p.getX(k)+outline*n.getX(k),p.getY(k)+outline*n.getY(k),p.getZ(k)+outline*n.getZ(k))
  root.add(new T.Mesh(shell,line))
 }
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
  piece(fur,0,-.049,-.404,.503,.244,.343,0,0,0,globe)
  for(let i of [-1,1]){
   ball(0xff80ac,i*.106,.008,-.53,.073,.068,.042)
   ball(0xb53261,i*.106,.01,-.546,.037,.028,.015,-i*.41)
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
    for(let j=0;j<2;j++)ball(0xc85c20,i*.332,.042-j*.072,-.19,.139,.037,.141,-i*.27)
    for(let j of [-1,1])ball(0x543335,i*.381,-.101+j*.03,-.312,.168,.009,.012,i*j*.157)
   }
   piece(bun?0xff96ab:0xff9c8e,i*.247,-.103,-.358,.107,.053,.026,0,-i*.48,0,oval)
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
  pipe(0x172548,0,.262,-.008,.617,.115,.621,0,-.04,cyl(32,1.11))
  ball(0x143a89,0,.316,-.043,.747,.249,.676,-.04,-.052)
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
 finish(head,.006)
 if(!dino)for(let i of [-1,1]){
  const ear=node(head,i*(bun?.194:.292),bun?.269:cat?.263:.217,bun?.08:cat?-.19:.034);ears.push(ear)
  if(bun){
   const bent=i===-1
   ball(fur,0,.201,0,.19,bent?.398:.48,.148)
   ball(0xffabbb,0,.204,-.045,.115,bent?.292:.36,.082)
   if(bent){
    ball(fur,-.089,.323,-.049,.299,.162,.167,.16)
    ball(fur,-.17,.263,-.105,.163,.241,.143,-.32)
   }
  }else if(avi||panda){
   ball(panda?ink:light,i*.028,.065,.015,.278,.277,.172)
   ball(panda?0x28263b:0x75322a,i*.039,.066,-.031,.191,.189,.105)
  }else{
   pipe(fur,0,.064,0,.289,wolf?.371:.326,.201,0,0,earTip)
   pipe(wolf?0xa66a91:0xffa5aa,0,.074,-.059,.178,wolf?.24:.214,.108,0,0,earTip)
  }
  finish(ear,.008)
 }
 // Ink eyes with a colored crescent and two catchlights.
 for(let i of [-1,1]){
  const eye=node(eyes,(dino?.198:.165)*i,0,panda||avi?-.384:dino?-.328:-.369)
  eye.rotation.y=-i*(panda||avi?.21:dino?.405:.34)
  eye.scale.z=.64
  const h=wolf?.158:dino?.166:.172,rot=wolf?.105*i:0
  ball(ink,0,0,0,.161,h+.003,.087,rot)
  ball(s.eye,0,-.008,-.018,.147,h-.023,.084,rot,0,stripe)
  ball(0x1d192c,-.006*i,.011,-.046,.124,h-.019,.063,0,0,stripe)
  glint(.018,.043,-.075,.043)
  glint(-.026,-.032,-.078,.016)
  if(bun||dino)ball(ink,i*.06,.06,-.015,.046,.016,.018,i*.68)
  finish(eye)
 }
 // Short bell-shaped jacket. The scarf and backpack carry the team colors.
 piece(coat,0,.242,0,.604,.591,.464,0,0,0,loft)
 piece(team,0,.27,.009,.607,.32,.466,0,0,0,loft)
 piece(deep,0,.209,-.222,.024,.384,.032)
 for(const i of [-1,1]){
  piece(deep,i*.164,.131,-.205,.147,.143,.061)
  piece(coat,i*.164,.154,-.218,.15,.085,.059)
  ball(milk,i*.164,.153,-.248,.029,.029,.013)
 }
 ball(gold,0,.303,-.244,.071,.071,.032)
 piece(deep,0,.235,.227,.437,.422,.213,0,0,0,loft)
 piece(team,0,.233,.306,.388,.355,.096)
 piece(0xffffff,0,.235,.357,.246,.246,1,0,0,0,crest(skin),sewn)
 ball(trim,0,.502,0,.728,.224,.607)
 ball(trim,.008,.454,-.161,.597,.148,.313,.138)
 ball(trim,-.263,.481,.169,.162,.159,.171)
 if(bun||avi)piece(gold,-.136,.433,-.312,.106,.106,.077,0,PI,-.18,star)
 if(panda)ball(0x75e0ab,-.137,.439,-.297,.097,.1,.066)
 if(dino){
  ball(0xff5685,-.141,.433,-.3,.108,.108,.054)
  for(let i of [-1,1])ball(0x7ed88a,-.14+.025*i,.482,-.322,.036,.063,.03,-i*.9)
 }
 finish(torso,.009)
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
 const pawColor=panda?0x28283c:avi?0x703827:dino?0xff8fba:wolf?0xa3b0d9:milk
 for(const i of [-1,1]){
  const leg=node(hips,i*.147,0,0)
  legs.push({leg,i})
  piece(cat?fur:pawColor,0,-.164,0,.261,.47,.274,0,0,0,paw)
  finish(leg,.011)
  const arm=node(torso,i*.293,.376,0)
  arms.push({arm,i})
  piece(pawColor,0,-.159,0,.201,.479,.215,0,0,PI,paw)
  finish(arm,.01)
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
