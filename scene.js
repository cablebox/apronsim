import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {aircraft,rad} from './physics'
const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.04,700)
let renderer,plane,bridge,cab,bogie,tunnel,sleeve,hoist,orbit=0,pitch=0,zoom=1,view=0
const V=T.Vector3,white=0xf3f5f6,metal=0x9ca7af,dark=0x28323e,rubber=0x171c22,blue=0x103c78,glass=0x28495e,yellow=0xffbb14
function group(parent=scene,x=0,y=0,z=0){
 let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
const materials=new Map()
function mesh(g,geo,c,x=0,y=0,z=0){
 if(!materials.has(c))materials.set(c,c.isMaterial?c:new T.MeshStandardMaterial({color:c,roughness:.66}))
 let o=new T.Mesh(geo,materials.get(c));o.position.set(x,y,z);g.add(o);o.castShadow=o.receiveShadow=true;return o}
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,40,24),rod=new T.CylinderGeometry(1,1,1,32)
function box(g,x,y,z,w,h,d,c){let o=mesh(g,cube,c,x,y,z);o.scale.set(w,h,d);return o}
function oval(g,x,y,z,w,h,d,c){let o=mesh(g,ball,c,x,y,z);o.scale.set(w,h,d);return o}
function cyl(g,x,y,z,r,h,c,axis='y'){let o=mesh(g,rod,c,x,y,z);o.scale.set(r,h,r);if(axis==='x')o.rotation.z=Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o}
function beam(g,a,b,w,c){
 let A=new V(...a),B=new V(...b),o=box(g,...A.clone().lerp(B,.5).toArray(),w,w,A.distanceTo(B),c)
 o.quaternion.setFromUnitVectors(new V(0,0,1),B.sub(A).normalize());return o}
function texture(w,h,fn){
 let el=document.createElement('canvas');el.width=w;el.height=h;fn(el.getContext('2d'),w,h)
 let map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map}
function label(g,x,y,z,w,h,txt,bg,fg,ry=0){
 let map=texture(512,160,(c,W,H)=>{if(bg){c.fillStyle=bg;c.fillRect(0,0,W,H)}
 c.fillStyle=fg;c.font='bold 132px Arial';c.textAlign='center';c.fillText(txt,256,129,470)})
 let m=new T.MeshStandardMaterial({map,transparent:true,polygonOffset:true,polygonOffsetFactor:-2})
 let o=mesh(g,new T.PlaneGeometry(w,h),m,x,y,z);o.rotation.y=ry;o.castShadow=false;return o}
