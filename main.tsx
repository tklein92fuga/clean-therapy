/// <reference types="vite/client" />
import React from 'react'
import {createRoot} from 'react-dom/client'
import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import R from '@dimforge/rapier3d-compat'
import {Radio,Play,Square,Keyboard,Settings2,Volume2,VolumeX,ChevronDown,Scan,Columns2,RotateCcw,Shuffle,Check,Mouse,Layers} from 'lucide-react'
import './style.css'
const root=createRoot(document.querySelector('#root')!)
root.render(<h2>Clean Therapy · Preparing the workbench…</h2>)
await R.init()
const V=T.Vector3,rand=Math.random,scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,6,-6,.05,110),renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true}),canvas=renderer.domElement
document.body.prepend(canvas)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const orbit=new OrbitControls(camera,canvas)
orbit.mouseButtons={LEFT:null as any,MIDDLE:T.MOUSE.PAN,RIGHT:T.MOUSE.ROTATE}
orbit.maxPolarAngle=1.38;orbit.minZoom=.65;orbit.maxZoom=6
const drift=new V(),zoomPointer=new T.Vector2(),movement=new Set<string>()
let zoomGoal:number|null=null,zoomSpeed=0
orbit.panSpeed=1.18
orbit.rotateSpeed=1.08
function stopCamera(){
 movement.clear();drift.setScalar(0);zoomGoal=null;zoomSpeed=0
 orbit.enableDamping=false;orbit.update();orbit.enableDamping=true
}
const trayMode=true
function home(){stopCamera();const x=trayMode?4.65:0;orbit.target.set(x,0,.49);camera.position.set(x+(trayMode?0:1.08),22,12.5);camera.zoom=trayMode?.695:1;camera.updateProjectionMatrix();orbit.update()}
home()
const available=[0,2,3,5,6,7,8],names=['Air','','Vacuum','Tweezers','','Cloth','Puller','Swab','Air dryer'],types=['Dust','Crumbs','Hair','Grease','Fingerprints','Coffee','Soda','Lint'],models=['Harbor 65','Rosewood 60','Glacier 75','Carbon 104']
let state=JSON.parse(localStorage.getItem('therapy4')||'null')||{model:0,volume:.55,quality:1,level:0,unlocked:1},tool=0,panel='',held=false,before=false,testing=false,dirty=false,hover=false,lastSound=0,ctx:AudioContext,noise:AudioBuffer
function save(){localStorage.setItem('therapy4',JSON.stringify(state))}
function sound(i:number){
 if(!state.volume)return
 ctx??=new AudioContext()
 if(!noise){noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);let a=noise.getChannelData(0);for(let j=0;j<a.length;j++)a[j]=rand()*2-1}
 const time=ctx.currentTime,d=[.24,.15,.32,.045,.18,.2,.08,.11,.08,.055,.04][i],freq=[6200,3100,380,4200,7800,950,1800,2300,510,3300,1400][i]*(.91+rand()*.18)
 function play(t:number,h:number,l:number,v:number,tone=false){
 let g=ctx.createGain(),filter=ctx.createBiquadFilter(),src=tone?ctx.createOscillator():ctx.createBufferSource()
 filter.type='bandpass';filter.frequency.value=h;filter.Q.value=i===2?2:.76
 if(src instanceof OscillatorNode){src.frequency.value=h;src.frequency.exponentialRampToValueAtTime(h*.76,t+l);src.connect(g)}
 else{src.buffer=noise;src.connect(filter).connect(g)}
 g.connect(ctx.destination);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v*state.volume,t+l*.12);g.gain.exponentialRampToValueAtTime(.0001,t+l)
 src.start(t,tone?0:rand()*.5);src.stop(t+l)}
 play(time,freq,d,i===2?.52:.22)
 if([3,6,8,9,10].includes(i)){play(time,170+freq*.066,.085,.18,true);play(time+.045,freq*1.6,.035,.16)}
 if(i===2)play(time,123,d,.034,true)
 if(i===4)play(time,1200,.048,.3)
}
// Sweeping water noise plus short rising bubble resonances.
function slosh(power:number,pan:number){
 if(!state.volume)return
 if(!ctx||!noise)sound(5)
 const t=ctx.currentTime,output=ctx.createStereoPanner()
 output.pan.value=T.MathUtils.clamp(pan,-.88,.88);output.connect(ctx.destination)
 for(let i=0;i<2+Math.ceil(power*5);i++){
 const start=t+(i<2?0:rand()*.21),duration=i<2?.32+rand()*.23:.035+rand()*.081
 const g=ctx.createGain(),v=state.volume*power*(i===0?.34:i===1?.097:.026+rand()*.025)
 g.connect(output);g.gain.setValueAtTime(.00001,start);g.gain.linearRampToValueAtTime(v,start+duration*(i<2?.18:.04));g.gain.exponentialRampToValueAtTime(.00001,start+duration)
 if(i<2){
 const src=ctx.createBufferSource(),f=ctx.createBiquadFilter();src.buffer=noise;f.type='bandpass';f.Q.value=.75
 const hz=(i===0?290:1650)*(1+rand()*.75)
 f.frequency.setValueAtTime(hz,start);f.frequency.exponentialRampToValueAtTime(hz*1.83,start+.075);f.frequency.exponentialRampToValueAtTime(hz*.63,start+duration)
 src.connect(f).connect(g);src.start(start,rand()*.35);src.stop(start+duration)
 }else{
 const osc=ctx.createOscillator(),freq=260+rand()**2*1420
 osc.frequency.setValueAtTime(freq,start);osc.frequency.exponentialRampToValueAtTime(freq*(1.12+rand()*.38),start+duration*.62);osc.connect(g);osc.start(start);osc.stop(start+duration)
 }
 }
}
function group(parent:T.Object3D){let g=new T.Group();parent.add(g);return g}
function mesh(p:T.Object3D,geo:T.BufferGeometry,c:any,x=0,y=0,z=0,metal=0){
 let m=new T.Mesh(geo,c.isMaterial?c:new T.MeshStandardMaterial({color:c,roughness:metal?.32:.61,metalness:metal}));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m}
function box(p:T.Object3D,w:number,h:number,d:number,c:any,x=0,y=0,z=0,r=.04,m=0){return mesh(p,new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z,m)}
function rod(p:T.Object3D,a:number,b:number,h:number,c:any,y:number,m=0){return mesh(p,new T.CylinderGeometry(a,b,h,28),c,0,y,0,m)}
function ball(p:T.Object3D,c:any,x:number,y:number,z:number,a:number,b:number,d:number){let o=mesh(p,new T.SphereGeometry(1,14,10),c,x,y,z);o.scale.set(a,b,d);return o}
function line(p:T.Object3D,points:T.Vector3[],r:number,c:any,n=26){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points),n,r,8,false),c)}
function texture(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
 let el=document.createElement('canvas');el.width=w;el.height=h;paint(el.getContext('2d')!);let t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const wood=texture(2048,2048,c=>{
 c.fillStyle='#c59770';c.fillRect(0,0,2048,2048)
 for(let i=0;i<23000;i++){
 let y=rand()*2048,x=rand()*2400-500
 c.strokeStyle=rand()<.52?'#73411e20':'#ffe6b72b';c.lineWidth=rand()**5*5+.42;c.beginPath()
 for(let j=0,l=rand()*720;j<l;j+=12){let u=x+j;c.lineTo(u,y+9*Math.sin(y*.022+u*.005)+3*Math.sin(u*.013+y*.05))}
 c.stroke()}
 for(let j=0;j<180000;j++){c.fillStyle='#613e2125';c.fillRect(rand()*2048,rand()*2048,rand()*4,1)}
})
wood.wrapS=wood.wrapT=T.MirroredRepeatWrapping;wood.repeat.set(4,6);wood.offset.set(.5,.5)
const table=mesh(scene,new T.PlaneGeometry(120,120),new T.MeshStandardMaterial({map:wood}),0,-.02);table.rotation.x=-Math.PI/2;table.castShadow=false
scene.add(new T.HemisphereLight(0xfffaf1,0xe6c6ab,1.64))
let sun=new T.DirectionalLight(0xfff6e8,2.1);sun.position.set(-7,13,-6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-11,right:11,top:10,bottom:-10});sun.shadow.normalBias=.018;sun.shadow.bias=-.0002;sun.shadow.radius=4;scene.add(sun)
const navy=0x284750,ivory=0xfff3da,orange=0xe47740,steel=0xcad3d5
const tools=names.map((_,i)=>{
 let g=new T.Group()
 if(i===0){
 rod(g,.39,.39,1.53,i?0x75b9bc:ivory,1.45);rod(g,.38,.22,.28,steel,.55,.3);rod(g,.22,.22,.3,navy,.28);rod(g,.4,.4,.46,i?ivory:orange,1.5);rod(g,.38,.38,.07,steel,2.23,.4);rod(g,.048,.048,.55,orange,-.12)
 if(i)box(g,.2,.65,.14,orange,.32,.54)
 }else if(i===1){
 for(let j=0;j<60;j++){let b=rod(g,.038,.03,.69+rand()*.09,j%3?0xab7140:0xeac789,.35);b.position.x=(j%15-7)*.053;b.position.z=(Math.floor(j/15)-1.5)*.064;b.rotation.z=b.position.x*.37}
 box(g,.82,.47,.35,steel,0,.89,0,.05,.44);box(g,.81,.45,.34,navy,0,1.31);ball(g,navy,0,1.95,0,.24,.83,.16);rod(g,.24,.24,.08,orange,1.79)
 }else if(i===2){
 const glass=new T.MeshPhongMaterial({color:0xb8edfa,specular:0xffffff,shininess:85,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide})
 for(let m of [rod(g,.31,.16,1.1,glass,.55),rod(g,.42,.42,1.28,glass,1.74)]){m.castShadow=false;m.renderOrder=5}
 for(let [y,r] of [[.035,.175],[1.08,.41],[2.25,.43]])mesh(g,new T.TorusGeometry(r-.016,.028,8,36),navy,0,y,0).rotation.x=Math.PI/2
 rod(g,.43,.43,.105,orange,2.34);rod(g,.42,.42,.49,navy,2.63)
 for(let j=0;j<4;j++)rod(g,.43,.43,.032,0x16262b,2.45+j*.1)
 for(let sign of [-1,1])line(g,[new V(.135*sign,.1,.08),new V(.267*sign,1,.12)],.013,steel)
 }
 else if(i===3||i===6){for(let s of [-1,1])line(g,[new V(.06*s,2.46,0),new V((i===3?.22:.1)*s,1.2,0),new V((i===3?.08:.54)*s,.3,0),new V((i===3?.03:.43)*s,0,0)],i===3?.068:.035,steel)
 box(g,.35,i===3?.86:1.55,.22,i===3?navy:orange,0,2.09,0,.1)}
 else if(i===5){for(let j=0;j<4;j++)box(g,1.6-j*.05,.2,1.17,j%2?0x709ca5:0x8db7bb,0,.1+j*.16,0,.1).rotation.y=j*.04}
 else if(i===7){rod(g,.056,.056,2.25,0xc79462,1.38);for(let y of [.29,2.48])ball(g,ivory,0,y,0,.163,.34,.163)}
 else if(i===8){
 rod(g,.37,.22,.78,navy,.39);rod(g,.24,.24,.1,orange,.05)
 rod(g,.52,.36,.53,ivory,1.03);rod(g,.52,.52,.83,ivory,1.7)
 rod(g,.535,.535,.12,orange,2.1);rod(g,.49,.49,.21,navy,2.26)
 for(let j=0;j<3;j++)rod(g,.502,.502,.025,steel,2.18+.055*j,.38)
 box(g,1.32,.39,.39,navy,-.88,1.54,0,.14).rotation.z=-.2
 box(g,.18,.12,.19,orange,-.68,1.3,0,.04)
 }
 return g})
