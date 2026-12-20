import {frontShift,aisle,pickupZ,employeeZ,onIsland} from './aisle11.js'
import {aim,defaultSpeed,speedValue,facingPrinter} from './aim11.js'
import {shiftUI} from './shift11.js'
import {styleRegent} from './regent11.js'
import {separate,cycle} from './cycle11.js'
import {dress} from './service11.js'
import {printer} from './printer11.js'
import {worktop} from './worktop11.js'
const previous=new URLSearchParams(location.search).get('legacy')
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const r=new T.WebGLRenderer({antialias:true}),c=new T.PerspectiveCamera(66,1,.025,60),s=new T.Scene(),el=r.domElement
document.body.append(el)
r.setPixelRatio(Math.min(devicePixelRatio,1.6))
r.toneMapping=T.ACESFilmicToneMapping
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
onresize=()=>{c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix();r.setSize(innerWidth,innerHeight)};onresize()
s.environment=new T.PMREMGenerator(r).fromScene(new RoomEnvironment(),.04).texture
const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight(),warm=new T.PointLight(0xffce88,20,7)
s.add(hemi,sun,warm);warm.position.set(0,3.38,.45+frontShift)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.1,far:38});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.012;sun.shadow.bias=-.00025
for(const x of [-.58,3,5.65]){
 let l=new T.PointLight(0xffce91,.85,3.5);l.position.set(x,3,-2.05);s.add(l)
}
const load=document.querySelector('#load'),sky=[],groups=new Map()
const obj=await new GLTFLoader().loadAsync('./shop10.glb',e=>{if(e.total)load.textContent='正在载入门店　'+Math.round(e.loaded/e.total*100)+'%' }).catch(e=>{load.textContent='模型载入失败，请刷新重试';throw e})
const version=previous||'20'
const model=['12','13','14','15','16','17','18','19','20'].includes(version)?version:''
const regent=(await new GLTFLoader().loadAsync('./regent'+model+'.glb')).scene
if(version==='20') {
 const {portraitLight}=await import('./regent20.js')
 portraitLight(regent)
}
if(previous==='2')styleRegent(regent)
// Match the iris gradient under the shop's cooler night lighting.
if(previous==='13')regent.traverse(o=>{
 if(!o.isMesh||o.material.name!=='Azure')return
 const g=o.geometry,a=g.attributes.position,col=g.attributes.color
 for(let i=0;i<a.count;i++){
  const q=T.MathUtils.smoothstep(.269-a.getY(i),0,.028)
  col.setXYZ(i,.035+.07*q,.08+.68*q*q,.32+.68*q)
 }
 o.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
})
if(previous==="19"||previous==="18"||previous==="17"||previous==="14")regent.traverse(o=>{
 if(o.isMesh&&o.material.name==='Azure')
  o.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
})
regent.position.set(3.18,1.045,.84)
obj.scene.add(regent)
obj.scene.updateMatrixWorld(true)
const [night,tea]=await Promise.all(['night','tea'].map(n=>new T.TextureLoader().loadAsync('./'+n+'11.png')))
night.colorSpace=T.SRGBColorSpace
const names=['干冰干柠檬水','白芝麻火麒麟','空杯满杯千溴水','现萃速溶咖啡','牛顿苹果奶绿','蟠桃四季春']
const board=paint((g,w,h)=>{
 g.fillStyle='#092d35';g.fillRect(0,0,w,h)
 g.drawImage(tea.image,0,0,w,h*.83)
 g.fillStyle='#fff5dd';g.textAlign='center';g.font='bold 34px Microsoft YaHei'
 names.forEach((name,i)=>g.fillText(name,w*(i+.5)/6,h*.92))
},2160,880)
board.flipY=false
const steelGrain=paint((g,w,h)=>{
 g.fillStyle='#aaa';g.fillRect(0,0,w,h)
 for(let j=0;j<h;j++){g.fillStyle='rgba(255,255,255,'+Math.random()*.32+')';g.fillRect(0,j,w,1)}
})
const moving={}
obj.scene.traverse(o=>{
 if(!o.isMesh)return
 let m=o.material

 let g=o.geometry.clone().applyMatrix4(o.matrixWorld)
 if(g.index)g=g.toNonIndexed()
 for(let k in g.attributes)if(!['position','normal','uv','color'].includes(k))g.deleteAttribute(k)
 if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
 g.computeBoundingBox()
 const v=g.boundingBox.getCenter(new T.Vector3())
 if(Math.abs(v.x+2.94)<.01&&Math.abs(v.z+2)<.01&&Math.abs(v.y-1.28)<.01)return
 if(separate(o,g,v,moving))return
 if(onIsland(v))g.translate(0,0,frontShift)
 if(v.x < -5.31 && v.z>.24 && v.z<2.74 && v.y>.24 && v.y<3.04 && v.x> -5.84)return
 if(Math.abs(v.x-2.66)<.065 && Math.abs(v.z+1.982)<.066 && v.y>1.21 && v.y<1.36 && g.boundingBox.max.x-g.boundingBox.min.x<.124)return
 if(['red','green','spring','water'].includes(m.name))return
 if(m.name==='menu'){m.map=board;m.emissiveMap=board;m.emissiveIntensity=.55}
 if(v.y>.965 && v.y<1.03 && g.boundingBox.max.x-g.boundingBox.min.x>6 && v.z< -1.5){
  m=new T.MeshStandardMaterial({color:0xb2c4d3,roughnessMap:steelGrain,roughness:.51,metalness:.46})
  const a=g.attributes.position
  for(let j=0;j<a.count;j++)g.attributes.uv.setXY(j,a.getX(j),a.getZ(j)*2)
 }
 if(Math.abs(v.x+3.96)<.015 && Math.abs(v.z+1.71)<.015 && v.y>1.23 && v.y<1.49)return
 if(!groups.has(m))groups.set(m,[])
 if(!g.attributes.normal)g.computeVertexNormals()
 groups.get(m).push(g)
})
const gradient=new T.DataTexture(new Uint8Array([88,106,146,255,153,166,193,255,218,213,202,255,255,244,221,255]),4,1)
gradient.magFilter=gradient.minFilter=T.NearestFilter;gradient.needsUpdate=true
for(let [m,gs] of groups){
 const o=new T.Mesh(mergeGeometries(gs),m);s.add(o)
 o.castShadow=o.receiveShadow=!m.transparent
 if(m.name.startsWith('sky')){
 o.material=new T.MeshBasicMaterial({map:m.map,side:T.DoubleSide,toneMapped:false});o.material.userData.night=m.map;sky.push(o.material);o.castShadow=o.receiveShadow=false
 }
 if(['Satin','Spun nickel','Brushed'].includes(m.name)){m.color.set(0xc1cdd9);m.metalness=.55;m.roughness=.42;m.roughnessMap=steelGrain}
 if(m.name==='Amber'){m.color.set(0xff940b);m.emissive.set(0xff7400);m.emissiveIntensity=.39;m.transparent=true;m.opacity=.86}
 if(m.name==='Cloud marble')m.roughness=.43
 if(m.name==='Frost plaster')m.color.set(0xeee9df)
 if(m.name==='Tinted cover'){m.transparent=true;m.depthWrite=false;m.opacity=.245;m.roughness=.12}
 if(['Frost plaster','Ivory','Enamel','Snow','Velvet','Walnut'].includes(m.name)||m.name.startsWith('Fruit'))o.material=new T.MeshToonMaterial({color:m.color,gradientMap:gradient,map:m.map,side:m.side})
 if(m.name==='Light')m.emissiveIntensity=2
}
groups.clear()
const hardware=worktop(s,paint)
const showBatch=dress(s,paint,tea.image,names)
const pos=printer(s,paint)
const snow=new T.BufferGeometry(),points=new Float32Array(1800*3)
for(let i=0;i<points.length;i+=3){points[i]=Math.random()*14-6;points[i+1]=Math.random()*9;points[i+2]=-3.3-Math.random()*4}
snow.setAttribute('position',new T.BufferAttribute(points,3))
const flakes=new T.Points(snow,new T.PointsMaterial({size:.028,color:0xffffff,transparent:true,opacity:.75}));s.add(flakes)
function active(id,i){document.querySelectorAll(id+' button').forEach((b,j)=>b.classList.toggle('on',i===j))}
function paint(fn,w=1024,h=512){
 const a=document.createElement('canvas');a.width=w;a.height=h;fn(a.getContext('2d'),w,h)
 const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
const haze=paint((g,w)=>{let a=g.createRadialGradient(64,64,1,64,64,63);a.addColorStop(0,'#fff');a.addColorStop(1,'#ffffff00');g.fillStyle=a;g.fillRect(0,0,w,w)},128,128)
flakes.material.map=haze;flakes.material.size=.052;flakes.material.opacity=.65;flakes.material.depthWrite=false
const iceFilm=paint((g,w,h)=>{
 for(let i=0;i<13500;i++){
 let x=Math.random()*w,y=Math.random()**3*h*.23
 if(i%2)y=h-y
 if(i%3===0){x=Math.random()**3*w*.091;if(i%4)x=w-x;y=Math.random()*h}
 g.fillStyle='rgba(205,242,255,.21)';g.fillRect(x,y,1+Math.random()*4,1+Math.random()*6)
 }
})
const icePane=new T.Mesh(new T.PlaneGeometry(1.29,.53),new T.MeshBasicMaterial({map:iceFilm,transparent:true,depthWrite:false}))
icePane.position.set(-4.24,.53,-1.598);moving.drawer.push(icePane)
const dial=paint(g=>{g.fillStyle='#192739';g.beginPath();g.arc(128,128,126,0,7);g.fill();g.lineWidth=14
 for(let i=0;i<19;i++){let t=2.4+i*.26;g.strokeStyle=i>13?'#ff5551':'#fff2cb';g.beginPath();g.moveTo(128+85*Math.cos(t),128+85*Math.sin(t));g.lineTo(128+110*Math.cos(t),128+110*Math.sin(t));g.stroke()}
 },256,256)
let gauge=new T.Mesh(new T.CircleGeometry(.097,48),new T.MeshBasicMaterial({map:dial}));gauge.position.set(-2.94,1.685,-1.774);s.add(gauge)
const skies=['brightness(1.23) saturate(.69)','sepia(.52) saturate(1.35) brightness(1.24)','none'].map((filter,i)=>{
 const tex=paint((g,w,h)=>{
  g.filter=filter;g.drawImage(night.image,0,0,w,h);g.filter='none'
  if(i!==2){
   const a=g.createLinearGradient(0,0,0,h*.82)
   a.addColorStop(0,i?'#875585':'#549ce8');a.addColorStop(.48,i?'#ffaf82bd':'#ccefff95');a.addColorStop(1,i?'#ed836155':'#b2dcff44')
   g.fillStyle=a;g.fillRect(0,0,w,h)
  }
 },night.image.width,night.image.height)
 tex.flipY=false;return tex
})
function time(i){
 active('#hours',i);hemi.color.set([0xe1efff,0xffe1c0,0xa8c6ff][i]);hemi.groundColor.set(i===2?0xa3b6e9:0xd4af94);hemi.intensity=[1.03,.78,.42][i]
 s.environmentIntensity=[.52,.39,.26][i];sun.position.set(...[[9,7,-9],[10,4,-7],[7,6,-10]][i]);sun.color.set([0xfff4de,0xffb369,0x82baff][i]);sun.intensity=[4,4.5,1.6][i]
 warm.intensity=[7,14,24][i];flakes.visible=i===2
 for(const m of sky)m.map=skies[i];
 r.shadowMap.needsUpdate=true
}
r.shadowMap.autoUpdate=false
const views=[[3.65,4.78,-.62,.09],[4.22,1.83,.25,.21],[.65,2.18,-.8,-.14],[.27,-.82,.7,-.09],[-2.94,-.91,0,-.205],[-4.12,-.54,-.09,-.59],[3.37,-.59,.08,-.14],[3.32,1.61,-.18,-.18],[1.14,2.28,.18,-.24],[-2.98,1.49,0,.43],[-3.96,-.68,0,-.06],[1.51,-.55,3.14,-.29],[-.61,-.49,0,-.052],[3.47,-.94,-.575,-.226],[1.13,-.87,.06,-.135],[-.94,-.81,0,-.2]]
for(const id of [1,2,7,8,11])views[id][1]+=frontShift
views[0][1]+=.65
// Work close-ups never advance the player's aisle position.
const viewCamera=c.clone(),fromCamera=c.clone()
viewCamera.rotation.order='YXZ'
let blendStart=-Infinity
function switchView(walk){
 if(manual!==walk){
  fromCamera.copy(viewCamera)
  blendStart=gameTime
 }
 manual=walk;keys={};drag=null
}
function frameView(lens,now){
 const u=T.MathUtils.smoothstep(now-blendStart,0,310)
 viewCamera.position.lerpVectors(fromCamera.position,lens.position,u)
 viewCamera.quaternion.slerpQuaternions(fromCamera.quaternion,lens.quaternion,u)
 viewCamera.fov=T.MathUtils.lerp(fromCamera.fov,lens.fov,u)
 viewCamera.aspect=c.aspect
 viewCamera.updateProjectionMatrix()
 return viewCamera
}
const player=c.clone()
let manual=false
const hand={position:new T.Vector3()},markPoint=new T.Vector3()
let stride=0,sensitivity=defaultSpeed
try{sensitivity=speedValue(localStorage.getItem('shop11.look'))}catch{}
const nav={
 capture:()=>captureMouse(),
 release:()=>releaseMouse(),
 get position(){return player.position},
 get sensitivity(){return sensitivity},
 set sensitivity(value){
  sensitivity=speedValue(value)
  try{localStorage.setItem('shop11.look',String(sensitivity))}catch{}
 },
 turn(x,front){return aim(manual?player:c,x,front)},
 facingPrinter:position=>manual&&facingPrinter(player,position),
 start(){
  player.position.set(1.5,1.57,employeeZ(true))
  player.rotation.set(-.29,Math.PI,0,'YXZ');player.fov=68
  this.exit();blendStart=-Infinity
 },
 enter(){switchView(false)},
 exit(){switchView(true)},
 mark(node,x,front,title,near,turn,distance){
  const ready=near&&!turn
  markPoint.set(x,front?1.23:1.64,front ? pickupZ : -1.89)
  player.updateMatrixWorld()
  player.worldToLocal(markPoint)
  const behind=markPoint.z>=0
  const right=turn==='向右转'||(turn!=='向左转'&&markPoint.x>=0)
  if(!behind)markPoint.applyMatrix4(player.projectionMatrix)
  const off=behind||Math.abs(markPoint.x)>.82
  const u=off?(right?89:11):50+markPoint.x*50
  node.style.left=u+'%'
  node.style.top=(off?53:T.MathUtils.clamp(44-markPoint.y*50,24,68))+'%'
  node.classList.toggle('near',ready)
  const prompt=near?(turn||'F'):distance.toFixed(1)+' m'
  const label=(off&&!right?'◀  ':'')+title+'  ·  '+prompt+(off&&right?'  ▶':'')
  if(node.textContent!==label)node.textContent=label
 }
}
function carry(kind,dt,moving,now){
 if(!kind)return null
 if(moving)stride+=dt*10
 const lens=frameView(player,now)
 const size=Math.tan(lens.fov*Math.PI/360)
 const cone=kind==='lit'||kind==='cone'
 hand.kind=kind;hand.yaw=lens.rotation.y
 const depth=Math.min((cone?.39:.30)/size,cone?.58:.46)
 hand.position.set(Math.min(.165,player.aspect*.165)+.006*Math.sin(stride),-.228+.006*Math.cos(stride*2),-depth)
 lens.localToWorld(hand.position)
 return hand
}
let yaw,pitch,drag,keys={},followRecipe=false
function spot(i){followRecipe=i===6||i===5||i===15;machine.view(i);let [x,z,y,p]=views[i];c.position.set(x,i===7?1.42:i===13?1.95:1.55,z);yaw=y;pitch=p;c.fov=i===4?44:i===7?46:i===9?44:i===8?49:i===11?35:i===12?64:i===13?59:i===14?42:66;if(i===7&&version==='20'){
 c.position.set(3.18,1.351,1.93+frontShift)
 yaw=0;pitch=-.081;c.fov=31
}
c.updateProjectionMatrix();active('#spots',i)}
document.querySelectorAll('#spots button').forEach((b,i)=>b.onclick=()=>spot(i))
document.querySelectorAll('#hours button').forEach((b,i)=>b.onclick=()=>time(i))
onkeydown=e=>{
 if(e.code==='Escape')keys={}
 if(e.code==='KeyC'&&!shift?.paused&&(!shift||shift.active)){
  if(!e.repeat){
   if(looking)releaseMouse()
   else captureMouse()
  }
  return
 }
 if(e.code==='Escape'&&(!shift||shift.walking)){releaseMouse();return}
 if(shift?.key(e))return
 if(shift&&e.code==='KeyR'){if(shift.walking)spot(1);return}
 if(e.code==="KeyE"&&!e.repeat)machine.down();keys[e.code]=1;if(e.code==='KeyR')spot(0)};onkeyup=e=>{keys[e.code]=0;if(e.code==='KeyE')machine.up()};onblur=()=>{keys={};machine.up(undefined,true)}
// Use relative mouse deltas for continuous turns. Embedded browsers may deny
// pointer lock, so ordinary mouse movement must also work without a held button.
let looking=false,locked=false
function captureMouse(){
 looking=true
 if(document.pointerLockElement===el)return
 try{el.requestPointerLock?.()?.catch(()=>{})}catch{}
}
function releaseMouse(){
 looking=false
 if(document.pointerLockElement===el)document.exitPointerLock()
}
document.addEventListener('pointerlockchange',()=>{
 const wasLocked=locked
 locked=document.pointerLockElement===el
 if(locked&&!looking)document.exitPointerLock()
 if(wasLocked&&!locked&&looking){
  looking=false;keys={}
  shift?.unlock()
 }
})
el.onpointerdown=e=>{
 if(e.pointerType==='mouse'){
  if(!shift||shift.active)captureMouse()
  return
 }
 drag=e.pointerId;el.setPointerCapture(drag)
}
el.onlostpointercapture=()=>drag=null
el.onpointermove=e=>{
 if(e.pointerType!=='mouse'&&drag===e.pointerId)look(e.movementX,e.movementY)
}
document.addEventListener('mousemove',e=>{
 if(!looking||(!locked&&e.target!==el))return
 if(shift&&!shift.canMove)return
 look(e.movementX,e.movementY)
})
function look(dx,dy){
 const gain=.004*sensitivity
 if(manual){
  player.rotation.y-=dx*gain
  player.rotation.x=T.MathUtils.clamp(player.rotation.x-dy*gain*.65,-.95,.65)
 }else{
  const speed=gain*Math.min(1,c.fov/66)
  yaw+=dx*speed;pitch=T.MathUtils.clamp(pitch-dy*speed*.65,-1.38,1.38)
  c.rotation.set(pitch,-yaw,0,'YXZ')
 }
}
el.onwheel=e=>{const lens=manual?player:c;lens.fov=T.MathUtils.clamp(lens.fov+e.deltaY*.035,manual?58:20,manual?74:83);lens.updateProjectionMatrix()}
let batch=0
const change=document.querySelector('#batch')
change.onclick=()=>{
 batch=1-batch;showBatch(batch);r.shadowMap.needsUpdate=true
 change.textContent=batch?'换杯 · 02 / 02':'换杯 · 01 / 02'
 if(![8,11].some(i=>document.querySelectorAll('#spots button')[i].classList.contains('on')))spot(8)
}
const running=new URLSearchParams(location.search).has('shift')
let shift=null,gameTime=performance.now()
const clock=()=>running?gameTime:performance.now()
const machine=cycle(s,paint,moving,hardware,spot,haze,gauge,clock)
const initial=Number(new URLSearchParams(location.search).get('view'))
spot(views[initial]?initial:0);time(2)
if(running)shift=shiftUI(machine,spot,time,showBatch,clock,nav,pos)
else looking=true
let last=performance.now()
function free(x,z){return Math.abs(x)<5.12&&z<5.55&&z> -1.37&&!(Math.abs(x)<3.84&&z>-.46+frontShift&&z<1.32+frontShift)&&!(Math.abs(x)>4.23&&z>3.12)}
function draw(now){
 const real=now
 if(shift?.paused){last=real;requestAnimationFrame(draw);return}
 if(shift){gameTime+=Math.max(0,real-last);now=gameTime}
 const dt=Math.max(0,Math.min(manual ? .1 : .06,(real-last)/1000));last=real
 const f=(keys.KeyW||0)-(keys.KeyS||0),a=(keys.KeyD||0)-(keys.KeyA||0)
 if((f||a)&&(!shift||shift.canMove)){

  active('#spots',-1)
  const p=manual?player.position:c.position,heading=manual?-player.rotation.y:yaw
  const k=dt*(manual?3.4:2)/Math.hypot(f,a)
  const x=p.x+k*(f*Math.sin(heading)+a*Math.cos(heading))
  const z=p.z+k*(-f*Math.cos(heading)+a*Math.sin(heading))
  if(manual){
   p.x=T.MathUtils.clamp(x,aisle.left,aisle.right)
   p.z=T.MathUtils.clamp(z,aisle.back,aisle.front)
  }else{
   if(free(x,p.z))p.x=x
   if(free(p.x,z))p.z=z
  }
 }
 c.rotation.set(pitch,-yaw,0,'YXZ')
 if(flakes.visible){for(let i=1;i<points.length;i+=3)points[i]=(points[i]+9-dt*.55)%9;snow.attributes.position.needsUpdate=true}
 if(manual){player.aspect=c.aspect;player.updateProjectionMatrix()}
 const transfer=machine.update(now,c,shift?.background,carry(shift?.carried,dt,f||a,now))
 if(transfer!==null&&(!drag||manual)){
  const l=machine.lemon()
  c.position.set(l?-2.94+6.41*transfer:1.13+2.34*transfer,1.55+.4*transfer,l?-.91-.03*transfer:-.87-.07*transfer)
  yaw=l?-.575*transfer:.06-.635*transfer
  pitch=l?-.205-.021*transfer-.07*Math.sin(Math.PI*transfer):-.135-.091*transfer-.136*Math.sin(Math.PI*transfer)
  c.fov=l?44+15*transfer:42+17*transfer;c.updateProjectionMatrix()
  c.rotation.set(pitch,-yaw,0,'YXZ')
  if(transfer>.98){active('#spots',13);machine.view(13)}
 }
 const focus=machine.focus()
 if(focus&&(!drag||manual)&&(focus.track||followRecipe)){
  followRecipe=focus.track
  c.position.copy(focus.camera)
  c.rotation.order='YXZ';c.lookAt(focus.target)
  yaw=-c.rotation.y;pitch=c.rotation.x
  c.fov=focus.fov;c.updateProjectionMatrix()
 }
 shift?.frame(now)
 const detail=machine.detail()
 if(manual){
  r.render(s,frameView(player,now))
 }else if(detail&&!drag){
  const base=c.fov
  c.fov=base*(1-.44*detail);c.updateProjectionMatrix()
  c.rotation.x-=.127*detail
  r.render(s,shift?frameView(c,now):c)
  c.rotation.x+=.127*detail;c.fov=base;c.updateProjectionMatrix()
 }else r.render(s,shift?frameView(c,now):c)
 load.hidden=true;requestAnimationFrame(draw)
}
draw(last)
