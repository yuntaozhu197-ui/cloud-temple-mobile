import {TEAM,sides} from './rules.js'
import qr from 'qrcode-generator'
import {tile} from './wardrobe.js'
import {crew,skinId} from './crew.js'
import {Net} from './net.js'
import {names,guns} from './weapons.js'
const $=id=>document.getElementById(id)
let localLinks=[],chosen=0
const options=(items,i)=>items.map((s,j)=>'<option value="'+j+'" '+(i===j?'selected':'')+'>'+s+'</option>').join('')
export const nickname=cfg=>'<label>昵称<select id="nickname">'+options(names,cfg.nick)+'</select></label>'
export function wireLobby({cfg,locker,save,modal,notice,connect,back,prepare,live,activate}){
 const local=location.protocol==='file:'
 const codeFromLink=location.hash.slice(1).match(/^\d{6}$/)?.[0]||''
 const incoming=location.hash.match(/^#online-(\d)$/)
 if(incoming){cfg.skin=skinId(+incoming[1]);save()}
 const appearance=(skin=cfg.skin)=>'<div class="loadout"><span>角色</span><button class="editLook" aria-label="更换角色">'+tile(skin)+'<b>'+crew[skinId(skin)].name+'</b>更换<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></button></div>'
 const titles=guns.map(w=>w.label+' · '+w.name)
 const weapon=()=>'<label>本局武器<select id="weapon">'+options(titles,cfg.gun)+'</select></label>'
 let client
 if(!local&&['localhost','127.0.0.1'].includes(location.hostname)){
 fetch('/lan').then(a=>a.json()).then(a=>{if(Array.isArray(a))localLinks=a}).catch(()=>{})
 }
 function entry(prefill){
 if(local){
 location.assign('https://ashport-3v3.onrender.com/#online-'+cfg.skin)
 return
 }
 const preset=typeof prefill==='string'?prefill:''
 modal('network','联机组队',nickname(cfg)+appearance()+weapon()+'<label>房间号<input id="code" inputmode="numeric" maxlength="6" placeholder="输入 6 位数字" autocomplete="off" value="'+preset+'"></label><p class="tip">手机和电脑均可建房。开局时空位由电脑补齐。</p>',preset?[['加入房间',()=>join(true)],['创建房间',()=>join(false)]]:[['创建房间',()=>join(false)],['加入房间',()=>join(true)]])
 document.querySelector('.editLook').onclick=()=>locker.open()
 $('nickname').onchange=()=>{cfg.nick=+$('nickname').value;save()}
 $('weapon').onchange=()=>{cfg.gun=+$('weapon').value;save()}
 $('code').onkeydown=e=>{if(e.key==='Enter')join(true)}
 }
 function join(useCode){
 let code=useCode?$('code').value.trim():''
 if(useCode&&!/^\d{6}$/.test(code)){notice('请填写 6 位房间号');return}
 activate()
 modal('waiting','正在连接','<p>正在连接对战服务器，首次唤醒可能需要一点时间…</p>',[['取消',back]])
 client=new Net({code,gun:cfg.gun,nick:cfg.nick,skin:cfg.skin},message)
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
 let qrImg=qr(0,'M');qrImg.addData(url);qrImg.make()
 $('qr').innerHTML=qrImg.createSvgTag(4,14)
 $('copy').onclick=()=>copy(url)
 if($('alt'))$('alt').onclick=()=>{chosen=(chosen+1)%localLinks.length;invite(code)}
 }
 function room(o){
 let host=o.me===o.host
 let panels=[0,1].map(team=>'<div class="squad"><b>'+sides[team]+'</b>'+o.slots.slice(TEAM*team,TEAM*team+TEAM).map((s,n)=>'<div class="mate '+(!s?'empty':o.me===n+TEAM*team?'you':'')+'">'+(s?tile(s.skin)+'<span>'+names[s.nick]+(o.me===n+TEAM*team?' · 你':'')+'</span>':'等待加入')+'</div>').join('')+'</div>').join('')
 let content='<div class="teams">'+panels+'</div>'+weapon()+appearance(o.slots[o.me].skin)+'<div class="share"><div id="qr"></div><div>'+(location.protocol==='https:'?'扫码或分享链接，跨网加入':'同一网络扫码或分享链接')+'<input readonly id="invite" aria-label="邀请链接"><button id="copy">复制链接</button>'+(localLinks.length>1?'<button id="alt">切换网卡</button>':'')+'</div></div><div class="roomTip">'+(host?'开局后角色和武器锁定，空位由电脑补齐。':'等待房主开局，空位由电脑补齐。')+'</div>'
 const acts=[['换队',()=>client.send({k:'side'})],['退出',back]]
 if(host)acts.unshift(['开始对战',()=>{activate();client.send({k:'run'})}])
 modal('room','房间 '+o.code,content,acts)
 document.querySelector('.editLook').onclick=()=>locker.open(+(o.me>=TEAM),skin=>{
  client.profile.skin=skin;client.send({k:'skin',skin})
 })
 $('weapon').onchange=()=>{cfg.gun=+$('weapon').value;save();client.send({k:'gun',gun:cfg.gun})}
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