const preview=new T.Scene(),pc=new T.OrthographicCamera(-1.6,1.6,1.6,-1.6,.1,20)
pc.position.set(0,1,6);pc.lookAt(0,0,0);preview.add(sun.clone(),new T.AmbientLight(0xffffff,1.7))
renderer.setSize(152,152);renderer.setClearColor(0,0)
const icons=tools.map((g,i)=>{let wrap=group(preview);wrap.add(g);g.position.y=i===5?-.35:-1.25;wrap.rotation.z=-.66;if(i===5){wrap.rotation.x=.52;wrap.scale.setScalar(1.46)}
 renderer.render(preview,pc);let url=canvas.toDataURL();preview.remove(wrap);scene.add(g);g.visible=false;return url})
function resize(){let w=innerWidth,h=innerHeight,a=Math.max(model===3?25.1:20.25,(model===2?13.35:12.15)*w/h);camera.left=-a/2;camera.right=a/2;camera.top=a*h/w/2;camera.bottom=-camera.top;camera.updateProjectionMatrix();renderer.setPixelRatio(state.quality?Math.min(devicePixelRatio*1.25,2):.85);renderer.setSize(w,h)}
window.onresize=resize

const board=group(scene),keys:any[]=[],caps:T.Object3D[]=[],bits:any[]=[],world=new R.World({x:0,y:-11,z:0})
let rows=['Esc 1 2 3 4 5 6 7 8 9 0 - = Back:2','Tab:1.5 Q W E R T Y U I O P [ ] \\:1.5','Caps:1.75 A S D F G H J K L ; \' Enter:2.25','Shift:2.25 Z X C V B N M , . / Shift:1.75 ↑','Ctrl:1.25 ◆:1.25 Alt:1.25 _:6.25 Alt Fn Ctrl ← ↓']
let model=state.model;const full=model===3;resize()
if(model===1||full){rows[3]=rows[3].replace('1.75 ↑','2.75');rows[4]=rows[4].split(' Alt Fn')[0]+' Alt:1.25 Fn:1.25 ◆:1.25 Ctrl:1.25'}
else rows=rows.map((r,i)=>r+' '+['Del','Home','PgUp','PgDn','→'][i])
if(model===2)rows.unshift('~ F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 Ins End Del')
if(full){
 rows[0]=rows[0].replace('Esc','~')
 rows=rows.map((r,j)=>r+' gap:0.5 '+[
 'Ins Home PgUp gap:0.5 Num / * -',
 'Del End PgDn gap:0.5 7 8 9 +:1:2',
 'gap:3.5 4 5 6',
 'gap:1 ↑ gap:1.5 1 2 3 Enter:1:2',
 '← ↓ → gap:0.5 0:2 .'
 ][j])
 rows.unshift('Esc gap:1 F1 F2 F3 F4 gap:0.5 F5 F6 F7 F8 gap:0.5 F9 F10 F11 F12 gap:0.5 Prt Scr Pause')
}
const W=full?23:model===1?15:16,H=rows.length+(full?.42:0),base=[navy,0x633f44,0x38435a,0x30333a][model],accent=[orange,0xc58284,0x64afbf,0x537db9][model]
box(board,W+.64,.52,H+.64,base,0,.29,0,.19,.23)
box(board,W+.48,.05,H+.48,0xb6ac92,0,.17,0,.02,.46)
box(board,W+.1,.08,H+.1,0x172327,0,.55)
let shadow=mesh(board,new T.PlaneGeometry(W+2,H+2),new T.MeshBasicMaterial({transparent:true,map:texture(700,300,c=>{c.fillStyle='#280f043c';c.shadowColor='#210e0799';c.shadowBlur=23;c.fillRect(32,34,636,232)})}),.12,0,.15);shadow.rotation.x=-Math.PI/2;shadow.castShadow=false
line(board,[new V(-5,.32,-2),new V(-5,.32,-3.9),new V(-5.65,.18,-4.65),new V(-8,.14,-4.94),new V(-12,.14,-7),new V(-23,.14,-8)],.108,0x213439,90)
for(let j=0;j<9;j++)box(board,.36,.33,.083,j%2?base:0x172529,-5,.32,-H/2-.29-j*.075)
if(full){
 box(board,W+.08,.036,H+.07,0x303237,0,.578,0)
 box(board,W+.18,.245,1.63,0x25282c,0,.13,H/2+1.06,.105)
 for(let n=0;n<3;n++)ball(board,n?0x171b21:0x9bdffc,8.35+n*.62,.647,-2.73,.064,.03,.064)
 const tag=mesh(board,new T.PlaneGeometry(1.48,.43),new T.MeshBasicMaterial({map:texture(360,108,c=>{c.fillStyle='#ced6da';c.font='bold 54px Arial';c.fillText('C A R B O N',9,79)}),transparent:true}),10.49,.64,-2.71)
 tag.castShadow=false;tag.rotation.x=-Math.PI/2
}
rows.forEach((row,j)=>{
 let left=-W/2
 row.split(' ').forEach(token=>{
 let [label,width,height]=token.split(':'),w=Number(width)||1,depth=Number(height)||1,x=left+w/2,z=j-(H-1)/2+(full&&j?.42:0)+(depth-1)/2;left+=w
 if(label==='gap')return
 const pad=full&&x>7.5
 let g=group(board);g.position.set(x,0,z)
 let special=['Esc','Enter'].includes(label),dark=!special&&label!=='_'&&(label.length>1||'◆↑↓←→'.includes(label)),color=special?accent:dark?base:model===2?0xdbe5ed:ivory
 if(full){color=pad?0x1d2128:dark?0x191c21:0x24262c;dark=true}
 let geo=new RoundedBoxGeometry(w-.047,.53,depth-.046,3,.087),pos=geo.attributes.position
 for(let k=0;k<pos.count;k++){let t=pos.getY(k)+.265;pos.setX(k,pos.getX(k)*(1-.32*t/w));pos.setZ(k,pos.getZ(k)*(1-.32*t/depth))}
 geo.computeVertexNormals()
 let cap=mesh(g,geo,color,0,.975);caps.push(cap)
 let key={x,z,w,depth,pad,label,g,press:0,id:keys.length};cap.userData.key=key;keys.push(key)
 if(label!=='_'){
 let map=texture(192,144,c=>{c.fillStyle=dark||special?'#fff5dc':'#19333b';c.font='600 '+(label.length===1?63:label.length>3?36:43)+'px Arial';c.textAlign='center';c.fillText(label,96,92)})
 let legend=mesh(g,new T.PlaneGeometry(.76,.57),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),w>1.3?(label==='Enter'||label==='Back'?1:-1)*(w-1)*.32:0,1.243);legend.rotation.x=-Math.PI/2;legend.castShadow=false}
 box(board,.65,.13,.65,0x303636,x,.665,z)
 box(board,.51,.14,.51,new T.MeshPhongMaterial({color:0xc2c8bc,transparent:true,opacity:.48,shininess:85}),x,.776,z,.045)
 box(board,.38,.07,.38,0x524b3b,x,.754,z)
 for(let sign of [-1,1])box(board,.047,.09,.31,0xc99c54,x+sign*.195,.782,z,.009,.52)
 box(board,.235,.09,.235,accent,x,.83,z,.017)
 for(let s of [0,1])box(board,s?.28:.09,.14,s?.09:.28,accent,x,.9,z,.018)
 if(depth>1)for(const side of [-1,1])box(board,.31,.25,.16,ivory,x,.73,z+side*.69)
 if(w>=2){box(board,w-.57,.052,.06,steel,x,.64,z+.24);for(let s of [-1,1])box(board,.18,.27,.32,ivory,x+s*(w/2-.3),.73,z)}
 })})
const marks=types.map((_,i)=>texture(160,160,c=>{
 c.translate(80,80)
 if(i===4){c.strokeStyle='#58301480';for(let j=4;j<65;j+=5){c.beginPath();c.ellipse(0,0,j*.74,j,0,-2,j*.13);c.stroke()}}
 else for(let j=0;j<2500;j++){let a=rand()*6.28,r=rand()**(i===5?.31:i===6?.63:1.04)*67;c.fillStyle=i===5?'#69290425':i===6?'#a1430821':i===3?'#57310c10':'#87644330';c.fillRect(Math.cos(a)*r*(.8+.15*Math.sin(5*a+i)),Math.sin(a)*r*(.86+.11*Math.cos(3*a)),rand()*8,rand()*7)}
}))
const loose=(i:number)=>[0,1,2,7].includes(i)
const fresh=!state.dirt
if(fresh){
 state.off=[];state.dirt=[]
 for(let i=0;i<8;i++)for(let n=0;n<Math.ceil([143,98,19,42,26,27,24,54][i]*(state.level?.46+state.level*.19:1));n++){
 let k=keys[Math.floor(rand()*keys.length)],under=n<([5,4,1,0,0,1,1,4][i])&&(state.level!==1),gap=!under&&loose(i)&&rand()<.31
 let dx=(rand()-.5)*(k.w-.48),dz=(rand()-.5)*.49
 if(under||gap){dx=(rand()>.5?1:-1)*(k.w/2-.065);dz=rand()*.78-.39}
 let x=k.x+dx,z=k.z+dz
 state.dirt.push({i,id:k.id,under,gap,x,z,ox:x,oz:z,size:rand(),angle:rand()*6.28,hp:1,wet:0})
 }save()}
// Migrate existing jobs once without reducing their displayed progress.
if(fresh||!state.deepDust){
 const remaining=state.dirt.reduce((sum:number,d:any)=>sum+d.hp,0)/state.dirt.length
 for(const k of keys){
  const count=Math.ceil(k.w*(state.level===1?3:state.level===3?7:5))
  for(let n=0;n<count;n++){
   let x=k.x+((Math.floor(n/2)+.18+rand()*.64)/Math.ceil(count/2)-.5)*k.w
   let z=k.z+(n%2?1:-1)*(.345+rand()*.102);if(rand()<.4&&k.w<1.6){x=k.x+(n%2?1:-1)*(k.w/2-.06-rand()*.08);z=k.z+rand()*.8-.4}
   state.dirt.push({i:0,id:k.id,under:true,gap:false,x,z,ox:x,oz:z,size:.18+rand()*.82,angle:rand()*6.28,hp:remaining,wet:0})
  }
 }
 state.deepDust=true;save()
}
// Relocate saved debris once, keeping the remaining cleaning work.
if(fresh||!state.sorted){
 for(const d of state.dirt){
 const k=keys[d.id]
 if(loose(d.i)){
 if(!d.under){
 d.under=rand()<.48;d.gap=!d.under
 const side=rand()<.5?-1:1
 let dx=(rand()-.5)*(k.w-.18),dz=side*(d.under?.385:.499)
 if(d.gap&&Math.abs(k.z+dz)>H/2-.02)dz=-dz
 d.x=d.ox=k.x+dx;d.z=d.oz=k.z+dz;d.angle=(rand()-.5)*.11
 }
 }else{
 d.under=d.gap=false
 d.x=d.ox=k.x+(rand()-.5)*(k.w-.65)
 d.z=d.oz=k.z+(rand()-.5)*.31
 }
 }
 state.sorted=true;state.rinse={};save()
}
const powder=texture(128,128,c=>{
 for(let j=0;j<620;j++){
 let a=rand()*6.28,r=rand()**.7*58
 c.fillStyle=j%3?'#d9c6a890':'#fff4d5ba'
 c.fillRect(64+Math.cos(a)*r,64+Math.sin(a)*r*.55,rand()*4+1,rand()*3+1)
 }
})
// Completed older boards retain their finish. Fresh boards start with a film on every cap.
if(!state.washStages){
 for(const k of keys)if(!state.dirt.some((d:any)=>d.id===k.id&&d.hp>0))state.rinse[k.id]=1
 state.washStages=true;save()
}
function filmLeft(id:number){return 1-(state.rinse[id]||0)}
function heavy(d:any){return (d.i===5||d.i===6)&&d.hp>.24}
function blocked(id:number){return keys[id].stains.some((b:any)=>heavy(b.d))}

