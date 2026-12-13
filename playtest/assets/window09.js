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
s.add(hemi,sun,warm);warm.position.set(0,3.38,.45)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.1,far:38});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.012;sun.shadow.bias=-.00025
for(const x of [-5.6,-.58,3,5.65]){
 let l=new T.PointLight(0xffce91,3,3.5);l.position.set(x,3,-2.05);s.add(l)
}
const load=document.querySelector('#load'),sky=[],groups=new Map()
const obj=await new GLTFLoader().loadAsync('./shop09.glb',e=>{if(e.total)load.textContent='正在载入门店　'+Math.round(e.loaded/e.total*100)+'%' }).catch(e=>{load.textContent='模型载入失败，请刷新重试';throw e})
obj.scene.updateMatrixWorld(true)
obj.scene.traverse(o=>{
 if(!o.isMesh)return
 const m=o.material
 if(!groups.has(m))groups.set(m,[])
 let g=o.geometry.clone().applyMatrix4(o.matrixWorld)
 if(g.index)g=g.toNonIndexed()
 for(let k in g.attributes)if(!['position','normal','uv'].includes(k))g.deleteAttribute(k)
 if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
 if(!g.attributes.normal)g.computeVertexNormals()
 groups.get(m).push(g)
})
for(let [m,gs] of groups){
 const o=new T.Mesh(mergeGeometries(gs),m);s.add(o)
 o.castShadow=o.receiveShadow=!m.transparent
 if(m.name.startsWith('sky')){
 o.material=new T.MeshBasicMaterial({map:m.map,side:T.DoubleSide,toneMapped:false});o.material.userData.night=m.map;sky.push(o.material);o.castShadow=o.receiveShadow=false
 }
 if(['Satin','Spun nickel','Brushed'].includes(m.name)){m.color.set(0xc1cdd9);m.metalness=.38;m.roughness=.32}
 if(m.name==='Cloud marble')m.roughness=.43
 if(m.name==='Frost plaster')m.color.set(0xeee9df)
 if(m.name==='Tinted cover'){m.transparent=true;m.depthWrite=false;m.opacity=.29}
 if(m.name==='Light')m.emissiveIntensity=2
}
groups.clear()
const snow=new T.BufferGeometry(),points=new Float32Array(1800*3)
for(let i=0;i<points.length;i+=3){points[i]=Math.random()*14-6;points[i+1]=Math.random()*9;points[i+2]=-3.3-Math.random()*4}
snow.setAttribute('position',new T.BufferAttribute(points,3))
const flakes=new T.Points(snow,new T.PointsMaterial({size:.028,color:0xffffff,transparent:true,opacity:.75}));s.add(flakes)
function active(id,i){document.querySelectorAll(id+' button').forEach((b,j)=>b.classList.toggle('on',i===j))}
function skyPaint(top,horizon,stone){
 const a=document.createElement('canvas');a.width=2048;a.height=1024
 const ctx=a.getContext('2d'),g=ctx.createLinearGradient(0,190,0,770)
 g.addColorStop(0,top);g.addColorStop(1,horizon);ctx.fillStyle=g;ctx.fillRect(0,0,2048,1024)
 for(let i=0;i<38;i++){
 let x=54*i,y=670+Math.sin(i*13.23)*74
 ctx.fillStyle=stone;ctx.fillRect(x,y,55,430)
 if(i%4===1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+26,y-95);ctx.lineTo(x+54,y);ctx.fill()}
 ctx.fillStyle=horizon;ctx.fillRect(x,y,54,4);for(let k=0;k<6;k++)ctx.fillRect(x+11+24*(k%2),y+21+31*Math.floor(k/2),8,16)
 }
 const tex=new T.CanvasTexture(a);tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;return tex
}
const skies=[skyPaint('#438be1','#fff6e2','#758ea9'),skyPaint('#8e82ba','#ffb276','#544766')]
function time(i){
 active('#hours',i);hemi.color.set([0xe1efff,0xffe1c0,0xa8c6ff][i]);hemi.groundColor.set(0xd4af94);hemi.intensity=[1.03,.78,.42][i]
 s.environmentIntensity=[.52,.39,.26][i];sun.position.set(...[[9,7,-9],[10,4,-7],[7,6,-10]][i]);sun.color.set([0xfff4de,0xffb369,0x82baff][i]);sun.intensity=[4,4.5,1.6][i]
 warm.intensity=[7,14,24][i];flakes.visible=i===2
 for(const m of sky)m.map=skies[i]||m.userData.night
 r.shadowMap.needsUpdate=true
}
r.shadowMap.autoUpdate=false
const views=[[3.65,4.78,-.62,.09],[4.22,1.83,.25,.21],[.65,2.18,-.8,-.14],[.27,-.82,.7,-.09]]
let yaw,pitch,drag,keys={}
function spot(i){let [x,z,y,p]=views[i];c.position.set(x,1.55,z);yaw=y;pitch=p;c.fov=66;c.updateProjectionMatrix();active('#spots',i)}
document.querySelectorAll('#spots button').forEach((b,i)=>b.onclick=()=>spot(i))
document.querySelectorAll('#hours button').forEach((b,i)=>b.onclick=()=>time(i))
onkeydown=e=>{keys[e.code]=1;if(e.code==='KeyR')spot(0)};onkeyup=e=>keys[e.code]=0;onblur=()=>keys={}
el.onpointerdown=e=>{drag=e.pointerId;el.setPointerCapture(drag)};el.onlostpointercapture=()=>drag=null
el.onpointermove=e=>{if(drag===e.pointerId){yaw+=e.movementX*.004;pitch=T.MathUtils.clamp(pitch-e.movementY*.004,-1.38,1.38)}}
el.onwheel=e=>{c.fov=T.MathUtils.clamp(c.fov+e.deltaY*.035,32,83);c.updateProjectionMatrix()}
spot(0);time(2)
let last=performance.now()
function free(x,z){return Math.abs(x)<5.12&&z<5.55&&z> -1.37&&!(Math.abs(x)<3.84&&z>-.46&&z<1.32)&&!(Math.abs(x)>4.23&&z>3.12)}
function draw(now){
 let dt=Math.min(.06,(now-last)/1000);last=now
 let f=(keys.KeyW||0)-(keys.KeyS||0),a=(keys.KeyD||0)-(keys.KeyA||0),p=c.position
 if(f||a){active('#spots',-1);let k=dt*2/Math.hypot(f,a),x=p.x+k*(f*Math.sin(yaw)+a*Math.cos(yaw)),z=p.z+k*(-f*Math.cos(yaw)+a*Math.sin(yaw));if(free(x,p.z))p.x=x;if(free(p.x,z))p.z=z}
 c.rotation.set(pitch,-yaw,0,'YXZ')
 if(flakes.visible){for(let i=1;i<points.length;i+=3)points[i]=(points[i]+9-dt*.55)%9;snow.attributes.position.needsUpdate=true}
 r.render(s,c);load.hidden=true;requestAnimationFrame(draw)
}
draw(last)
