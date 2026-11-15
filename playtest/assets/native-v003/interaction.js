import * as THREE from 'three';
import {TeaModel} from './tea-model.js';

const canvas=document.querySelector('#world');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
const world=new THREE.Scene();world.background=new THREE.Color('#dce6e4');
const camera=new THREE.PerspectiveCamera(64,innerWidth/innerHeight,.025,40);
camera.position.set(1.15,1.72,-2.5);camera.lookAt(2.28,1.55,-2.5);camera.rotation.reorder('YXZ');
world.add(new THREE.HemisphereLight('#eaf5ff','#b1a28e',2));
const light=new THREE.DirectionalLight('#fff0d5',3.1);light.position.set(-2,6,0);light.castShadow=true;
light.shadow.mapSize.set(2048,2048);Object.assign(light.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:20});light.shadow.normalBias=.012;world.add(light);
const fillLight=new THREE.DirectionalLight('#bddbec',.8);fillLight.position.set(1,4,-6);world.add(fillLight);
const geometry={'10009001':new THREE.BoxGeometry(1,1,1),'10009008':new THREE.CylinderGeometry(.5,.5,1,48),'10009002':new THREE.SphereGeometry(.5,32,20)};
const mats=new Map();
function mat(color){if(!mats.has(color))mats.set(color,new THREE.MeshStandardMaterial({color,roughness:.64,metalness:0}));return mats.get(color);}
function mesh(n){const m=new THREE.Mesh(geometry[n.assetId],mat(n.color));m.position.set(...n.position);m.scale.set(...n.scale);m.rotation.set(...n.rotation.map(THREE.MathUtils.degToRad),'ZYX');m.castShadow=true;m.receiveShadow=true;return m;}
const storageKey='xuehuang-tea-chute-v1';
let saved;try{saved=JSON.parse(localStorage.getItem(storageKey)||'null');}catch{}
const model=new TeaModel(saved),actors={};let lastSaved='';
const rack=new THREE.Vector3(2.184,1.44,-2.2),seat=new THREE.Vector3(1.965,1.146,-2.5);
const chuteQuaternion=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,0,THREE.MathUtils.degToRad(34)));
const liquidPivot=new THREE.Vector3(0,.015,0).applyQuaternion(chuteQuaternion).add(rack);
const actorPivots={cup:rack,liquid:liquidPivot,stream:new THREE.Vector3(1.965,1.614,-2.5),lever:new THREE.Vector3(2.036,2.028,-2.5)};
let ready=false;
try{
 const [fixed,moving]=await Promise.all(['fixed.json','moving.json'].map(async name=>{const r=await fetch(new URL(name,import.meta.url));if(!r.ok)throw Error(name);return r.json();}));
 for(const n of fixed.nodes)if(n.visible)world.add(mesh(n));
 for(const [key,pivot] of Object.entries(actorPivots)){const group=new THREE.Group();group.position.copy(pivot);if(key==='cup'||key==='liquid')group.quaternion.copy(chuteQuaternion);actors[key]=group;world.add(group);}
 for(const n of moving.nodes){const m=mesh(n);m.position.sub(actorPivots[n.layer]);if(n.layer==='cup'||n.layer==='liquid'){const inverse=chuteQuaternion.clone().invert();m.position.applyQuaternion(inverse);m.quaternion.premultiply(inverse);}actors[n.layer].add(m);}
 ready=true;canvas.dataset.ready='true';
}catch(error){document.querySelector('#status').textContent='设备加载失败';throw error;}