// Repeatable fleck and fibre patterns remain attached to the saved deposits.
function seeded(n:number){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
const lintMaps=Array.from({length:9},(_,index)=>texture(256,128,c=>{
 const u=seeded(index*1049)
 for(let j=0;j<1100;j++){
 const x=(u()+u())*118,y=(u()+u())*56
 c.fillStyle=['#e8dccb9e','#746b57aa','#dfcca890','#faf5db99','#3f35286b'][j%5]
 c.fillRect(x,y,1+u()*3,1+u()*3)
 if(j%7===0){
 c.strokeStyle=j%3?'#ece2c59c':'#75634acc';c.lineWidth=.6+u()*1.25;c.beginPath();c.moveTo(x,y)
 c.bezierCurveTo(x+u()*47-29,y+u()*43-23,x+u()*46-21,y+u()*44-22,x+u()*66-31,y+u()*33-15);c.stroke()
 }
 }
}))
for(let d of state.dirt){
 let {i,size:s}=d,o:any
 if(i===1){
 let geo=new T.DodecahedronGeometry(.021+s*.061),p=geo.attributes.position
 for(let j=0;j<p.count;j++){let v=new V().fromBufferAttribute(p,j);v.multiplyScalar(.95+.38*Math.sin(74*v.x+38*v.z));p.setXYZ(j,v.x,v.y,v.z)}
 geo.computeVertexNormals()
 o=mesh(board,geo,[0x914019,0xf6d78e,0xc7964c,0x6e3522,0xecc268,0xd78c32,0xc8802e,0xa7371d][Math.floor(d.angle*1000+1000)%8]);o.scale.set(1.56,.62,.94)
 }
 else if(i===7||i===0){
 const r=(i===7?.44:.37)+s*.45
 o=mesh(board,new T.PlaneGeometry(r,r*(d.gap?.19:.51)),new T.MeshBasicMaterial({map:lintMaps[Math.floor(s*9)],transparent:true,depthWrite:false,side:T.DoubleSide}))
 o.rotation.x=-Math.PI/2;o.castShadow=false
 }
 else if(i===2){
 const curl=seeded(Math.floor(s*1e7)),bend=curl()>.5?1:-1
 const path=Array.from({length:11},(_,n)=>{
 const t=n/10
 return new V((t-.5)*(1.08+s*.76),.018+.046*Math.sin(t*Math.PI),bend*(Math.sin(t*7+s*2)*.13+.055*Math.sin(t*13)+curl()*.024))
 })
 o=line(board,path,.017+s*.006,s>.47?0xffdda7:0xe1b88a,48)
 o.material.emissive.setHex(0x57391d)
 o.userData.strand=new T.CatmullRomCurve3(path).getSpacedPoints(18)
 const edge=line(o,path,.026+s*.006,0x211409,48)
 edge.material.side=T.BackSide;edge.castShadow=false
 }
 else{let r=i===0?.12+s*.29:.27+s*.42;o=mesh(board,new T.PlaneGeometry(r,r),new T.MeshBasicMaterial({map:d.under&&i===0?powder:marks[i],transparent:true,depthWrite:false}));o.rotation.x=-Math.PI/2;o.castShadow=false}
 if(d.gap){o.scale.z*=.31;if(i===1)o.scale.multiplyScalar(.72)}
 o.rotation.order='YXZ';o.rotation.y=d.under&&i===0?d.angle*.31-.86:d.angle;bits.push({o,d,scale:o.scale.clone()})
}
// Each stain carries a thin, uneven crust in the local coordinates of its cap.
// Mottled skin oils and dried spill edges follow each key's rounded top.
function patina(k:any){
 const w=Math.round(192*(k.w-.27)/.73),u=seeded(k.id*81731+224)
 return texture(w,192,c=>{
 c.beginPath();c.roundRect(2,2,w-4,188,18);c.clip()
 const lx=w*(.3+u()*.4),ly=55+u()*78,phase=u()*7,edge=u()<.38
 const dark=k.cleanColor.r<.25
 for(let j=0;j<w*81;j++){
 const x=u()*w,y=u()*192,dx=x-lx,dy=y-ly
 const distance=Math.hypot(dx,dy),rim=Math.min(x,w-x,y,192-y)
 const cloud=.52+.16*Math.sin(x*.071+y*.044+phase)+.11*Math.sin(y*.19-x*.081)+.13*Math.cos(y*.034-x*.026+phase)
 const contact=edge?Math.max(0,1-rim/49):Math.exp(-distance*distance/5900)
 if(u()>cloud*(contact+.18)+.14*Math.exp(-rim/8))continue
 c.fillStyle=dark?['#c2af8c','#ead7b4','#806549'][j%3]:['#765735','#332923','#997f57','#5b3820'][j%4]
 c.globalAlpha=.13+u()*.56
 const r=.45+u()**3*3
 c.fillRect(x,y,r,r*(.5+u()))
 }
 for(let j=0;j<8;j++){
 const x=u()*w,y=u()*192
 c.beginPath();c.ellipse(x,y,1+u()*7,2+u()*6,u()*3,0,Math.PI*2);c.strokeStyle='#733815';c.globalAlpha=.23;c.lineWidth=1+u();c.stroke()
 }
 })
}
for(const k of keys){
 k.cleanColor=k.g.children[0].material.color.clone()
 k.stains=bits.filter(b=>b.d.id===k.id&&!loose(b.d.i))
 if(k.stains.length){
 k.film=mesh(k.g,new T.PlaneGeometry(k.w-.27,k.depth-.267),new T.MeshBasicMaterial({map:patina(k),transparent:true,depthWrite:false}),0,1.246)
 k.film.rotation.x=-Math.PI/2;k.film.castShadow=false;k.film.renderOrder=1
 }
 for(const b of k.stains){
 const d=b.d,geo=new T.SphereGeometry(1,36,12,0,Math.PI*2,0,Math.PI/2),p=geo.attributes.position
 for(let j=0;j<p.count;j++){
 let x=p.getX(j),z=p.getZ(j),a=Math.atan2(z,x),r=Math.hypot(x,z)
 let edge=.84+.1*Math.sin(a*5+d.angle)+.06*Math.sin(a*9)
 let h=p.getY(j)*(.47+.5*Math.exp(-((r-.78)**2)*70)+.12*Math.sin(x*14+z*9))
 p.setXYZ(j,x*edge,h,z*edge);geo.attributes.uv.setXY(j,.5+x*.48,.5+z*.48)
 }
 geo.computeVertexNormals()
 b.crust=mesh(k.g,geo,new T.MeshStandardMaterial({color:d.i===5?0x83461e:d.i===6?0xaf662d:0x997045,transparent:true,roughness:.48,depthWrite:false}),d.x-k.x,1.249,d.z-k.z)
 const grain=seeded(k.id+Math.floor(d.size*1451))
 b.crust.material.map=texture(128,128,c=>{
 for(let j=0;j<1600;j++){
 const a=grain()*6.28,r=grain()**.48*62,x=64+Math.cos(a)*r,y=64+Math.sin(a)*r
 c.fillStyle=j%3?'#d8c6a9ab':'#ffffffae';c.fillRect(x,y,grain()*4,grain()*4)
 }
 })
 b.crust.renderOrder=2;b.crust.castShadow=false
 }
}
// Fine fragments share one draw call. Every cluster belongs to a removable piece.
const chips=bits.filter(b=>b.d.i===1||b.d.i===0)
const grit=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.88}),chips.length*17)
grit.frustumCulled=false;board.add(grit)
const chipDummy=new T.Object3D()
chips.forEach((b,index)=>{
 const u=seeded(511+index*327)
 b.specks=Array.from({length:17},(_,j)=>{
 const a=u()*6.28,r=u()**.76*(b.d.i===1?.36:.29)
 grit.setColorAt(index*17+j,new T.Color((b.d.i===1?[0xf4d590,0xdfa454,0x71391e,0xf8e3b2,0xa85c15]:[0x91836f,0xe0d5c1,0xcbbd96,0x736456,0x514b43])[j%5]))
 return [Math.cos(a)*r,Math.sin(a)*r,.004+u()**2*(b.d.i===1?.031:.014),a]
 })
})
function scatter(before:boolean){
 chips.forEach((b,index)=>{
 const d=b.d,p=b.o.position,small=d.gap&&(before||!state.off.includes(d.id))
 const h=b.o.visible&&!b.body&&!b.suction?Math.sqrt(before?1:d.hp):0
 b.specks.forEach(([x,z,r,a]:number[],j:number)=>{
 chipDummy.position.set(p.x+x,small?1.098:.608+r,p.z+z*(small?.19:1))
 chipDummy.rotation.set(a*.2,a,0);chipDummy.scale.set(1.43*r*h,.69*r*h,r*h)
 chipDummy.updateMatrix();grit.setMatrixAt(index*17+j,chipDummy.matrix)
 })
 })
 grit.instanceMatrix.needsUpdate=true
}
let ray=new T.Raycaster(),pointer=new T.Vector2(),point=new V(),prev=new V(),target:any,hit=false,elapsed=0,stamp=0,particles:any[]=[]
// Pick the closest point on an exposed hair, including the ends.
const hairs=bits.filter(b=>b.d.i===2)
type Pull={b:any,rest:T.Vector3[],nodes:T.Vector3[],old:T.Vector3[],grip:number,anchor:number,
 start:T.Vector2,goal:T.Vector3,tip:T.Vector3,axis:T.Vector3,amount:number,phase:'pull'|'snap'|'return',age:number,taut:number}
