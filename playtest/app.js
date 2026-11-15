import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {LightingCycle} from './assets/lighting-cycle.js';
import {ExteriorStream} from './streamer.js';
import {KitchenWorld} from './kitchen-world.js';
import {finishIllustratedMaterials,createIllustratedSky,updateIllustratedWater} from './assets/art-direction.js';
import {STATIONS,chooseCup,DELIVERY_POSITION,cupHandling,brewDevice,DRINK_DEVICES} from './kitchen-visuals.js';

const $=id=>document.getElementById(id), canvas=$('world'), panel=$('panel');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.4));
renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.94;
const scene=new THREE.Scene();scene.background=new THREE.Color('#b3dbe2');scene.fog=new THREE.FogExp2('#b3dbe2',.00018);scene.add(createIllustratedSky());
const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.08,8000);
const pmrem=new THREE.PMREMGenerator(renderer), room=new RoomEnvironment();
const environment=pmrem.fromScene(room,.04);scene.environment=environment.texture;scene.environmentIntensity=.45;room.dispose();pmrem.dispose();
const hemisphere=new THREE.HemisphereLight(0xc3e0f4,0x888d93,1.15);scene.add(hemisphere);
const sun=new THREE.DirectionalLight(0xffefd5,1.65);sun.position.set(-200,400,150);scene.add(sun);
const shopLight=new THREE.PointLight(0xffe6bc,24,9,2);shopLight.position.set(0,2.8,1);scene.add(shopLight);
for(const z of [-1.8,-4.5]){const light=new THREE.PointLight(0xffebcc,19,6,2);light.position.set(.2,2.9,z);scene.add(light);}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const taskLight=new THREE.SpotLight(0xfff0d6,24,8,1.15,.8,2);taskLight.position.set(.5,3,-3);taskLight.target.position.set(1.6,1.1,-2.7);taskLight.castShadow=true;taskLight.shadow.mapSize.set(1024,1024);taskLight.shadow.bias=-.0004;scene.add(taskLight,taskLight.target);
const brushCanvas=document.createElement('canvas');brushCanvas.width=256;brushCanvas.height=64;const brush=brushCanvas.getContext('2d');brush.fillStyle='#888';brush.fillRect(0,0,256,64);for(let i=0;i<64;i++){brush.fillStyle=`rgb(${120+(i*37%30)},${120+(i*37%30)},${120+(i*37%30)})`;brush.fillRect(0,i,256,1);}const brushed=new THREE.CanvasTexture(brushCanvas);brushed.wrapS=brushed.wrapT=THREE.RepeatWrapping;brushed.repeat.set(5,8);
function finishInterior(object){return finishIllustratedMaterials(object,brushed);}
const loader=new GLTFLoader();
let menuOpen=true;
let state=null,baseReady=false,loadPercent=0,busy=false,lastDraw='',toastTimer,selectedStation='shake',selectedCupId,layout,paused=false,actionInFlight=false,nextInput=0,lastCards='';
let yaw=Math.PI/2,pitch=-.22,drag=null,walking=false,sitting=false,oldPhase='',viewTween=null,viewMode='overview',pointerStart=null;
const keys=new Set(), player=new THREE.Vector3(0,2.15,3.45);
const lighting=new LightingCycle({scene,renderer,hemisphere,sun});
$('time-of-day').onclick=()=>{$('time-of-day').textContent='时段：'+lighting.next();};
camera.position.copy(player);
const kitchen=new KitchenWorld(scene,camera,canvas,act);
const pendingInputs=[];let focusDelivery=false;
const tray=document.createElement('div');tray.id='cup-tray';tray.setAttribute('aria-label','选择制作中的杯子');document.body.append(tray);
function activeCup(){return state?.slips?.find(s=>s.id===selectedCupId);}
function currentStation(){const sl=activeCup();return sl?.ready?'pack':sl?.next?.st;}
function stationName(id){if(kitchen.needsPickup(activeCup(),id))return '取回当前杯';const sl=activeCup(),tool=sl?.next?.vis?.tool;return id==='pack'?(sl?.ready?'前台出餐口':'封杯机'):tool==='fallenApple'?'地上的苹果':tool==='heavenFreezer'||tool==='agedPeach'?'贡品冷库':id==='brew'?brewDevice(sl).name:STATIONS[id]?.name||'操作台';}
function workPoint(id){if(kitchen.needsPickup(activeCup(),id)||activeCup()?.next?.vis?.pulse==='newton')return kitchen.cupPoint();const tool=activeCup()?.next?.vis?.tool;return kitchen.worldPoint(tool==='fallenApple'?[-1.05,.22,.3]:tool==='heavenFreezer'||tool==='agedPeach'?[-1.8,1.28,-.70]:id==='pack'&&activeCup()?.ready?DELIVERY_POSITION:id==='brew'?brewDevice(activeCup()).point:STATIONS[id].position);}
function nearStation(id){const p=workPoint(id);const bearing=Math.atan2(-(p.z-player.z),p.x-player.x);const screen=p.clone().project(camera);return Math.hypot(player.x-p.x,player.z-p.z)<1.45&&Math.cos(bearing-yaw)>.5&&screen.z<1&&Math.abs(screen.x)<.95&&Math.abs(screen.y)<.95;}
function notify(text){$('toast').textContent=text;$('toast').style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.opacity=0,2500);}
function dispose(object){object.removeFromParent();const materials=new Set(),textures=new Set(),geometries=new Set();object.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]).filter(Boolean))materials.add(m);});for(const m of materials){for(const v of Object.values(m))if(v?.isTexture)textures.add(v);m.dispose();}for(const g of geometries)g.dispose();for(const t of textures)t.dispose();}
const stream=new ExteriorStream({load:progress=>new Promise((resolve,reject)=>loader.load('/assets/outside.glb',g=>resolve(g.scene),e=>progress(e.total?e.loaded/e.total:0),reject)),attach:o=>scene.add(finishIllustratedMaterials(o)),dispose});
function phase(){return state?.afterwork?.phase || 'menu';}
function escape(text){return String(text??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));}
async function api(route,data){const r=await fetch('/api/'+route,{method:data?'POST':'GET',headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});const out=await r.json();if(!r.ok)throw Error(out.error||r.status);if(out.state){state=out.state;selectedCupId=chooseCup(state,selectedCupId)?.id??selectedCupId;await changed();draw();}return out;}
async function act(action,token){
  if(action.startsWith('device:')){
    const id=action.slice(7);if(menuOpen||paused)return;
    if(id==='syrup'){const p=kitchen.worldPoint(DRINK_DEVICES.syrup.point);if(Math.hypot(p.x-player.x,p.z-player.z)>1.45){notify('靠近糖浆泵再按压');return;}notify(kitchen.pumpBusy()?'泵头回弹中':kitchen.pumpSyrup()?'糖浆已出到量杯':'量杯已满');return;}
    if(['redTea','hotWater'].includes(id)){const p=kitchen.worldPoint(DRINK_DEVICES[id].point);if(Math.hypot(p.x-player.x,p.z-player.z)>1.45){notify('靠近'+DRINK_DEVICES[id].name+'再接取');return;}notify(kitchen.sampleDrink(id)?'已接到量杯':kitchen.deviceBusy()?'正在出料，请稍候':'量杯已满');return;}
    if(id!==brewDevice(activeCup()).id){notify('当前这一步需要'+brewDevice(activeCup()).name);return;}action='brew';
  }

  if(action==='shake'&&currentStation()==='brew'&&brewDevice(activeCup()).id==='prep')action='brew';
  const station=!!STATIONS[action],sl=activeCup();
  if(station){
    if(menuOpen||state?.practiceComplete)return;if(kitchen.deviceBusy()){notify('正在出料，请稍候');return;}if(kitchen.fireActive()){notify('正在烤香并递出，请稍候');return;}if((sl?.waitLeft||0)>0){notify(`萃取剩余 ${Math.ceil(sl.waitLeft)} 秒`);return;}
    if(!sl){notify('先选择一杯饮品');return;}
    if(action!==currentStation()){notify(`当前这杯下一步在${STATIONS[currentStation()]?.name}，不会操作其它杯`);return;}
    if(paused){notify('先继续营业，再操作');return;}
    if(viewTween){notify('正在靠近工位…');return;}
    if(actionInFlight){if(pendingInputs.length<24)pendingInputs.push({action,slipId:sl.id});return;}
    selectedStation=action;kitchen.selected=action;
    if(!nearStation(action)){notify(`面向并靠近${stationName(action)}再按 E`);draw();return;}
    if(kitchen.needsPickup(sl,action)){if(!kitchen.canPickup()){notify('设备动作尚未结束');return;}kitchen.pickup();notify('已拿起当前杯，可以前往下一工位');draw();return;}
    kitchen.prepare(sl);actionInFlight=true;
  }
  try{const r=await api('action',{action,token,...(station?{slipId:sl.id}:{})});if(!r.result.ok)notify(r.result.why||'现在不能这样做');else if(station){kitchen.feedback(action,r.result);if(r.result.delivered||r.result.served)notify(action==='fire'?'点火，烤香后整支带火递出':`${sl.name}已交付${state.practice?'':'，整单完成后结账'}`);draw();}}catch(e){notify('操作失败：'+e.message);}finally{if(station){actionInFlight=false;let queued;while((queued=pendingInputs.shift())){if(queued.slipId===selectedCupId&&queued.action===currentStation()&&!paused){act(queued.action);break;}}}}
}
function toggleCup(){
  if(paused||menuOpen||actionInFlight||kitchen.fireActive()||state?.practiceComplete||!activeCup())return;const m=kitchen.cupModel();if(!m)return;
  if(m.placement?.mode==='held'){const id=currentStation();if(!nearStation(id)){notify('走近操作台再放下杯子');return;}kitchen.place(id,activeCup()?.ready?'bench':id==='pack'?'machine':'bench',activeCup()?.ready?DELIVERY_POSITION:undefined);}
  else{const p=kitchen.cupPoint(),angle=Math.atan2(-(p.z-player.z),p.x-player.x);if(Math.hypot(p.x-player.x,p.z-player.z)>1.45||Math.cos(angle-yaw)<.5){notify('靠近并面向杯子后按 F 拿起');return;}if(!kitchen.canPickup()){notify('设备还在运行，暂时不能拿走杯子');return;}kitchen.pickup();}
  draw();
}
function setView(id='overview',instant=false){
  // During play a request only marks a destination. Never translate the camera.
  viewTween=null;viewMode='walk';camera.fov=68;camera.updateProjectionMatrix();
  if(instant){player.set(.70,1.72,-2.65);yaw=-.12;pitch=-.28;}
  else if(id!=='overview')notify(`下一步：${stationName(id)}，跟随屏幕中央方向提示步行靠近`);
}
function navigation(){
  const id=currentStation();if(menuOpen||phase()!=='business'||!id||state?.practiceComplete){$('directions').textContent='';return;}
  if(activeCup()?.waitLeft>0){$('directions').textContent=`现萃速溶咖啡 · ${Math.ceil(activeCup().waitLeft)} 秒`;return;}
  const p=workPoint(id),distance=Math.hypot(p.x-player.x,p.z-player.z);
  const desired=Math.atan2(-(p.z-player.z),p.x-player.x),angle=Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw));
  const vertical=Math.atan2(p.y-player.y,distance)-pitch;
  const direction=Math.abs(angle)<.35?(vertical<-.25?'↓':vertical>.25?'↑':'•'):Math.abs(angle)>2.6?'↶':angle>0?'←':'→';
  $('directions').textContent=nearStation(id)?`E · ${kitchen.needsPickup(activeCup(),id)?'拿起当前杯':activeCup()?.ready?'交付饮品':activeCup()?.next?.t}`:distance<1.45?`${direction} 转向${stationName(id)} · 面向设备后按 E`:`${direction} ${stationName(id)} · ${distance.toFixed(1)} m · WASD 行走`;
}