const moveButton=document.querySelector('#move'),valveButton=document.querySelector('#valve');
function distance(){return Math.hypot(camera.position.x-2.28,camera.position.z+2.5);}
function command(id){if(!ready)return;const ok=model.command(id,distance());if(!ok)toast(model.message);updateHud();}
moveButton.addEventListener('click',()=>command(1));valveButton.addEventListener('click',()=>command(2));
document.querySelector('#return-cup').addEventListener('click',()=>command(3));
const keys=new Set();
addEventListener('keydown',event=>{
 if(['KeyW','KeyA','KeyS','KeyD','KeyF','KeyE','KeyR'].includes(event.code)&&!event.ctrlKey&&!event.altKey){
  event.preventDefault();keys.add(event.code);if(!event.repeat){if(event.code==='KeyF')command(1);if(event.code==='KeyE')command(2);if(event.code==='KeyR')command(3);}
 }
});
addEventListener('keyup',event=>keys.delete(event.code));addEventListener('blur',()=>keys.clear());
let dragging=false,lastX=0,lastY=0;
canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!dragging)return;camera.rotation.y-=(e.clientX-lastX)*.003;camera.rotation.x=THREE.MathUtils.clamp(camera.rotation.x-(e.clientY-lastY)*.003,-1.1,.8);lastX=e.clientX;lastY=e.clientY;});
canvas.addEventListener('pointerup',()=>dragging=false);canvas.addEventListener('pointercancel',()=>dragging=false);
let toastUntil=0;
function toast(text){const el=document.querySelector('#toast');el.textContent=text;el.style.display='block';toastUntil=performance.now()+1800;}
function updateHud(){
 const near=distance()<=1.45;
 document.querySelector('#status').textContent=model.valve?'正在接绿茶':model.place===1?'杯子在手上':model.place===2?'杯子放在绿茶嘴下':'从斜槽取一个空杯';
 document.querySelector('#fillbar').style.width=`${model.fill/16*100}%`;
 document.querySelector('#amount').textContent=`绿茶 ${Math.round(model.fill/16*100)}% · 杯槽 ${model.place===0?4:3} 只${model.fill===16?' · 已接好':''}`;
 document.querySelector('#message').textContent=near?model.message:'靠近绿茶桶操作';
 moveButton.textContent=model.place===1?'F 放到茶嘴下':model.place===0?'F 从杯槽取杯':'F 取杯';moveButton.disabled=!near||model.valve;
 document.querySelector('#return-cup').disabled=!near||model.place!==1||model.fill>0||model.valve;
 valveButton.textContent=model.valve?'E 关茶阀':'E 开茶阀';valveButton.disabled=!near||model.place!==2||model.fill===16;
}
const held=new THREE.Vector3(),surface=new THREE.Vector3(),identity=new THREE.Quaternion();
let last=performance.now();
renderer.setAnimationLoop(now=>{
 const dt=Math.min((now-last)/1000,.1);last=now;
 const yaw=camera.rotation.y,forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 const step=new THREE.Vector3();if(keys.has('KeyW'))step.add(forward);if(keys.has('KeyS'))step.sub(forward);if(keys.has('KeyD'))step.add(right);if(keys.has('KeyA'))step.sub(right);
 if(step.lengthSq()>0){step.normalize().multiplyScalar(dt*1.65);camera.position.add(step);camera.position.x=THREE.MathUtils.clamp(camera.position.x,-1.6,1.52);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-6.35,-.35);}
 model.advance(dt,distance());
 if(ready){
  let target=model.place===2?seat:rack;
  if(model.place===1){held.set(.12,-.20,-.48).applyQuaternion(camera.quaternion).add(camera.position);target=held;}
  actors.cup.position.lerp(target,1-Math.exp(-dt*20));actors.cup.quaternion.slerp(model.place===1?camera.quaternion:model.place===0?chuteQuaternion:identity,1-Math.exp(-dt*20));
  surface.set(0,.015+model.fill*.007,0).applyQuaternion(actors.cup.quaternion).add(actors.cup.position);
  actors.liquid.position.copy(surface);actors.liquid.quaternion.copy(actors.cup.quaternion);actors.liquid.visible=model.fill>0;
  actors.stream.visible=model.valve;actors.lever.rotation.z=THREE.MathUtils.damp(actors.lever.rotation.z,model.valve?THREE.MathUtils.degToRad(28):0,18,dt);
  // The jet ends at the actual liquid surface, following its rise inside the cup.
  const top=1.937,bottom=1.146+.015+model.fill*.007;
  actors.stream.position.y=(top+bottom)/2;actors.stream.scale.y=(top-bottom)/.642;
 }
 const snapshot=JSON.stringify(model.snapshot());if(snapshot!==lastSaved){try{localStorage.setItem(storageKey,snapshot);lastSaved=snapshot;}catch{}}
 updateHud();if(now>toastUntil)document.querySelector('#toast').style.display='none';renderer.render(world,camera);
});
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