let pull:Pull|null=null
function pickHair(){
 let best=13,found:{b:any,index:number,rest:T.Vector3[]}|null=null
 for(const b of hairs){
 if(!b.o.visible||!b.d.hp)continue
 b.o.updateWorldMatrix(true,false)
 const rest=b.o.userData.strand.map((p:T.Vector3)=>p.clone().applyMatrix4(b.o.matrixWorld))
 for(let i=0;i<rest.length;i++){
 const p=rest[i].clone().project(camera),dist=Math.hypot((p.x-pointer.x)*innerWidth/2,(p.y-pointer.y)*innerHeight/2)
 if(dist<best){best=dist;found={b,index:i,rest}}
 }
 }
 return found
}
function startPull(e:PointerEvent){
 const found=pickHair()
 if(!found)return false
 const {b,rest,index:grip}=found
 pull={b,rest,nodes:rest.map(p=>p.clone()),old:rest.map(p=>p.clone()),grip,anchor:-1,
 start:pointer.clone(),goal:rest[grip].clone(),tip:rest[grip].clone(),axis:new V(),amount:0,phase:'pull',age:0,taut:0}
 held=true;canvas.setPointerCapture(e.pointerId);tip='';sound(3);ui();return true
}
function tug(p:Pull){
 const shift=new V((pointer.x-p.start.x)*camera.right/camera.zoom,(pointer.y-p.start.y)*camera.top/camera.zoom,0).applyQuaternion(camera.quaternion)
 const distance=shift.length()
 if(p.anchor<0&&distance>.075){
 const end=p.rest.length-1
 p.anchor=p.grip<5?end:p.grip>end-5?0:shift.dot(p.rest[end].clone().sub(p.rest[0]))>0?0:end
 }
 p.axis.copy(shift).normalize()
 // Lift toward the camera while preserving the cursor's projected contact point.
 const lift=Math.min(1,distance*1.1)
 p.goal.copy(p.rest[p.grip]).add(shift.clampLength(0,2.4)).addScaledVector(camera.getWorldDirection(new V()),-lift)
 p.goal.y=Math.max(p.goal.y,p.rest[p.grip].y+lift*.43)
}
function releasePull(cancel=false){
 const p=pull
 if(!p||p.phase!=='pull')return
 if(!cancel)tug(p)
 // Fast flicks can cross the release threshold between rendered frames.
 if(!cancel&&p.anchor>=0&&strain(p,p.goal)>=1)return
 p.phase='return';p.age=0;held=false
}
function strain(p:Pull,at:T.Vector3){
 if(p.anchor<0)return 0
 let length=0
 for(let j=Math.min(p.grip,p.anchor);j<Math.max(p.grip,p.anchor);j++)length+=p.rest[j].distanceTo(p.rest[j+1])
 return Math.max(0,(at.distanceTo(p.rest[p.anchor])-length)/(.69+p.b.d.size*.39))
}
function finishPull(p:Pull){
 p.b.o.visible=p.phase!=='snap'
 if(p.phase==='snap'){p.b.d.hp=0;dirty=true;save()}
 held=false;pull=null;ui()
}
const strandShell=group(scene)
const strandMeshes=[.024,.036].map((r,i)=>{
 const tube=mesh(strandShell,new T.TubeGeometry(new T.LineCurve3(new V(),new V(1,0,0)),48,r,8),new T.MeshStandardMaterial({color:i?0x321f13:0xffdfa1,side:i?T.BackSide:T.FrontSide}))
 tube.frustumCulled=false;tube.castShadow=false;return tube
})
strandShell.visible=false
function shapeStrand(p:Pull){
 const curve=new T.CatmullRomCurve3(p.nodes),frames=curve.computeFrenetFrames(48,false)
 const center=new V(),n=new V()
 for(let j=0;j<=48;j++){
 curve.getPointAt(j/48,center)
 for(let i=0;i<=8;i++){
 const a=i*Math.PI/4
 n.copy(frames.normals[j]).multiplyScalar(-Math.cos(a)).addScaledVector(frames.binormals[j],Math.sin(a))
 for(const m of strandMeshes){
 const r=(m.geometry as T.TubeGeometry).parameters.radius*(1-.18*p.amount),k=j*9+i
 m.geometry.attributes.position.setXYZ(k,center.x+n.x*r,center.y+n.y*r,center.z+n.z*r)
 m.geometry.attributes.normal.setXYZ(k,n.x,n.y,n.z)
 }
 }
 }
 for(const m of strandMeshes){m.geometry.attributes.position.needsUpdate=true;m.geometry.attributes.normal.needsUpdate=true}
}
function animatePull(p:Pull,dt:number){
 if(tool!==3||before||panel||testing)releasePull(true)
 p.age+=dt
 if(p.phase==='pull'){
 if(held)tug(p)
 p.tip.lerp(p.goal,1-Math.exp(-dt*24))
 p.amount=Math.min(1,strain(p,p.tip))
 p.taut=p.amount>.985?p.taut+dt:0
 if(p.taut>.085){
 p.phase='snap';p.age=0;sound(9);burst(p.rest[p.anchor],0xf6d8a2)
 for(let j=0;j<p.nodes.length;j++)p.old[j].copy(p.nodes[j]).addScaledVector(p.nodes[j].clone().sub(p.tip),.065)
 }
 }else if(p.phase==='snap'){
 p.tip.addScaledVector(p.axis,dt*4*Math.exp(-p.age*12));p.tip.y+=dt*(1.3+6*Math.exp(-p.age*16))
 p.amount*=Math.exp(-dt*13)
 }else p.amount*=Math.exp(-dt*15)
 // Verlet integration with fixed grip and snag, distance constraints and elastic recoil.
 const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps,delta=new V()
 const fixed=(j:number)=>p.phase!=='return'&&(j===p.grip||p.phase==='pull'&&j===p.anchor)
 for(let step=0;step<steps;step++){
 for(let j=0;j<p.nodes.length;j++){
 const pos=p.nodes[j],old=p.old[j]
 if(fixed(j)){pos.copy(j===p.grip?p.tip:p.rest[j]);old.copy(pos);continue}
 delta.copy(pos).sub(old).multiplyScalar(Math.exp(-h*(p.phase==='return'?17:6)))
 old.copy(pos);pos.add(delta)
 if(p.phase==='return')pos.lerp(p.rest[j],Math.min(1,330*h*h))
 else{
 pos.y-=h*h*7
 if(p.phase==='pull'){pos.y=Math.max(p.rest[j].y,pos.y);pos.lerp(p.rest[j],h*h*21*(1-p.amount))}
 }
 }
 for(let pass=0;pass<8;pass++)for(let j=1;j<p.nodes.length;j++){
 const a=p.nodes[j-1],b=p.nodes[j],len=delta.copy(b).sub(a).length()||.0001
 const freeA=!fixed(j-1),freeB=!fixed(j)
 delta.multiplyScalar((len-p.rest[j-1].distanceTo(p.rest[j]))/len*(freeA&&freeB?.5:1))
 if(freeA)a.add(delta)
 if(freeB)b.sub(delta)
 }
 if(p.phase==='pull'&&p.anchor>=0){
 const count=Math.abs(p.grip-p.anchor),sign=Math.sign(p.grip-p.anchor)
 for(let j=1;j<count;j++){
 const i=p.anchor+sign*j,t=j/count
 delta.lerpVectors(p.rest[p.anchor],p.tip,t)
 delta.z+=.012*Math.sin(95*elapsed+j*.28)*Math.sin(t*Math.PI)*p.amount
 p.nodes[i].lerp(delta,Math.min(1,p.amount*1.5))
 }
 }
 }
 if(p.phase==='return'&&p.age>.18)for(let j=0;j<p.nodes.length;j++)p.nodes[j].lerp(p.rest[j],Math.min(1,(p.age-.18)*8))
 if(p.phase!=='pull'&&p.age>.31){finishPull(p);return}
 shapeStrand(p)
 const meter=document.getElementById('tension')
 if(meter)meter.style.transform='scaleX('+p.amount+')'
}
function aim(){
 ray.setFromCamera(pointer,camera)
 inPool=!!(trayMode&&overPool())
 const mat=trayMode&&!inPool?matPoint():null
 onMat=!!mat
 if(mat){target=null;point.copy(mat);hit=tool===8;return}
 if(inPool){target=null;hit=true;point.copy(basinPoint);return}
 let result=ray.intersectObjects(caps.filter(o=>!state.off.includes(o.userData.key.id)),false)[0]
 target=result?.object.userData.key
 if(result)point.copy(result.point)
 else {ray.ray.intersectPlane(new T.Plane(new V(0,1,0),-.65),point);target=keys.find(k=>Math.abs(k.x-point.x)<k.w/2&&Math.abs(k.z-point.z)<k.depth/2)}
 hit=!!target
}
function burst(p:T.Vector3,c:number){
 for(let j=0;j<5;j++){let o=ball(scene,c,p.x,p.y+.03,p.z,.019,.019,.019);particles.push({o,v:new V(rand()*2-1,rand()*2,rand()*2-1),life:.28})}}
