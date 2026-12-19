import * as T from 'three'
import {crew,skinId} from './crew.js'
import {avatar} from './avatars.js'
import {pose} from './motion.js'
import {localDelta} from './viewport.js'
const $=id=>document.getElementById(id)
const xy=i=>[(i%3)*50,Math.floor(i/3)*100]
const mark=(el,id)=>{const [x,y]=xy(skinId(id));el.style.backgroundPosition=x+'% '+y+'%'}
export function tile(n){
 const [x,y]=xy(skinId(n))
 return '<span aria-hidden="true" class="faceTile" style="background-position:'+x+'% '+y+'%"></span>'
}
export function wardrobe(cfg,save){
 const modal=$('wardrobe'),canvas=$('turntable'),choose=$('crewOpen'),apply=$('crewApply'),controls=$('previewMotion')
 const grid=$('crewGrid'),menu=$('menu'),overlay=$('overlay')
 const tileStyle=document.createElement('style')
 tileStyle.textContent='.faceTile{background-image:url("'+$('crewAtlas').src+'")}'
 document.head.appendChild(tileStyle)
 let selected=cfg.skin,team=0,renderer,scene,camera,actor,callback,previous,frame,clock=0,last,pace=0,rotation=-.25,drag
 const dummy={x:0,z:0,y:0,yaw:0,pitch:0,eye:1.59,skid:0,vy:0,slot:0,deaths:0}
 function setup(){
  if(renderer)return
  renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  renderer.setClearColor(0x000000,0)
  scene=new T.Scene();camera=new T.OrthographicCamera(-1,1,1,-1,.05,18)
  camera.position.set(0,1.55,-6);camera.lookAt(0,1.092,0)
  scene.add(new T.HemisphereLight(0xfffaff,0xe1cad2,1.76))
  function lamp(color,x,y,z,intensity){
   let light=new T.DirectionalLight(color,intensity)
   light.position.set(x,y,z);scene.add(light)
  }
  lamp(0xffe3ca,4,6,-4,2.06);lamp(0x92cfff,-3,3,-2,1.26);lamp(0xffedbc,-2,3,4,3.8)
 }
 function turn(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!renderer||!w||!h)return
  const scale=Math.min(devicePixelRatio,2,Math.sqrt(1.15e6/(w*h)))
  if(canvas.width!==Math.floor(w*scale)||canvas.height!==Math.floor(h*scale)){
   renderer.setSize(Math.floor(w*scale),Math.floor(h*scale),false)
   const a=w/h
   camera.top=Math.max(1.31,.935/a)
   camera.bottom=-camera.top;camera.right=camera.top*a;camera.left=-camera.right
   camera.updateProjectionMatrix()
  }
 }
 function animate(stamp){
  if(modal.hidden||!renderer||!actor)return
  const dt=Math.min(.065,(stamp-last)/1000);last=stamp;clock+=dt
  turn();pose(actor,dummy,dt,clock,[0,3.14,7.56][pace])
  actor.group.rotation.y=rotation
  renderer.render(scene,camera)
  frame=requestAnimationFrame(animate)
 }
 function change(k){
  selected=skinId(k);const info=crew[selected]
  $('chosenName').textContent=info.name
  $('chosenKind').textContent=info.animal+' · '+info.tag
  $('crewCount').textContent='0'+(selected+1)+' / 06'
  modal.style.setProperty('--hue',info.color)
  for(const [j,b] of Array.from(grid.children).entries())b.setAttribute('aria-pressed',String(j===selected))
  if(actor?.skin===selected&&actor.faction===team)return
  try{
   setup()
   actor?.dispose()
   actor=avatar(selected,team,true)
   scene.add(actor.group)
   rotation=[-.26,-.21,-.32,.36,.26,-.22][selected]
  }catch(e){
   console.error(e)
   const stage=canvas.parentElement
   stage.classList.add('still')
   if(!stage.querySelector('.faceTile'))stage.insertAdjacentHTML('beforeend',tile(selected))
   mark(stage.querySelector('.faceTile'),selected)
  }
 }
 function speed(value){
  pace=value
  for(const b of controls.children)b.setAttribute('aria-pressed',String(+b.dataset.pace===pace))
 }
 function sync(){
  $('activeName').textContent=crew[cfg.skin].name
  mark(choose.querySelector('.faceTile'),cfg.skin)
  for(const el of document.querySelectorAll('.editLook')){
   mark(el.querySelector('.faceTile'),cfg.skin);el.querySelector('b').textContent=crew[cfg.skin].name
  }
 }
 function open(faction=0,fn=null){
  previous=document.activeElement
  team=Number(faction);callback=fn
  modal.hidden=false;menu.inert=overlay.inert=true
  rotation=[-.26,-.21,-.32,.36,.26,-.22][cfg.skin];drag=null
  speed(0);change(cfg.skin)
  if(actor)actor.age=0
  grid.children[selected].focus({preventScroll:true})
  cancelAnimationFrame(frame);last=performance.now();animate(last)
 }
 function close(){
  if(modal.hidden)return
  cancelAnimationFrame(frame)
  modal.hidden=true;menu.inert=overlay.inert=false
  callback=null;drag=null
  if(previous?.isConnected)previous.focus({preventScroll:true})
 }
 for(const [i,s] of crew.entries()){
  const card=document.createElement('button')
  card.className='crewCard';card.setAttribute('aria-label',s.name+' · '+s.animal)
  card.innerHTML=tile(i)+'<span class="crewCaption">'+s.name+'</span><span class="crewCheck">✓</span>'
  card.onclick=()=>change(i)
  grid.appendChild(card)
 }
 for(const b of controls.children)b.onclick=()=>speed(+b.dataset.pace)
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,angle:rotation}
 }
 canvas.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return
  const [x]=localDelta(e.clientX-drag.x,e.clientY-drag.y)
  rotation=drag.angle+x*6/canvas.clientWidth
 }
 canvas.onlostpointercapture=()=>{drag=null}
 modal.addEventListener('keydown',e=>{
  if(!e.key.startsWith('Arrow'))return
  e.preventDefault()
  const n=({ArrowRight:1,ArrowLeft:-1,ArrowUp:-3,ArrowDown:3})[e.key]
  if(n){change((selected+n+6)%6);grid.children[selected].focus({preventScroll:true})}
 })
 choose.onclick=()=>open()
 $('crewClose').onclick=close
 apply.onclick=()=>{
  const next=callback
  cfg.skin=selected;save();close();next?.(selected)
 }
 return {open,close,sync,visible:()=>!modal.hidden}
}