async function changed(){
  const p=phase();
  // Refresh drops GPU resources while the Lua session survives. Re-enter through
  // the same loading gate instead of showing an empty exterior.
  if(p==='outdoors'&&!stream.current){await act('return');await act('exit');return;}
  if(p!==oldPhase){
    const previous=oldPhase;oldPhase=p;keys.clear();
    if(p==='business'||p==='menu'){stream.unload();sitting=false;selectedCupId=chooseCup(state)?.id;setView('overview',true);}
    if(p==='outdoors'){viewTween=null;camera.fov=65;camera.updateProjectionMatrix();player.set(1.8,1.7,12);yaw=0;pitch=.03;}
    if(p==='shop' && previous==='outdoors'){stream.unload();sitting=false;setView('overview',true);}
    if(p==='shop' && previous==='loading')stream.unload();
    if(p==='loading'){
      const request=state.afterwork.request;loadPercent=0;
      // Do not await loading from the tick/action response; cancellation stays responsive.
      stream.request(n=>{loadPercent=n;draw();}).then(loaded=>{if(loaded&&phase()==='loading'&&state.afterwork.request===request)return act('loaded',request);}).catch(e=>{if(phase()==='loading'&&state.afterwork.request===request){notify('街区加载失败，可以重试。');act('failed',request);}console.error(e);});
    }
  }
}
function button(text,action,primary=false,disabled=false){return `<button data-action="${action}" class="${primary?'primary':''}" ${disabled?'disabled':''}>${text}</button>`;}
// Keep live buttons in place while patience bars/time update; replacing the whole
// panel between pointer-down and pointer-up can swallow a player's click.
function patchChildren(parent,next){
  for(let i=0;i<next.childNodes.length;i++){
    const wanted=next.childNodes[i],current=parent.childNodes[i];
    if(!current){parent.appendChild(wanted.cloneNode(true));continue;}
    if(current.nodeType!==wanted.nodeType||current.nodeName!==wanted.nodeName){parent.replaceChild(wanted.cloneNode(true),current);continue;}
    if(current.nodeType===Node.TEXT_NODE){if(current.textContent!==wanted.textContent)current.textContent=wanted.textContent;continue;}
    if(current.nodeType===Node.ELEMENT_NODE){
      for(const attr of [...current.attributes])if(!wanted.hasAttribute(attr.name))current.removeAttribute(attr.name);
      for(const attr of wanted.attributes)if(current.getAttribute(attr.name)!==attr.value)current.setAttribute(attr.name,attr.value);
      patchChildren(current,wanted);
    }
  }
  while(parent.childNodes.length>next.childNodes.length)parent.lastChild.remove();
}
function draw(){
  const p=phase(), s=state;let html='';
  document.body.dataset.phase=menuOpen?'menu':p;$('menu').hidden=menuOpen||!s?.started;
  $('pause').hidden=menuOpen||p!=='business';$('pause').textContent=paused?'继续':'暂停';
  if(menuOpen||!s?.started){$('status').textContent=baseReady?'纵深门店 · 制作与下班小样':'正在加载门店…';html=`<div class="eyebrow">把这杯，从头做到尾</div><h1>雪皇的后厨</h1><p>选择单杯练习或正式营业。WASD 行走，拖动环顾，靠近设备按 E。</p>${s?.started?`<div class="row">${button('继续当前进度','resume')}</div>`:''}<label>单杯练习 <select id="recipe"><option value="dryice">干冰干柠檬水</option><option value="instcoffee">现萃速溶咖啡</option><option value="qilin">白芝麻火麒麟</option><option value="bromine">空杯满杯千溴水</option><option value="newton">牛顿苹果奶绿</option><option value="peach">蟠桃四季春</option></select></label><div class="row">${button('先练一杯','practice',true,!baseReady)}</div><p class="small">练习没有倒计时和催单，可以慢慢熟悉设备。</p><div class="divider"></div><label>正式营业 <select id="mode"><option value="fast">每天 2 分钟 · 5 天</option><option value="slow">每天 4 分钟 · 5 天</option><option value="quick">一日体验 · 5 分钟</option></select></label><div class="row">${button('开门营业','start',false,!baseReady)}</div>`;}
  else if(s.practiceComplete&&kitchen.fireActive()){$('status').textContent='白芝麻火麒麟 · 烤香后递出';html='<div class="eyebrow">白芝麻火麒麟</div><h2>冰淇淋机喷火</h2><p>拉下冰淇淋机手柄，让出料嘴喷火；烤香后整支带火递出。</p>'; }
  else if(s.practiceComplete){$('status').textContent='单杯练习完成';html=`<div class="eyebrow">从第一步，到交给客人</div><h1>这杯做好了</h1><p>可以再练一次，或者正式开门营业。</p><div class="row">${button('再练一杯','again',true)}${button('回到开始','reset')}</div>`;}
  else if(p==='business'){
    $('status').textContent=paused?'已暂停 · 可以查看店内':s.practice?'单杯练习 · 无倒计时':`第 ${s.day}/${s.days} 天 · ${s.phase==='closing'?'打烊收尾':`剩余 ${Math.max(0,Math.ceil(s.dayLeft))} 秒`} · 已出餐 ${s.served} 杯`;
    const sl=activeCup(),n=sl?.next,id=currentStation();
    const pressure=sl?.recipe==='dryice'&&sl.steps[0]?.ok?Math.round(25000*Math.pow(sl.steps[1]?.ok?1:(sl.steps[1]?.done||0)/6,1.6)):null;
    html=`<div class="eyebrow">${sl?`订单 #${sl.orderId} · 杯 #${sl.id}`:'等候点单'}</div><h2>${escape(sl?.name||'后厨已就绪')}</h2>${sl?`<div class="step-count">${sl.steps.filter(x=>x.ok).length}/${sl.steps.length} 步</div><p class="next-step">${escape(sl.waitLeft>0?`速溶粉正在被「现萃」 · 剩余 ${Math.ceil(sl.waitLeft)} 秒`:sl.ready?'已封杯，送到前台出餐口':n?.t)}</p>${n?.taps?`<div class="progress"><i style="width:${100*(n.done||0)/n.taps}%"></i></div><div class="small">连按 ${n.done||0}/${n.taps} 次</div>`:''}${pressure!==null?`<div class="pressure"><b>${pressure.toLocaleString()}</b> kPa · ${sl.steps[2]?.ok?'固态干冰已出现':'杯中空气'}</div>`:''}<div class="row">${button(sl.waitLeft>0?'设备运行中':nearStation(id)?kitchen.needsPickup(sl,id)?'E · 取回杯子':'E · 操作一次':`走近${stationName(id)}`,'continue',true,paused||sl.waitLeft>0)}</div>`:'<p>顾客到店后，下方会出现杯子卡片。</p>'}<div class="row">${button('标记下一工位','focus',false,!sl)}</div><div class="small">WASD 走动 · 拖动环顾<br>${escape(kitchen.handlingText())}</div>`;
  } else {
    const rec=s.dayStats.at(-1);$('status').textContent=`第 ${s.day} 天已打烊 · 营业计时停止`;
    if(p==='settlement')html=`<div class="eyebrow">今天辛苦了</div><h1>打烊了</h1><p>出餐 ${rec?.served||0} 杯　营业额 ¥${rec?.money||0}<br>当日房租 ¥${rec?.rent||0}　累计欠租 ¥${s.rentDebt}</p>${s.ended?'<p>这轮营业已经结束，今晚还可以出门走走。</p>':''}<div class="row">${button('下班休息','rest',true)}${!s.ended?button('直接开下一天','open'):''}</div>`;
    if(p==='shop')html=`<div class="eyebrow">留在店里，也很好</div><h2>接下来随你</h2><p>没有催单声了。可以出去散步，也可以准备下一天。</p><div class="row">${button('出门散步','exit',true)}${!s.ended?button('开门营业','open'):button('回到开始','reset')}</div>`;
    if(p==='loading')html=`<div class="eyebrow">推门之前</div><h2>正在准备街区</h2><p>街道与江景准备好后再出门。</p><div class="progress"><i style="width:${Math.round(loadPercent*100)}%"></i></div><p>${Math.round(loadPercent*100)}%</p>${button('先留在店里','cancel')}`;
    if(p==='outdoors'){
      const quay=player.x>294;
      html=`<div class="eyebrow">下班了</div><h2>${quay?'黄浦江边':'往江边走走'}</h2><p>${quay?'可以靠一会儿栏杆，看看对岸。':'沿街向前就是江边。慢慢走，不赶时间。'}</p><div class="row">${quay?button(sitting?'起身走走':'倚栏观景','sit',true):''}${button('返回门店','return')}</div>`;
    }
  }
  if(html!==lastDraw){const selected=$('mode')?.value,recipe=$('recipe')?.value,template=document.createElement('template');template.innerHTML=html;patchChildren(panel,template.content);if(selected&&$('mode'))$('mode').value=selected;if(recipe&&$('recipe'))$('recipe').value=recipe;lastDraw=html;}
  tray.hidden=menuOpen||p!=='business'||s?.practiceComplete;
  const cards=(s?.slips||[]).map(c=>{const enabled=c.ready||c.started||c.slotReady||c.next?.noSlot;return `<button data-cup="${c.id}" class="cup-card ${c.id===selectedCupId?'active':''}" ${enabled?'':'disabled'}><b>#${c.id} ${escape(c.name)}</b><span>${enabled?(c.waitLeft>0?`萃取中 · ${Math.ceil(c.waitLeft)} 秒`:c.ready?'已封杯 · 待交付':escape(c.next?.st==='brew'?brewDevice(c).name:STATIONS[c.next?.st]?.name||'制作中')):'等待后厨名额'}</span><small>订单 #${c.orderId} · ${c.steps.filter(x=>x.ok).length}/${c.steps.length} 步</small></button>`;}).join('');
  if(cards!==lastCards){const t=document.createElement('template');t.innerHTML=cards;patchChildren(tray,t.content);lastCards=cards;}
  $('directions').textContent=p==='outdoors'?(sitting?'拖动画面环顾 · 再按“起身走走”继续':'WASD 行走 · 方向键转头 · 拖动环顾 · Shift 快走'):'';
  kitchen.sync(menuOpen?{...state,afterwork:{phase:'menu'}}:state,selectedCupId);
}
panel.addEventListener('click',async e=>{
  const action=e.target.closest('[data-action]')?.dataset.action;if(!action||busy)return;
  if(action==='resume'){menuOpen=false;draw();return;}
  if(action==='continue'){if(currentStation())act(currentStation());return;}
  if(action==='focus'||action==='overview'){setView(action==='focus'?currentStation():'overview');draw();return;}
  if(action==='sit'){sitting=!sitting;if(sitting){player.set(311.8,1.55,20);yaw=-.22;pitch=.13;}draw();return;}
  if(action==='reset'){stream.unload();oldPhase='';paused=false;menuOpen=true;selectedCupId=undefined;await api('reset',{});return;}
  busy=true;try{if(['start','practice','again'].includes(action)){const recipe=action==='again'?state.practice:$('recipe')?.value,mode=$('mode')?.value;oldPhase='';paused=false;menuOpen=false;selectedCupId=undefined;kitchen.clearCups();await api(action==='start'?'start':'practice',action==='start'?{mode}:{recipe});}else await act(action);}finally{busy=false;}
});
tray.onclick=e=>{if(kitchen.fireActive())return;const card=e.target.closest('[data-cup]');if(!card||card.disabled)return;selectedCupId=Number(card.dataset.cup);draw();};
$('menu').onclick=()=>{menuOpen=true;keys.clear();pendingInputs.length=0;draw();};
$('pause').onclick=()=>{paused=!paused;pendingInputs.length=0;keys.clear();draw();};
$('help').onclick=()=>{keys.clear();$('instructions').showModal();};
window.addEventListener('keydown',e=>{
  if(menuOpen||$('instructions').open||['SELECT','INPUT'].includes(e.target.tagName))return;
  const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
  if(k==='escape'&&phase()==='business'){paused=!paused;keys.clear();draw();return;}
  keys.add(k);
  if(e.repeat)return;
  if(k==='f'&&phase()==='business'){toggleCup();return;}
  if(phase()==='business'){if(k==='e'){if(currentStation())act(currentStation());return;}const action={y:'shake',h:'fire',k:'chem',p:'brew',' ':'pack',z:'pack'}[k];if(action)act(action);}
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();drag=null;});
canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};pointerStart={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!drag){canvas.style.cursor=kitchen.pick(e.clientX,e.clientY)?'pointer':'default';return;}viewTween=null;yaw-=(e.clientX-drag.x)*.003;pitch-=(e.clientY-drag.y)*.003;pitch=THREE.MathUtils.clamp(pitch,-1,1);drag={x:e.clientX,y:e.clientY};});
canvas.addEventListener('pointerup',e=>{if(pointerStart&&Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y)<6){const station=kitchen.pick(e.clientX,e.clientY);if(station)act(station);}drag=null;pointerStart=null;});canvas.addEventListener('pointercancel',()=>{drag=null;pointerStart=null;});
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