function collect(b:any){b.d.hp=0;dirty=true;if(loose(b.d.i)&&elapsed-stamp>.095){stamp=elapsed;sound(10);burst(b.o.position,0xffdfa0)}}
const tub=group(scene)
tub.visible=false
box(tub,W+1.6,.42,H+1.6,0xe3f5ee,0,.24,0,.2)
for(let sign of [-1,1]){
 box(tub,W+1.6,1.18,.24,ivory,0,.66,sign*(H/2+.69),.115)
 box(tub,.24,1.18,H+1.4,ivory,sign*(W/2+.69),.66,0,.115)
}
const water=box(tub,W+1.18,.62,H+1.18,new T.MeshPhongMaterial({transparent:true,depthWrite:false,color:0x50c4e1,opacity:.57,shininess:90}),0,.784,0,.08)
water.castShadow=false
// Instanced soap films with a bright rim and two reflected highlights.
const foamCount=460,foam=new T.InstancedMesh(new T.SphereGeometry(1,14,10),new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 vertexShader:'varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 n;void main(){vec3 v=normalize(n);float rim=pow(1.-abs(v.z),1.6);float glint=smoothstep(.957,.995,dot(v,normalize(vec3(-.4,.51,.76))))+.55*smoothstep(.97,.999,dot(v,normalize(vec3(.55,-.7,.45))));vec3 tint=mix(vec3(.62,.95,1.),vec3(1.,.84,.96),.5+.5*sin(v.z*16.));gl_FragColor=vec4(mix(tint,vec3(1.),glint),.13+rim*.98+glint);}'
}),foamCount)
foam.renderOrder=6;foam.frustumCulled=false;tub.add(foam)
const fm=new T.Object3D()
const suds=Array.from({length:foamCount},(_,i)=>{
 const j=Math.floor(i/14),a=j*2.4
 return {x:Math.sin(a)*(W/2+.18)+(rand()-.5)*.63,z:Math.cos(a)*(H/2+.19)+(rand()-.5)*.63,r:.026+rand()**3*.114,vx:0,vz:0,life:i<290?100:0}
})
let foamIndex=290
function floatCaps(dt:number){
 const batch=state.inWater.map((id:number)=>keys[id])
 for(const k of batch){
 const p=k.float.position,v=k.v
 v.x+=dt*.25*Math.sin(elapsed*1.62+k.id);v.z+=dt*.2*Math.cos(elapsed*1.3+k.id*2)
 v.multiplyScalar(Math.exp(-dt*2.5)).clampLength(0,3.8)
 p.addScaledVector(v,dt)
 k.spin*=Math.exp(-dt*3)
 const maxYaw=(batch.length>20?.085:.37)/k.w
 k.yaw=T.MathUtils.clamp(k.yaw+(k.spin-k.yaw*.045)*dt,-maxYaw,maxYaw)
 k.dip*=Math.exp(-dt*6)
 p.y=.032+.037*Math.sin(elapsed*2.7+k.id*.9)-k.dip
 k.float.rotation.set(.019*Math.cos(elapsed*2+k.id)/k.w,k.turn+k.yaw,.025*Math.sin(elapsed*2.3+k.id)/k.w,'YXZ')
 }
 // Separate neighboring caps and transfer their momentum, with lighter caps moving farther.
 for(let pass=0;pass<4;pass++)for(let i=0;i<batch.length;i++){
 const a=batch[i],p=a.float.position
 for(let j=i+1;j<batch.length;j++){
 const b=batch[j],q=b.float.position,dx=(a.w+b.w)/2-.015-Math.abs(q.x-p.x),dz=(a.depth+b.depth)/2-.015-Math.abs(q.z-p.z)
 if(dx<=0||dz<=0)continue
 const axis=dx<dz?'x':'z',sign=q[axis]>=p[axis]?1:-1,f=b.w/(a.w+b.w),push=sign*Math.min(dx,dz)
 p[axis]-=push*f;q[axis]+=push*(1-f)
 const impulse=Math.max(0,(a.v[axis]-b.v[axis])*sign)*1.12*sign
 a.v[axis]-=impulse*f;b.v[axis]+=impulse*(1-f)
 }
 for(const axis of ['x','z']){
 const bound=axis==='x'?(W-a.w)/2+.43:(H-a.depth)/2+.43
 if(Math.abs(p[axis])>bound){p[axis]=Math.sign(p[axis])*bound;a.v[axis]*=-.36}
 }
 }
 suds.forEach((b,j)=>{
 if(j>=290)b.life=Math.max(0,b.life-dt)
 b.x+=b.vx*dt;b.z+=b.vz*dt;b.vx*=Math.exp(-dt*1.9);b.vz*=Math.exp(-dt*1.9)
 fm.position.set(T.MathUtils.clamp(b.x+.055*Math.sin(elapsed+j),-W/2-.45,W/2+.45),1.119+.013*Math.sin(j+elapsed*2),T.MathUtils.clamp(b.z,-H/2-.45,H/2+.45))
 fm.scale.setScalar(b.r*Math.min(1,b.life*3));fm.updateMatrix();foam.setMatrixAt(j,fm.matrix)
 })
 foam.instanceMatrix.needsUpdate=true
}
const washMarkers=keys.map(k=>{
 const m=mesh(tub,new T.RingGeometry(.234,.324,36),new T.MeshBasicMaterial({color:0xff813e,depthTest:false,transparent:true}),0,1.35,0)
 const rim=mesh(m,new T.RingGeometry(.318,.374,28),new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthTest:false}));rim.renderOrder=9;rim.castShadow=false
 m.rotation.x=-Math.PI/2;m.renderOrder=10;m.castShadow=false;return m
})
const ripples=Array.from({length:5},()=>{let o=mesh(tub,new T.RingGeometry(.96,1,52),new T.MeshBasicMaterial({transparent:true,color:0xffffff,depthWrite:false}));o.rotation.x=-Math.PI/2;o.castShadow=false;o.visible=false;return o})
let splash=0
function pending(id:number){return (state.rinse[id]||0)<1||bits.some(b=>b.d.id===id&&!loose(b.d.i)&&b.d.hp>0)}
// The basin uses local units so floating and scrubbing work at any camera zoom.
const tray=group(scene),trayCenter=W/2+5.23
box(tray,8.52,.23,7.77,navy,trayCenter,.115,0,.11)
box(tray,8.24,.08,7.47,0x57736d,trayCenter,.23,0)
state.inWater=(state.inWater||[]).filter((id:number)=>state.off.includes(id))
state.moisture??={}
let onMat=false,inPool=false
function matPoint(){
 const p=ray.ray.intersectPlane(new T.Plane(new V(0,1,0),-.54),new V())
 return p&&Math.abs(p.x-trayCenter)<4.2&&p.z>=-3.85&&p.z<tub.position.z-(H+1.6)*scalePool/2+.1?p:null
}
const beads=new T.InstancedMesh(new T.SphereGeometry(1,10,7),new T.MeshPhongMaterial({color:0x65c9f8,shininess:110,specular:0xffffff}),keys.length*8)
beads.frustumCulled=false;tray.add(beads)
const bead=new T.Object3D()
function updateBeads(){
 let count=0
 for(const k of trayKeys){
 const wet=state.moisture[k.id]||0
 if(!wet)continue
 for(let j=0;j<8;j++){
 bead.position.set(Math.sin(7*j+1)*(k.w-.48)*.46,1.263,Math.cos(j*2.7)*.255)
 bead.position.multiplyScalar(k.trayScale).add(k.g.position)
 const r=k.trayScale*(.045+.029*Math.abs(Math.cos(j)))*Math.sqrt(wet)
 bead.scale.set(r,r*.68,r);bead.updateMatrix();beads.setMatrixAt(count++,bead.matrix)
 }}
 beads.count=count;beads.instanceMatrix.needsUpdate=true
}
function dryMat(dt:number){
 for(const k of trayKeys){
 const wet=state.moisture[k.id]
 if(!wet)continue
 const r=Math.hypot(Math.max(0,Math.abs(point.x-k.slot.x)-(k.w-1)*k.trayScale*.5),point.z-k.slot.z)
 if(r>.79)continue
 const next=Math.max(0,wet-dt*.72*(1-.6*r))
 state.moisture[k.id]=next;dirty=true
 if(Math.floor(wet*5)!==Math.floor(next*5))burst(new V(k.slot.x,.71,k.slot.z),0xc2ecff)
 if(!next){sound(10);tip='Dry · Click the cap to refit';tipUntil=elapsed+1.6;save();ui()}
 }
}
const basinPoint=new V(),scalePool=8.28/(W+1.6)
tub.scale.setScalar(scalePool)
tub.position.set(trayCenter,.27,3.8-(H+1.6)*scalePool/2)
const basinPlane=new T.Plane(new V(0,1,0),-(tub.position.y+1.23*scalePool))
function overPool(){
 ray.setFromCamera(pointer,camera)
 if(!ray.ray.intersectPlane(basinPlane,basinPoint))return false
 basinPoint.sub(tub.position).divideScalar(scalePool)
 return Math.abs(basinPoint.x)<W/2+.73&&Math.abs(basinPoint.z)<H/2+.73
}
function immerse(k:any){
 const f=k.float=new T.Object3D()
 f.position.copy(basinPoint)
 f.position.x=T.MathUtils.clamp(f.position.x,-(W-k.w)/2,(W-k.w)/2)
 f.position.z=T.MathUtils.clamp(f.position.z,-H/2+.4,H/2-.4)
 f.position.y=0
 k.v=new V(rand()-.5,0,rand()-.5);k.spin=k.dip=0;k.yaw=(rand()-.5)*.4/k.w
 k.turn=k.w===1&&k.depth===1?Math.floor(rand()*4)*Math.PI/2:Math.floor(rand()*2)*Math.PI
 k.finishedAt=0
}
function fitCap(k:any){
 const id=k.id
 if(pending(id)||state.inWater.includes(id)||state.moisture[id])return
 state.off=state.off.filter((n:number)=>n!==id)
 trayKeys=trayKeys.filter(q=>q!==k)
 k.g.position.set(k.x,.59,k.z);k.g.rotation.set(0,0,0);k.g.scale.setScalar(1)
 tip='';sound(6)
 if(!state.off.length)held=false
 save();ui()
}
let trayKeys:any[]=[]
function packTray(){

 for(const id of state.inWater)if(!keys[id].float){basinPoint.set((rand()-.5)*W,0,(rand()-.5)*H);immerse(keys[id])}
 trayKeys=state.off.filter((id:number)=>!state.inWater.includes(id)).map((id:number)=>keys[id])


 const u=seeded(state.traySeed??=Math.floor(rand()*1e8))
 for(let i=trayKeys.length-1;i>0;i--){const j=Math.floor(u()*(i+1));[trayKeys[i],trayKeys[j]]=[trayKeys[j],trayKeys[i]]}
 const rows:any[][]=[[]];let width=0
 for(const k of trayKeys){
 if(width+Math.max(k.w,k.depth)>12){rows.push([]);width=0}
 rows[rows.length-1].push(k);width+=Math.max(k.w,k.depth)
 }
 const freeHeight=tub.position.z-(H+1.6)*scalePool/2+3.46,scale=Math.min(.65,freeHeight/rows.length)
 rows.forEach((row,j)=>{
 let x=trayCenter-row.reduce((n,k)=>n+Math.max(k.w,k.depth),0)*scale/2
 for(const k of row){
 k.slot=new V(x+scale*Math.max(k.w,k.depth)/2,.27-.71*scale,-3.56+freeHeight/2+(j-(rows.length-1)/2)*scale)
 k.trayScale=scale;k.tilt=(k.depth>1?Math.PI/2:0)+(u()-.5)*.084/k.w;x+=Math.max(k.w,k.depth)*scale
 }
 })
}
function moveCap(k:any){
 const id=k.id
 held=false;testing=false;tip=''
 if(state.inWater.includes(id)){
 if(pending(id))return
 state.inWater=state.inWater.filter((n:number)=>n!==id)
 k.float=null;state.moisture[id]=1;tool=8;packTray();slosh(.4,.55)
 }else if(pending(id)){
 // Scatter into free water without disturbing the caps already being scrubbed.
 basinPoint.set(0,0,0)
 let best=-Infinity
 for(let n=0;n<40&&state.inWater.length;n++){
 const x=(rand()-.5)*(W-k.w),z=(rand()-.5)*(H-1)
 const gap=Math.min(...state.inWater.map((j:number)=>{
 const other=keys[j],p=other.float.position
 return Math.max(Math.abs(x-p.x)-(k.w+other.w)/2,Math.abs(z-p.z)-1)
 }))
 if(gap>best){best=gap;basinPoint.set(x,0,z)}
 if(gap>.33)break
 }
 state.inWater.push(id);trayKeys=trayKeys.filter(q=>q!==k)
 immerse(k);tool=blocked(id)?7:5;slosh(.75,.55)
 }else{fitCap(k);return}
 save();ui()
}
function scrub(dt:number){
 const delta=point.clone().sub(prev).clampLength(0,.52),length=delta.length();prev.copy(point)
 if(length<.002)return
 // Limit progress per second as well as per stroke, so a fast swipe cannot erase a mark.
 const wipe=Math.min(length,.12+dt*6)
 if(elapsed-lastSound>.145){
 slosh(.32+length*1.23,point.x/W*1.65);lastSound=elapsed
 for(let j=0;j<12;j++){
 const b=suds[foamIndex++];if(foamIndex===foamCount)foamIndex=290
 b.x=point.x+(rand()-.5)*1.65;b.z=point.z+(rand()-.5)*1.42;b.vx=delta.x*1.4+rand()-.5;b.vz=delta.z*1.4+rand()-.5;b.life=.65+rand()*2.2
 }
 const o=ripples[splash++%5];o.position.set(point.x,1.123,point.z);o.userData.born=elapsed;o.visible=true}
 for(let id of state.inWater){
 const k=keys[id],p=k.float.position
 if(Math.hypot(Math.max(0,Math.abs(point.x-p.x)-(k.w-1)/2),point.z-p.z)<(tool===7?.65:.91)){
 k.v.multiplyScalar(tool===7?.56:.78).addScaledVector(delta,(tool===7?.77:2.1)/Math.sqrt(k.w))
 k.spin+=((p.x-point.x)*delta.z-(p.z-point.z)*delta.x)*2.8/k.w
 k.dip=Math.min(.087,k.dip+length*.18)
 if(tool===5&&!blocked(id))state.rinse[id]=Math.min(1,(state.rinse[id]||0)+wipe*.18)
 dirty=true
 }}
 for(const id of state.inWater)for(const b of keys[id].stains){
 const d=b.d,k=keys[id],spot=new V(d.x-k.x,1.25,d.z-k.z).applyQuaternion(k.float.quaternion).add(k.float.position),r=Math.hypot(spot.x-point.x,spot.z-point.z)
 if(tool===7&&heavy(d)&&r<.44){
 const h=d.hp;d.hp=Math.max(.24,h-length*.36*(1-r/.49));dirty=true
 if(Math.floor(h*6)>Math.floor(d.hp*6)){burst(b.o.position,0xb48454);sound(7)}
 }else if(tool===5&&!blocked(id)&&r<.94&&d.hp>0){d.hp=Math.max(0,d.hp-wipe*(d.i>=5?.049:.19));dirty=true}
 }
 
}
function clean(dt:number){
 if(tool===8){if(onMat)dryMat(dt);return}
 if(inPool){if(tool===5||tool===7)scrub(dt);return}
 
 let move=point.clone().sub(prev),speed=Math.min(1,move.length()*5+.18)
 if(elapsed-lastSound>.084){if(tool!==0)sound(tool);lastSound=elapsed;if(tool===0)burst(point,0xd4f5ff)}
 let nearest:any,min=.56,acted=false,suggest=""
 for(let b of bits){
 let {d,o}=b;if(!o.visible||!d.hp||b.body||b.suction||(!loose(d.i)&&state.off.includes(d.id)))continue
 let x=d.x-point.x,z=d.z-point.z,r=Math.hypot(x,z)
 if(r>[1.48,.93,1.63,.56,1.12,1,0,.53,1.05][tool])continue
 const packed=d.under&&d.i===0, tangled=d.i===2, stuck=d.i===7&&(d.gap||d.under)
 const advice=tangled?'Drag hair with tweezers':stuck?'Vacuum the lint':packed?'Hold air over packed dust':loose(d.i)?'Try air or vacuum':heavy(d)?'Use the swab on raised stains':'Wipe with the cloth'
 if(!suggest||r<.4)suggest=advice
 if((tool===0||tool===2)&&tangled)continue
 if(tool===3&&loose(d.i)&&!tangled&&r<min){acted=true;nearest=b;min=r;continue}
 if(tool===0&&loose(d.i)){
 acted=true
 b.pressure=(b.pressure||0)+dt*(1-.37*r)
 b.wind=elapsed
 if(b.pressure<.32+d.size*.36+(packed?.37:stuck?.54:0))continue
 b.pressure=0
 let body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(d.x,o.position.y,d.z))
 world.createCollider(R.ColliderDesc.ball(.035),body)
 body.setLinvel({x:6*x/(r+.07)+2,y:1+rand()*2,z:6*z/(r+.07)-2},true);b.body=body;b.age=0;dirty=true;continue}
 if(tool===2&&loose(d.i)){
 acted=true;b.pull=(b.pull||0)+dt
 if(b.pull>.14+r*.12){
 if(o.material.transparent)o.material.side=T.DoubleSide;b.suction=.001;b.from=o.position.clone();scene.add(o);b.pull=0
 }
 continue}

 let rate=0

 if(tool===5&&!loose(d.i)){
 if(blocked(d.id)){suggest="Wear down the raised stain with the swab first";continue}
 const travel=Math.min(.48,move.length())
 rate=travel*(d.wet?.22:d.i>=5?.085:.146)/Math.max(.001,dt)
 if(!travel)suggest='Rub back and forth to lift stains'
 }
 if(tool===7&&heavy(d)){
 const travel=Math.min(.24,move.length()),pressure=Math.max(0,1-r/.49)
 rate=Math.min(d.hp-.24,travel*pressure*.36)/Math.max(.001,dt)
 if(rate&&Math.floor(d.hp*5)>Math.floor((d.hp-rate*dt)*5)){burst(o.position,0xb48454);sound(10)}
 if(!rate)suggest='Scrub across the raised stain'
 }


 
 if(rate){acted=true;dirty=true;d.hp=tool===7?Math.max(.24,d.hp-dt*rate):d.hp-dt*rate;if(d.hp<=0)collect(b)}
 }
 if(!acted&&suggest&&elapsed>tipUntil){tip=suggest;tipUntil=elapsed+1.6;ui()}
 if(nearest){collect(nearest);held=false}
 prev.copy(point)
}
function press(k:any){if(k&&!state.off.includes(k.id)){k.press=elapsed+.12;sound(9)}}
function locate(e:PointerEvent){pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);hover=true}
canvas.onpointermove=e=>{locate(e);if(pull&&pull.phase==='pull'&&held)tug(pull)}
canvas.onpointerleave=()=>{hover=false;held=false}
// Wait briefly for the second mouse button before committing a tool action.
let queued:PointerEvent|null=null,panPair=false,panX=0,panY=0,clickTimer=0
function commitLeft(){
 const e=queued;queued=null;clearTimeout(clickTimer)
 if(e&&!panPair)beginLeft(e)
}
function pairStart(e:MouseEvent){
 if(panPair)return
 queued=null;clearTimeout(clickTimer);panPair=true;panX=e.clientX;panY=e.clientY
 releasePull(true);held=false;stopCamera();canvas.style.cursor='grabbing'
}
canvas.onpointerdown=e=>{
 if(e.button!==0)return
 if(e.pointerType!=='mouse'){beginLeft(e);return}
 queued=e;clickTimer=window.setTimeout(commitLeft,110)
}
canvas.addEventListener('mousedown',e=>{if((e.buttons&3)===3)pairStart(e)},true)
canvas.addEventListener('pointermove',e=>{
 if((e.buttons&3)===3){
 pairStart(e)
 const dx=e.clientX-panX,dy=e.clientY-panY
 panX=e.clientX;panY=e.clientY
 const delta=new V(-dx,dy,0).multiplyScalar((camera.right-camera.left)/innerWidth/camera.zoom).applyQuaternion(camera.quaternion)
 camera.position.add(delta);orbit.target.add(delta);camera.updateMatrixWorld()
 }
 if(panPair){e.stopImmediatePropagation();return}
 if(queued&&Math.hypot(e.clientX-queued.clientX,e.clientY-queued.clientY)>3)commitLeft()
},true)
function endPair(){queued=null;panPair=false;clearTimeout(clickTimer);canvas.style.cursor=''}
window.addEventListener('pointerup',e=>{if(!panPair&&queued)commitLeft();endPair()},true)
window.addEventListener('blur',endPair)
canvas.addEventListener('pointercancel',endPair)
function beginLeft(e:PointerEvent){
 if(e.button!==0||before||pull)return
 locate(e);aim();if(panel){panel='';ui();return}
 const candidate=ray.intersectObjects(state.off.map((id:number)=>keys[id].g.children[0]),false)[0]?.object.userData.key
 if(candidate){
 const id=candidate.id
 if(state.inWater.includes(id)){
 if(!pending(id)){moveCap(candidate);return}
 }else if(!state.moisture[id]){
 moveCap(candidate);return
 }else if(tool!==8){tip='Select Air dryer (7) and hold over the wet cap';tipUntil=elapsed+2;ui();return}
 }
 if(inPool&&state.inWater.some(pending)&&tool!==5&&tool!==7){tool=state.inWater.some(blocked)?7:5;ui()}
 if(testing){press(target);return}
 if(tool===3&&!e.shiftKey&&!onMat&&!inPool&&startPull(e))return
 if((tool===6||e.shiftKey)&&target){
 let id=target.id
 if(state.off.includes(id)){
 if(!pending(id)){tip='Dry the cap on the mat, then click it to refit';tipUntil=elapsed+1.6;ui();return}
 tip='Wash this cap before fitting it';tipUntil=elapsed+1.6;ui();return
 }
 target.finishedAt=0;state.off.push(id)
 packTray();save()
 sound(6);dirty=true;ui();return}
 prev.copy(point);held=true;lastSound=-1;clean(.045)
}
window.onpointerup=e=>{if(pull&&e.button===0){locate(e);releasePull()}held=false}
window.onkeyup=e=>movement.delete(e.code)
window.onblur=canvas.onpointercancel=()=>{releasePull(true);stopCamera();held=false}
canvas.addEventListener('wheel',e=>{
 e.preventDefault();e.stopImmediatePropagation()
 if(panel==='complete')return
 const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)
 const step=T.MathUtils.clamp(-pixels*(e.ctrlKey?.009:.00125),-.46,.46)
 if(step*zoomSpeed<0)zoomSpeed=0
 zoomGoal=T.MathUtils.clamp((zoomGoal??Math.log(camera.zoom))+step,Math.log(orbit.minZoom),Math.log(orbit.maxZoom))
 zoomPointer.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight)
 pointer.copy(zoomPointer)
},{capture:true,passive:false})
function panKeys(dt:number){
 orbit.dampingFactor=1-Math.exp(-19*dt)
 orbit.update()
 if(testing||panel){movement.clear();drift.setScalar(0)}
 const x=Number(movement.has('KeyD'))-Number(movement.has('KeyA')),z=Number(movement.has('KeyS'))-Number(movement.has('KeyW'))
 const angle=orbit.getAzimuthalAngle()
 const desired=new V(x*Math.cos(angle)+z*Math.sin(angle),0,z*Math.cos(angle)-x*Math.sin(angle)).normalize().multiplyScalar(10.6)
 // Integrate the camera velocity over the frame, including the coast after release.
 const response=x||z?16:13,blend=1-Math.exp(-response*dt)
 const delta=desired.clone().multiplyScalar(dt).addScaledVector(drift.clone().sub(desired),blend/response).divideScalar(camera.zoom)
 drift.lerp(desired,blend)
 if(drift.lengthSq()<.0001)drift.setScalar(0)
 if(zoomGoal!==null){
 // A critically damped spring in log space gives the same feel at all magnifications.
 const old=camera.zoom,err=Math.log(old)-zoomGoal,omega=21,decay=Math.exp(-omega*dt)
 const v=zoomSpeed+omega*err
 zoomSpeed=(zoomSpeed-omega*v*dt)*decay
 const remaining=(err+v*dt)*decay
 camera.zoom=Math.exp(zoomGoal+remaining)
 if(Math.abs(remaining)<.00008&&Math.abs(zoomSpeed)<.002){
 camera.zoom=Math.exp(zoomGoal);zoomGoal=null;zoomSpeed=0
 }
 const shift=1/old-1/camera.zoom
 delta.add(new V(zoomPointer.x*camera.right*shift,zoomPointer.y*camera.top*shift,0).applyQuaternion(camera.quaternion))
 camera.updateProjectionMatrix()
 }
 camera.position.add(delta);orbit.target.add(delta);camera.updateMatrixWorld()
}
window.onkeydown=e=>{
 if(e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement)return
 if(panel==='complete'){if(e.key==='Escape'){panel='';ui()}return}
 if(!testing&&!panel&&['KeyW','KeyA','KeyS','KeyD'].includes(e.code)){movement.add(e.code);e.preventDefault();return}

 if(e.key==='Escape'){panel='';before=testing=false;ui();return}
 if(testing){
 const pad=full&&e.code.startsWith('Numpad')
 const label=({' ':'_',Backspace:'Back',Control:'Ctrl',NumLock:'Num',Delete:'Del',Insert:'Ins',PageUp:'PgUp',PageDown:'PgDn',ArrowUp:'↑',ArrowLeft:'←',ArrowRight:'→',ArrowDown:'↓'} as any)[e.key]||e.key
 const num=e.code.slice(6)
 const desired=pad?({Add:'+',Subtract:'-',Multiply:'*',Divide:'/',Decimal:'.',Enter:'Enter'} as any)[num]||num:label
 if(!e.repeat)press(keys.find(k=>(k.pad===pad||label==='Num')&&k.label.toUpperCase()===desired.toUpperCase()))
 e.preventDefault()
 }
 else if(+e.key>0&&+e.key<=7)select(available[+e.key-1])
}