function batch(g){
 g.updateWorldMatrix(true,true);let by=new Map(),inv=g.matrixWorld.clone().invert()
 g.traverse(o=>{if(!o.isMesh||o.material.transparent)return
 let list=by.get(o.material)||[];by.set(o.material,list);list.push(o)})
 for(let [m,list] of by){if(list.length<2)continue
 let geo=mergeGeometries(list.map(o=>{o.removeFromParent();let a=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();a.deleteAttribute('uv');return a.applyMatrix4(inv.clone().multiply(o.matrixWorld))}))
 mesh(g,geo,m)}
}
function apron(){
 scene.fog=new T.FogExp2(0xc2d7e6,.0057)
 let sky=texture(16,512,(c,w,h)=>{let grad=c.createLinearGradient(0,0,0,h)
 ;['#3274b6','#579ed8','#98cdf1','#e6eef2','#d9e8f2'].forEach((v,i)=>grad.addColorStop([0,.31,.444,.5,1][i],v));c.fillStyle=grad;c.fillRect(0,0,w,h)})
 scene.add(new T.Mesh(new T.SphereGeometry(500,48,40),new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false})))
 scene.add(new T.HemisphereLight(0xe2f0ff,0xb9c2d2,1.63))
 let sun=new T.DirectionalLight(0xfff0d6,2.45);sun.position.set(-25,38,18);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-23,right:30,top:23,bottom:-24,near:1,far:95});sun.shadow.bias=-.00022;sun.shadow.normalBias=.024;scene.add(sun)
 let pavement=texture(1536,1536,(c,w,h)=>{
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){let t=Math.random()*12+151;c.fillStyle='rgb('+t+','+(t+2)+','+(t+3)+')';c.fillRect(i*512,j*512,512,512);c.strokeStyle='#565857';c.lineWidth=3;c.strokeRect(i*512,j*512,512,512)}
 let im=c.getImageData(0,0,w,h);for(let i=0;i<im.data.length;i+=4){let v=Math.random()*36-18;for(let j=0;j<3;j++)im.data[i+j]+=v}c.putImageData(im,0,0)
 for(let i=0;i<700;i++){c.fillStyle='#29211c0a';c.fillRect(Math.random()*w,Math.random()*h,Math.random()*80,Math.random()*8)}
 })
 pavement.wrapS=pavement.wrapT=T.RepeatWrapping;pavement.repeat.set(32,32)
 let ground=mesh(scene,new T.PlaneGeometry(480,480),new T.MeshStandardMaterial({map:pavement}),0,0,0);ground.rotation.x=-Math.PI/2;ground.castShadow=false
 let g=group()
 box(g,26,.008,0,97,.01,.26,dark);box(g,26,.016,0,97,.01,.16,yellow)
 for(let i=-4;i<5;i+=2)box(g,i,.023,0,.12,.01,2.2,yellow)
 for(let z of [-14,14]){
 box(g,10,.01,z,40,.012,.22,white);box(g,10,.018,z,40,.01,.13,0xd83b28)
 for(let i=-15;i<55;i+=3)box(g,i,.01,z*1.3,1.6,.01,.14,white)}
 for(let i=0;i<20;i++)box(g,-8,.012,i-12,.14,.01,.6,white)
 for(let [x,z] of [[-5,1.8],[-5,-1.8],[6,5.8],[9,9],[7,-6],[-9,7]]){
 box(g,x,.036,z,.37,.07,.37,rubber)
 mesh(g,new T.CylinderGeometry(.037,.155,.55),0xff4a08,x,.34,z);mesh(g,new T.CylinderGeometry(.074,.1,.119),white,x,.395,z)}
 for(let i=0;i<90;i++){
 let x=Math.random()*430-215,z=-110-Math.random()*50
 box(g,x,3,z,16,6+Math.random()*13,13,i%2?metal:white)
 box(g,x,5,z+6.6,16,2,1,glass)
 mesh(g,new T.ConeGeometry(50,20+Math.random()*53,7),0x657988,x,0,z-90)}
 for(let x=-90;x<130;x+=29){
 cyl(g,x,10,-42,.14,20,metal)
 box(g,x,20,-42,2.7,1,.44,dark)
 for(let i=0;i<4;i++)box(g,x-1+i*.65,20,-41.75,.52,.78,.1,white)}
 let tower=group(g,12,0,-81)
 cyl(tower,13,0,0,1,1,white).position.set(0,13,0);tower.children[0].scale.set(2,26,2)
 for(let [y,r,h,c] of [[24,4,1,white],[26,4.8,3,glass],[28,5,.6,dark],[29,2,2,white],[32,.1,6,dark]])cyl(tower,0,y,0,r,h,c)
 for(let x of [-23,19,33,-45]){
 let v=group(g,x,0,-15-Math.random()*12)
 box(v,0,.85,0,4,.95,1.9,white);box(v,-.85,1.6,0,1.8,.72,1.75,glass);box(v,-.85,2,0,2,.14,1.94,white);box(v,0,1,0,4,.2,1.94,yellow)
 for(let d of [-1,1])cyl(v,d*1.38,.42,0,.42,2,rubber,'z')}
 batch(g)
}
function airplane(id){
 let g=group(),[name,L,span,width,h,nose,tail]=aircraft[id],r=width/2,y=h+.23*r,end=L-nose,big=id>1
 // varying elliptical fuselage sections
 let profile=[[-nose,.02,-.27],[-nose*.97,.2,-.25],[-nose*.90,.36,-.22],[-nose*.78,.54,-.14],[-nose*.66,.7,-.06],[-nose*.5,.86,-.02],[-nose*.28,.97,0],[-nose*.13,1,0],[end*.72,1,0],[end*.8,.94,.052],[end*.87,.75,.19],[end*.94,.43,.43],[end,.047,.64]]
 function cross(x){let i=1;while(profile[i][0]<x&&i<profile.length-1)i++;let [a,b,c]=profile[i-1],[d,e,f]=profile[i],t=(x-a)/(d-a);return [r*(b+(e-b)*t),y+r*(c+(f-c)*t)]}
 function surface(x,Y,side=1,pad=.014){let [R,C]=cross(x);return [x,Y,side*(Math.sqrt(Math.max(.001,R*R-(Y-C)**2))+pad)]}
 function patch(pts,c){let geo=new T.BufferGeometry().setFromPoints(pts.map(p=>new V(...p)));geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();let o=mesh(g,geo,c);o.material.side=T.DoubleSide}
 for(let j=0;j<64;j++){
 let a=j*Math.PI/32,b=(j+1)*Math.PI/32
 let p=([x,t,k],v)=>[x,y+r*(k+t*Math.sin(v)),r*t*Math.cos(v)]
 let pts=profile.flatMap(q=>[new V(...p(q,a)),new V(...p(q,b))])
 let geo=new T.BufferGeometry().setFromPoints(pts),idx=[]
 for(let i=0;i<pts.length-2;i+=2)idx.push(i,i+2,i+1,i+1,i+2,i+3)
 geo.setIndex(idx);geo.computeVertexNormals()
 for(let i=0;i<pts.length;i++){let v=i%2?b:a;geo.attributes.normal.setXYZ(i,geo.attributes.normal.getX(i),Math.sin(v),Math.cos(v))}
 mesh(g,geo,Math.sin((a+b)/2)<-.63?blue:Math.sin((a+b)/2)<-.55?0x07a1bd:white)}
 for(let side of [-1,1]){
 let pts=[[-.81,.05,.07],[-.765,.035,.31],[-.65,.035,.36],[-.53,.07,.35],[-.405,.115,.305]]
 for(let i=0;i<4;i++){
 let [x,l,u]=pts[i],[X,L,U]=pts[i+1]
 patch([surface(x*nose+.012,y+l*r,side,.04),surface(X*nose-.012,y+L*r,side,.04),surface((X+.035)*nose-.012,y+U*r,side,.04),surface((x+.035)*nose+.012,y+u*r,side,.04)],0x132535)}
 for(let x=1.24;x<end*.78;x+=big?.76:.56){
 if(big&&Math.abs(x-end*.18)<.9)continue
 let [X,Y,Z]=surface(x,h+1.04,side)
 oval(g,X,Y,Z,.096,.158,.044,glass)}
 for(let x of big?[0,end*.18,end*.76]:[0,end*.77]){
 let prev
 for(let i=0;i<=48;i++){let a=i*Math.PI/24,pt=surface(x+.46*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.3,h+.96+.96*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.3,side,.024)
 if(prev)beam(g,prev,pt,.026,0x586571);prev=pt}
 oval(g,...surface(x,h+1.28,side,.025),.095,.14,.038,glass)
 box(g,...surface(x,h+.87,side,.026),.21,.04,.03,dark)
 box(g,...surface(x,h+.77,side,.026),.12,.032,.022,0xc83125)}
 let engine=group(g,L*.305-nose,big?2.55:1.47,side*span*.155),R=big?1.82:id===1?.86:1.09
 engine.scale.setScalar(R)
 cyl(engine,0,0,0,1,2.24,blue,'x')
 cyl(engine,.99,0,0,.79,1.34,dark,'x')
 cyl(engine,-1.13,0,0,1,.16,metal,'x');cyl(engine,-1.22,0,0,.903,.04,rubber,'x')
 for(let i=0;i<24;i++){let a=i*Math.PI/12;box(engine,-1.25,.54*Math.cos(a),.54*Math.sin(a),.04,.65,.066,0x394454).rotation.x=a+.23}
 oval(engine,-1.27,0,0,.26,.24,.24,metal)
 box(engine,1,1,0,2.5,.75,.29,metal)
 for(let tailplane of [false,true]){
 let X=tailplane?end*.82:L*.32-nose,Y=tailplane?y+.48*r:y-.55*r,Z=span*(tailplane?.21:.5)*side,chord=L*(tailplane?.11:.206)
 let tip=X+L*(tailplane?.105:.195),up=Y+span*(tailplane?.038:.066)
 let a=[X,Y,0],b=[X+chord,Y,0],c=[tip+chord*.19,up,Z],d=[tip,up,Z]
 patch([a,b,c,d],0xb9c5d0);beam(g,a,d,tailplane?.12:.21,metal)
 if(!tailplane&&!big)patch([c,d,[tip+.59,up+1.78,Z+side*.45],[tip+1.07,up+1.73,Z+side*.45]],blue)}
 }
 patch([[end*.74,y,0],[end*.966,y,0],[end*.966,tail,0],[end*.9,tail,0]],blue)
 for(let side of [-1,1])patch([[end*.82,y+r,side*.02],[end*.87,y+r,side*.02],[end*.966,tail-.6,side*.02],[end*.966,tail,side*.02]],0x05aec9)
 for(let z of [0,-span*.08,span*.08]){
 let x=z?L*.45-nose:-.5,R=z?.56:.38
 cyl(g,x,h/2,z,.108,h,metal);beam(g,[x,R,z],[x+1.1,h,z],.126,metal)
 for(let s of [-1,1])for(let j=0;j<(z&&big?2:1);j++){
 cyl(g,x+j*1.15,R,z+s*.195,R,.34,rubber,'z');cyl(g,x+j*1.15,R,z+s*.195,R*.55,.354,metal,'z')}
 if(!z)for(let j of [-1,1])box(g,x+j*.39,.096,0,.2,.19,.91,yellow)}
 label(g,2.4,y-.25,r+.016,2.2,.34,name,'','#203e64')
 batch(g);return g}
