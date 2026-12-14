import {sin,cos,hypot,min,max,clamp} from './art.js'
import {trace} from './map.js'

// Collectibles are per life. The host owns the world objects and their effects.
export function release(g,a,kind,vector=null,local=false){
 const comet=kind==='comet'
 if(!comet){
  if(!a[kind]||a.throwCD>0||a.dead||a.hang)return
  a[kind]=0;a.throwCD=.44;a.pass=0
  g.event('toss',{a,kind})
 }
 if(local)return
 const speed=comet?29:14
 const v=vector||{x:sin(a.yaw)*cos(a.pitch),y:sin(a.pitch)+.38,z:-cos(a.yaw)*cos(a.pitch)}
 g.items.push({id:++g.nextItem,kind,owner:a.id,x:a.x,y:a.y+a.eye,z:a.z,vx:v.x*speed,vy:v.y*speed,vz:v.z*speed,life:comet?2.6:1.3})
}
export function cloudRadius(q){return 3.75*clamp((8-q.life)*2.1)*clamp(q.life)}
export function obscured(a,b,clouds){
 if(!clouds.length)return false
 const x=b.x-a.x,y=b.y+b.eye-a.y-a.eye,z=b.z-a.z,dd=x*x+y*y+z*z
 if(dd<1)return false
 for(const q of clouds){
  const u=q.x-a.x,v=q.y-a.y-a.eye,w=q.z-a.z,k=clamp((x*u+y*v+z*w)/dd)
  if((x*k-u)**2+(y*k-v)**2+(z*k-w)**2<cloudRadius(q)**2)return true
 }
 return false
}
function pop(g,q){
 const a=g.actors[q.owner],comet=q.kind==='comet'
 g.event('puff',{...q,a})
 if(q.kind==='smoke'){
  g.clouds.push({x:q.x,y:q.y+1,z:q.z,life:8,id:q.id})
  return
 }
 for(const t of g.actors){
  if(t.dead||t.pass>0||t.team===a.team)continue
  const dx=t.x-q.x,dy=t.y+t.eye*.61-q.y,dz=t.z-q.z,d=max(.001,hypot(dx,dy,dz))
  const size=comet?4.35:4.7
  if(d>=size||trace(q.x,q.y,q.z,dx/d,dy/d,dz/d,d)<d-.07)continue
  g.damage(a,t,Math.round((comet?123:114)*min(1,(size-d)/(size-1.1))),false,comet?2:1)
 }
}
export function advanceItems(g,dt){
 for(let n=g.clouds.length-1;n>=0;n--)if((g.clouds[n].life-=dt)<=0)g.clouds.splice(n,1)
 for(let n=g.items.length-1;n>=0;n--){
  const q=g.items[n],comet=q.kind==='comet'
  q.life-=dt
  if(!q.rest){
   if(!comet)q.vy-=20*dt
   const speed=hypot(q.vx,q.vy,q.vz)||1,dx=q.vx/speed,dy=q.vy/speed,dz=q.vz/speed
   const range=speed*dt,d=trace(q.x,q.y,q.z,dx,dy,dz,range+.08),wall=d<range+.079
   let step=wall?max(0,d-.08):range
   if(comet)for(const t of g.actors){
    if(t.team===g.actors[q.owner].team||t.dead||t.pass>0)continue
    const s=clamp((t.x-q.x)*dx+(t.z-q.z)*dz+(t.y+.65*t.eye-q.y)*dy,0,step)
    if(hypot(q.x+s*dx-t.x,q.z+s*dz-t.z)<.55&&q.y+s*dy>=t.y&&q.y+s*dy<=t.y+t.eye+.36){
     q.life=0;step=s
    }
   }
   q.x+=step*dx;q.y+=step*dy;q.z+=step*dz
   if(wall){
    if(comet)q.life=0
    else if(q.vy<0&&trace(q.x,q.y,q.z,0,-1,0,.18)<.175)q.rest=true
    else{q.vx=q.vz=0;q.vy=-1}
   }
  }
  if(q.life<=0){g.items.splice(n,1);pop(g,q)}
 }
}
const kinds=['comet','frag','smoke']
const pack=v=>Math.round(v*100)
export const packWorld=g=>[...g.items,...g.clouds].map(q=>[q.id,q.kind?kinds.indexOf(q.kind):3,pack(q.x),pack(q.y),pack(q.z),pack(q.life)])
export function readWorld(g,rows){
 g.items=[];g.clouds=[]
 for(const [id,k,x,y,z,life] of rows)(k===3?g.clouds:g.items).push({id,kind:kinds[k],x:x/100,y:y/100,z:z/100,life:life/100})
}
