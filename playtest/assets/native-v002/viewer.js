import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

const renderer=new THREE.WebGLRenderer({canvas:document.querySelector('#view'),antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.22;
const scene=new THREE.Scene();scene.background=new THREE.Color('#e5e7df');
const camera=new THREE.PerspectiveCamera(40,innerWidth/innerHeight,.025,80);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;
controls.minDistance=.35;controls.maxDistance=15;controls.maxPolarAngle=Math.PI*.89;
scene.add(new THREE.HemisphereLight('#eaf4ff','#9a9484',2.0));
const sun=new THREE.DirectionalLight('#fff0d4',3.1);sun.position.set(-3,7,2);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:20});
sun.shadow.normalBias=.018;scene.add(sun);
const fill=new THREE.DirectionalLight('#c6dfef',1.0);fill.position.set(1,4,-6);scene.add(fill);
const geometries={
 '10009001':new THREE.BoxGeometry(1,1,1),
 '10009008':new THREE.CylinderGeometry(.5,.5,1,48),
 '10009002':new THREE.SphereGeometry(.5,32,20)
};
const materials=new Map();
function material(color){if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.65,metalness:0}));return materials.get(color);}
function build(data){
 const group=new THREE.Group();
 for(const n of data.nodes){
  if(!n.visible)continue;
  const geometry=geometries[n.assetId];if(!geometry)throw Error(`Unsupported preview primitive ${n.assetId}`);
  const mesh=new THREE.Mesh(geometry,material(n.color||'#a3b5be'));
  mesh.position.set(...n.position);mesh.scale.set(...n.scale);
  mesh.rotation.set(...n.rotation.map(THREE.MathUtils.degToRad),'ZYX');
  mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=n.name;
  mesh.userData.wall=n.name==='侧墙'||n.name==='后墙';group.add(mesh);
 }
 return group;
}
const views={
 tea:{title:'茶水区 · 四桶与筒架',subtitle:'桶盖、提把、独立扳柄与沥水盘',position:[-.83,2.85,-.77],target:[2.16,1.91,-2.66],description:'四种茶水用柔和色牌区分，器具朝向员工通道。拖动旋转，滚轮缩放。'},
 sealer:{title:'封口机 · 结构细化',subtitle:'双膜卷、导膜辊、走膜带与开孔杯托',position:[-.43,1.94,-.82],target:[.15,1.49,.28],description:'杯托保留实际开孔和抽拉方向。膜卷、压封头及控制面板可从轮廓辨识；内部机械为概念结构。'},
 room:{title:'门店布局 · 原位细化',subtitle:'保持纵深门店与原有设备位置',position:[-6.6,7.2,5.5],target:[0,1.0,-2.3],description:'墙体在此预览中隐藏，便于检查员工通道。其余机器仍为占位，本轮细化范围是四茶桶、筒架和封口机。'}
};
let current='tea',before=false,detail,calibration;
function selectView(id){
 current=id;const v=views[id];camera.position.set(...v.position);controls.target.set(...v.target);controls.update();
 for(const button of document.querySelectorAll('[data-view]'))button.setAttribute('aria-pressed',String(button.dataset.view===id));
 document.querySelector('#title').textContent=v.title;document.querySelector('#subtitle').textContent=v.subtitle;
 document.querySelector('#description').textContent=v.description;
}
function compare(){
 detail.visible=!before;calibration.visible=before;
 document.querySelector('#compare').setAttribute('aria-pressed',String(before));
 document.querySelector('#compare').textContent=before?'返回细化版':'对比校准版';
 document.querySelector('#count').innerHTML=`${before?calibration.children.length:detail.children.length}<small>个原生基元</small>`;
 document.querySelector('#version').textContent=before?'尺寸校准 v001':'设备细化 v002';
}
try{
 const data=await Promise.all(['scene.json','before.json'].map(async p=>{const response=await fetch(new URL(p,import.meta.url));if(!response.ok)throw Error(response.status);return response.json();}));
 detail=build(data[0]);calibration=build(data[1]);scene.add(detail,calibration);
 // Cutaway is preview-only: exported walls remain visible in the GIA.
 for(const group of [detail,calibration])for(const mesh of group.children)if(mesh.userData.wall)mesh.visible=false;
 selectView(current);compare();
 document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>selectView(button.dataset.view)));
 document.querySelector('#compare').addEventListener('click',()=>{before=!before;compare();});
 renderer.domElement.dataset.ready='true';
}catch(error){const el=document.querySelector('#failure');el.hidden=false;el.textContent=`预览加载失败：${error.message}`;throw error;}
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera);});