function build(s){
 for(let g of [plane,bridge])if(g){
 scene.remove(g);g.traverse(o=>{if(o.isMesh&&![cube,ball,rod].includes(o.geometry))o.geometry.dispose();if(o.material?.map){o.material.map.dispose();o.material.dispose();materials.delete(o.material)}})}
 plane=airplane(s.a);bridge=group()
 let glazed=s.m===1
 tunnel=group(bridge);sleeve=group(tunnel)
 let fixed=group(tunnel)
 for(let t of [fixed,sleeve]){
 let outer=t===sleeve,l=outer?15:16,w=outer?1.37:1.24,h=outer?2.86:2.64
 box(t,0,1.25,l/2,w*2,h,l,glazed?glass:0xc6cdd0)
 for(let side of [-1,1]){
 for(let i=0;i<l*4;i++){
 if(glazed&&i%5)continue
 box(t,side*w,1.25,i*.25,.048,h,.045,white)}
 for(let y of [.04,2.46])box(t,side*w,y,l/2,.105,.26,l,white)
 box(t,side*w,.42,l/2,.105,.22,l,blue)
 if(outer){
 label(t,side*(w+.06),1.58,12.4,2.28,1.29,'B12','#ffc122','#151d23',side*Math.PI/2)
 for(let y of [2.92,3.2])box(t,side*(w-.15),y,l/2,.048,.048,l,metal)
 for(let j=0;j<l;j+=2)box(t,side*(w-.15),2.92,j,.047,.63,.047,metal)}
 }
 box(t,0,1.26+h/2,l/2,w*2+.12,.135,l,white)
 for(let j=0;j<l;j+=.54)box(t,0,1.34+h/2,j,w*2,.041,.049,metal)
 for(let z of [.09,l-.09])box(t,0,1.25,z,w*2+.16,h+.19,.16,dark)
 batch(t)}
 cab=group(bridge)
 cyl(cab,0,-.14,0,1.62,.37,dark)
 cyl(cab,0,2.56,0,1.63,.22,white)
 cyl(cab,0,2.7,0,1.48,.12,metal)
 box(cab,0,1.25,.44,2.98,2.48,1.44,white)
 box(cab,0,.48,-.77,2.98,1,1.28,white)
 box(cab,0,2.5,-.77,3.02,.22,1.35,white)
 for(let d of [-1,1]){
 box(cab,1.46*d,1.65,-.83,.07,1.42,1.15,glass)
 box(cab,1.46*d,1.64,-1.39,.11,1.57,.12,metal)
 box(cab,1.5*d,.36,-.12,.05,.22,2.48,blue)
 for(let i=0;i<5;i++){
 let z=-1.38-i*.092
 box(cab,1.456*d,1.22,z,.14,2.52,.095,i%2?dark:0x46505a)
 box(cab,0,2.45,z,2.94,.15,.095,i%2?dark:0x46505a)}
 box(cab,1.39*d,1.22,-1.8,.09,2.49,.09,rubber)
 box(cab,1.19*d,2.73,-.76,.36,.162,.18,dark)
 box(cab,1.19*d,2.73,-.856,.3,.12,.04,white)}
 box(cab,0,-.01,-1.45,2.78,.17,.7,dark)
 box(cab,0,0,-1.79,2.78,.18,.12,rubber)
 for(let j=-6;j<=6;j++)box(cab,j*.2,.08,-1.67,.104,.02,.15,yellow).rotation.y=.45
 cyl(cab,1,2.84,0,.115,.19,0xff8200)
 batch(cab)
 bogie=group(bridge);hoist=group(bridge)
 for(let d of [-1,1]){
 cyl(hoist,d*1.15,.5,0,.135,1,metal)
 cyl(hoist,d*1.15,.28,0,.21,.53,0x345475)
 for(let j of [-1,1]){
 let x=d*1.05+j*.18
 cyl(bogie,x,.47,0,.47,.31,rubber,'x')
 cyl(bogie,x,.47,0,.29,.33,metal,'x')
 cyl(bogie,x,.47,0,.16,.35,dark,'x')}
 }
 box(bogie,0,.69,0,2.89,.32,.46,0xe6a615)
 batch(bogie)
}
export function camera(i){orbit=pitch=0;zoom=1;view=i}
export async function init(el){
 renderer=new T.WebGPURenderer({antialias:true})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 await renderer.init()
 el.prepend(renderer.domElement)
 function resize(){
 let w=el.clientWidth,h=el.clientHeight
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
 new ResizeObserver(resize).observe(el);resize()
 let c=renderer.domElement
 c.onpointerdown=e=>c.setPointerCapture(e.pointerId)
 c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId)){orbit-=e.movementX*.005;pitch=T.MathUtils.clamp(pitch+e.movementY*.005,-.33,1)}}
 c.onwheel=e=>{zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.48,2.2)}
 apron()
 return renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2 compatibility'}
