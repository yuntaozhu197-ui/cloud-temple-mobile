import * as T from 'three'
import {PI,cos,sin,clamp,paint,Batch} from './art.js'
const tau=2*PI
export const node=(parent,x=0,y=0,z=0)=>{
 const o=new T.Group();o.position.set(x,y,z);parent?.add(o);return o
}
const color=new T.Color(),white=new T.Color(1,1,1)
const lookup=new Map()
const tint=c=>{if(!lookup.has(c))lookup.set(c,new T.Color(c));return lookup.get(c)}
// Uniform Catmull-Rom through a sequence of cross-sections.
function sample(keys,u){
 const t=clamp(u)*(keys.length-1),i=Math.min(Math.floor(t),keys.length-2),f=t-i
 const a=keys[Math.max(0,i-1)],b=keys[i],c=keys[i+1],d=keys[Math.min(i+2,keys.length-1)]
 return b.map((v,k)=>v+.5*f*((c[k]-a[k])+f*(2*a[k]-5*v+4*c[k]-d[k]+f*(3*(v-c[k])+d[k]-a[k]))))
}
function surface(n,m,at,wrap=true){
 const pos=[],uv=[],co=[],idx=[]
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  const u=i/n,v=j/m
  color.copy(white)
  const p=at(u,v,color)
  pos.push(...p);uv.push(u,v);co.push(color.r,color.g,color.b)
  const a=j*(n+1)+i,b=a+n+1
  if(i<n&&j<m)idx.push(a,b,a+1,b,b+1,a+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 if(wrap){
  const normal=g.attributes.normal,p=new T.Vector3(),q=new T.Vector3()
  for(let j=0;j<=m;j++){
   const a=j*(n+1),b=a+n
   p.fromBufferAttribute(normal,a).add(q.fromBufferAttribute(normal,b)).normalize()
   for(let i of [a,b])normal.setXYZ(i,p.x,p.y,p.z)
  }
 }
 g.userData.shade=co
 return g
}
export const wash=(c,col,f)=>c.lerp(tint(col),clamp(f))
export const spot=(x,y,w,h)=>Math.exp(-((x/w)**2+(y/h)**2))
export const edge=(v,w=.014)=>{let u=clamp(.5+v/w);return u*u*(3-2*u)}
let nap,weave
function textile(knit){
 return paint(256,256,c=>{
  const im=c.createImageData(256,256)
  let seed=1887
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const f=seed/4294967296
   const v=knit?134+55*sin((x+y)*PI*.5)*cos((x-y)*PI*.25)+49*f:75+f*154
   im.data.set([v,v,v,255],(x+256*y)*4)
  }
  c.putImageData(im,0,0)
 })
}
function finishLight(shader){
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  float facing=abs(dot(normalize(normal),normalize(vViewPosition)));
  float fuzz=pow(1.-clamp(facing,0.,1.),3.);
  outgoingLight=mix(outgoingLight, diffuseColor.rgb, .12);
  outgoingLight+=fuzz*(.032+diffuseColor.rgb*.29)*(.56+.44*normal.y);
  #ifdef USE_BUMPMAP
    float fleck=texture2D(bumpMap,vBumpMapUv*2.).r-.5;
    outgoingLight*=1.+fleck*.16;
  #endif
  outgoingLight*=.85+.15*smoothstep(.0,.10,facing);
  #include <opaque_fragment>`)
}
const lensCache=new Map()
function iris(skin){
 if(lensCache.has(skin))return lensCache.get(skin)
 const hues=[['#783211','#ffab17','#fff28e'],['#105c71','#1de1bf','#afffda'],['#772416','#ed7a22','#ffdb67'],['#174998','#21bfff','#a7ffff'],['#6422a6','#ab60ff','#ffd3fe'],['#0b5044','#34c58d','#c9ff78']][skin]
 const tex=paint(256,256,c=>{
  const dot=(x,y,w,h,col,r=0)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,r,0,tau);c.fill()}
  c.fillStyle='#19152a';c.fillRect(0,0,256,256)
  let g=c.createLinearGradient(0,30,0,243)
  ;['#151328',hues[0],hues[1],hues[2]].forEach((v,i)=>g.addColorStop([0,.45,.8,1][i],v))
  dot(128,135,113,111,g)
  for(let j=0;j<48;j++){
   const a=j*tau/48
   dot(128+cos(a)*93,135+sin(a)*93,2,9+3*sin(8*j),'#fff7b92e',a+PI/2)
  }
  dot(128,114,78,91,'#110f22')
  let sheen=c.createLinearGradient(0,12,0,125)
  sheen.addColorStop(0,'#8798d3b8');sheen.addColorStop(1,'#9cbeff00')
  dot(128,83,103,69,sheen)
  dot(166,62,31,26,'#ffffff',-.5);dot(94,91,11,10,'#ffffffee')
  dot(73,174,10,12,'#ffffffd9');dot(139,219,22,7,'#ffffff87',-.19)
 })
 lensCache.set(skin,tex);return tex
}
export function studio(preview,skin){
 const batch=new Batch(),mats=[]
 const mat=(rough,metal=0,bumpMap=null,amount=0)=>{
  if(!preview&&mats.length)return mats[0]
  const opt={vertexColors:true}
  const m=preview?new T.MeshStandardMaterial({...opt,roughness:rough,metalness:metal,bumpMap,bumpScale:amount}):new T.MeshLambertMaterial(opt)
  m.onBeforeCompile=finishLight;mats.push(m);return m
 }
 if(preview){nap??=textile(false);weave??=textile(true)}
 const furMat=mat(.91,0,nap,.00052),cloth=mat(.79,0,weave,.0008),leather=mat(.45),brass=mat(.3,.47),rubber=mat(.67),glass=mat(.23,.19)
 const stripe=new T.MeshBasicMaterial({vertexColors:true})
 const pupil=new T.MeshBasicMaterial({vertexColors:true,map:iris(skin)})
 mats.push(stripe,pupil)
 const put=(geo,co=0xffffff,m=furMat,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0)=>{
  batch.add(m,co,x,y,z,w,h,d,rx,ry,rz,geo)
  const weights=geo.userData.shade
  if(weights){
   const colors=batch.packs.get(m).co,start=colors.length-weights.length
   for(let i=0;i<weights.length;i++)colors[start+i]*=weights[i]
  }
 }
 const finish=part=>batch.finish(part,false)
 // Section: height, half-width, half-depth, horizontal and depth offsets.
 const loft=(keys,co,m=furMat,dye=null,n=preview?32:16,steps=preview?3:1)=>{
  put(surface(n,(keys.length-1)*steps,(u,v,c)=>{
   const [y,w,d,x=0,z=0]=sample(keys,v),a=(u-.5)*tau
   const p=[x+sin(a)*w,y,z-cos(a)*d]
   dye?.(c,p,a,v);return p
  }),co,m)
 }
 // Parallel-transport tube with an independently shaped cross section at every knot.
 function sweep(keys,co,m=furMat,dye=null,n=preview?12:7,steps=preview?4:2){
  keys=keys.map(([x,y,z,r,d=r])=>[x,y,z,r,d])
  const Y=new T.Vector3(),X=new T.Vector3(),Z=new T.Vector3()
  let center,axis=null
  put(surface(n,(keys.length-1)*steps,(u,v,c)=>{
   if(!u){
    center=sample(keys,v)
    const b=sample(keys,v+.001),a=sample(keys,v-.001)
    Y.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
    if(!axis)axis=new T.Vector3(0,0,1)
    if(Math.abs(axis.dot(Y))>.995)axis.set(0,1,0)
    X.crossVectors(Y,axis).normalize();Z.crossVectors(X,Y).normalize();axis.copy(Z)
   }
   const [x,y,z,w,d]=center,a=(u-.5)*tau,r=Math.max(.0001,w)*sin(a),s=-Math.max(.0001,d)*cos(a)
   dye?.(c,v,a)
   return [x+r*X.x+s*Z.x,y+r*X.y+s*Z.y,z+r*X.z+s*Z.z]
  }),co,m)
 }
 function lens(i,x,y,z,w,h,tilt,curve){
  put(surface(preview?28:16,preview?10:6,(u,v,c)=>{
   const a=-u*tau,b=v*PI/2,r=sin(b),dx=r*cos(a),dy=r*sin(a)
   const vx=dx*w,vy=dy*h*(1+curve*i*dx)+tilt*i*vx
   c.multiplyScalar(1-.29*(r**7))
   return [x+vx,y+vy,z+i*vx*.43-.032*cos(b)]
  }),0xffffff,pupil)
  const ar=batch.packs.get(pupil).uv,n=preview?28:16,k=preview?10:6
  let j=ar.length-2*(n+1)*(k+1)
  for(let v=0;v<=k;v++)for(let u=0;u<=n;u++){
   const r=.5*sin(v/k*PI/2)
   ar[j++]=.5+r*cos(u*tau/n);ar[j++]=.5-r*sin(u*tau/n)
  }
 }
 return {put,loft,sweep,finish,mats,furMat,cloth,leather,brass,rubber,glass,stripe,lens}
}