// The walkable corridor follows the fictional paving, not the real road network.
function walkable(x,z){if(phase()==='business')return x>=-1.5&&x<=1.25&&z>=-5.9&&z<=2.35&&!(x>-.82&&z>-.15&&z<.75);return (x>=-4&&x<=296&&z>=7&&z<=22)||(x>=296&&x<=312.3&&z>=-16&&z<=56);}
let last=performance.now(),lastQuay=false,lastTelemetry=0,lastFire=false;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;
  if(viewTween){const t=Math.min(1,(now-viewTween.start)/viewTween.duration),ease=t*t*(3-2*t),part=Math.min(viewTween.points.length-2,Math.floor(ease*(viewTween.points.length-1))),local=ease*(viewTween.points.length-1)-part;player.lerpVectors(viewTween.points[part],viewTween.points[part+1],local);yaw=THREE.MathUtils.lerp(viewTween.fromYaw,viewTween.yaw,ease);pitch=THREE.MathUtils.lerp(viewTween.fromPitch,viewTween.pitch,ease);if(t===1){viewTween=null;draw();}}
  if(!menuOpen&&(phase()==='outdoors'||phase()==='business')&&!$('instructions').open){
    if(keys.has('arrowleft'))yaw+=dt*1.2;if(keys.has('arrowright'))yaw-=dt*1.2;
    if(keys.has('arrowup'))pitch=Math.min(1,pitch+dt*.8);if(keys.has('arrowdown'))pitch=Math.max(-1,pitch-dt*.8);
    if(!sitting&&!viewTween&&!paused){const f=Number(keys.has('w'))-Number(keys.has('s')),r=Number(keys.has('d'))-Number(keys.has('a')),n=Math.hypot(f,r)||1,speed=phase()==='business'?1.65:keys.has('shift')?14:4;
      const dx=(Math.cos(yaw)*f+Math.sin(yaw)*r)*speed*dt/n,dz=(-Math.sin(yaw)*f+Math.cos(yaw)*r)*speed*dt/n;
      if(walkable(player.x+dx,player.z))player.x+=dx;if(walkable(player.x,player.z+dz))player.z+=dz;
      const wasWalking=walking;walking=!!(f||r);if(walking)viewMode='walk';if(walking!==wasWalking)draw();
    }
    const quay=phase()==='outdoors'&&player.x>294;if(quay!==lastQuay){lastQuay=quay;draw();}
  }else walking=false;
  camera.position.copy(player);camera.lookAt(player.x+Math.cos(yaw)*Math.cos(pitch),player.y+Math.sin(pitch),player.z-Math.sin(yaw)*Math.cos(pitch));
  camera.updateMatrixWorld();lighting.update(dt,player);updateIllustratedWater(now/1000);kitchen.update(now,dt);canvas.dataset.fireStage=kitchen.fireStage(now);navigation();const fire=kitchen.fireActive();if(fire!==lastFire){if(lastFire&&!fire&&!menuOpen)notify('白芝麻火麒麟已带火递出');lastFire=fire;draw();}
  renderer.render(scene,camera);requestAnimationFrame(frame);
  if(now-lastTelemetry>700){lastTelemetry=now;canvas.dataset.telemetry=JSON.stringify({phase:phase(),lighting:lighting.target.name,night:lighting.current.night,menuOpen,practice:state?.practice,paused,selectedCupId,layout:layout?.version,position:player.toArray(),exterior:!!stream.current,cameraFov:camera.fov,roasting:kitchen.fireActive(),fireVisible:kitchen.roasting.root.visible,syrupLevel:kitchen.syrupLevel,dispensingDevice:kitchen.animations.find(a=>a.station==='brew'&&a.result.visual?.fill!==undefined)?.device?.id,cupScreen:[...kitchen.models.values()].filter(m=>m.slip.id===selectedCupId&&!m.removed).map(m=>{const p=m.group.getWorldPosition(new THREE.Vector3()).project(camera);return [p.x,p.y,p.z];}),geometries:renderer.info.memory.geometries,drawCalls:renderer.info.render.calls,movingParts:Object.keys(kitchen.moving||{}),cups:[...kitchen.models.values()].filter(m=>!m.removed).map(m=>({id:m.slip.id,handling:m.placement?.mode,device:m.placement?.device,recipe:m.slip.recipe,position:kitchen.worldPoint(m.group.position.toArray()).toArray(),sealed:m.lid.visible,fog:m.cloud.visible,dryice:m.dryice.visible,liquid:m.liquid.visible,fill:m.liquid.scale.y}))});}
}

