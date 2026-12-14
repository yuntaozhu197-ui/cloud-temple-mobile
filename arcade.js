import * as T from 'three'
import {paint,clamp,hypot,cos,sin,PI} from './art.js'
import {cloudRadius} from './items.js'
const tones={comet:0x71ffed,smoke:0xb5e2ff,frag:0xffa328}
export class Arcade{
 constructor(scene){
  this.scene=scene;this.orbs=[];this.haze=[];this.bursts=[]
  this.sphere=new T.IcosahedronGeometry(1,1)
  this.hoop=new T.TorusGeometry(1,.026,6,44)
  this.mist=paint(128,128,c=>{
   const nx=(x,y)=>{const v=sin(x*78.233+y*37.719)*43758.545;return v-Math.floor(v)}
   function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
    return (1-v)*((1-u)*nx(i,j)+u*nx(i+1,j))+v*((1-u)*nx(i,j+1)+u*nx(i+1,j+1))
   }
   const tex=c.createImageData(128,128)
   for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const f=.56*noise(x/21,y/21)+.26*noise(x/10,y/10)+.12*noise(x/5,y/5)+.06*noise(x/2,y/2)
    const r=hypot(x-64,y-64)/64,p=clamp((.68-r+.46*f)*2.1)
    const b=162+102*f-(y-64)*.28
    tex.data.set([b,b+2,b+5,p*p*(3-2*p)*235],(x+y*128)*4)
   }
   c.putImageData(tex,0,0)
  })
  this.soft=paint(128,128,c=>{
   const r=c.createRadialGradient(64,64,0,64,64,63)
   r.addColorStop(0,'#fff');r.addColorStop(.49,'#fffffff9');r.addColorStop(.75,'#ffffffa2');r.addColorStop(1,'#ffffff00')
   c.fillStyle=r;c.fillRect(0,0,128,128)
  })
 }
 clear(){
  for(const o of [...this.orbs,...this.haze])o.visible=false
  for(const o of this.bursts){o.visible=false;o.age=2}
 }
 burst(d){
  if(d.kind==='smoke')return
  let o=this.bursts.find(o=>!o.visible)
  if(!o){
   if(this.bursts.length>=16)return
   o=new T.Group()
   const flash=new T.Mesh(this.sphere,new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
   const ring=new T.Mesh(this.hoop,new T.MeshBasicMaterial({transparent:true,depthWrite:false}))
   ring.rotation.x=-PI/2
   o.add(flash,ring)
   for(let j=0;j<10;j++){
    const p=new T.Mesh(this.sphere,ring.material);o.add(p)
   }
   this.bursts.push(o);this.scene.add(o)
  }
  o.position.set(d.x,d.y+.07,d.z);o.visible=true;o.age=0
  o.children[0].material.color.set(d.kind==='comet'?0x4ce1ff:0xff8c2e)
  o.children[1].material.color.set(d.kind==='comet'?0x94fff1:0xffdf68)
 }
 draw(g,c,dt,playback){
  for(let i=0;i<Math.max(g.items.length,this.orbs.length);i++){
   const q=g.items[i]
   let o=this.orbs[i]
   if(!q){o.visible=false;continue}
   if(!o){
    o=new T.Group()
    o.add(new T.Mesh(this.sphere,new T.MeshBasicMaterial()),new T.Sprite(new T.SpriteMaterial({map:this.soft,opacity:.42,transparent:true,depthWrite:false,blending:T.AdditiveBlending})))
    this.scene.add(o);this.orbs.push(o)
   }
   o.visible=true;o.position.set(q.x,q.y,q.z)
   o.children[0].scale.setScalar(q.kind==='comet'?.196:.137)
   o.children[1].scale.setScalar(q.kind==='comet'?1.1:.59)
   for(const m of o.children)m.material.color.set(tones[q.kind])
  }
  this.fog=0
  for(let i=0;i<Math.max(this.haze.length,g.clouds.length);i++){
   let o=this.haze[i],q=g.clouds[i]
   if(!q){o.visible=false;continue}
   if(!o){
    o=new T.Group()
    for(let j=0;j<11;j++)o.add(new T.Sprite(new T.SpriteMaterial({map:this.mist,color:j%2?0xb7c9d8:0xd7e2e5,depthWrite:false,transparent:true})))
    this.haze.push(o);this.scene.add(o)
   }
   const r=cloudRadius(q),eye=c.position
   o.visible=true;o.position.set(q.x,q.y,q.z)
   const d=hypot(q.x-eye.x,q.y-eye.y,q.z-eye.z)
   this.fog=Math.max(this.fog,clamp((r-d)*1.24))
   o.children.forEach((p,j)=>{
    const a=j*2.4+.18*q.life
    p.position.set(j?r*.48*cos(a):0,r*.17*sin(j+q.life),j?r*.48*sin(a):0)
    p.material.rotation=j*1.76+q.life*.084
    p.scale.setScalar(r*(1.76+.23*cos(q.life+j)))
    p.material.opacity=.95*clamp(q.life*2)
   })
  }
  for(const o of this.bursts)if(o.visible){
   const t=(o.age+=dt)/.52
   if(t>=1||playback){o.visible=false;continue}
   const [flash,ring]=o.children
   flash.scale.setScalar(.19+2.6*Math.sqrt(t));flash.material.opacity=(1-t)**3
   ring.scale.setScalar(.3+4.1*Math.sqrt(t));ring.material.opacity=1-t
   for(let j=0;j<10;j++){
    const p=o.children[j+2],a=j*2.4
    p.position.set(cos(a)*t*3,t*(j%4+1)-3*t*t,sin(a)*t*3);p.scale.setScalar(.14*(1-t))
   }
  }
 }
}