let last,stamp
export function draw(s){
 if(last!==s){last=s;build(s);stamp=null}
 let key=[s.x,s.z,s.yaw,s.h,s.steer,s.seal,orbit,pitch,zoom,view,cam.aspect,renderer.domElement.width].join();if(key===stamp)return;stamp=key
 let ang=Math.atan2(s.px-s.x,s.pz-s.z),length=Math.hypot(s.x-s.px,s.z-s.pz)
 tunnel.position.set(s.px,3.55,s.pz)
 tunnel.rotation.set(Math.atan2(3.55-s.h,length),ang+Math.PI,0,'YXZ')
 sleeve.position.z=Math.hypot(length,s.h-3.55)-15.55
 cab.position.set(s.x,s.h,s.z);cab.rotation.y=-s.yaw*rad
 bogie.position.set(s.x,.001,s.z);bogie.rotation.y=-s.steer*rad
 hoist.position.set(s.x,.68,s.z);hoist.rotation.y=ang;hoist.scale.y=s.h-.82
 let big=s.a>=2,sc=big?1.36:1
 cam.fov=43
 if(view===0){
 let target=new V(-1.45,3.18*sc,3.85*sc)
 let a=orbit+.52,p=T.MathUtils.clamp(.16+pitch,.025,1.47),d=15.8*sc*zoom*Math.max(1,1.56/cam.aspect)
 cam.position.set(Math.sin(a)*Math.cos(p),Math.sin(p),Math.cos(a)*Math.cos(p)).multiplyScalar(d).add(target);cam.lookAt(target)
 }else if(view===1){
 cam.fov=76* Math.min(1.35,zoom)
 cam.position.copy(cab.localToWorld(new V(-.76,1.57,-.47)))
 cam.rotation.set(-.32-pitch,-s.yaw*rad-.16+orbit,0,'YXZ')
 }else{
 cam.position.set(0,17*zoom*Math.max(1,1/cam.aspect),s.z*.59);cam.rotation.set(-Math.PI/2,orbit,0,'YXZ')}
 cam.updateProjectionMatrix()
 renderer.render(scene,cam);if(renderer.backend.device)renderer.backend.device.queue.onSubmittedWorkDone().then(()=>console.log('rendered'))
}
