import {bindings,key,mapped} from './bindings.js'
import {mapId,arenas,DUEL} from './arenas.js'
import {wireLobby,nickname,closePicker,bindChoice} from './lobby.js'
import {wardrobe} from './wardrobe.js'
import {skinId} from './crew.js'
import {Field} from './scene.js'
import {clamp,max,hypot,PI} from './art.js'
import {HUD,fmt} from './hud.js'
import {guns,weaponFor} from './weapons.js'
import {Sound} from './audio.js'
import {view,display,watchDisplay,localDelta,reverseTurn} from './viewport.js'
const $=id=>document.getElementById(id),menu=$('menu'),world=$('world'),hud=$('hud'),overlay=$('overlay'),touch=$('touch'),audio=new Sound(),ui=new HUD(hud)
let mobile=matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPod|iPad|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>0&&innerWidth<innerHeight),field,match,mode='menu',dialog='',isLocked=false,tab=false,loading=false,stamp,raf
let net=null,lowToggle=false,prone=false,fireIDs=new Set(),mouseFire=false
let cfg={map:0,skin:0,nick:0,gun:0,sens:100,volume:58,music:24,muted:false,quality:mobile?0:1,level:1}
try{Object.assign(cfg,JSON.parse(localStorage.getItem('ashport-fps-2')||'{}'))}catch{}
cfg.skin=skinId(cfg.skin)
if(!cfg.layout4){cfg.gun=cfg.gun===4?0:cfg.gun>4?cfg.gun-1:cfg.gun;cfg.layout4=true}
if(!guns[cfg.gun])cfg.gun=0
const locker=wardrobe(cfg,save)
const keys=new Set(),editor=bindings(cfg,save)
let c={},jx=0,jz=0,joyID=null,lookID=null,oldX=0,oldY=0,down=false,lastStep=-1,noteID
function stance(down=false,flat=false){
  lowToggle=down;prone=flat
  $('proneT').setAttribute('aria-pressed',String(prone))
  $('lowT').setAttribute('aria-pressed',String(lowToggle))
}
function toggleFlat(){
 if(!match?.me||match.me.skid||match.me.dead)return
 stance(false,!prone)
}
function useKit(k){
 if(match?.me&&!match.me.dead&&!match.me.skid&&match.me[k]&&!match.me.throwCD)c.item=k==='frag'?1:2
}
function syncKit(){
 if(!mobile||!match)return
 const p=match.me
 touch.classList.toggle('replaying',!!p.dead)
 for(const k of ['frag','smoke']){
  const b=$(k+'T'),n=p[k]
  if(b.lastElementChild.textContent!==String(n))b.lastElementChild.textContent=n
  const disabled=!n||p.throwCD>0
  if(b.disabled!==disabled)b.disabled=disabled
 }
}
function reset(){
 stance()
 fireIDs.clear();mouseFire=false;lowToggle=false;$('lowT').setAttribute('aria-pressed','false');$('aimT').setAttribute('aria-pressed','false');keys.clear();tab=false;down=false;jx=jz=0;joyID=lookID=null;$('stick').style.transform=''
 c={fire:false,x:0,z:0,low:false,fast:false,aim:false,jump:false,prone:false,item:0}
}
reset()
function save(){
 cfg.map=mapId(cfg.map);$('mapName').textContent=arenas[cfg.map].name
 const duel=cfg.map===DUEL
 if(!duel)cfg.lastMap=cfg.map
 if(weaponFor(cfg.map,cfg.gun)!==cfg.gun)cfg.gun=weaponFor(cfg.map,duel?cfg.lastBlade:cfg.lastGun)
 if(duel)cfg.lastBlade=cfg.gun
 else cfg.lastGun=cfg.gun
 $('duelMode').setAttribute('aria-pressed',String(duel))
 $('controlMode').setAttribute('aria-pressed',String(!duel))
 $('blades').hidden=!duel
 $('w0').parentNode.hidden=duel
 document.querySelector('#hero .summary').innerHTML=duel?'月蚀擂台 · 全队先淘汰 <strong>30</strong> 人获胜':'争夺中央据点，累计占领 <strong>45</strong> 秒获胜'
 locker.sync()
 try{localStorage.setItem('ashport-fps-2',JSON.stringify(cfg))}catch{}
 for(let k=0;k<guns.length;k++)$('w'+k).setAttribute('aria-pressed',String(k===cfg.gun))
 $('sound').querySelector('use').setAttribute('href',cfg.muted?'#mute':'#snd')
 $('sound').title=cfg.muted?'开启声音':'静音';$('sound').setAttribute('aria-label',$('sound').title)
 audio.volume(cfg.muted?0:cfg.volume/100,cfg.music/100)
}
save()
function notice(msg,duration=2700){
 clearTimeout(noteID);let el=$('note');el.hidden=false;el.textContent=msg
 noteID=setTimeout(()=>el.hidden=true,duration)
}
function resize(){
 const changed=display(mobile)
 if(changed)reset()
 if(!field||world.hidden)return
 ui.resize(view.width,view.height,view.turn)
 field.resize(cfg.quality,view.width,view.height)
 if(mode!=='play'&&match?.me){field.render(0);if(!hud.hidden)ui.draw(field,false,mobile)}
}
function flip(){reverseTurn();resize()}
$('rotateBtn').onclick=flip
resize()
watchDisplay(()=>{
 if(view.width===Math.max(innerWidth,innerHeight)&&view.height===Math.min(innerWidth,innerHeight)&&!!view.turn===(mobile&&innerWidth<innerHeight))return
 resize()
 if(mode==='paused'&&dialog==='pause')pauseBox()
})
function event(type,d){
 if(type==='kill'&&d.a===match.me){
  const n=d.streak??d.a.streak
  const medal=n===3||n===5||n===10
  if(medal)event('medal',n)
  if(d.revenge)event('revenge',medal)
 }
 if(type==='kill'&&d.t===match.me){
  field.replay.begin(match,d.a.id)
  stance();c.aim=c.fire=c.tap=mouseFire=down=false;keys.delete('KeyF');fireIDs.clear();$('aimT').setAttribute('aria-pressed','false')
 }
 if(type==='slide'&&d===match.me){stance();c.low=false}
 if(type==='puff')field.arcade.burst(d)
 if(type==='toss'&&d.a===match.me)field.toss=.42
 if(type==='damage'){
 if(match.duel){
  field.clash(d)
  if(d.a!==match.me&&d.t!==match.me)audio.play('nearClash',d,match.me)
 }
 if(d.t===match.me)event('hurt',d.a)
 if(d.a===match.me)event('hit',d)
 return
 }
 if(['reload','ready','spawn'].includes(type)&&d!==match.me)return
 ui.event(match,type,d)
 audio.play(type,d,match.me)
 if(type==='shot')field.shot(d)
 if(type==='spawn'){field.replay.reset();stance();c.item=0;lowToggle=false;c.duckTap=false;$('lowT').setAttribute('aria-pressed','false');c.aim=c.fire=c.tap=mouseFire=down=false;keys.delete('KeyF');fireIDs.clear();$('aimT').setAttribute('aria-pressed','false')}
 if(type==='gameover'){finish()}
}
function stop(){
 pendingLock=false;clearTimeout(lockTimer)
 audio.playing(false);cancelAnimationFrame(raf);reset()
 if(document.pointerLockElement)document.exitPointerLock()
 touch.hidden=true
}
function back(){
 editor.close()
 closePicker()
 locker.close()
 net?.close();net=null;mode='menu';dialog='';stop()
 hud.hidden=world.hidden=overlay.hidden=true;menu.hidden=false
 $('note').hidden=true
 $('start').blur()
}
function closeDialog(){
 if(net&&['waiting','room'].includes(dialog)){back();return}
 if(mode==='paused'&&dialog!=='pause'){pauseBox();return}
 if(mode==='paused'){resume();return}
 if(mode==='end'){back();return}
 overlay.hidden=true;dialog=''
}
function modal(name,title,content,actions){
 overlay.dataset.dialog=dialog=name;$('heading').textContent=title;$('body').innerHTML=content
 $('buttons').replaceChildren();$('close').hidden=name==='end'
 for(let [i,[text,fn]] of actions.entries()){
 let b=document.createElement('button');b.textContent=text
 if(i===0)b.className='primary';b.onclick=fn;$('buttons').append(b)
 }
 overlay.hidden=false;overlay.querySelector('.modal').scrollTop=0;document.querySelector('#buttons button').focus({preventScroll:true})
}
function segmented(label,id,values){
 return '<div class="choice"><span>'+label+'</span><div class="segments" id="'+id+'">'+values.map((t,i)=>'<button data-index="'+i+'" aria-pressed="'+(i===cfg[id])+'">'+t+'</button>').join('')+'</div></div>'
}
function settings(){
 modal('settings','游戏设置',(mode==='menu'?nickname(cfg):'')+`<label>视角灵敏度 <b id="sv">${cfg.sens}%</b><input type="range" min="20" max="240" step="5" value="${cfg.sens}" id="sens"></label>
 <label>音效音量 <b id="vv">${cfg.muted?0:cfg.volume}%</b><input type="range" min="0" max="100" value="${cfg.muted?0:cfg.volume}" id="vol"></label>
 <label>背景音乐 <b id="mv">${cfg.music}%</b><input type="range" min="0" max="100" value="${cfg.music}" id="music"></label>
 `+segmented('画面质量','quality',['流畅','标准','高清'])+(net?'':segmented('人机难度','level',['轻松','标准','挑战','超强'])),[['完成',closeDialog],['自定义键位',()=>editor.start(mobile)]])
 $('buttons').lastChild.id='editControls'
 bindChoice(cfg,save,'nick')
 for(const el of document.querySelectorAll('.segments button'))el.onclick=()=>{
  const row=el.parentElement
  cfg[row.id]=+el.dataset.index
  for(const b of row.children)b.setAttribute('aria-pressed',String(b===el))
  save()
  if(row.id==='quality')resize()
  else if(match)match.setDifficulty(cfg.level)
 }
 $('sens').oninput=()=>{cfg.sens=+$('sens').value;$('sv').textContent=cfg.sens+'%';save()}
 $('vol').oninput=()=>{cfg.volume=+$('vol').value;cfg.muted=cfg.volume===0;$('vv').textContent=cfg.volume+'%';save()}
 $('music').oninput=()=>{cfg.music=+$('music').value;$('mv').textContent=cfg.music+'%';save()}
 $('vol').onchange=()=>audio.tap()
}
function help(){
 if(cfg.map===DUEL)return modal('help','刀战操作','<p>'+(mobile?'双侧轻击键均可按住连斩，右侧轻击键可拖动转向，点重击键使出强力一击。':key('Mouse0')+' 或 '+key('KeyF')+' 轻击，按住连斩。点按 '+key('Mouse2')+' 或 '+key('KeyQ')+' 重击。按住 '+key('ShiftLeft')+' 冲刺，按 '+key('ControlLeft')+' 滑铲。')+'</p><p>重击出手较慢，命中可一击淘汰。准星旁的弧线显示恢复进度。三棱刺只击中最近的目标，其他武器可以同时击中多人。</p>',[['知道了',closeDialog]])
 modal('help','操作说明',mobile?'<p>横屏游玩，摇杆移动，向前推到底冲刺。滑动右侧空白区域转动视角。</p><p>左右两侧都能按住开火，右侧开火键还可拖动瞄准。护盾用举盾键开关防护，盾击时会短暂失去防护。激光枪按住连射。点准星开镜，蹲姿键切换蹲站。趴下键再按一次起身。两格道具各可用一次。冲刺时点蹲姿键滑铲，结束自动起身。</p><p>两侧小路都能通往中央据点。沿黄色标记可前往各图高处。开局后武器锁定，联机菜单不会暂停比赛。</p>':
 [['前进 / 左右 / 后退',key('KeyW')+' / '+key('KeyA')+' '+key('KeyD')+' / '+key('KeyS')],['下蹲 / 冲刺',key('ControlLeft')+' / '+key('ShiftLeft')],['趴下 / 起身',key('KeyZ')+' 切换'],['手榴弹 / 烟雾弹',key('KeyG')+' / '+key('KeyH')],['射击',key('Mouse0')+' 或 '+key('KeyF')+'，按住连射'],['护盾',key('Mouse2')+' 举盾或收盾，'+key('Mouse0')+' 盾击，'+key('KeyR')+' 修复'],['开镜 / 关镜',key('Mouse2')+' 或 '+key('KeyQ')+' 切换'],['鼠标未锁定时','拖动转向，按 '+key('KeyL')+' 重试锁定'],['换弹 / 跳跃',key('KeyR')+' / '+key('Space')],['滑铲','冲刺时轻按 '+key('ControlLeft')+'，结束自动站起'],['前往高处','沿黄色标记前进'],['查看战绩','按住 '+key('Tab')],['游戏菜单 / 释放鼠标','Esc 或 '+key('KeyP')]].map(a=>'<div class="row">'+a[0]+'<b>'+a[1]+'</b></div>').join(''),[['知道了',closeDialog]])
}
function rules(){
 if(cfg.map===DUEL)return modal('rules','月蚀擂台 · 刀战','<p>红蓝两队各 4 人，率先淘汰 <b>30 人</b>的队伍获胜。3 分钟到时淘汰数较多的一方获胜，同分为平局。</p><p>每人选择一件近战武器，开局后锁定。禁用枪械和投掷物，阵亡 3 秒后复活。</p>',[['知道了',closeDialog]])
 modal('rules','对局规则','<p>蓝队与红队各 4 人，争夺地图中央的唯一据点。首发武器整局锁定，复活后仍使用同一把。</p><p>只有一队在圈内时，该队立即累计占领时间。多人同时驻守不会加速。圈内无人或双方都在时，两队都停表，已累积的时间保留。</p><p>先累计 <b>45 秒</b>的队伍获胜。到 <b>3 分钟</b>时占领更久的一队获胜，时长完全相同则双方均未获胜。</p><p>阵亡后 3 秒复活，脱离伤害后会自动恢复生命。左侧蓝队，右侧红队。每次出生获得手榴弹和烟雾弹各一枚，复活时补满。连续淘汰 3、5、10 人触发徽章，阵亡后连击清零。</p>',[['知道了',closeDialog]])
}
function pauseBox(){
 modal('pause',net?'对局进行中':'战斗暂停','<p>剩余 '+fmt(Math.ceil(match.left))+'　·　'+match.me.name+'</p><p>'+(net?'联机时打开此菜单不会暂停对局。':match.duel?'按住轻击连斩，点按重击蓄力挥击。':mobile?'双侧均可开火，点按蹲姿键切换姿态。':'按住 '+key('ControlLeft')+' 下蹲，'+key('KeyS')+' 后退，'+key('Tab')+' 查看战绩。')+'</p>',[['继续战斗',resume],['设置',settings],['退出对局',quitGame]])
 if(view.turn){
 let b=document.createElement('button');b.id='flipPause';b.textContent='切换横屏方向';b.onclick=flip
 $('body').appendChild(b)
 }
}
function pause(){
 if(mode!=='play')return
 mode='paused';stop();net?.transmit(c,true);pauseBox()
}
function rejoin(k){
 activate()
 mode='menu';hud.hidden=world.hidden=true;menu.hidden=false
 modal('waiting','正在返回房间','',[['退出房间',back]])
 net.send({k})
}
function finish(){
 editor.close()
 mode='end';stop();hud.hidden=true
 let [a,b]=match.score
 modal('end',match.duel&&a===b?'平局':a>b+1e-7?'胜利':'失败','',net?[['再来一局',()=>rejoin('again')],['返回房间',()=>rejoin('return')],['退出房间',back]]:[['再来一局',start],['返回大厅',back]])
}
let manualWindow=false,pendingFull=false,guarded=mobile
$('guard').hidden=!mobile
$('guard').onclick=()=>{
 guarded=!guarded
 $('guard').setAttribute('aria-pressed',String(guarded))
 if(guarded){manualWindow=false;requestWide()}
 notice(guarded?'防误触已开 · 退出对局需要确认':'防误触已关')
}
document.addEventListener('fullscreenchange',()=>{
 if(guarded&&!document.fullscreenElement&&mode==='play')pause()
})
function guardBack(){
 if((guarded||!mobile&&mode==='play')&&!history.state?.gameGuard)try{history.pushState({gameGuard:true},'')}catch{}
}
addEventListener('popstate',()=>{
 if(history.state?.gameGuard||!guarded&&(mobile||mode!=='play'))return
 if(editor.open()){editor.close();return}
 if(closePicker())return
 if(locker.visible()){locker.close();return}
 if(mode==='play')pause()
 if(mode==='paused'||net)notice('已拦截返回，再次返回将离开页面')
})
function quitGame(){
 if(!guarded){back();return}
 modal('quit','退出对局？','<p>退出后将离开当前对局。</p>',[['继续战斗',resume],['确认退出',back]])
}
function requestWide(){
 if(manualWindow||pendingFull)return
 const root=document.documentElement,fs=root.requestFullscreen||root.webkitRequestFullscreen
 const landscape=()=>{if(mobile)try{screen.orientation?.lock?.('landscape')?.catch(()=>{})}catch{}}
 if(document.fullscreenElement||document.webkitFullscreenElement||!fs){landscape();return}
 try{
 pendingFull=true
 Promise.resolve(fs.call(root,{navigationUI:'hide'})).then(landscape,landscape).finally(()=>{pendingFull=false;resize()})
 }catch{pendingFull=false;landscape()}
}
if(location.protocol!=='file:'){
 const manifest=document.createElement('link')
 manifest.rel='manifest';manifest.href='/manifest.webmanifest';document.head.append(manifest)
}
requestWide()
// Browsers that require activation can grant fullscreen on the first real tap.
function firstInteraction(e){
 if(!e.isTrusted||e.target.closest('#fullBtn'))return
 requestWide()
 document.removeEventListener('click',firstInteraction,true)
}
document.addEventListener('click',firstInteraction,true)
function activate(){
 guardBack();audio.setup();save();requestWide()
}
// Pointer lock improves camera movement, but never gates a game action.
let pendingLock=false,dragMode=false,lockTimer
function lockDenied(){
 if(!pendingLock)return
 clearTimeout(lockTimer);pendingLock=false;dragMode=true
 if(mode==='play'&&!isLocked)notice('拖动转向 · '+key('Mouse0')+' 或 '+key('KeyF')+' 开火 · 按 '+key('KeyL')+' 重试锁定',2450)
}
document.addEventListener('pointerlockerror',lockDenied)
function lock(retry=false){
 if(retry)dragMode=false
 if(pendingLock||dragMode||document.pointerLockElement===world||mode!=='play')return
 pendingLock=true
 lockTimer=setTimeout(lockDenied,1800)
 try{world.requestPointerLock()?.catch(lockDenied)}catch{lockDenied()}
}
function resume(){
 activate();audio.playing(true);mode='play';dialog='';overlay.hidden=true;menu.hidden=true
 touch.hidden=!mobile;world.hidden=hud.hidden=false;reset();guardBack();if(!mobile)lock(true);stamp=performance.now();raf=requestAnimationFrame(tick)
}
function beginField(o){
 closePicker()
 locker.close()
 if(loading)return
 loading=true;ui.clear()
 world.hidden=hud.hidden=false;menu.hidden=true;overlay.hidden=true
 mode=o?'loading':'play';dragMode=false;if(!o&&!mobile)lock();reset()
 try{
 const id=mapId(o?.map??cfg.map)
 if(!field)field=new Field(world,event,id)
 else field.setMap(id)
 match=field.match
 if(o)net.prepare(o,match)
 else match.start(cfg.gun,cfg.level,cfg.nick,null,cfg.skin)
 const shield=!!guns[match.me.weapon].shield
 touch.classList.toggle('shield',shield)
 touch.classList.toggle('duel',match.duel)
 for(const id of ['fireT','fireLeftT','aimT','loadT']){
  const b=$(id)
  b.dataset.original??=b.getAttribute('aria-label')
  b.setAttribute('aria-label',shield?(id==='aimT'?'举盾':id==='loadT'?'修复':'盾击'):match.duel?(id==='aimT'?'重击':'轻击'):b.dataset.original)
 }
 for(let v of field.fx){field.scene.remove(v.mesh);v.mesh.userData.pool?.push(v.mesh)}
 field.fx.length=0;field.sway=0;field.active=-1;field.replay.reset();field.arcade.clear();field.toss=0
 field.dress()
 resize()
 field.render(0);ui.draw(field,false,mobile)
 dialog=''
 if(!o)enterGame()
 else notice('正在等待队员进入战场…',15000)
 }catch(e){
 console.error(e);back();notice('无法启动 3D 画面，请用支持 WebGL 2 的浏览器打开并开启硬件加速。',8000)
 }finally{loading=false}
}
function start(){activate();beginField(null)}
function enterGame(){
 clearTimeout(noteID);$('note').hidden=true
 audio.playing(true,true);mode='play';guardBack();touch.hidden=!mobile;cancelAnimationFrame(raf)
 if(net&&!mobile&&!isLocked)notice(guns[match.me.weapon].shield?key('Mouse0')+' 盾击 · '+key('Mouse2')+' 举盾':match.duel?key('Mouse0')+' 轻击 · '+key('Mouse2')+' 重击':'单击'+key('Mouse2')+'开镜 · '+key('Mouse0')+'开火',2200)
 stamp=performance.now();raf=requestAnimationFrame(tick)
}
wireLobby({cfg,locker,save,modal,notice,connect:n=>net=n,back,prepare:beginField,live:enterGame,activate})
function tick(now){
 if(mode!=='play')return
 let dt=clamp((now-stamp)*.001,.001,.12);stamp=now
 c.x=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+jx
 c.z=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))+jz
 c.fast=keys.has('ShiftLeft')||jz>.9
 c.prone=prone
 c.fire=mouseFire||keys.has("KeyF")||fireIDs.size>0
 c.low=lowToggle||keys.has('ControlLeft')||keys.has('KeyC')
 if(keys.has('ArrowLeft'))match.me.yaw-=dt*2
 if(keys.has('ArrowRight'))match.me.yaw+=dt*2
 if(net)net.update(dt,c)
 else{
 const sub=Math.ceil(dt*70)
 for(let i=0;i<sub;i++)match.update(dt/sub,c)
 }
 c.item=0;c.heavy=c.jump=c.tap=c.load=c.duckTap=false
 syncKit()
 const p=match.me
 let step=Math.floor(p.step/PI)
 if(p.gait>.29&&step!==lastStep&&p.vy===0&&!p.dead&&!p.skid)audio.foot()
 lastStep=step
 field.render(dt);ui.draw(field,tab,mobile)
 if(mode==='play')raf=requestAnimationFrame(tick)
}
function look(dx,dy){
 if(mode!=='play'||!match||match.me.dead)return
 let mag=guns[match.me.weapon].scope
 let k=.00226*cfg.sens/100*(1-match.aim*(mag?1-1/mag:.36))*(mobile?2:1)
 match.me.yaw+=dx*k;match.me.pitch=clamp(match.me.pitch-dy*k,-1.44,1.44)
}
document.addEventListener('pointerlockchange',()=>{
 let prev=isLocked;isLocked=document.pointerLockElement===world
 if(isLocked){
  clearTimeout(lockTimer);pendingLock=dragMode=false
  if(mode!=='play'){document.exitPointerLock();return}
  $('note').hidden=true
 }else if(prev&&mode==='play')pause()
})
addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
// Keep browser gestures off the play area. Leave page scrolling and normal
// keyboard shortcuts alone while the player is in a menu.
function blockGesture(e){
 if(mode==='play'&&e.cancelable)e.preventDefault()
}
for(const type of ['wheel','touchstart','touchmove','contextmenu','dragstart','auxclick','selectstart','dblclick']){
 world.addEventListener(type,blockGesture,{passive:false})
 touch.addEventListener(type,blockGesture,{passive:false})
}
for(const type of ['pointerdown','pointerup','mousedown','mouseup']){
 addEventListener(type,e=>{if(e.button===3||e.button===4)blockGesture(e)},true)
}
addEventListener('keydown',e=>{
 if(editor.keydown(e))return
 if(!$('picker').hidden){if(e.code==='Escape'){e.preventDefault();closePicker()}return}
 if(locker.visible()){if(e.code==='Escape'){e.preventDefault();locker.close()}return}
 if(mode!=='play'){
 if(e.code==='Escape'&&dialog){e.preventDefault();closeDialog()}
 if(e.code==='Enter'&&!dialog&&mode==='menu'&&e.target===document.body)start()
 return
 }
 if(e.code==='BrowserBack'||e.code==='BrowserForward'||e.altKey&&['ArrowLeft','ArrowRight'].includes(e.code)){
  e.preventDefault();return
 }
 if(e.altKey||e.metaKey)return
 const action=e.code==='Escape'?'Escape':mapped(e.code)
 if(!action)return
 e.preventDefault()
 if(!e.repeat)press(action)
})
function press(action){
 keys.add(action)
 switch(action){
 case 'Escape':case 'KeyP':pause();break
 case 'Tab':tab=true;break
 case 'Mouse2':case 'KeyQ':toggleAim();break
 case 'Mouse0':if(!match.me.dead)mouseFire=c.tap=true;break
 case 'KeyF':if(!match.me.dead)c.tap=true;break
 case 'KeyL':lock(true);break
 case 'KeyC':case 'ControlLeft':stance();c.duckTap=true;break
 case 'KeyZ':toggleFlat();break
 case 'KeyG':useKit('frag');break
 case 'KeyH':useKit('smoke');break
 case 'KeyR':c.load=true;break
 case 'Space':stance();c.jump=true;break
 }
 }
