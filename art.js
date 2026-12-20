import * as T from 'three'
export const {sin,cos,PI,sqrt,min,max,abs,pow,hypot}=Math, V=(x,y,z)=>new T.Vector3(x,y,z),clamp=(v,a=0,b=1)=>min(b,max(a,v))
let seed=7623782
export const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),R=(a,b)=>a+(b-a)*rand(), pick=a=>a[Math.floor(rand()*a.length)]
export function paint(w,h,fn){
 let c=document.createElement('canvas');c.width=w;c.height=h;let g=c.getContext('2d');fn(g,w,h)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
function noisy(g,w,s,opacity){
 let c=document.createElement('canvas');c.width=c.height=s;let h=c.getContext('2d'),im=h.createImageData(s,s)
 for(let i=0;i<im.data.length;i+=4){let f=rand()*255;im.data.set([f,f,f,255],i)}
 h.putImageData(im,0,0);g.globalAlpha=opacity;g.drawImage(c,0,0,w,w);g.globalAlpha=1
}
function surface(type){
return paint(512,512,(g,w)=>{
 const rect=(x,y,s,h,c)=>{g.fillStyle=c;g.fillRect(x,y,s,h)}
 const noise=(s,a)=>noisy(g,w,s,a)
 rect(0,0,w,w,'#cacaca')
 if(type=='brick'){
 for(let y=0;y<20;y++)for(let x=-1;x<10;x++){
 let u=(x+y%2*.5)*51.2,v=y*25.6,a=R(.68,1.1)
 rect(u,v,50,24,'#583928');rect(u+1,v+2,49,22,'rgb('+a*210+','+a*125+','+a*86+')')
 if(rand()<.08)rect(u,v,49,R(1,6),'#4f36263f')
 }}
 if(type=='boards'||type=='metal'){
 let n=type=='metal'?16:8
 for(let k=0;k<n;k++){
 let x=w*k/n;rect(x,0,w/n,w,pick(['#b2b2b2','#cacaca','#bababa']));rect(x,0,5,w,'#494949');rect(x+5,0,4,w,'#eeeeee')
 if(type=='metal'){rect(x+16,0,6,w,'#808080');rect(x+22,0,7,w,'#a7a7a7')}
 }
 for(let k=0;k<700;k++)rect(rand()*w,rand()*w,R(1,2),R(10,100),pick(['#30211925','#30292921','#ffffff29']))
 }
 if(type=='asphalt'){
 for(let j=0;j<42;j++){
 let x=rand()*w,y=rand()*w,f=rand()*PI*2;g.beginPath();g.moveTo(x,y)
 for(let i=0;i<11;i++){x+=cos(f)*R(4,12);y+=sin(f)*R(5,12);f+=R(-1.4,1.4);g.lineTo(x,y)}
 g.strokeStyle='#1d242a98';g.lineWidth=R(.6,2);g.stroke()
 }}
 for(let i=0;i<2100;i++){
 let x=rand()*w,y=rand()*w,s=R(.5,2.2)
 rect(x,y,s,R(.8,2)*s,pick(['#160f069c','#1b17127c','#1a15152d','#ffffffbd']))
 if(type=='wall'&&i<100)rect(x,y,rand()*6,R(2,60),'#25252719')
 }
 g.globalCompositeOperation='overlay';noise(6,.28);noise(19,.22);noise(62,.27);noise(210,.29);noise(512,.62)
 g.globalCompositeOperation='multiply';noise(512,.19)
})}
const cube=new T.BoxGeometry(), cyls={},spheres={}
export const cyl=(n=10,ratio=1)=>cyls[n+' '+ratio]??=new T.CylinderGeometry(.5*ratio,.5,1,n),orb=(n=10)=>spheres[n]??=new T.SphereGeometry(.5,n,7)
export class Batch{
 constructor(){this.packs=new Map()}
 add(mat,col,x,y,z,w,h,d,rx=0,ry=0,rz=0,geo=cube){
 const a=this.packs.get(mat)??{p:[],n:[],uv:[],co:[],i:[]};this.packs.set(mat,a)
 let start=a.p.length/3, ve=V(),no=V(),q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')), c=new T.Color(col)
 let {position:p,normal:n,uv:u}=geo.attributes,k=mat?.userData?.tile
 for(let i=0;i<p.count;i++){
 ve.fromBufferAttribute(p,i);ve.set(ve.x*w,ve.y*h,ve.z*d).applyQuaternion(q);ve.x+=x;ve.y+=y;ve.z+=z
 no.fromBufferAttribute(n,i);no.set(no.x/w,no.y/h,no.z/d).normalize().applyQuaternion(q)
 a.p.push(ve.x,ve.y,ve.z);a.n.push(no.x,no.y,no.z)
 if(k&&geo===cube){
 let ax=abs(no.x),ay=abs(no.y),az=abs(no.z)
 a.uv.push((ax>az&&ax>ay?ve.z:ve.x)/k,(ay>.7?ve.z:ve.y)/k)
 }else a.uv.push(u.getX(i),u.getY(i))
 let ao=k?clamp(.48+ve.y*.33,.45,1):1
 a.co.push(c.r*ao,c.g*ao,c.b*ao)
 }
 let id=geo.index;if(id)for(let i=0;i<id.count;i++)a.i.push(start+id.array[i]);else for(let i=0;i<p.count;i++)a.i.push(start+i)
 }
 finish(parent,cast=true){
 let root=new T.Group(); parent?.add(root)
 for(let [m,t] of this.packs){
 let g=new T.BufferGeometry()
 for(let [attr,ar,sz] of [['position',t.p,3],['normal',t.n,3],['uv',t.uv,2],['color',t.co,3]])g.setAttribute(attr,new T.Float32BufferAttribute(ar,sz))
 g.setIndex(t.i)
 let mesh=new T.Mesh(g,m);mesh.castShadow=cast&&!m.transparent;mesh.receiveShadow=!m.transparent;root.add(mesh)
 }
 this.packs.clear();return root
 }
}
export function materials(){
 let m={}
 for(let [name,scale] of Object.entries({brick:3.7,wall:4,asphalt:5,boards:1.8,metal:2.7,grain:.32})){
 let a=m[name]=new T.MeshLambertMaterial({vertexColors:true,map:surface(name)})
 if(name!='grain')a.userData.tile=scale
 }
 m.flat=new T.MeshLambertMaterial({vertexColors:true})
 m.glow=new T.MeshBasicMaterial({vertexColors:true})
 const ao=paint(128,128,(g,w)=>{let r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'#100e0ded');r.addColorStop(.58,'#16161783');r.addColorStop(1,'#12151c00');g.fillStyle=r;g.fillRect(0,0,w,w)})
 m.ao=new T.MeshBasicMaterial({map:ao,transparent:true,depthWrite:false,vertexColors:true})
 m.stripe=new T.MeshLambertMaterial({vertexColors:true,map:paint(512,128,(g,w,h)=>{
 g.fillStyle='#202525';g.fillRect(0,0,w,h)
 for(let i=-1;i<6;i++){g.fillStyle='#ffb62f';g.beginPath();g.moveTo(i*110,h);g.lineTo(i*110+56,h);g.lineTo(i*110+114,0);g.lineTo(i*110+58,0);g.fill()}
 for(let i=0;i<2200;i++){g.fillStyle=pick(['#222629ad','#a49983b5']);g.fillRect(rand()*w,rand()*h,R(1,5),R(1,3))}
 })})
 m.pane=new T.MeshLambertMaterial({vertexColors:true,map:paint(256,256,(g,w,h)=>{
 g.fillStyle='#171e24';g.fillRect(0,0,w,h)
 for(let i=0;i<6;i++)for(let j=0;j<6;j++){
 let x=i*w/6,y=j*h/6;g.fillStyle=pick(['#394748','#1a2126','#101317','#536363','#273338','#20292e','#121719']);g.fillRect(x+2,y+2,39,39)
 if(rand()<.32){g.fillStyle='#0c1115';g.beginPath();g.moveTo(x+1,y+42);g.lineTo(x+5,y+29);g.lineTo(x+17,y+19);g.lineTo(x+18,y+24);g.lineTo(x+31,y+12);g.lineTo(x+40,y+41);g.fill()}
 }g.globalCompositeOperation='overlay';noisy(g,256,128,.28)
 })})
 m.stencil=(label,fg='#fff1c4',bg='#131e21')=>new T.MeshLambertMaterial({vertexColors:true,map:paint(256,256,(g,w,h)=>{
 g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.textAlign='center';g.font='bold '+(label.length>1?144:210)+'px Impact,Arial';g.fillText(label,128,197,234)
 for(let i=0;i<1400;i++){g.fillStyle='#3b352e69';g.fillRect(rand()*w,rand()*w,R(.5,6),rand()*3)}
 })})
 return m
}
export function sky(scene,theme){
 const {sky,fog,sun}=theme
 let skyMesh=new T.Mesh(new T.SphereGeometry(170,46,26),new T.ShaderMaterial({
 uniforms:{zenith:{value:new T.Color(sky)},haze:{value:new T.Color(fog)}},side:T.BackSide,depthWrite:false,vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;uniform vec3 zenith,haze;
 float hash(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
 float n(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec3 d=normalize(v);float h=clamp(d.y,0.,1.);
 vec3 s=normalize(vec3(.48,.61,-.85));float sun=max(dot(d,s),0.);
 vec2 uv=d.xz/(h+.105)*2.4;
 float c=n(uv)*.45+n(uv*2.12)*.24+n(uv*4.73)*.14+n(uv*9.1)*.09+n(uv*17.)*.05+n(uv*34.)*.03;
 vec3 col=mix(haze,zenith,pow(h,.53));
 col=mix(col,mix(haze*1.2,zenith*.7,smoothstep(.38,.78,c)),smoothstep(.31,.6,c)*smoothstep(.055,.27,h));
 col+=${theme.duel?'0.0':'1.0'}*vec3(1.,.61,.27)*(pow(sun,6.)*.39+pow(sun,48.)*.55+pow(sun,620.)*1.6+pow(sun,3400.)*4.);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`}))
 skyMesh.renderOrder=-10;scene.add(skyMesh)
 scene.background=new T.Color(fog);scene.fog=new T.FogExp2(fog,.0095)
 let light=new T.DirectionalLight(sun,sky===0x1d1552?1.65:2.75);light.position.set(42,55,-74);scene.add(light)
 light.castShadow=true;light.shadow.mapSize.set(3072,3072)
 Object.assign(light.shadow.camera,{near:4,far:188,left:-67,right:67,top:52,bottom:-52});light.shadow.camera.updateProjectionMatrix()
 light.shadow.bias=-.00026;light.shadow.normalBias=.032
 scene.add(new T.HemisphereLight(0xb8dbff,0xb7a490,1.97))
 return light
}
export function plume(){
return paint(128,128,(g,w)=>{
 let im=g.createImageData(128,128)
 for(let i=0;i<125;i++){
 let x=R(32,96),y=R(32,96),r=R(9,32)
 let grad=g.createRadialGradient(x,y,0,x,y,r)
 let a=R(128,255);let c='rgba('+a+','+a+','+a+','
 grad.addColorStop(0,c+'.36)');grad.addColorStop(.56,c+'.155)');grad.addColorStop(1,c+'0)');g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r)
 }
 g.globalCompositeOperation='overlay';noisy(g,128,40,.28);g.globalCompositeOperation='destination-in'
 let ra=g.createRadialGradient(64,64,16,64,64,64);ra.addColorStop(0,'white');ra.addColorStop(1,'transparent');g.fillStyle=ra;g.fillRect(0,0,128,128)
})
}
