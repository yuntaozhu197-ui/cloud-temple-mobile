import {arenas,mapId,DUEL} from './arenas.js'
import {TEAM,sides} from './rules.js'
import qr from 'qrcode-generator'
import {tile} from './wardrobe.js'
import {crew,skinId} from './crew.js'
import {Net} from './net.js'
import {names,guns} from './weapons.js'
const $=id=>document.getElementById(id)
let localLinks=[],chosen=0
const titles=guns.map(w=>w.label+' · '+w.name)
const choice=(label,id,title)=>'<div class="choice"><span>'+label+'</span><button id="'+id+'" aria-haspopup="dialog"><b>'+title+'</b><svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></button></div>'
export const nickname=cfg=>choice('昵称','nickname',names[cfg.nick])
export function closePicker(){
 const p=$('picker')
 if(p.hidden)return false
 p.hidden=true
 $('overlay').inert=false;$('menu').inert=false
 $(p.dataset.target)?.focus({preventScroll:true})
 return true
}
export function bindChoice(cfg,save,key,changed){
 const personal=key==='nick',id=personal?'nickname':'weapon',list=personal?names:titles
 const button=$(id)
 if(!button)return
 button.onclick=()=>{
  const p=$('picker'),grid=$('pickGrid')
  p.dataset.target=id
  $('overlay').inert=true
  $('pickTitle').textContent=personal?'选择昵称':'选择本局武器'
  $('pickFoot').hidden=!personal
  $('pickClose').onclick=closePicker
  p.onclick=e=>{if(e.target===p)closePicker()}
  grid.className=personal?'nameGrid':'weapons'
  if(!personal&&cfg.map===DUEL)grid.classList.add('blades')
  p.hidden=false
  const size=personal?12:list.length
  let page=Math.floor(cfg[key]/size),total=Math.ceil(list.length/size)
  const show=()=>{
   $('pages').textContent=(page+1)+'  /  '+total
   grid.replaceChildren()
   for(let i=size*page;i<Math.min(list.length,size*page+size);i++){
    if(!personal&&!!guns[i].melee!==(cfg.map===DUEL))continue
    const el=document.createElement('button')
    el.setAttribute('aria-pressed',String(i===cfg[key]))
    if(personal)el.textContent=list[i]
    else{el.innerHTML=$('w'+i).innerHTML;el.style.cssText=$('w'+i).style.cssText}
    el.onclick=()=>{
     cfg[key]=i
     const label=$(id)?.querySelector('b')
     if(label)label.textContent=list[i]
     save();closePicker();changed?.(i)
    }
    grid.append(el)
   }
   ;(grid.querySelector('[aria-pressed=true]')||grid.firstChild).focus({preventScroll:true})
  }
  $('prevNames').onclick=()=>{page=(page+total-1)%total;show()}
  $('nextNames').onclick=()=>{page=(page+1)%total;show()}
  show()
 }
}
function pickMap(target,id,select){
 const p=$('picker'),grid=$('pickGrid')
 p.dataset.target=target
 $('overlay').inert=true
 $('menu').inert=true
 $('pickTitle').textContent='选择地图'
 $('pickFoot').hidden=true
 $('pickClose').onclick=closePicker
 p.onclick=e=>{if(e.target===p)closePicker()}
 grid.className='mapGrid'
 grid.replaceChildren()
 for(const [i,t] of arenas.entries()){
  const card=document.createElement('button')
  card.setAttribute('aria-pressed',String(i===id))
  card.innerHTML='<i>'+(t.duel?'刀战':'0'+(i+1))+'</i><b>'+t.name+'</b><small>'+t.tag+'</small>'
  card.style.backgroundImage='linear-gradient(0deg,#04101c 1%,#071525cc 16%,transparent 52%,#04122042),url("'+$('mapsAtlas').src+'")'
  card.style.backgroundPosition='center,'+(i*20)+'% center'
  card.onclick=()=>{closePicker();select(i)}
  grid.append(card)
 }
 p.hidden=false
 grid.children[id].focus({preventScroll:true})
}
export function wireLobby({cfg,locker,save,modal,notice,connect,back,prepare,live,activate}){
 const local=location.protocol==='file:'
 const codeFromLink=location.hash.slice(1).match(/^\d{6}$/)?.[0]||''
 const incoming=location.hash.match(/^#online-(\d)(?:-(\d))?$/)
 if(incoming){cfg.skin=skinId(+incoming[1]);cfg.map=mapId(+incoming[2]);save()}
 const setMap=id=>{cfg.map=id;save()}
 $('duelMode').onclick=()=>setMap(DUEL)
 $('controlMode').onclick=()=>setMap(cfg.lastMap||0)
 $('chooseMap').onclick=()=>pickMap('chooseMap',cfg.map,setMap)
 const appearance=(skin=cfg.skin)=>'<div class="loadout"><span>角色</span><button class="editLook" aria-label="更换角色">'+tile(skin)+'<b>'+crew[skinId(skin)].name+'</b>更换<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></button></div>'
 const weapon=()=>choice('本局武器','weapon',titles[cfg.gun])
 let client,lastLink,lastQR
 if(!local&&['localhost','127.0.0.1'].includes(location.hostname)){
 fetch('/lan').then(a=>a.json()).then(a=>{if(Array.isArray(a))localLinks=a}).catch(()=>{})
 }
 function entry(prefill){
 if(local){
 location.assign('https://ashport-4v4.onrender.com/#online-'+cfg.skin+'-'+cfg.map)
 return
 }
 const preset=typeof prefill==='string'?prefill:''
 modal('network','联机组队',nickname(cfg)+appearance()+weapon()+'<label>房间号<input id="code" inputmode="numeric" maxlength="6" placeholder="输入 6 位数字" autocomplete="off" value="'+preset+'"></label><p class="tip"><button id="entryMap">建房地图 · '+arenas[cfg.map].name+' ›</button></p>',preset?[['加入房间',()=>join(true)],['创建房间',()=>join(false)]]:[['创建房间',()=>join(false)],['加入房间',()=>join(true)]])
 document.querySelector('.editLook').onclick=()=>locker.open()
 bindChoice(cfg,save,'nick')
 bindChoice(cfg,save,'gun')
 $('entryMap').onclick=()=>pickMap('entryMap',cfg.map,id=>{
  setMap(id);$('weapon').querySelector('b').textContent=titles[cfg.gun];$('entryMap').textContent='建房地图 · '+arenas[id].name+' ›'
 })
 $('code').onkeydown=e=>{if(e.key==='Enter')join(true)}
 }
 function join(useCode){
 let code=useCode?$('code').value.trim():''
 if(useCode&&!/^\d{6}$/.test(code)){notice('请填写 6 位房间号');return}
 activate()
 modal('waiting','正在连接','<p>正在连接对战服务器，首次唤醒可能需要一点时间…</p>',[['取消',back]])
 client=new Net({code,map:cfg.map,gun:cfg.gun,nick:cfg.nick,skin:cfg.skin},message)
 connect(client)
 }
 function copy(url){
 const fallback=()=>{let el=$('invite');el.focus();el.select()
 if(document.execCommand('copy'))notice('已复制邀请链接')
 else notice('长按已选中的链接即可复制')}
 if(navigator.clipboard)navigator.clipboard.writeText(url).then(()=>notice('已复制邀请链接'),fallback)
 else fallback()
 }
 function invite(code){

 let url=(localLinks[chosen]||location.origin+'/')+'#'+code
 $('invite').value=url
 if(url!==lastLink){
  let qrImg=qr(0,'M');qrImg.addData(url);qrImg.make()
  lastLink=url;lastQR=qrImg.createSvgTag(4,14)
 }
 $('qr').innerHTML=lastQR
 $('copy').onclick=()=>copy(url)
 if($('alt'))$('alt').onclick=()=>{chosen=(chosen+1)%localLinks.length;invite(code)}
 }
 function room(o){
 if(cfg.map!==o.map||cfg.gun!==o.slots[o.me].gun){
  closePicker();cfg.map=o.map;cfg.gun=o.slots[o.me].gun
  client.profile.map=o.map;client.profile.gun=cfg.gun;save()
 }
 const host=o.me===o.host,ready=o.slots[o.me].ready
 const waiting=o.slots.filter((s,i)=>s&&i!==o.host&&!s.ready).length
 const panels=sides.map((name,team)=>{
  const slots=o.slots.slice(TEAM*team,TEAM*team+TEAM)
  return '<div class="squad"><b>'+name+'</b>'+slots.map((s,n)=>{
   if(!s)return '<div class="mate empty">等待加入</div>'
   const id=n+TEAM*team,you=id===o.me,owner=id===o.host
   return '<div class="mate'+(you?' you':'')+'">'+tile(s.skin)+'<span>'+names[s.nick]+(you?' · 你':'')+'</span><small class="'+(owner?'owner':s.ready?'ready':'idle')+'">'+(s.result?'结算中':owner?'房主':s.ready?'已准备':'未准备')+'</small></div>'
  }).join('')+'</div>'
 }).join('')
 let content='<div class="teams">'+panels+'</div>'+weapon()+appearance(o.slots[o.me].skin)+'<div class="share"><div id="qr"></div><div>'+(location.protocol==='https:'?'扫码或分享链接，跨网加入':'同一网络扫码或分享链接')+'<input readonly id="invite" aria-label="邀请链接"><button id="copy">复制链接</button>'+(localLinks.length>1?'<button id="alt">切换网卡</button>':'')+'</div></div><div class="roomTip">'+(host?'换图或调整人机难度后需重新准备，空位由人机补齐。':'更换角色、武器或队伍后，请重新准备。')+'</div>'
 const first=host?['开始对战',()=>{activate();client.send({k:'run'})}]:
   [ready?'取消准备':'准备',()=>client.send({k:'ready',value:!ready})]
 const acts=[first,['换队',()=>client.send({k:'side'})],['退出',back]]
 modal('room','房间 '+o.code,content,acts)
 const status=document.createElement('span')
 status.className='waitingStatus'
 status.textContent=waiting?'等待 '+waiting+' 人准备':host?'可以开始':'等待房主开始'
 const map=document.createElement('button'),id=mapId(o.map)
 map.id='roomMap';map.textContent=arenas[id].name+(host?' · 换图 ›':'')
 map.disabled=!host
 if(host)map.onclick=()=>pickMap('roomMap',id,map=>{
  setMap(map);client.send({k:'map',map})
 })
 const level=document.createElement('button')
 level.id='roomLevel';level.disabled=!host
 level.textContent=o.elite?'人机 · 超强':'人机 · 标准'
 level.title=host?'点击切换标准和超强人机':'由房主选择人机难度'
 level.setAttribute('aria-pressed',String(!!o.elite))
 if(host)level.onclick=()=>client.send({k:'elite',value:!o.elite})
 $('heading').append(map,level,status)
 $('buttons').firstChild.disabled=!!(host&&waiting)
 document.querySelector('.editLook').onclick=()=>locker.open(+(o.me>=TEAM),skin=>{
  client.profile.skin=skin;client.send({k:'skin',skin})
 })
 bindChoice(cfg,save,'gun',gun=>{client.profile.gun=gun;client.send({k:'gun',gun})})
 invite(o.code)
 }
 function message(o){
 if(o.k==='note')notice(o.msg)
 if(o.k==='error'){back();notice(o.msg)}
 if(o.k==='lobby')room(o)
 if(o.k==='begin')prepare(o)
 if(o.k==='live')live()
 }
 $('online').onclick=()=>entry()
 addEventListener('hashchange',()=>{
 if(local||!$('world').hidden||!$('overlay').hidden)return
 const id=location.hash.slice(1)
 if(id==='online'||/^\d{6}$/.test(id)){entry(id==='online'?'':id);history.replaceState(null,'',location.pathname)}
 })
 if(!local&&(location.hash==='#online'||incoming||codeFromLink)){
 entry(codeFromLink)
 history.replaceState(null,'',location.pathname)
 }
}
