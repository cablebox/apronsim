// SI units. Aircraft origin at L1, +x aft, +z toward terminal.
export const aircraft=[
 ['737 MAX 8',39.52,35.92,3.76,2.68,3.65,12.3],
 ['E175',31.68,26,3.01,2.02,3.25,9.73],
 ['787-9',62.81,60.12,5.77,4.85,5.5,17.02],
 ['A350-900',66.8,64.75,5.96,5.02,5.8,17.05]]
export const models=[
 // name, response time, travel speed, lift speed, steer rate, cab rate, backlash
 ['Apron Drive',.23,.55,.065,24,6,0],
 ['Glass Apron Drive',.46,.46,.049,17,4,.12],
 ['Legacy Hydraulic',.78,.58,.078,20,5,.32],
 ['Nose Loader',.34,.36,.053,14,3,.08]]
export const rad=Math.PI/180
export function start(a=0,m=0){
 let nose=m===3
 return {a,m,x:nose?-.36:-1.65,z:aircraft[a][3]/2+6.8,h:aircraft[a][4]+(a<2?.46:-.42),yaw:nose?-5:11,steer:0,v:0,lift:0,turn:0,spin:0,time:0,stop:false,failed:'',seal:0,locked:false,away:false,delay:{},last:{},px:nose?0:-18,pz:aircraft[a][3]/2+24}
}
export function metrics(s){
 let [,,,width,sill]=aircraft[s.a], r=width/2
 let angle=s.yaw*rad, offset=s.x+1.85*Math.sin(angle), gap=s.z-1.85*Math.cos(angle)-r
 let level=s.h-sill+.1, edge=gap-1.38*Math.abs(Math.sin(angle))
 let aligned=Math.abs(offset)<.16&&Math.abs(level)<.055&&Math.abs(s.yaw)<3
 return {offset,gap,level,edge,aligned,ready:aligned&&edge>=-.04&&gap<=.16&&Math.abs(s.v)<.025&&Math.abs(s.lift)<.012&&Math.abs(s.spin)<.45}
}
export function step(s,k,dt){
 if(s.stop||s.failed||s.done)return
 if(s.locked){
 s.seal=Math.min(1,s.seal+dt/3)
 if(s.seal===1)s.done=true
 return}
 const [,lag,speed,rise,steering,rotation,play]=models[s.m]
 const axis=(p,n)=>+!!k[p]-!!k[n]
 const fine=k.shift?.23:1
 function motor(key,input,rate,t=lag){
 if(input&&s.last[key]&&input!==s.last[key])s.delay[key]=play
 if(input)s.last[key]=input
 if(s.delay[key]>0){s.delay[key]-=dt;input=0}
 s[key]+=(input*rate-s[key])*(1-Math.exp(-dt/t))
 if(Math.abs(s[key])<.0001)s[key]=0
 return s[key]*dt}
 const clamp=(v,l)=>Math.min(l,Math.max(-l,v))
 let before=metrics(s)
 let range=s.m===3?9:85
 s.steer=clamp(s.steer+motor('turn',axis('d','a'),steering*fine,lag*.52),range)
 let drive=motor('v',axis('w','s'),speed*fine*(before.edge<1?.36:1))
 let dx=drive*Math.sin(s.steer*rad),dz=-drive*Math.cos(s.steer*rad)
 let length=Math.hypot(s.x+dx-s.px,s.z+dz-s.pz)
 s.limit=''
 if(length> (s.m===3?22.75:29.2)||length<(s.m===3?15:19)||Math.abs(s.x+dx)>(s.m===3?.75:5)){
 s.limit='Travel limit';s.v=0
 }else{
 let pivot=Math.atan2(s.x-s.px,s.pz-s.z)
 s.x+=dx;s.z+=dz
 let change=(Math.atan2(s.x-s.px,s.pz-s.z)-pivot)/rad
 s.yaw+=change;s.steer=clamp(s.steer+change,range)}
 s.yaw=clamp(s.yaw+motor('spin',axis('e','q'),rotation*fine),s.m===3?12:50)
 let h=s.h+motor('lift',axis('r','f'),rise*fine)
 if(h<1.65||h>5.65||Math.abs(h-3.55)/length>.10){s.limit='Elevation limit';s.lift=0}else s.h=h
 if(s.time||s.v||s.spin||s.lift||s.turn)s.time+=dt
 let b=metrics(s)
 if(b.edge<0){
 if(!b.aligned||s.v>.105||Math.abs(s.spin)>1.2||Math.abs(s.lift)>.025)s.failed='Unsafe contact'
 else {s.z-=b.edge;s.v=Math.min(0,s.v)}
 }
}