let tip='',tipUntil=0
const hints=['Hold to loosen and blow away debris','','Hold to draw in dust, crumbs and lint','Drag a hair until it pops free · Click to pick up crumbs','','Rub back and forth to lift stains','Click a cap to lift it for washing','Scrub raised coffee and soda stains only','Hold over wet caps on the mat to dry them']
const rings=bits.map(()=>{let o=mesh(scene,new T.RingGeometry(.13,.16,24),new T.MeshBasicMaterial({color:0xff9b32,depthTest:false,transparent:true}),0,0,0);o.renderOrder=10;o.castShadow=false;o.rotation.x=-Math.PI/2;return o})
let reveal=false,lastMode=false
const beacons=keys.map(()=>{
 const o=mesh(scene,new T.RingGeometry(.39,.46,48),new T.MeshBasicMaterial({color:0x00b8e3,depthTest:false,transparent:true}))
 o.rotation.x=-Math.PI/2;o.renderOrder=12;o.castShadow=false;return o
})
function findLast(){
 lastMode=!lastMode;reveal=lastMode;panel='';testing=false
 if(lastMode){home();camera.zoom=trayMode?.695:.76;camera.updateProjectionMatrix();orbit.update();if(percent()===100)tool=6}
 ui()
}
function lastHint(){
 const b=bits.find(b=>b.d.hp>0)
 if(!b)return keys.some(k=>filmLeft(k.id)>0)?'Wash the marked caps with the wet cloth':'Click clean caps to return them to the mat, dry them and click to refit'
 const d=b.d
 if(d.under&&!state.off.includes(d.id))return types[d.i]+' underneath · Lift the marked cap'
 if(!loose(d.i)&&state.off.includes(d.id))return 'Wash the removed cap'
 return types[d.i]+' · '+['Air or vacuum','Vacuum','Use tweezers','Wipe with cloth','Wipe with cloth','Scrub with swab','Scrub with swab','Vacuum lint'][d.i]
}
let complete=false
function select(i:number){tip="";tipUntil=0;tool=i;testing=before=false;panel='';held=false;ui()}
function reset(m=model,l=state.level,reuse=false){
 state.inWater=[];state.moisture={};state.rinse={};if(reuse){state.dirt.forEach((d:any)=>Object.assign(d,{x:d.ox,z:d.oz,hp:1,wet:0}));state.off=[]}else delete state.dirt
 state.model=m;state.level=l;save();location.reload()}
