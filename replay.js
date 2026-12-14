import {clamp,sin,cos} from './art.js'
const snapshot=a=>({
 id:a.id,slot:a.slot,team:a.team,skin:a.skin,faction:a.faction,weapon:a.weapon,
 x:a.x,y:a.y,z:a.z,eye:a.eye,yaw:a.yaw,pitch:a.pitch,vy:a.vy,dead:a.dead,
 skid:a.skid,prone:a.prone,climbing:!!(a.hang||a.climbing),deaths:a.deaths,
 step:a.step,gait:a.gait||a.move,sprint:a.sprint,aim:a.aim,kick:a.kick,mag:a.mag,reload:a.reload
})
function blend(a,b,t){
 if(!b||a.dead&&!b.dead)return {...a}
 const out={...a}
 for(const key of ['x','y','z','pitch','eye','aim','kick','step','gait','vy'])out[key]+=(b[key]-a[key])*t
 const d=b.yaw-a.yaw
 out.yaw+=Math.atan2(sin(d),cos(d))*t
 return out
}
// A client-local ring buffer only shows what preceded the elimination.
// Playback never rewinds the live match or changes its input ownership.
export class Replay{
 constructor(){this.reset()}
 reset(){
  this.frames=[];this.capture=null;this.fired=new Map()
 }
 shot(id,t){this.fired.set(id,t)}
 record(g,force=false){
  const t=g.time,f=this.frames
  if(this.capture||!force&&t-(f.at(-1)?.t??-1)<.032)return
  const rows=g.actors.map(a=>{
   const r=snapshot(a),ago=t-(this.fired.get(a.id)??-1)
   if(ago<.14)r.kick=Math.max(r.kick||0,.96*(1-ago/.14))
   return r
  })
  f.push({t,rows,items:g.items.map(q=>({...q})),clouds:g.clouds.map(q=>({...q}))})
  while(f.length>2&&f[1].t<t-2.4)f.shift()
 }
 begin(g,id){
  this.record(g,true)
  const end=g.time,start=Math.max(end-2.13,this.frames[0].t)
  this.capture={start,end,id}
 }
 view(g){
  if(!g.me.dead){this.record(g);return null}
  if(!this.capture){
   if(g.me.nemesis<0)return null
   this.begin(g,g.me.nemesis)
  }
  const {id,start,end}=this.capture
  const progress=clamp((3-g.me.dead)/2.57),time=start+(end-start)*progress
  let at=this.frames.length-1
  while(at>0&&this.frames[at].t>time)at--
  const a=this.frames[at],b=this.frames[at+1]||a
  const k=clamp((time-a.t)/Math.max(.0001,b.t-a.t))
  const actors=a.rows.map((v,i)=>blend(v,b.rows[i],k))
  if(!actors[id])return null
  if(progress>=1){actors[g.me.id].dead=g.me.dead+2.57;actors[id].kick*=clamp(g.me.dead/.43)}
  return {actors,me:actors[id],name:g.actors[id].name,progress,time,items:a.items,clouds:a.clouds}
 }
}
