import * as T from 'three'
import {Batch,cyl,orb,PI,sin,cos,clamp} from './art.js'
import {guns} from './weapons.js'
const graphite=0x141931,steel=0x566483,silver=0xddeaff,gold=0xf6ad41
export function bladeModel(id,metal,light){
 const b=new Batch(),color=guns[id].color
 const rod=(col,x,y,r,h,mat=metal,geo=cyl(12),rz=0)=>b.add(mat,col,x,y,0,r,h,r,0,0,rz,geo)
 const plate=(col,pts,z=0,mat=metal,thick=.028)=>{
  const s=new T.Shape()
  for(let i=0;i<pts.length;i+=2)s[i?'lineTo':'moveTo'](pts[i],pts[i+1])
  s.closePath()
  const geo=new T.ExtrudeGeometry(s,{depth:thick,bevelEnabled:false})
  b.add(mat,col,0,0,z-thick/2,1,1,1,0,0,0,geo)
  geo.dispose()
 }
 rod(graphite,0,-.015,.059,.38)
 for(let i=0;i<10;i++)rod(i%3===0?steel:0x322540,0,-.16+.03*i,.066,.022,metal,cyl(9),.23)
 for(const y of [-.19,.126]){
  rod(gold,0,y,.078,.035)
  rod(color,0,y+.012,.079,.009,light)
 }
 if(id===7){
  for(let j=0;j<3;j++)rod(steel,0,.163+.025*j,.096-j*.011,.016)
  rod(color,0,.55,.058,.68,light)
  rod(color,0,.917,.058,.06,light,cyl(16,0))
  b.add(light,0xffffff,0,.55,.023,.028,.693,.016)
  for(const s of [-1,1])rod(graphite,s*.047,.204,.035,.114,metal,cyl(6,.17),-s*.22)
 }else if(id===8){
  rod(graphite,0,.272,.045,1.26)
  for(const y of [-.32,.23,.26,.5,.7,.8,.87])rod(y===.5?color:gold,0,y,.059,.022,y===.5?light:metal)
  plate(graphite,[.151,.85,.057,.81,-.04,.73,-.23,.71,-.4,.63,-.58,.44,-.52,.63,-.38,.81,-.18,.91,-.02,.91,.12,.97,.09,.9])
  for(const k of [-1,1]){
   plate(0x6943ab,[-.033,.81,-.21,.782,-.39,.702,-.54,.51,-.389,.78,-.192,.878,-.096,.83,.05,.904],k*.017,metal,.009)
   plate(color,[.044,.77,-.23,.74,-.42,.65,-.58,.44,-.4,.63,-.23,.71,-.03,.73],k*.019,light,.008)
   for(let j=0;j<3;j++)plate(color,[-.11-.047*j,.8,-.135-.047*j,.85,-.096-.047*j,.823],k*.024,light,.006)
  }
  rod(gold,0,.842,.15,.15,metal,orb(8));rod(color,0,.842,.163,.087,light,orb(8))
 }else if(id===9){
  plate(steel,[.05,.16,.048,.39,-.016,.61,-.167,.78,-.185,.595,-.072,.37,-.057,.16])
  for(const k of [-1,1]){
   plate(silver,[-.046,.16,-.039,.381,-.141,.59,-.167,.78,-.188,.59,-.072,.37,-.057,.16],k*.017,metal,.008)
   plate(0xba4331,[.028,.19,.03,.38,-.032,.582,-.166,.775,-.078,.583,-.012,.37,-.02,.19],k*.018,metal,.008)
   plate(color,[.009,.223,.012,.375,-.059,.575,-.148,.731,-.08,.574,-.004,.374],k*.024,light,.006)
  }
 }else{
  rod(steel,0,.521,.121,.75,metal,cyl(3,0))
  for(let j=0;j<3;j++){
   const a=2*PI*j/3
   b.add(light,color,.029*sin(a),.524,.029*cos(a),.014,.70,.014,-.082,a,0,cyl(5,.04))
  }
  rod(silver,0,.229,.089,.084,metal,cyl(8,.62))
 }
 if(id!==8){
  plate(graphite,[-.145,.213,-.09,.112,.093,.112,.144,.205,.072,.17,-.08,.17])
  for(let k of [-1,1])plate(color,[-.121,.188,-.08,.13,.08,.13,.12,.19,.075,.149,-.076,.149],k*.017,light,.006)
  rod(gold,0,.142,.094,.09,metal,orb(8))
  rod(color,0,.142,.105,.045,light,orb(8))
 }
 return b.finish(null,false)
}
export function handBlade(id,m){
 const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.22})
 const root=bladeModel(id,metal,m.glow),b=new Batch(),sleeve=metal.clone(),cuff=metal.clone()
 b.add(sleeve,0xffffff,.11,-.21,.115,.18,.47,.174,-.58,.05,.5,cyl(12,.76))
 b.add(cuff,0xffffff,.05,-.106,.06,.17,.056,.18,-.58,0,.5,cyl(12))
 b.add(metal,graphite,.018,-.004,.014,.155,.173,.158,0,0,0,orb(12))
 for(let i=0;i<4;i++)b.add(metal,i%2?0x343953:0x292e46,-.019,.05-.034*i,.057,.121,.044,.067,0,0,.12,orb(10))
 b.add(metal,steel,.042,.043,.071,.065,.106,.064,.22,0,.49,orb(10))
 b.finish(root,false)
 return {root,sleeve,cuff,flash:new T.Group(),ticks:new T.Group(),aimFov:61}
}
export function swing(a,kick=a.kick){
 if(!kick)return 0
 const contact=a.heavy?.4:.26,u=1-kick
 if(u<contact*.55)return -.21*sin(PI*u/(contact*1.1))
 if(u<contact+.17)return -.21+1.21*(.5-.5*cos(PI*(u-contact*.55)/(contact*.45+.17)))
 return .5+.5*cos(PI*(u-contact-.17)/(.83-contact))
}
export function wield(mesh,p,tm,spr,bob,aspect,kick=p.kick){
 const k=swing(p,kick),stab=p.weapon===10,heavy=p.heavy
 const scale=p.weapon===8?.78:p.weapon===9?.88:.84
 mesh.scale.setScalar(scale)
 mesh.position.set((.34-(stab?.17:.54)*k)*aspect,-.211+.012*bob+.005*sin(tm*3)-.025*spr-.033*k,-.535-(stab?.46:.08)*k)
 mesh.rotation.set(-.69-.14*spr-(stab?.88:heavy?.46:.23)*k,.05+.32*k,(p.weapon===8?-.11:.08)+(stab?.25:1.61)*k+.03*sin(tm*2),'YXZ')
}