let ticking=false;
setInterval(async()=>{if(ticking||menuOpen||paused||document.hidden||!state?.started||phase()!=='business'||$('instructions').open)return;ticking=true;try{await api('tick',{dt:.1});}catch(e){notify('本地服务连接中断');}finally{ticking=false;}},100);
try{const response=await fetch('/assets/layout.json');if(!response.ok)throw Error('缺少纵深门店布局');layout=await response.json();kitchen.setLayout(layout);await Promise.all([new Promise((resolve,reject)=>loader.load('/assets/work.glb',g=>{scene.add(finishInterior(g.scene));resolve();},undefined,reject)),new Promise((resolve,reject)=>loader.load('/assets/equipment.glb',g=>{kitchen.attachEquipment(finishInterior(g.scene));resolve();},undefined,reject))]);baseReady=true;await api('state');draw();requestAnimationFrame(frame);}catch(e){$('status').textContent='门店载入失败';panel.innerHTML='<h2>载入失败</h2><p>'+escape(e.message)+'</p><p>请确认已导出门店与活动设备。</p>';console.error(e);}

// Read-only local diagnostics, useful for render/resource verification.
Object.defineProperty(window,'xuehuangDebug',{get:()=>({phase:phase(),position:player.toArray(),baseReady,exteriorAttached:!!stream.current,renderer:renderer.info})});
