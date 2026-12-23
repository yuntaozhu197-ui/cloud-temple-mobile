import {V,PI,clamp,min,max,abs,hypot,cos,sin} from './art.js'
import {key} from './bindings.js'
import {colors} from './scene.js'
import {zonesize,halfWidth,halfDepth,sideLanes} from './map.js'
import {guns,guarding} from './weapons.js'
import {DUEL_GOAL,TEAM,sides,duty,dutyNames} from './rules.js'
import {canSee,GOAL} from './match.js'
export const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
const percent=s=>(Math.round(clamp(s/GOAL)*1000+1e-7)/10).toFixed(1)+'%'
const white='#fafdff',gold=colors[2],red=colors[1],blue=colors[0],dark='#08151fce'
const cn=' "Microsoft YaHei",sans-serif',num=' Bahnschrift,Arial,sans-serif'
function shape(c,x,y,r,col,edge=false){
 c.beginPath();c.arc(x,y,r,0,2*PI)
 if(edge){c.lineWidth=1.5;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
}
function path(c,col,...nodes){
 c.beginPath();c.moveTo(nodes[0],nodes[1]);for(let i=2;i<nodes.length;i+=2)c.lineTo(nodes[i],nodes[i+1]);c.closePath();c.fillStyle=col;c.fill()
}
export class HUD{
 constructor(canvas){
 this.atlas=document.getElementById('crewAtlas')
 this.canvas=canvas;this.ctx=canvas.getContext('2d')
 this.profiles=guns.map((_,i)=>{
 let id=document.querySelector('#w'+i+' use')?.getAttribute('href')
 return id?Array.from(document.querySelectorAll(id+' path'),el=>({
  d:new Path2D(el.getAttribute('d')),fill:el.getAttribute('fill')||el.parentNode.getAttribute('fill'),
  stroke:el.hasAttribute('stroke'),width:Number(el.getAttribute('stroke-width'))||1
 })):[]
 })
 this.clear()
 }
 clear(){
 this.contacts=[];this.block=null
 this.revenge=null;this.medal=null;this.feed=[];this.damage=[];this.kill=null;this.hit=null;this.killer=null;this.map=null
 }
 resize(width=innerWidth,height=innerHeight,turn=0){
 this.dpr=min(1.65,devicePixelRatio)
 this.canvas.width=width*this.dpr;this.canvas.height=height*this.dpr
 this.scale=min(width/1160,height/740)
 if(width<height)this.scale=width/655
 this.w=width/this.scale;this.h=height/this.scale
 const inset=document.createElement('div')
 inset.style.cssText='position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'
 document.body.append(inset)
 const safe=getComputedStyle(inset)
 const edges=['Top','Right','Bottom','Left']
 this.safe=edges.map((_,i)=>(parseFloat(safe['padding'+edges[(i+turn+4)%4]])||0)/this.scale)
 inset.remove()
 }
 event(g,type,d){
 let t=g.time
 if(type==='block'&&(d.a===g.me||d.t===g.me))this.block={...d,time:t}
 if(type==='medal')this.medal={n:d,time:t}
 if(type==='kill'){
 if(d.revenge&&d.a===g.me)this.revenge={time:t,name:d.t.name}
 this.feed.unshift({...d,time:t,w:d.cause===1?'手榴弹':d.cause===2||d.a.weapon===5?'彗星':guns[d.a.weapon]?.name||'›'})
 if(d.a.id===g.me.id)this.kill={...d,time:t}
 if(d.t.id===g.me.id)this.killer=d.a
 }
 if(type==='hit'){
  this.hit={...d,time:t,lethal:d.lethal??(d.t?.hp<=0)}
  if(g.duel){
   const now=performance.now(),q=d.t,prev=this.contacts.at(-1)
   const group=prev&&now-prev.at<35?prev.group:now
   this.contacts.push({at:now,group,x:q.x,y:q.y+q.eye*.83,z:q.z,dmg:d.dmg,heavy:d.heavy,lethal:this.hit.lethal})
   if(this.contacts.length>12)this.contacts.shift()
  }
 }
 if(type==='hurt')this.damage.push({time:t,ang:Math.atan2(d.x-g.me.x,g.me.z-d.z)})
 if(type==='spawn'&&(!d||d.id===g.me.id)){this.contacts=[];this.damage=[];this.hit=this.kill=this.killer=null}
 }
 radarMap({walls,stairs,id,tunnels,lifts}){
 if(this.map)return this.map
 let map=this.map=document.createElement('canvas')
 map.width=(halfWidth+1)*20;map.height=(halfDepth+1)*20
 let cx=map.getContext('2d');cx.setTransform(10,0,0,10,map.width/2,map.height/2)
 cx.fillStyle='#233645';cx.fillRect(-halfWidth,-halfDepth,2*halfWidth,2*halfDepth)
 if(!id)for(const {sign,color} of sideLanes){
  cx.fillStyle='#'+color.toString(16)+'80'
  cx.fillRect(28*sign-.75,-30,1.5,60)
  for(let z of [-29,-11.1,0,11.1,29])cx.fillRect(sign*5,z-.48,sign*23,.96)
 }
 if(id)for(let o of walls)if(o.y>=3&&o.h-o.y<.85&&o.w*o.d>20){
  cx.fillStyle='#529eac';cx.fillRect(o.l,o.f,o.w,o.d)
 }
 for(let o of walls)if(o.y<1.6&&o.h>0){
 cx.fillStyle=o.h>1.62?'#8394a0':'#536575';cx.fillRect(o.l,o.f,o.w,o.d)
 }
 for(const s of stairs)if(!s.lo){cx.fillStyle=gold;cx.fillRect(s.x-s.width/2,s.start,s.width,s.end-s.start)}
 cx.fillStyle='#42ffe4'
 for(const {x,lo,hi} of tunnels){
  for(let z=lo+8;z<hi-8;z+=2.7)cx.fillRect(x-.57,z,1.14,1.45)
  for(const z of [lo,hi-8])cx.fillRect(x-1.65,z,3.3,8)
 }
 for(const {x,z} of lifts){
  cx.fillStyle='#ff9622';cx.fillRect(x-2,z-2,4,4)
  cx.fillStyle='#fff9bd';cx.fillRect(x-.87,z-.87,1.74,1.74)
 }
 return map
 }
 draw(field,tab,touch){
 let g=field.match,p=g.me,c=this.ctx,W=this.w,H=this.h,X=W*.5,Y=H*.5,s=this.scale*this.dpr,t=g.time
 c.setTransform(s,0,0,s,0,0);c.clearRect(0,0,W,H)
 const text=(str,x,y,size=16,col=white,align='center',font=cn,weight=700)=>{
 c.font=weight+' '+size+'px'+font;c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.shadowColor='#000a';c.shadowBlur=3;c.shadowOffsetY=1;c.fillText(str,x,y);c.shadowBlur=c.shadowOffsetY=0
 },box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)},line=(x,y,u,v,col,w=2)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 const project=(x,y,z)=>{let f=V(x,y,z).project(field.camera);return {x:X*(1+f.x),y:Y*(1-f.y),behind:f.z>1||f.z<0}}
 let vignette=c.createRadialGradient(X,Y,H*.18,X,Y,max(X*.98,Y*1.4));vignette.addColorStop(0,'#00000000');vignette.addColorStop(.58,'#05101b07');vignette.addColorStop(1,'#05101b87');box(0,0,W,H,vignette)
 if(field.arcade.fog>0){
  c.globalAlpha=field.arcade.fog*.985;box(0,0,W,H,'#98aaba');c.globalAlpha=1
 }
 const replay=field.playback,ally=colors[p.faction]
 this.damage=this.damage.filter(k=>t-k.time<.72)
 if(!p.dead&&(this.damage.length||p.hp<32)){
 let d=c.createRadialGradient(X,Y,H*.26,X,Y,H*.83)
 d.addColorStop(0,'#87000000');d.addColorStop(1,'#b0130bec')
 c.globalAlpha=this.damage.length?.71:.4+.13*cos(t*5);box(0,0,W,H,d);c.globalAlpha=1
 for(let k of this.damage){
 c.save();c.translate(X,Y);c.rotate(k.ang-p.yaw)
 c.globalAlpha=clamp(1-(t-k.time)/.72)
 path(c,'#ff3930',-46,-95,0,-119,46,-95,0,-105);c.restore()
 }}
 const z=g.point,D=hypot(z.x-p.x,z.z-p.z),active=D<=zonesize&&!p.dead&&p.y>=-.01&&p.y<4,cc=g.owner<0?gold:colors[g.owner^p.faction]
 const los=g.actors.map(a=>!replay&&a.id&&!a.dead&&(a.team===0||canSee(p,a,g.clouds)))
 let marker
 if(!g.duel&&!active&&!p.dead){
 let pos=project(z.x,4.9,z.z),ang=Math.atan2(z.x-p.x,p.z-z.z)-p.yaw
 let left=touch?W*.18:56,right=touch?W*.87:W-56
 let x=pos.behind?(sin(ang)>0?right:left):clamp(pos.x,left,right),y=clamp(pos.y,165,H-180)
 if(abs(x-X)<72&&abs(y-Y)<120)y=Y-125
 if(pos.behind||x!==pos.x){y=Y;let k=x<X?-1:1;path(c,cc,x+k*25,y-9,x+k*36,y,x+k*25,y+9)}
 c.save();c.translate(x,y);c.rotate(PI/4)
 box(-14,-14,28,28,cc);box(-11.8,-11.8,23.6,23.6,dark);c.restore()
 path(c,cc,x-5,y-8,x+6,y-5,x-5,y);line(x-5,y-8,x-5,y+8,cc,2)
 text(Math.ceil(D)+' m',x,y+34,touch?18:15,white,'center',num)
 marker={x,y}
 }
 let labels=[]
 for(let a of g.actors){
 if(!los[a.id])continue
 let q=project(a.x,(a.y||0)+(a.eye||1.59)+.63,a.z)
 if(q.behind||q.x<0||q.x>W||q.y<85||q.y>H)continue
 let x=q.x,y=q.y,k=colors[a.faction]
 if(!a.team){
 if(!field.meshes[a.id].group.visible||field.meshes[a.id].uniform.opacity<.55||hypot(x-X,y-Y)<58||marker&&abs(x-marker.x)<72&&abs(y-marker.y)<74)continue
 path(c,ally,x-6,y-6,x,y-2,x+6,y-6,x+6,y-2,x,y+3,x-6,y-2)
 if(hypot(x-X,y-Y)>96&&g.aim<.55&&x>65&&x<W-65&&!labels.some(q=>abs(q.x-x)<130&&abs(q.y-y)<25)){
 text(a.name,x,y-18,touch?17:14,p.faction?'#ffd0c4':'#a1e7ff')
 labels.push(q)
 }
 }else{
 path(c,'#400600',x-6,y-6,x+6,y-6,x,y+3);path(c,k,x-5,y-6,x+5,y-6,x,y+1)
 if(a.hp<99){box(x-17,y-14,34,4,'#180b0be8');box(x-17,y-14,.34*a.hp,4,k)}
 }
 }
 // Mirror the two progress bars around the match clock. A neutral or contested
 // point has no owner, so neither bar flashes or advances in either state.
 const portrait=W<H,compressed=W<850
 const [topInset,rightInset,bottomInset,leftInset]=this.safe
 const top=max(topInset+4,touch?11:17)+(touch&&portrait?51/this.scale:0)
 const rosterX=max(leftInset+7,touch?16:22)
 const rosterY=portrait?top+99:top+2
 const radarSize=touch?(portrait?W*.16:H*.18):min(152,W*.135)
 const radarRight=rightInset+(touch?10:22)
 const scoreScale=portrait?.94:min(1.06,(X-max(rosterX+207,radarRight+radarSize+(touch?51/this.scale:10)))/266)
 c.save();c.translate(X,top);c.scale(scoreScale,scoreScale)
 path(c,'#0b1722e0',-231,0,231,0,211,51,-211,51)
 for(let i of [0,1]){
 let side=i?1:-1,idx=i^p.faction,frac=clamp(g.score[idx]/(g.duel?DUEL_GOAL:GOAL))
 c.save()
 if(i)c.scale(-1,1)
 let grad=c.createLinearGradient(-230,0,-46,0)
 grad.addColorStop(0,i?'#8c323447':'#1288c744');grad.addColorStop(1,i?'#ba3741ed':'#156ba6ef')
 path(c,grad,-231,0,-52,0,-42,51,-211,51)
 path(c,'#dbefff9e',-53,0,-51,0,-41,51,-43,51)
 for(let j=0;j<2;j++){
 let x=-249-j*16
 path(c,i?'#c4414aa8':'#187cc2cc',x,0,x+12,0,x+32,51,x+20,51)
 }
 box(-207,38,157,9,'#02080fba')
 if(frac>0)box(-50-157*frac,38,157*frac,9,colors[i])
 for(let j=1;j<4;j++)box(-50-j*157/4,38,1.4,9,'#e0f0ff80')
 c.restore()
 let mid=side*130
 text(sides[i],mid-51,20,touch?19:17)
 if(i===p.faction)path(c,gold,mid-84,15,mid-77,20,mid-84,25)
 text(g.duel?g.score[idx]+' / '+DUEL_GOAL:percent(g.score[idx]),mid+22,21,27,white,'center',num)
 }
 text(fmt(Math.ceil(g.left)),0,27,28,g.left<=20?'#ff8765':white,'center',num)
 const info=g.duel?'月蚀擂台 · 刀战':g.contested?'争夺中 · 暂停计时':g.owner<0?'无人占领':sides[g.owner^p.faction]+'占领'
 const infoColor=g.contested?gold:g.owner<0?'#e9f1f5':(g.owner^p.faction)?'#ff8d83':'#71deff'
 path(c,'#06131edb',-126,51,126,51,112,82,-112,82)
 if(!g.duel)text(g.inZone[p.faction],-91,68,21,blue,'center',num)
 text(info,0,67,touch?18:16,infoColor)
 if(!g.duel)text(g.inZone[1-p.faction],91,68,21,'#ff7767','center',num)
 c.restore()
 if(replay){
  const a=replay.progress
  box(0,H-111,W,111,'#030b16af')
  const center=H-71
  shape(c,X-160,center,6,'#ff605e')
  text('淘汰回放  /  '+replay.name+' 的视角',X+9,center,21)
  box(X-173,center+20,346,4,'#cdeaff50')
  box(X-173,center+20,346*a,4,gold)
  text(Math.ceil(p.dead)+' 秒后复活',X,H-21,17,gold)
  text(sides[replay.me.faction]+'  ·  '+guns[replay.me.weapon].label,X,top+111,17,colors[replay.me.faction])
  const ink=a>.95?red:white
  for(let i=0;i<4;i++){
   const u=cos(i*PI/2),v=sin(i*PI/2);line(X+u*6,Y+v*6,X+u*14,Y+v*14,ink,2)
  }
  shape(c,X,Y,1.7,ink)
  if(a>.96){text('淘汰  '+p.name,X,Y+73,18,gold)}
  return
 }
 for(let i=0;i<TEAM;i++){
 let a=g.actors[i];if(!a)continue
 let x=rosterX,y=rosterY+i*32,ink=i?ally:gold
 box(x,y,193,31,'#09151ea1')
 box(x,y,27,27,ink)
 if(this.atlas?.naturalWidth){
  const cell=this.atlas.naturalWidth/3
  c.drawImage(this.atlas,(a.skin%3)*cell,Math.floor(a.skin/3)*cell,cell,cell,x+1,y+1,25,25)
 }else text(i+1,x+12.5,y+14,18,'#041822','center',num)
 const job=!g.duel&&g.level===3&&i&&!a.dead?dutyNames[g.online?a.duty:duty(a,t)]:''
 const size=job?min(touch?17:16,114/a.name.length):touch?18:16
 text(a.name,x+33,y+13,size,a.dead?'#bdc4cc':white,'left')
 if(job)text(job,x+186,y+13,14,job==='投烟'?gold:'#84ecdd','right')
 box(x,y+27,193,4,'#0d2029e6')
 box(x,y+27,193*clamp(a.hp/100),4,a.hp<32?red:i?'#e4f6ff':gold)
 if(a.dead)text(Math.ceil(a.dead),x+184,y+14,16,gold,'right',num)
 }
 // Static wall map cached between frames; only the clipped transform rotates.
 const radarY=portrait?rosterY:top+1
 c.save();c.translate(W-radarRight-radarSize/2,radarY+radarSize/2);c.scale(radarSize/162,radarSize/162)
 shape(c,0,0,80,'#07131cdc');shape(c,0,0,81,'#c7d6e794',true)
 c.save();c.beginPath();c.arc(0,0,79,0,2*PI);c.clip()
 let m=g.duel?3.55:1.59
 c.rotate(-p.yaw);c.translate(-p.x*m,-p.z*m)
 c.drawImage(this.radarMap(g.arena),-(halfWidth+1)*m,-(halfDepth+1)*m,2*(halfWidth+1)*m,2*(halfDepth+1)*m)
 if(!g.duel){shape(c,z.x*m,z.z*m,zonesize*m,cc+'44');shape(c,z.x*m,z.z*m,zonesize*m,cc,true)}
 for(let a of g.actors){
 if(!a.id||a.dead||a.team&&!los[a.id])continue
 shape(c,a.x*m,a.z*m,5.4,'#08121c');shape(c,a.x*m,a.z*m,4.45,colors[a.faction])
 }
 c.restore()
 path(c,'#fff2',0,0,-39,-52,39,-52)
 path(c,white,0,-10,7,8,0,5,-7,8)
 c.restore()
 if(g.online){
 let ping=Number.isFinite(g.ping)?Math.round(g.ping)+' ms':'— ms'
 text(ping,W-radarRight-radarSize/2,radarY+radarSize+15,touch?18:14,g.ping>150?gold:'#9dffd8','center',num)
 }
 if(!p.dead&&g.aim<.6){
 let hint=p.skid?'滑铲':p.prone?'趴下':p.y>=8.6?'屋顶':p.y>=4.1?(['二楼','冰川高地','拱廊屋顶','环形天桥','临水亭阁'][g.arena.id]):t<5?sides[p.faction]+' · '+g.arena.theme.name+(g.level===3?' · 超强':''):''
 if(!p.skid&&!p.prone&&abs(p.x)>25.8&&p.y<3)hint=g.arena.theme.lanes[p.x>0?1:0]
 if(!p.skid&&!p.prone&&g.arena.stairs.some(s=>Math.abs(p.x-s.x)<3&&Math.abs(p.z-s.start)<3.5&&Math.abs(p.y-s.lo)<1.25))hint=g.arena.id?'沿黄线登高':p.y>3?'沿黄梯登顶':'沿黄梯上楼'
 if(p.y<-.2)hint='地下坑道'
 else if(g.arena.ramps.some(r=>hypot(p.x-r.x,p.z-r.start)<3)&&p.y<1)hint='沿青色灯带下坡'
 for(const lift of g.platforms)if(hypot(p.x-lift.x,p.z-lift.z)<2.7){
  if(abs(p.y-lift.h)<.1)hint=lift.h===lift.top?'已到站 · 沿箭头离开':'自动升降梯'
  else if(p.y<.15)hint='等待升降梯'
 }
 if(g.duel)hint=t<6?(touch?'轻击连斩 · 点重击蓄力':key('Mouse0')+' 轻击 · '+key('Mouse2')+' 重击'):''
 if(t<6&&guns[p.weapon].shield)hint=touch?'点按举盾 · 盾击时短暂露出破绽':key('Mouse2')+' 举盾 · '+key('Mouse0')+' 盾击'
 if(t<6&&guns[p.weapon].laser)hint='按住开火持续照射'
 if(hint){
  let w=hint.length*19+35
  path(c,'#081520bc',X-w/2,H-132,X+w/2,H-132,X+w/2-9,H-103,X-w/2+9,H-103)
  text(hint,X,H-117,17,gold)
 }
 }
 if(!compressed&&!touch)text((g.online?'ESC  菜单':'ESC  暂停')+'    /    '+key('Tab')+'  战绩',rosterX,rosterY+177,14,'#e7ecf1','left')
 this.feed=this.feed.filter(k=>t-k.time<(touch?2.8:3.8)).slice(0,touch?2:3)
 if(!portrait)for(let i=0;i<this.feed.length;i++){
 let k=this.feed[i],x=rosterX,y=rosterY+(touch?178:207)+i*28
 let a=k.a.name,b=k.t.name,size=touch?16:14
 let w1=a.length*size,w2=b.length*size
 box(x,y-12,81+w1+w2,24,'#06101999')
 text(a,x+6,y,size,colors[k.a.faction],'left')
 text(k.w,x+40+w1,y+1,15,k.head?gold:'#d8dfe2','center',num)
 text(b,x+75+w1,y,size,colors[k.t.faction],'left')
 }
 if(p.dead){
 box(0,0,W,H,'#06101c51')
 text(this.killer?'被 '+this.killer.name+' 淘汰':'已被淘汰',X,Y-29,25)
 text(Math.ceil(p.dead)+' 秒后重新部署',X,Y+18,20,gold)
 }else{
 const w=guns[p.weapon],low=w.cap===1?!p.mag:p.mag<=max(1,Math.ceil(w.cap*.19))
 // aiming and hit confirmation
 if(w.shield){
  shape(c,X,Y,3,white)
  const active=guarding(p)
  for(const s of [-1,1]){
   line(X+s*13,Y-14,X+s*23,Y-6,dark,6);line(X+s*23,Y-6,X+s*23,Y+9,dark,6)
   line(X+s*13,Y-14,X+s*23,Y-6,active?'#69ffff':white,3);line(X+s*23,Y-6,X+s*23,Y+9,active?'#69ffff':white,3)
  }
  if(!p.reload)text(active?'正面防护':p.kick>.1?'盾击':'未举盾',X,Y+39,16,active?'#71ffff':gold)
 }else if(w.melee){
  const tint='#'+w.color.toString(16).padStart(6,'0')
  shape(c,X,Y,3.8,dark);shape(c,X,Y,2.4,white)
  if(p.kick){
   c.save();c.translate(X,Y)
   const u=1-p.kick,contact=p.heavy?.4:.26
   c.beginPath();c.arc(0,0,17,-PI/2,(u*2-.5)*PI);c.strokeStyle=p.heavy?gold:tint;c.lineWidth=2.6;c.stroke()
   const k=(u-contact)/.19
   if(Math.abs(k)<1){
    c.globalAlpha=.65*(1-k*k);c.rotate(p.weapon===10?1.45:.24)
    const w0=p.weapon===10?64:W*.24
    c.translate(-k*W*.15,k*65)
    c.beginPath();c.moveTo(-w0,55);c.quadraticCurveTo(0,-20,w0,-5);c.quadraticCurveTo(0,p.heavy?20:1,-w0,55)
    c.fillStyle=tint;c.fill()
   }
   c.restore()
  }
 }else if(w.scatter&&!p.reload){
  c.save();c.translate(X,Y)
  const radius=29+11*(g.kick||0)-5*g.aim
  c.beginPath();c.ellipse(0,0,radius,radius*.72,0,0,PI*2)
  c.setLineDash([6,4]);c.strokeStyle='#19202dbd';c.lineWidth=3.2;c.stroke()
  c.strokeStyle='#fff9da';c.lineWidth=1.6;c.stroke()
  c.fillStyle='#fff';c.beginPath();c.arc(0,0,2,0,PI*2);c.fill();c.restore()
 }else if(g.aim<.88&&!p.reload){
 c.save();c.translate(X,Y);let r=6+((p.move||0)*3+(g.kick||0)*9+min(9,w.spread*170))*(1-g.aim)
 for(let j=0;j<4;j++){
 c.rotate(PI/2);line(r,0,r+8,0,'#111a20cd',4.2);line(r,0,r+8,0,white,2)
 }c.restore();shape(c,X,Y,1.85,white)
 }else if(g.aim>=.88){shape(c,X,Y,5,'#fd310540');shape(c,X,Y,2.45,'#ff311b');shape(c,X,Y,1.1,'#ffe9c2')}
 if(w.scope&&g.aim>.87){
  box(X-28,Y-110,56,26,'#081622bb')
  text(w.scope+'×',X,Y-96,20,'#fff4c3','center',num)
 }
 if(g.duel&&this.contacts.length){
  const now=performance.now(),tint='#'+w.color.toString(16).padStart(6,'0')
  this.contacts=this.contacts.filter(h=>now-h.at<720)
  const last=this.contacts.at(-1),labels=[]
  let count=0,lethal=0
  for(const h of this.contacts){
   if(h.group===last.group){count++;if(h.lethal)lethal++}
   const age=now-h.at,q=project(h.x,h.y,h.z)
   const x=q.behind?X:clamp(q.x,62,W-62),y=q.behind?Y:clamp(q.y,123,H-110)
   const tone=h.lethal?'#ff653c':h.heavy?'#ffd456':tint
   if(age<240&&!q.behind){
    const f=age/240,r=(h.heavy?104:76)*(1-(1-f)**3)
    c.save();c.translate(x,y);c.globalAlpha=1-f*f
    c.rotate(w===guns[10]?1.36:-.52)
    c.scale(h.heavy?1.22:1,1)
    for(let i=0;i<12;i++){
     c.rotate(PI/6)
     const len=(i%3===0?1.14:i%2?.53:.76),u=r*len
     const start=u*f*.93
     path(c,i%3?tone:white,start,-(1-f)*4,u+15*(1-f),0,start,(1-f)*4)
    }
    if(f<.64){
     const l=(1-f)*92
     path(c,white,-l,0,0,-5,l,0,0,5)
    }
    c.restore()
   }
   // Keep individual numbers readable when one swing catches several targets.
   const u=clamp(x+(x>X?-1:1)*47,70,W-70)
   let v=clamp(y-38-78*Math.sqrt(age/720),129,H-126)
   if(Math.abs(u-X)<90&&Math.abs(v-Y)<65)v=Y-80
   for(const a of labels)if(abs(u-a.u)<74&&abs(v-a.v)<32)v=a.v+34
   labels.push({u,v})
   c.save();c.globalAlpha=clamp((720-age)/270)
   c.font='italic 900 '+((h.heavy?38:32)+12*clamp(1-age/138))+'px'+num
   c.textAlign='center';c.textBaseline='middle';c.lineWidth=6;c.lineJoin='round'
   c.strokeStyle='#101327';c.strokeText(h.dmg,u,v)
   c.fillStyle=h.lethal?'#ff8651':h.heavy?gold:white;c.fillText(h.dmg,u,v);c.restore()
  }
  if(last&&now-last.at<480){
   const age=now-last.at,ink=lethal?'#ff623a':last.heavy?gold:tint
   const radius=8+14*clamp(1-age/108)**2
   c.save();c.globalAlpha=clamp((480-age)/152)
   c.translate(X,Y);c.rotate(PI/4)
   for(let i=0;i<4;i++){
    c.rotate(PI/2)
    line(radius,0,radius+16,0,'#081426',7)
    line(radius,0,radius+16,0,ink,4)
    line(radius,0,radius+7,0,white,2)
   }
   c.rotate(-PI/4)
   const label=lethal&&lethal<count?'命中 '+count+' · 击杀 '+lethal:
    (last.heavy?'重击':'')+(lethal?'击杀':'命中')+(count>1?' × '+count:'')
   const wide=label.length*10+14
   path(c,'#080f20ed',-wide,35,wide,35,wide-6,64,-wide-6,64)
   line(-wide,35,wide,35,ink,2)
   text(label,0,50,19,ink)
   c.restore()
  }
 }
 if(!g.duel&&this.hit&&t-this.hit.time<.26){
 let k=this.hit;c.save();c.translate(X,Y);c.rotate(PI/4)
 for(let i=0;i<4;i++){c.rotate(PI/2);line(7,0,16,0,k.lethal?red:k.head?gold:white,2.5)}c.restore()
 text(k.dmg,X+32,Y-21-35*(t-k.time),17,k.head?gold:white,'left',num)
 }
 if(this.revenge&&t-this.revenge.time<2.05){
  const age=t-this.revenge.time
  c.save();c.translate(X,Y+147);c.globalAlpha=clamp((2.05-age)*3)
  const scale=1+.43*Math.exp(-age*7)*cos(age*18)
  c.scale(scale,scale)
  for(const sign of [-1,1]){
   c.save();c.scale(sign,1)
   for(let i=0;i<3;i++)path(c,i===1?'#ff8355':gold,54+i*22,0,78+i*22,-16,66+i*22,0,78+i*22,16)
   c.restore()
  }
  path(c,'#a92927',-63,-19,72,-19,62,19,-72,19)
  text('复 仇',0,0,26,'#fff2cf');c.restore()
 }
 if(this.kill&&t-this.kill.time<1.55){
 let k=this.kill;box(X-151,Y+88,302,30,dark)
 text((k.head?'精准淘汰  ':'淘汰  ')+k.t.name+(p.streak>1?'    '+p.streak+' 连击':''),X,Y+103,16,gold)
 }else if(p.pass>0)text('出生保护',X,Y+98,touch?18:14,blue)
 if(this.block&&t-this.block.time<.45){
  const b=this.block
  text(b.broken?'护盾破碎':(b.t===p?'格挡 ':'击中护盾 ')+b.dmg,X,Y-48,20,b.broken?gold:'#63faff')
 }
 if(p.reload){text(w.shield?'护盾修复中':w.laser?'充能中':'换弹中',X,Y+53,touch?18:15);box(X-48,Y+69,96,4,dark);box(X-48,Y+69,96*clamp(1-p.reload/w.reload),4,gold)}
 else if(w.shield&&low)text(touch?'护盾耐久低':'修复  '+key('KeyR'),X,Y+65,16,gold)
 else if(!g.duel&&low)text(touch?'弹量不足':'换弹  '+key('KeyR'),X,Y+59,touch?18:15,gold)
 const y=H-max(bottomInset+8,touch?18:24)
 c.save();c.translate(X,y)
 // Single locked loadout above the health bar. Use the same silhouette as the menu.
 box(-148,-72,296,46,'#08151fcb');box(-148,-72,296,2,gold)
 let profile=this.profiles[p.weapon]
 if(profile?.length){
 c.save();c.translate(-138,-63);c.scale(.443,.443)
 for(const a of profile){
 if(a.fill!=='none'){c.fillStyle=a.fill==='currentColor'?white:'#152634';c.fill(a.d)}
 if(a.stroke){c.strokeStyle=white;c.lineWidth=a.width;c.stroke(a.d)}
 }
 c.restore()
 }else text(w.name,-85,-47,21,white,'center',num)
 text(w.label,-22,-48,touch?18:16,white,'left')
 if(g.duel)text(p.heavy&&p.kick?'重击':p.kick?'轻击':'就绪',129,-47,16,gold,'right')
 else if(w.shield)text(p.mag,98,-46,26,low?gold:'#6ffaff','right',num)
 else text(p.mag,98,-46,32,low?gold:white,'right',num)
 if(!g.duel)text('/ '+w.cap,104,-45,18,'#d2dce3','left',num)
 box(-156,-22,312,23,'#06111ad4')
 box(-150,-13,12,4,white);box(-146,-17,4,12,white)
 text(Math.ceil(p.hp),-131,-9,18,white,'left',num)
 box(-94,-16,241,11,'#b3d3e94a')
 box(-94,-16,241*clamp(p.hp/100),11,p.hp<=32?red:'#e6f5ff')
 for(let j=1;j<4;j++)box(-94+j*241/4,-16,1.3,11,'#07142199')
 c.restore()
 if(!g.duel&&!touch)for(const [j,n,label,binding] of [[0,p.frag,'手榴弹',key('KeyG')],[1,p.smoke,'烟雾弹',key('KeyH')]]){
  const x=X-354+j*97
  c.globalAlpha=n?1:.54;box(x,y-66,91,56,dark);box(x,y-66,91,2,j?'#99dffc':gold)
  text(label,x+45,y-48,15);text(binding+' × '+n,x+45,y-25,binding.length>4?13:16,n?gold:white)
  c.globalAlpha=1
 }
 if(!touch&&!compressed&&t<9){
 c.globalAlpha=clamp(9-t)
 box(24,H-163,380,60,dark)
 const tips=[key('KeyW')+' 前进    '+key('KeyA')+' / '+key('KeyD')+' 横移    '+key('KeyS')+' 后退    '+key('ControlLeft')+' 下蹲',key('ShiftLeft')+' 冲刺 + '+key('ControlLeft')+' 滑铲    '+key('KeyZ')+' 趴下    '+key('Mouse2')+' 开关镜    '+key('KeyR')+' 换弹']
 if(w.shield)tips[1]=key('Mouse0')+' 盾击    '+key('Mouse2')+' 举盾 / 收盾    '+key('KeyR')+' 修复'
 if(g.duel)tips[1]=key('ShiftLeft')+' 冲刺 + '+key('ControlLeft')+' 滑铲    '+key('Mouse0')+' 连斩    '+key('Mouse2')+' 重击'
 for(let i=0;i<2;i++){
  c.font='700 15px'+cn
  text(tips[i],214,H-145+26*i,min(15,5400/c.measureText(tips[i]).width))
 }
 c.globalAlpha=1
 }}
 if(this.medal&&t-this.medal.time<2.82){
 const {n,time}=this.medal,a=t-time,fade=clamp((2.82-a)*3.8)
 const name=n===3?'势不可挡':n===5?'横扫全场':'烬港传奇'
 const hot=n===3?'#53e5ff':n===5?'#ffba3d':'#ff684b'
 c.save();c.globalAlpha=fade;c.translate(X,top+166)
 const scale=(1+.41*Math.exp(-a*8)*cos(a*19))*(touch?1.07:1)
 c.scale(scale,scale)
 for(let dir of [-1,1]){
  c.save();c.scale(dir,1)
  for(let k=0;k<3;k++){
   const u=36+k*4,v=15*k-19,w=134-k*23
   path(c,'#09131fe6',u,v,w+12,v-23,w-10,v-1,u,v+14)
   path(c,hot,u,v+2,w,v-17,w-14,v-5,u,v+9)
  }
  c.restore()
 }
 for(let i=0;i<14&&a<.8;i++){
  const angle=i*2.4,r=48+a*(i%3*39+88)
  line(r*cos(angle),r*sin(angle)*.62,(r+10)*cos(angle),(r+10)*sin(angle)*.62,'#fffad488',2)
 }
 for(let [r,col] of [[52,'#101d31'],[48,hot],[42,'#122434'],[37,'#213447']]){
  const pts=[]
  for(let i=0;i<6;i++)pts.push(r*sin(i*PI/3),-r*cos(i*PI/3))
  path(c,col,...pts)
 }
 text(n,-1,-5,39,white,'center',num,900)
 path(c,'#101928f5',-106,18,106,18,91,51,-91,51)
 box(-78,49,156,2,hot)
 text(n+' 连杀  ·  '+name,0,34,20,hot)
 c.restore()
 }
 if(tab){
 c.save();c.translate(X,Y);if(compressed)c.scale(.87,.87)
 box(-303,-208,606,416,'#06121bee')
 for(let i=0;i<2;i++){
 let y=-177+205*i
 box(-285,y-16,570,34,i?'#a22c3277':'#146d9788')
 text(sides[i]+(i===p.faction?' · 我方  ':'  ')+(g.duel?g.score[i^p.faction]+' / '+DUEL_GOAL:percent(g.score[i^p.faction])),-263,y,17,colors[i],'left')
 ;['淘汰','阵亡',g.duel?'连击':'驻点时间'].forEach((str,j)=>text(str,-41+j*133,y,15))
 for(let [j,a] of g.actors.filter(q=>q.faction===i).entries()){
 let y1=y+39+j*37
 text(a.name,-263,y1,16,a.id?white:gold,'left')
 ;[a.kills,a.deaths,g.duel?a.streak:fmt(a.occupy)].forEach((d,k)=>text(d,-41+k*133,y1,17,white,'center',num))
 }}
 c.restore()
 }
 }
}