function releaseKey(action){
 keys.delete(action)
 if(action==='Tab')tab=false
 if(action==='Mouse0')mouseFire=false
}
addEventListener('keyup',e=>releaseKey(mapped(e.code)))
function toggleAim(){
 if(!match?.me||match.me.dead)return
 if(match.duel){c.heavy=true;return}
 c.aim=!c.aim
 $('aimT').setAttribute('aria-pressed',String(c.aim))
}
world.addEventListener('mousedown',e=>{
 if(mode!=='play'||e.sourceCapabilities?.firesTouchEvents)return
 e.preventDefault()
 const action=mapped('Mouse'+e.button)
 if(!action)return
 down=true
 press(action)
 if(mode==='play'&&!isLocked&&!dragMode){$('note').hidden=true;lock()}
})
addEventListener('mouseup',e=>{
 if(e.sourceCapabilities?.firesTouchEvents)return
 releaseKey(mapped('Mouse'+e.button))
 down=!!(e.buttons&7)
},true)
document.addEventListener('mousemove',e=>{
 if(e.sourceCapabilities?.firesTouchEvents)return
 if(down&&!(e.buttons&7)){
  for(const n of [0,1,2])releaseKey(mapped('Mouse'+n))
  down=false
 }
 if(isLocked||down)look(e.movementX,e.movementY)
})
function pad(e){
 let r=$('pad').getBoundingClientRect()
 let [dx,dy]=localDelta(e.clientX-r.left-r.width*.5,e.clientY-r.top-r.height*.5)
 let radius=r.width*.287,k=max(radius,hypot(dx,dy))
 jx=dx/k;jz=-dy/k;$('stick').style.transform='translate('+jx*radius+'px,'+(-jz*radius)+'px)'
}
function touchStart(e){
 if(mode!=='play'||e.pointerType==='mouse')return
 if(!mobile){mobile=true;resize()}
 touch.hidden=false;e.preventDefault()
 let el=e.target.closest('button')||e.target.closest('#pad')||world
 el.setPointerCapture(e.pointerId)
 switch(el.dataset.act){
 case 'fire':
 fireIDs.add(e.pointerId);c.tap=true
 if(el.id==='fireT'){oldX=e.clientX;oldY=e.clientY;lookID=e.pointerId}
 break
 case 'aim':toggleAim();break
 case 'low':if(!match.me.skid){stance(!lowToggle,false);c.duckTap=lowToggle}break
 case 'prone':toggleFlat();break
 case 'frag':case 'smoke':useKit(el.dataset.act);break
 case 'load':c.load=true;break
 case 'jump':stance();c.jump=true;break
 case 'pause':pause();break
 default:if(el.id==='pad'){joyID=e.pointerId;pad(e)}else{lookID=e.pointerId;oldX=e.clientX;oldY=e.clientY}
 }
}
touch.addEventListener('pointerdown',touchStart);world.addEventListener('pointerdown',touchStart)
addEventListener('pointermove',e=>{
 if(e.pointerId===joyID)pad(e)
 if(e.pointerId===lookID){look(...localDelta(e.clientX-oldX,e.clientY-oldY));oldX=e.clientX;oldY=e.clientY}
})
function lift(e){
 if(e.pointerId===joyID){joyID=null;jx=jz=0;$('stick').style.transform=''}
 if(e.pointerId===lookID)lookID=null
 fireIDs.delete(e.pointerId)
}
addEventListener('pointerup',lift);addEventListener('pointercancel',lift);addEventListener('lostpointercapture',lift)
for(let i=0;i<guns.length;i++)$('w'+i).onclick=()=>{cfg.gun=i;save()}
$('help').onclick=help;$('rules').onclick=rules;$('settings').onclick=settings
$('close').onclick=closeDialog;$('start').onclick=start
$('sound').onclick=()=>{cfg.muted=!cfg.muted;if(!cfg.volume)cfg.volume=58;save();audio.tap()}
$('fullBtn').onclick=async()=>{
 try{
 if(document.fullscreenElement||document.webkitFullscreenElement){
  if(guarded){notice("请先点锁形按钮关闭防误触");return}
  manualWindow=true;await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
 }else{
  manualWindow=false;requestWide()
  setTimeout(()=>{if(!document.fullscreenElement&&!document.webkitFullscreenElement)notice(mobile?'已切换横屏，浏览器未开放原生全屏':'浏览器未开放全屏，可按 F11 切换')},550)
 }
 }catch{notice('请使用浏览器的全屏功能')}
}
document.addEventListener('click',e=>{if(e.target.closest('button')){audio.setup();audio.volume(cfg.muted?0:cfg.volume/100,cfg.music/100);audio.tap()}},true)
const grain=document.createElement('canvas');grain.width=512;grain.height=256
let ink=grain.getContext('2d');ink.fillRect(0,0,512,256)
for(let i=0;i<2240;i++){
 let x=Math.random()*512,y=Math.random()*256
 ink.clearRect(x,y,Math.random()**6*4+.4,Math.random()*1.7)
}
document.querySelector('h1').style.maskImage='url('+grain.toDataURL()+')'