function toggle(p:string){panel=panel===p?'':p;ui()}
function percent(i=-1){
 const a=bits.filter(b=>i<0||b.d.i===i)
 let left=a.reduce((s,b)=>s+b.d.hp,0),total=a.length
 if(i<0){left+=keys.reduce((sum,k)=>sum+filmLeft(k.id)*3,0);total+=keys.length*3}
 return left?Math.min(99,Math.round((1-left/total)*100)):100
}
const guides:Record<number,string>={2:'#ffbb27',3:'#bd68ee',5:'#008cd6',6:'#00b8e3',7:'#ff6419'}
function guideFor(d:any){
 if(d.under&&!state.off.includes(d.id))return 6
 if(d.i===2)return 3
 if(loose(d.i))return 2
 return heavy(d)?7:5
}
const stations=[['Mellow Mix','mellow-128'],['Main Mix','aac-128'],['Rock Mix','rock-128'],['Global Mix','global-128']]
const radio=new Audio()
radio.preload='none';radio.volume=state.musicVolume??.23
let channel=state.channel||0,radioState='Off',stationTimeout=0
function stopRadio(message='Off'){
 clearTimeout(stationTimeout);radioState=message;radio.pause();radio.removeAttribute('src');radio.load();ui()
}
function startRadio(){
 clearTimeout(stationTimeout)
 radioState='Connecting…'
 radio.src='https://stream.radioparadise.com/'+stations[channel][1]
 radio.play().catch(e=>{if(e.name!=='AbortError'&&radio.hasAttribute('src'))stopRadio('Unavailable · try another station')})
 stationTimeout=window.setTimeout(()=>{if(radioState==='Connecting…')stopRadio('Connection timed out')},18000)
 ui()
}
radio.onplaying=()=>{clearTimeout(stationTimeout);radioState='Live';ui()}
radio.onwaiting=()=>{if(radio.hasAttribute('src')){radioState='Connecting…';ui()}}
radio.onerror=()=>{if(radio.hasAttribute('src'))stopRadio('Unavailable · try another station')}
radio.onended=()=>stopRadio()
function ui(){
 const marked=new Set<number>()
 if(!before){
 for(const id of state.inWater)if(pending(id))marked.add(blocked(id)?7:5)
 if(reveal)for(const {d} of bits)if(d.hp&&(loose(d.i)||!state.off.includes(d.id)))marked.add(guideFor(d))
 if(lastMode&&keys.some(k=>!state.off.includes(k.id)&&filmLeft(k.id)>0))marked.add(6)
 }
 const drying=trayKeys.filter(k=>state.moisture[k.id]>0)
 const ready=state.inWater.filter((id:number)=>!pending(id))
 const waterHint=ready.length?'Click clean caps without a ring to return them to the mat':state.inWater.some(blocked)?'Orange · Swab (6)   /   Blue · Cloth (4)':'Rub the blue marks with the wet cloth (4)'
 let pct=before?0:percent(),done=pct===100&&!state.off.length
 const cleanOnly=pct===100&&!done
 if(cleanOnly)pct=99
 if(done&&!complete){lastMode=reveal=false;complete=true;panel='complete';held=false;if(state.level)state.unlocked=Math.min(4,Math.max(state.unlocked,state.level+1));save()}
 let hidden=new Set(bits.filter(b=>b.d.under&&b.d.hp&&!state.off.includes(b.d.id)).map(b=>b.d.id))
 root.render(<>
 {panel==='complete'&&<div className="veil"><div className="finish" role="dialog" aria-modal="true" aria-label="Restoration complete">
 <div>100%</div><h3>{models[model]} restored</h3>
 <main className="comparison">{[original,restored].map((src,i)=><figure key={i}>{src&&<img src={src} alt={i?'Restored keyboard':'Original dirt'}/>}<figcaption>{i?'After':'Before'}</figcaption></figure>)}</main>
 {state.level>0&&state.level<4&&<button className="active" onClick={()=>reset(state.level,state.level+1)}>Next level</button>}
 <button onClick={()=>reset()}><RotateCcw/>Restart</button><button onClick={()=>toggle('boards')}><Keyboard/>Change keyboard</button>
 <button onClick={()=>toggle('complete')}>View restored keyboard</button></div></div>}
 <header><div className="brand"><Keyboard size={31}/>Clean Therapy</div>
 <button onClick={()=>toggle('boards')}><Layers/>{models[model]} <small>{state.level?'Level '+state.level:'Sandbox'}</small><ChevronDown/></button>
 <div className="buttons"><button title="Web radio" className={radio.hasAttribute("src")?"active":""} onClick={()=>toggle("radio")}><Radio/></button>{[Columns2,Scan,state.volume?Volume2:VolumeX,Settings2].map((Icon,i)=><button key={i} className={i===0&&before?'active':''} title={['Compare original and current','Reset camera','Toggle sound','Settings'][i]} onClick={()=>{if(!i){before=!before;panel=''}if(i===1)home();if(i===2){state.volume=state.volume?0:.55;save()}if(i===3)toggle('settings');ui()}}><Icon/></button>)}</div></header>
 <section><button onClick={()=>toggle('progress')}><span>Cleanliness</span><strong>{pct}%</strong><ChevronDown/></button>{pct===99&&<div className="last"><button className="find" onClick={findLast}><Scan/>{lastMode?'Hide markers':cleanOnly?'Find missing caps':'Find last dirt'}</button>{lastMode&&<p>{lastHint()}</p>}</div>}<div className="track"><div style={{width:pct+'%'}}/></div>
 {!before&&!testing&&<div className="caps">
 <div>Under the keys <b>{Math.floor(100*(1-bits.filter(b=>b.d.under).reduce((a,b)=>a+b.d.hp,0)/bits.filter(b=>b.d.under).length))}%</b></div>
 {state.off.length<keys.length&&<><button className={tool===6?'find':''} onClick={()=>select(6)}> <Keyboard/> {tool===6?'Click a key to lift':'Remove a keycap'}</button>
 </>}
 {!!state.off.length&&<small>{state.off.length} {state.off.length===1?'cap':'caps'} removed</small>}
 </div>}
 {panel==='progress'&&<article><div>Cap discoloration<b>{before?0:Math.floor(100*keys.reduce((sum,k)=>sum+(state.rinse[k.id]||0),0)/keys.length)}%</b></div>{types.map((t,i)=><div key={i}>{t}<b>{before?0:percent(i)}%</b></div>)}<p>{hidden.size} caps cover dirt. Lift each cap to wash away yellowing. Shift-click to lift. Click clean caps to return them to the mat, dry them and click to refit.</p><button className='find' onClick={()=>{lastMode=false;reveal=!reveal;panel='';ui()}}>{reveal?'Hide markers':'Locate remaining dirt'}</button></article>}</section>
 {panel==='boards'&&<aside className="gallery"><h3>Choose a keyboard</h3>{models.map((m,i)=><button key={i} onClick={()=>i===model&&!state.level?toggle('boards'):reset(i,0)}><Keyboard style={{color:['#284750','#985358','#558499','#24262c'][i]}}/>{m} · Sandbox {model===i&&!state.level&&<Check/>}</button>)}<h3>Restoration series</h3>{models.map((m,i)=><button key={i} disabled={state.unlocked<i+1} onClick={()=>state.level===i+1?toggle('boards'):reset(i,i+1)}>{i+1} · {m}{state.level===i+1&&<Check/>}</button>)}<p>Finish each board to unlock the next. Switching starts a fresh job.</p></aside>}
 {panel==='radio'&&<aside className="radio"><h3>Web radio</h3><div>Radio Paradise · {radioState}</div>
 <select aria-label="Radio station" value={channel} onChange={e=>{state.channel=channel=Number(e.target.value);save();if(radio.hasAttribute('src'))startRadio();else{radioState='Off';ui()}}}>{stations.map(([name],i)=><option value={i} key={name}>{name}</option>)}</select>
 <button className="active" onClick={()=>radio.hasAttribute('src')?stopRadio():startRadio()}>{radio.hasAttribute('src')?<><Square/>Stop radio</>:<><Play/>Play radio</>}</button>
 <label>Music <input aria-label="Music volume" type="range" min="0" max="1" step=".01" value={radio.volume} onChange={e=>{radio.volume=state.musicVolume=+e.target.value;save();ui()}}/></label>
 <a href="https://radioparadise.com/" target="_blank" rel="noreferrer">Radio Paradise</a></aside>}
 {panel==='settings'&&<aside><h3>Workspace</h3>Sound <input type="range" min="0" max="1" step=".01" value={state.volume} onChange={e=>{state.volume=+e.target.value;save();ui()}}/>
 <button onClick={()=>{state.quality=1-state.quality;resize();save();ui()}}>Graphics · {state.quality?'High':'Performance'}</button>
 <button onClick={()=>reset(model,state.level,true)}><RotateCcw/>Restart cleaning</button><button onClick={()=>reset()}><Shuffle/>Generate new dirt</button>
 <p>Right drag to rotate · Hold left + right or middle drag to pan · Scroll to zoom · WASD to move · 1–7 for tools</p></aside>}
 <footer>
 <div className="status">{before?<button onClick={()=>{before=false;ui()}}>Before · Show current</button>:<>
 {pull?<span className="pullHint">Pull to release <i><b id="tension"/></i></span>:done?<button onClick={()=>state.level&&state.level<4?reset(state.level,state.level+1):toggle('boards')}>✓ Restored · {state.level&&state.level<4?'Next level':'Choose keyboard'}</button>:testing?<span>Click keys or type to listen</span>:<span><Mouse/>{tip||(drying.length&&tool===8?'Hold Air dryer over the droplets · Click dry caps to refit':state.inWater.length?waterHint:drying.length?'Use Air dryer (7) on wet caps':trayKeys.some(k=>pending(k.id))?'Click dirty caps to put them in the water':trayKeys.length?'Click a dry cap to refit it':hints[tool])}</span>}
 {drying.length>0&&<span>{drying.length} wet · {Math.floor(100*(1-drying.reduce((n,k)=>n+state.moisture[k.id],0)/drying.length))}% dry</span>}
 {state.inWater.length>0&&<span>{state.inWater.length} in water</span>}
 <button onClick={()=>{testing=!testing;ui()}}><Keyboard/>{testing?'End test':'Test keys'}</button></>}</div>
 <nav>{available.map(i=><button key={i} style={marked.has(i)?{boxShadow:"inset 0 0 0 3px "+guides[i]}:undefined} className={i===tool&&!testing&&!before?'active':''} onClick={()=>select(i)} title={hints[i]}><em>{available.indexOf(i)+1}</em><img src={icons[i]}/>{i===5&&state.inWater.length?"Wet cloth":names[i]}</button>)}</nav></footer></>)
}
const yellow=new T.Color(0xdca431),dull=new T.Color(0x867355);const dirtTint=new T.Color(0x937542);let last=performance.now(),next=0
let airSource:AudioBufferSourceNode|undefined
function airflow(active:boolean){
 if(!active||!state.volume){airSource?.stop();airSource=undefined;return}
 if(airSource)return
 sound(tool===8?2:0)
 const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
 source.buffer=noise;source.loop=true;filter.type='bandpass';filter.frequency.value=tool===8?835:5200;filter.Q.value=.74
 gain.gain.value=(tool===8?.28:.126)*state.volume;source.connect(filter).connect(gain).connect(ctx.destination);source.start();airSource=source
}
let original='',restored=''
function snapshot(){
 const span=full?12.5:9.1,photo=new T.OrthographicCamera(-span,span,span*.439,-span*.439,.05,110)
 photo.position.set(0,23,10);photo.lookAt(0,.62,0)
 const temp=document.createElement('canvas');temp.width=1280;temp.height=562
 renderer.render(scene,photo)
 temp.getContext('2d')!.drawImage(canvas,0,0,1280,562)
 return temp.toDataURL('image/jpeg',.92)
}
function frame(now:number){
 const capture=!original||(!restored&&panel==='complete')
 const showOriginal=!original||before
 let dt=Math.min(.06,(now-last)/1000);last=now;elapsed+=dt

 tub.visible=trayMode&&!showOriginal
 if(tub.visible){
 floatCaps(dt)
 washMarkers.forEach((m,id)=>{
 m.visible=state.inWater.includes(id)&&pending(id)
 if(!m.visible)return
 const k=keys[id],p=k.float.position,spot=k.stains.find((b:any)=>heavy(b.d))||k.stains.find((b:any)=>b.d.hp>0)

 const hard=blocked(id)
 m.material.color.set(guides[hard?7:5])
 if(spot)m.position.set(spot.d.x-k.x,1.26,spot.d.z-k.z).applyQuaternion(k.float.quaternion).add(p)
 else m.position.set(p.x+.27,1.34,p.z-.27)
 m.scale.setScalar((hard?1:.85)+.08*Math.sin(5*elapsed))
 })
 water.position.y=.784+.009*Math.sin(elapsed*3)
 for(let o of ripples)if(o.visible){let t=(elapsed-o.userData.born)*1.6;o.scale.setScalar(.3+t);o.material.opacity=Math.max(0,.64-t*.64);if(t>=1)o.visible=false}
 
 }
 if(tip&&elapsed>tipUntil){tip='';ui()}
 panKeys(dt)
 if(hover)aim()
 tray.visible=trayMode&&!showOriginal
 let show=!panPair&&hover&&hit&&(tool!==8||onMat)&&(!inPool||tool===5||tool===7)&&!testing&&!before&&!panel&&!capture
 airflow(held&&show&&!inPool&&(tool===0||tool===8&&onMat))
 tools.forEach((g,i)=>{g.visible=show&&tool===i;if(g.visible){g.scale.setScalar(inPool?scalePool:1);g.position.copy(point);if(inPool)g.position.multiplyScalar(scalePool).add(tub.position);g.position.y+=held?.012:.12;g.rotation.set(i===5?0:i===2?-.46:.25,0,i===5?0:i===2?-1.18:-.78);if(held){g.rotation.z+=(i===2?.022:.11)*Math.sin(elapsed*24);if(i===8)g.rotation.z=-1.05+.025*Math.sin(elapsed*18);if(i===7){g.scale.y*=.91;g.position.y+=.023*Math.sin(elapsed*34)}}}})
 if(pull)animatePull(pull,dt)
 strandShell.visible=!!pull
 if(pull){
 const toolModel=tools[3]
 toolModel.visible=pull.phase!=='return'&&tool===3
 toolModel.position.copy(pull.tip)
 toolModel.scale.set(.55,1,1)
 toolModel.rotation.set(.16,0,(pull.axis.x<0?1:-1)*(.78+.14*pull.amount)+Math.sin(elapsed*94)*.025*pull.amount)
 }else if(held&&show&&tool!==6)clean(dt)
 for(let k of keys){
 let off=!showOriginal&&state.off.includes(k.id),g=k.g,wet=off&&state.inWater.includes(k.id)
 let soil=0
 for(const b of k.stains){
 const d=b.d,wetWipe=wet&&tool===5&&!blocked(k.id)
 if(wetWipe){
 const old=b.fade??d.hp
 b.fade=d.hp+(old-d.hp)*Math.exp(-dt*13)
 if(b.fade<.0005)b.fade=0
 }else b.fade=d.hp
 const h=showOriginal?1:b.fade,r=(.096+.145*d.size)*Math.sqrt(h)
 soil=Math.max(soil,h)
 b.crust.visible=h>0
 b.crust.scale.set(r,(d.i>=5?.059:.021)*h,r*.9)
 b.crust.material.opacity=(d.i>=5?.81:d.i===4?.15:.31)*Math.pow(h,.28)
 b.crust.material.roughness=(wet||d.wet)?.19:.52
 }
 if(k.film){k.film.visible=soil>0;k.film.material.opacity=Math.sqrt(soil)*.93}
 const plastic=g.children[0].material.color
 const remaining=filmLeft(k.id)
 k.visibleFilm=wet&&tool===5?remaining+((k.visibleFilm??remaining)-remaining)*Math.exp(-dt*13):remaining
 const tint=showOriginal?1:k.visibleFilm
 const pale=k.cleanColor.g>.56
 plastic.copy(k.cleanColor).lerp(pale?yellow:dull,tint*(full?.105:.27+.18*Math.abs(Math.sin(k.id*79.17)))).lerp(dirtTint,soil*(full?.09:.21))
 g.children[0].material.roughness=off&&state.moisture[k.id]?.19:.61
 if(wet){
 g.visible=true;g.position.copy(k.float.position).multiplyScalar(scalePool).add(tub.position)
 g.quaternion.copy(k.float.quaternion);g.scale.setScalar(scalePool)
 g.children[0].material.emissive.setHex(0);continue
 }
 if(off&&trayMode&&trayKeys.includes(k)){
 g.visible=true;g.children[0].material.emissive.setHex(0)
 g.position.copy(k.slot);g.scale.setScalar(k.trayScale);g.rotation.set(0,k.tilt,0)
 continue
 }
 g.position.x=k.x;g.position.z=k.z;g.scale.setScalar(1);g.rotation.set(0,0,0)
 if(showOriginal||capture)g.position.y=0
 else g.position.y+=((off?2:k.press>elapsed?-.14:0)-g.position.y)*Math.min(1,dt*15)
 g.visible=g.position.y<1.83
 g.children[0].material.emissive.setHex(capture?0:reveal&&!before&&filmLeft(k.id)>0?0x693100:tool===6&&!before&&!testing&&target===k?0x116c61:tool===6&&!before&&!testing&&bits.some(b=>b.d.hp&&b.d.id===k.id&&b.d.under)?0x693100:0)
 }

 beacons.forEach((o,id)=>{
 o.visible=false
 if(!lastMode||before)return
 const k=keys[id],off=state.off.includes(id)
 if(!off&&filmLeft(id)>0){
 o.visible=true;o.position.set(k.x,off?1:1.32,k.z);o.scale.setScalar(1+.12*Math.sin(elapsed*5))
 }
 })
 rings.forEach((o,i)=>{const b=bits[i];let d=b.d,off=state.off.includes(d.id)
 o.visible=pull?.b!==b&&reveal&&!before&&!!d.hp&&(loose(d.i)||!off)
 if(o.visible){
 o.material.color.set(guides[guideFor(d)])
 const hidden=d.under&&!off
 o.position.set(d.x,hidden?1.32:Math.max(.7,b.o.position.y+.04),d.z)
 o.scale.setScalar((lastMode?2:1.13)+.23*Math.sin(elapsed*4))
 }
 });world.timestep=dt;world.step()
 for(let b of bits){
 if(pull?.b===b){b.o.visible=false;continue}
 let {o,d}=b,off=!showOriginal&&state.off.includes(d.id)
 if(b.suction){
 b.suction+=dt
 const t=b.suction,g=tools[2]
 if(t>1.17||!g.visible){
 board.add(o);b.suction=0;collect(b);o.visible=false;continue
 }
 const a=t*19+d.angle
 const v=new V(Math.cos(a)*.09,Math.max(0,(t-.27)*2.56),Math.sin(a)*.09)
 v.applyQuaternion(g.quaternion).add(g.position)
 o.position.copy(b.from).lerp(v,Math.min(1,t/.27))
 o.scale.copy(b.scale).multiplyScalar(d.i===0? .92:1.6)
 o.rotation.y+=dt*6;continue
 }
 if(trayMode&&off&&!loose(d.i)){
 const k=keys[d.id]
 const residue=state.inWater.includes(d.id)?b.fade:d.hp
 o.visible=off&&residue>0
 o.position.set(d.x-k.x,1.253,d.z-k.z).multiplyScalar(k.g.scale.x).applyQuaternion(k.g.quaternion).add(k.g.position)
 o.rotation.set(-Math.PI/2,d.angle,0,'YXZ');o.quaternion.premultiply(k.g.quaternion)
 o.scale.copy(b.scale).multiplyScalar(Math.sqrt(residue)*k.g.scale.x);o.material.opacity=Math.sqrt(residue);continue
 }
 if(b.body){b.age+=dt;let p=b.body.translation();o.position.copy(p);o.rotation.y+=dt*8
 if(b.age>.48||p.y<0){world.removeRigidBody(b.body);b.body=null;collect(b)}else continue}
 o.visible=(showOriginal||d.hp>0)&&(d.under?off:d.gap||!off)
 if(!o.visible)continue
 if(!loose(d.i))o.rotation.set(-Math.PI/2,d.angle,0,'YXZ')
 o.position.set(showOriginal?d.ox:d.x,(d.under||d.gap&&off?.634:d.gap?(d.i===2?1.147:1.076):1.252+keys[d.id].g.position.y)+(d.i===1||d.i===7?.038:0),showOriginal?d.oz:d.z)
 if(b.pressure){if(elapsed-b.wind>.08)b.pressure=Math.max(0,b.pressure-dt*1.6);o.position.x+=Math.sin(elapsed*85+d.angle)*.048*b.pressure;o.position.y+=Math.abs(Math.cos(elapsed*58))*.055*b.pressure}
 o.scale.copy(b.scale).multiplyScalar(showOriginal?1:Math.sqrt(d.hp))
 if(o.material.transparent)o.material.color.setHex(d.wet&&!showOriginal?0x64cedb:0xffffff)
 if(o.material.transparent)o.material.opacity=showOriginal?1:Math.sqrt(d.hp)
 }
 particles=particles.filter(p=>{p.o.position.addScaledVector(p.v,dt);p.v.y-=dt*5;p.life-=dt;if(p.life>0)return true;scene.remove(p.o);p.o.geometry.dispose();p.o.material.dispose();return false})
 if(dirty&&elapsed>next){next=elapsed+.24;dirty=false;save();ui()}
 if(tray.visible)updateBeads();scatter(showOriginal);if(capture){if(!original)original=snapshot();else{restored=snapshot();ui()}}renderer.render(scene,camera);requestAnimationFrame(frame)
}
window.onpagehide=save;packTray();home();ui();requestAnimationFrame(frame)


















