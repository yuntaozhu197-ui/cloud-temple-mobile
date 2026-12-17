import {view,localDelta} from './viewport.js'
const $=id=>document.getElementById(id)
const fields={
 KeyW:'前进',KeyS:'后退',KeyA:'左移',KeyD:'右移',
 ShiftLeft:'冲刺',ControlLeft:'蹲下 / 滑铲',KeyZ:'趴下',Space:'跳跃',
 Mouse0:'开火',Mouse2:'开镜',KeyR:'换弹',Tab:'战绩',
 KeyG:'手榴弹',KeyH:'烟雾弹',KeyL:'锁定鼠标',KeyP:'暂停',
 KeyF:'备用开火',KeyQ:'备用开镜',KeyC:'备用蹲下',ArrowUp:'备用前进',
 ArrowDown:'备用后退',ArrowLeft:'向左转',ArrowRight:'向右转'
}
const defaults=Object.fromEntries(Object.keys(fields).map(k=>[k,k]))
const labels={Space:'空格',ControlLeft:'Ctrl',ShiftLeft:'Shift',Mouse0:'左键',Mouse1:'中键',Mouse2:'右键',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Enter:'回车',Backspace:'退格',Minus:'-',Equal:'=',Comma:',',Period:'.',Slash:'/',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Backslash:'\\',Backquote:'~',Delete:'Del',PageUp:'PgUp',PageDown:'PgDn'}
const label=k=>labels[k]||k.replace(/^(Key|Digit)/,'').replace('Numpad','Num')
const normalize=k=>k==='ShiftRight'?'ShiftLeft':k==='ControlRight'?'ControlLeft':k
const allowed=k=>Object.hasOwn(labels,k)||/^(Key[A-Z]|Digit\d|Numpad\d|Tab|Home|End|Insert)$/.test(k)
let layout=defaults,byKey=new Map()
export const key=id=>label(layout[id])
export const mapped=k=>byKey.get(normalize(k))
function activate(map){
 layout=map
 byKey=new Map(Object.entries(layout).map(([id,k])=>[k,id]))
}
const clamp=(n,l,h)=>Math.min(h,Math.max(l,n))
export function bindings(cfg,save){
 const touch=$('touch'),buttons=Array.from(touch.children),overlay=$('overlay')
 const panel=document.createElement('section')
 panel.id='controls';panel.className='screen';panel.hidden=true
 panel.setAttribute('role','dialog');panel.setAttribute('aria-label','自定义键位')
 panel.innerHTML=`<div id="keyBar">
  <div id="keyTop"><strong>自定义键位</strong><button id="desktopTab">键鼠</button><button id="mobileTab">触屏</button><button id="dock" title="移动工具栏">移到底部</button>
  <span></span><button id="keyReset">恢复默认</button><button id="keyCancel">取消</button><button id="keySave">保存</button></div>
  <div id="adjust"><b id="touchName"></b><label>大小 <input id="keySize" type="range" min="65" max="165" step="5"><output></output></label><label>透明度 <input id="keyAlpha" type="range" min="0" max="75" step="5"><output></output></label><button id="singleReset">重置此键</button></div>
  <div id="keyHint" role="status"></div>
  <div id="keyGrid"></div>
 </div>`
 $('stage').append(panel)
 let draft,positions,capture='',selected,drag,editingTouch=false,disabled=[]
 const stored={...defaults,...cfg.bindings}
 const codes=Object.values(stored)
 activate(codes.length===Object.keys(defaults).length&&codes.every(allowed)&&new Set(codes).size===codes.length?stored:defaults)
 const hint=t=>$('keyHint').textContent=t
 const open=()=>!panel.hidden
 function paint(el,p){
  for(const k of ['top','left','right','bottom','width','height','opacity'])el.style[k]=''
  if(!p)return
  const base=el.id==='pad'?'P':el.id==='pauseT'?null:el.classList.contains('shoot')?'F':'R'
  const size='calc('+(base?'var(--'+base+')':'44px')+' * '+clamp(p.size||100,65,165)/100+')'
  el.style.width=el.style.height=size
  el.style.opacity=1-clamp(p.alpha||0,0,75)/100
  if(Number.isFinite(p.x)&&Number.isFinite(p.y)){
   el.style.right=el.style.bottom='auto'
   const half='calc('+size+' * .5)'
   el.style.left='clamp(var(--safeL),calc('+p.x*100+'% - '+half+'),calc(100% - '+size+' - var(--safeR)))'
   el.style.top='clamp(env(safe-area-inset-top,0px),calc('+p.y*100+'% - '+half+'),calc(100% - '+size+' - env(safe-area-inset-bottom,0px)))'
  }
 }
 function redraw(){
  for(const b of buttons)paint(b,open()?positions[b.id]:cfg.touchLayout?.[b.id])
 }
 redraw()
 function select(el){
  selected=el
  for(const b of buttons)b.classList.toggle('chosen',b===el)
  $('touchName').textContent=el.ariaLabel||el.getAttribute('aria-label')
  const p=positions[el.id]
  for(const [id,v] of [['keySize',p?.size||100],['keyAlpha',p?.alpha||0]]){
   $(id).value=v;$(id).nextElementSibling.textContent=v+'%'
  }
 }
 function center(el){
  return {x:(el.offsetLeft+el.offsetWidth/2)/view.width,y:(el.offsetTop+el.offsetHeight/2)/view.height}
 }
 function conflicts(){
  const rects=buttons.map(b=>[b.offsetLeft+b.offsetWidth/2,b.offsetTop+b.offsetHeight/2,b.offsetWidth/2])
  for(let i=0;i<buttons.length;i++)for(let j=0;j<i;j++){
   const [x,y,r]=rects[i],[u,v,s]=rects[j]
   if(Math.hypot(x-u,y-v)<(r+s)*.84&&(positions[buttons[i].id]||positions[buttons[j].id]))return [buttons[i],buttons[j]]
  }
 }
 function check(){
  const pair=conflicts()
  for(const b of buttons)b.classList.toggle('collision',!!pair?.includes(b))
  hint(pair?pair.map(b=>b.getAttribute('aria-label')).join(' 和 ')+' 重叠，请拖开':'拖动按键调整位置，选中后可调大小和透明度')
  return !pair
 }
 function update(p){
  positions[selected.id]={...center(selected),...positions[selected.id],...p}
  paint(selected,positions[selected.id]);check()
 }
 for(const [id,k] of [['keySize','size'],['keyAlpha','alpha']]){
  $(id).oninput=e=>{
   const n=+e.target.value
   e.target.nextElementSibling.textContent=n+'%'
   update({[k]:n})
  }
 }
 touch.addEventListener('touchstart',e=>{
  if(open()&&editingTouch&&e.cancelable)e.preventDefault()
 },{passive:false})
 touch.addEventListener('pointerdown',e=>{
  if(!open()||!editingTouch||drag)return
  const b=e.target.closest('#touch > *')
  if(!b)return
  e.preventDefault();select(b);b.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,u:e.clientX,v:e.clientY,...center(b)}
 })
 touch.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return
  const [x,y]=localDelta(e.clientX-drag.u,e.clientY-drag.v)
  update({x:clamp(drag.x+x/view.width,0,1),y:clamp(drag.y+y/view.height,0,1)})
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'])touch.addEventListener(type,e=>{
  if(drag?.id===e.pointerId)drag=null
 })
 function renderKeys(){
  const grid=$('keyGrid')
  grid.replaceChildren()
  for(const [id,name] of Object.entries(fields)){
   const b=document.createElement('button')
   b.dataset.bind=id
   b.innerHTML='<span>'+name+'</span><kbd></kbd>'
   b.lastChild.textContent=id===capture?'按键…':label(draft[id])
   b.setAttribute('aria-pressed',String(id===capture))
   b.onclick=()=>{
    capture=id===capture?'':id
    renderKeys()
    if(capture)hint('请按新键，或选择下方鼠标键。Esc 取消本次录入')
   }
   grid.append(b)
  }
  const group=document.createElement('div')
  group.id='mouseKeys'
  for(const k of ['Mouse0','Mouse1','Mouse2']){
   const b=document.createElement('button')
   b.textContent=label(k);b.disabled=!capture;b.onclick=()=>bind(k)
   group.append(b)
  }
  grid.append(group)
  hint('选择动作后按新键。重复键位自动互换，Esc 始终可打开菜单')
 }
 function bind(k){
  if(!capture)return
  if(!allowed(k)){hint('此键由系统保留，请换一个键');return}
  const other=Object.keys(draft).find(id=>draft[id]===k&&id!==capture)
  if(other)draft[other]=draft[capture]
  draft[capture]=k
  const name=fields[capture]
  capture='';renderKeys()
  hint(name+' 已设为 '+label(k)+(other?'，已与「'+fields[other]+'」互换':''))
 }
 function show(phone){
  capture='';drag=null;editingTouch=phone
  panel.classList.toggle('mobileEdit',phone)
  panel.classList.remove('bottomDock')
  $('dock').textContent='移到底部'
  $('mobileTab').setAttribute('aria-pressed',String(phone))
  $('desktopTab').setAttribute('aria-pressed',String(!phone))
  touch.hidden=!phone
  if(phone){redraw();select(selected||$('pad'));check()}
  else renderKeys()
 }
 function start(phone){
  draft={...layout};positions=JSON.parse(JSON.stringify(cfg.touchLayout||{}))
  overlay.hidden=true;panel.hidden=false
  $('menu').inert=true
  disabled=buttons.filter(b=>b.disabled)
  for(const b of disabled)b.disabled=false
  touch.classList.add('editing')
  show(phone)
  $('keyCancel').focus({preventScroll:true})
 }
 function close(commit=false){
  if(!open())return
  if(commit){
   if(Object.keys(positions).length){
    if(!editingTouch){touch.hidden=false;redraw()}
    if(!check()){show(true);return}
   }
   cfg.bindings=draft;cfg.touchLayout=positions;activate(draft);save()
  }
  drag=null;capture='';panel.hidden=touch.hidden=true
  touch.classList.remove('editing')
  for(const b of buttons)b.classList.remove('chosen','collision')
  for(const b of disabled)b.disabled=true
  $('menu').inert=false;overlay.hidden=false
  redraw()
  $('editControls')?.focus({preventScroll:true})
 }
 $('dock').onclick=()=>{$('dock').textContent=panel.classList.toggle('bottomDock')?'移到顶部':'移到底部'}
 $('desktopTab').onclick=()=>show(false)
 $('mobileTab').onclick=()=>show(true)
 $('singleReset').onclick=()=>{delete positions[selected.id];redraw();select(selected);check()}
 $('keyReset').onclick=()=>{
  if(editingTouch){positions={};redraw();select(selected);check()}
  else{draft={...defaults};capture='';renderKeys()}
 }
 $('keyCancel').onclick=()=>close()
 $('keySave').onclick=()=>close(true)
 function keydown(e){
  if(!open())return false
  if(e.code==='Escape'){
   e.preventDefault()
   if(capture){capture='';renderKeys()}else close()
  }else if(capture){
   e.preventDefault()
   if(!e.repeat&&!e.altKey&&!e.metaKey)bind(normalize(e.code))
  }
  return true
 }
 return {start,open,close,keydown}
}
