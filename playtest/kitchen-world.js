import * as THREE from 'three';
import {finishToonMaterial} from './assets/art-direction.js';
import {RoastingFire} from './assets/roasting-fire.js';
import {STATIONS,stationSlip,cupVisual,liquidTopRadius,DELIVERY_POSITION,cupHandling,ICE_CREAM_NOZZLE,FIRE_PRESENT_POSITION,DRINK_DEVICES,brewDevice} from './kitchen-visuals.js';

export class KitchenWorld {
  constructor(scene,camera,canvas,onAction){
    Object.assign(this,{scene,camera,canvas,onAction});
    this.root=new THREE.Group();this.root.name='Live kitchen';scene.add(this.root);
    this.models=new Map();this.hits=[];this.tags={};this.animations=[];this.selected='shake';
    this.overlay=document.createElement('div');this.overlay.id='world-actions';this.overlay.setAttribute('aria-label','场景设备操作');document.body.append(this.overlay);
    this.ray=new THREE.Raycaster();this.ndc=new THREE.Vector2();this.projected=new THREE.Vector3();
    this.materials={steel:new THREE.MeshStandardMaterial({color:0x91a7af,metalness:.78,roughness:.46,envMapIntensity:.65}),dark:new THREE.MeshStandardMaterial({color:0x182731,roughness:.5}),red:new THREE.MeshStandardMaterial({color:0xc95550,roughness:.48}),wood:new THREE.MeshStandardMaterial({color:0xc4a57a,roughness:.7}),glass:new THREE.MeshPhysicalMaterial({color:0xc5e6ed,transparent:true,opacity:.22,roughness:.16,side:THREE.DoubleSide}),white:new THREE.MeshStandardMaterial({color:0xf1e9d7,roughness:.6})};
    for(const material of Object.values(this.materials))finishToonMaterial(material);
    const sprite=document.createElement('canvas');sprite.width=sprite.height=64;const ctx=sprite.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32);gradient.addColorStop(0,'rgba(255,255,255,.65)');gradient.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);this.fogTexture=new THREE.CanvasTexture(sprite);
    for(const [id,config]of Object.entries(STATIONS)){
      if(id!=='brew')this.addHit(id,config.position,config.hit);
      const tag=document.createElement('button');tag.className='world-tag';tag.dataset.station=id;tag.setAttribute('aria-label','操作'+config.name);
      tag.innerHTML=`<b>${config.key} · ${config.name}</b><span>暂无制作</span><i></i>`;
      tag.onclick=()=>{this.selected=id;onAction(id);};this.overlay.append(tag);this.tags[id]=tag;
      const ring=new THREE.Mesh(new THREE.RingGeometry(.1,.112,48),new THREE.MeshBasicMaterial({color:0xd8bb78,transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false}));
      ring.rotation.x=-Math.PI/2;ring.position.set(config.position[0],1.108,config.position[2]);this.root.add(ring);config.ring=ring;
    }
    this.addHit('brew',[-1.05,.22,.3],[.15,.15,.15]);this.addHit('brew',[-1.8,1.28,-.70],[.35,.35,.35]);
    this.addHit('pack',[2.03,1.32,.95],[.45,.45,.40]);
    this.buildTools();this.buildDispensers();this.buildStoryProps();this.visible(false);
  }
  mesh(geo,material,parent=this.root,position=[0,0,0]){const m=new THREE.Mesh(geo,material);m.position.set(...position);parent.add(m);return m;}
  setLayout(layout){this.root.position.set(...layout.translation);this.root.rotation.y=layout.rotation_y;this.root.updateMatrixWorld(true);}
  worldPoint(point){this.root.updateMatrixWorld(true);return this.root.localToWorld(new THREE.Vector3(...point));}
  selectedSlip(id){return stationSlip(this.state,id,this.selectedCupId);}
  box(size,position,material,parent){
    const [w,h,d]=size,r=Math.min(.006,w/6,h/6,d/6),shape=new THREE.Shape();
    shape.moveTo(-w/2+r,-h/2);shape.lineTo(w/2-r,-h/2);shape.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);shape.lineTo(w/2,h/2-r);shape.quadraticCurveTo(w/2,h/2,w/2-r,h/2);shape.lineTo(-w/2+r,h/2);shape.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);shape.lineTo(-w/2,-h/2+r);shape.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:d-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r/2,bevelSegments:2,steps:1,curveSegments:5});geometry.translate(0,0,-d/2+r);
    return this.mesh(geometry,material,parent,position);
  }
  cylinder(top,bottom,height,position,material,parent){return this.mesh(new THREE.CylinderGeometry(top,bottom,height,32),material,parent,position);}
  addHit(id,position,size){const box=this.mesh(new THREE.BoxGeometry(...size),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}),this.root,position);box.userData.station=id;this.hits.push(box);}
  pick(x,y){if(!this.active)return null;const r=this.canvas.getBoundingClientRect();this.ndc.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);this.ray.setFromCamera(this.ndc,this.camera);return this.ray.intersectObjects(this.hits,false)[0]?.object.userData.station||null;}
  visible(on){this.active=on;this.overlay.hidden=!on;for(const config of Object.values(STATIONS))config.ring.visible=on;for(const model of this.models.values())model.group.visible=on;if(!on){this.animations=[];this.fireUntil=0;this.roasting?.hide();if(this.hammer)this.hammer.visible=false;if(this.stream)this.stream.visible=false;if(this.teaPitcher)this.teaPitcher.visible=false;if(this.pumpStream)this.pumpStream.visible=false;for(const {node,position,rotation}of Object.values(this.moving||{})){node.position.copy(position);node.rotation.copy(rotation);}}}
  attachEquipment(object){this.equipment=object;this.scene.add(object);this.moving={};this.cutaway=[];object.traverse(node=>{if(node.name.startsWith('Shop_front')||node.name.startsWith('Shop_warm_canopy')||node.name.startsWith('Canopy_light'))this.cutaway.push(node);if(node.name.startsWith('Tea_tap_lever')||node.name.startsWith('ICE_CREAM_LEVER_'))this.moving[node.name]={node,position:node.position.clone(),rotation:node.rotation.clone()};});for(const name of ['Sealer_CUP_DRAWER_Y','Sealer_HEAT_HEAD_Z','Sealer_SUPPLY_REEL_X','Sealer_WASTE_REEL_X']){const node=object.getObjectByName(name);if(node)this.moving[name]={node,position:node.position.clone(),rotation:node.rotation.clone()};}}
  buildTools(){
    const {steel,dark,wood,white,red}=this.materials;
    // Coffee unit on the original flat area, with portafilter, group head and tray.
    this.coffee=new THREE.Group();this.coffee.position.set(.20,1.11,-.78);this.root.add(this.coffee);
    this.box([.33,.035,.38],[0,.017,0],dark,this.coffee);
    this.box([.33,.36,.16],[0,.21,-.09],steel,this.coffee);
    this.box([.33,.10,.31],[0,.43,-.025],red,this.coffee);
    this.cylinder(.05,.05,.045,[0,.36,.09],steel,this.coffee);
    this.filter=new THREE.Group();this.filter.position.set(0,.325,.11);this.coffee.add(this.filter);
    this.cylinder(.043,.04,.035,[0,0,0],dark,this.filter);this.box([.025,.025,.17],[0,0,.10],dark,this.filter);
    this.grounds=this.cylinder(.034,.034,.005,[0,.02,0],new THREE.MeshStandardMaterial({color:0x472b1a}),this.filter);this.grounds.visible=false;
    for(let i=0;i<9;i++)this.box([.012,.008,.21],[-.12+i*.03,.043,.04],steel,this.coffee);
    // A lemon muddler: vertical shaft and a head that fits inside the cup mouth.
    this.hammer=new THREE.Group();this.hammer.position.set(-.22,1.53,-.47);this.root.add(this.hammer);
    this.cylinder(.013,.013,.24,[0,.02,0],wood,this.hammer);this.cylinder(.034,.034,.025,[0,-.11,0],wood,this.hammer);
    // Graduated jug, milk pitcher and a reagent bottle occupy the pickup counter's rear.
    this.jug=new THREE.Group();this.jug.position.set(2.38,1.17,.25);this.root.add(this.jug);
    this.cylinder(.06,.055,.16,[0,.08,0],steel,this.jug);this.box([.015,.09,.06],[.07,.08,0],steel,this.jug);
    for(let i=0;i<5;i++)this.box([.045,.003,.003],[0,.04+i*.023,.056],dark,this.jug);
    this.cylinder(.04,.04,.14,[2.48,1.23,.0],new THREE.MeshStandardMaterial({color:0x7b3d22}));
    this.cylinder(.027,.027,.035,[2.48,1.315,.0],dark);
    this.teaPitcher=new THREE.Group();this.root.add(this.teaPitcher);this.cylinder(.045,.037,.10,[0,.05,0],steel,this.teaPitcher);this.box([.014,.07,.055],[.05,.06,0],steel,this.teaPitcher);this.teaPitcher.visible=false;
    this.lemon=this.cylinder(.031,.031,.008,[0,0,0],new THREE.MeshStandardMaterial({color:0xe6cf62}));this.lemon.visible=false;
    // The existing soft-serve dispenser is the flamethrower (user direction).
    this.roasting=new RoastingFire(this.root);this.fireUntil=0;
    this.stream=this.cylinder(.007,.007,.24,[0,0,0],new THREE.MeshBasicMaterial({color:0xe2d99f,transparent:true,opacity:.8}));this.stream.visible=false;
    this.delivery=this.box([.35,.015,.31],[2.03,1.173,.95],dark);
  }
  setStream(start,end){this.stream.position.copy(start).add(end).multiplyScalar(.5);const delta=end.clone().sub(start);this.stream.scale.y=delta.length()/.24;this.stream.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());}
  buildDispensers(){
    const {steel,dark,red,glass}=this.materials;
    this.drinkingWater=new THREE.Group();this.root.add(this.drinkingWater);this.drinkingWater.position.set(.90,1.8275,-.88);
    this.box([.34,.035,.38],[0,.018,0],dark,this.drinkingWater);
    this.box([.32,.43,.25],[0,.255,-.035],steel,this.drinkingWater);
    this.box([.27,.13,.014],[0,.365,.097],dark,this.drinkingWater);
    this.box([.11,.022,.004],[0,.39,.107],new THREE.MeshStandardMaterial({color:0x99ced5,emissive:0x3b7880,emissiveIntensity:.5}),this.drinkingWater);
    this.cylinder(.018,.018,.04,[-.08,.34,.125],new THREE.MeshStandardMaterial({color:0x4382a0}),this.drinkingWater);
    const pipe=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.34,.09),new THREE.Vector3(0,.35,.22),new THREE.Vector3(0,.34,.25)]);
    this.mesh(new THREE.TubeGeometry(pipe,20,.011,12,false),steel,this.drinkingWater);
    this.box([.035,.16,.018],[-.105,.215,.103],new THREE.MeshPhysicalMaterial({color:0x97d5e1,transparent:true,opacity:.65}),this.drinkingWater);
    this.waterLever=this.box([.025,.07,.025],[.075,.34,.12],dark,this.drinkingWater);
    for(let i=0;i<8;i++)this.box([.014,.008,.18],[-.12+i*.034,.047,.08],steel,this.drinkingWater);
    this.box([.17,.018,.22],[0,.485,-.035],dark,this.drinkingWater);
    this.syrup=new THREE.Group();this.root.add(this.syrup);this.syrup.position.set(1.03,1.11,-.80);
    const amber=new THREE.MeshPhysicalMaterial({color:0xb77c37,metalness:0,roughness:.25,transparent:true,opacity:.60});
    this.cylinder(.055,.062,.23,[0,.12,0],amber,this.syrup);
    this.cylinder(.03,.05,.045,[0,.255,0],steel,this.syrup);
    this.cylinder(.034,.034,.018,[0,.283,0],dark,this.syrup);
    this.pumpHead=new THREE.Group();this.syrup.add(this.pumpHead);this.pumpHead.position.y=.30;
    this.cylinder(.009,.009,.075,[0,.015,0],steel,this.pumpHead);
    this.box([.095,.018,.042],[0,.06,0],dark,this.pumpHead);
    const spout=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.045,0),new THREE.Vector3(0,.06,.12),new THREE.Vector3(0,.05,.16)]);
    this.mesh(new THREE.TubeGeometry(spout,20,.006,10,false),steel,this.pumpHead);
    this.cylinder(.029,.023,.12,[0,.06,.16],glass,this.syrup);
    this.syrupLiquid=this.cylinder(.026,.021,.11,[0,.006,.16],new THREE.MeshStandardMaterial({color:0x9a511c,roughness:.3}),this.syrup);this.syrupLiquid.visible=false;this.syrupLevel=0;
    this.pumpStream=this.cylinder(.0025,.0025,.20,[1.03,1.335,-.64],new THREE.MeshStandardMaterial({color:0xbb7935,transparent:true,opacity:.85}));this.pumpStream.visible=false;
    for(const d of [DRINK_DEVICES.redTea,DRINK_DEVICES.greenTea,DRINK_DEVICES.hotWater,DRINK_DEVICES.springTea])this.box([.18,.008,.18],[d.point[0],1.116,d.point[2]],dark);
    for(const d of Object.values(DRINK_DEVICES)){
      const p=[...d.point];p[1]+=d.lever ? .75 : .15;
      this.addHit('device:'+d.id,p,[.45,.65,.5]);
    }
    const tag=document.createElement('button');tag.className='world-tag compact';tag.setAttribute('aria-label','按压糖浆泵');tag.innerHTML='<b>糖浆泵 · 按压</b>';tag.onclick=()=>this.onAction('device:syrup');this.overlay.append(tag);this.syrupTag=tag;
    this.sampleCups={};this.sampleTags={};
    for(const id of ['redTea','hotWater']){
      const d=DRINK_DEVICES[id],group=new THREE.Group();group.position.set(d.point[0],d.point[1]-.045,d.point[2]);this.root.add(group);
      this.cylinder(.029,.023,.12,[0,0,0],glass,group);
      const liquid=this.cylinder(.026,.021,.11,[0,-.05,0],new THREE.MeshStandardMaterial({color:id==='redTea'?0x975224:0xd3dbcf,transparent:true,opacity:.85}),group);liquid.visible=false;
      this.sampleCups[id]={group,liquid,level:0};
      const button=document.createElement('button');button.className='world-tag compact';button.innerHTML='<b>'+d.name+' · 接取</b>';button.setAttribute('aria-label','接取'+d.name);button.onclick=()=>this.onAction('device:'+id);this.overlay.append(button);this.sampleTags[id]=button;
    }
    for(const id of ['greenTea','springTea','coffee','drinkingWater']){const d=DRINK_DEVICES[id],tag=document.createElement('button');tag.className='world-tag compact';tag.innerHTML='<b>'+d.name+'</b>';tag.setAttribute('aria-label','使用'+d.name);tag.onclick=()=>this.onAction('device:'+id);this.overlay.append(tag);this.sampleTags[id]=tag;}


  }
  sampleDrink(id){
    const sample=this.sampleCups[id];if(!sample||sample.level>=.85||this.deviceBusy())return false;
    sample.level=Math.min(.85,sample.level+.28);sample.liquid.visible=true;sample.liquid.scale.y=sample.level;sample.liquid.position.y=-.053+.055*sample.level;
    const now=performance.now();this.dispenseUntil=now+1600;
    this.animations.push({station:'sample',sample,device:DRINK_DEVICES[id],result:{recipeId:'sample',visual:{fill:sample.level}},start:now,duration:1600});return true;
  }
  pumpBusy(){return performance.now()-(this.pumpStart||-10000)<850;}
  pumpSyrup(){if(this.pumpBusy()||this.syrupLevel>=.8)return false;this.pumpStart=performance.now();this.syrupLevel=Math.min(.8,this.syrupLevel+.12);return true;}
  deviceBusy(){return performance.now()<(this.dispenseUntil||0);}
  buildStoryProps(){
    const red=new THREE.MeshStandardMaterial({color:0x9e3530,roughness:.36});
    this.apple=this.mesh(new THREE.SphereGeometry(.038,32,20),red,this.root,[-1.05,.22,.3]);
    this.apple.scale.set(1,.9,1);this.cylinder(.003,.003,.016,[-1.05,.258,.3],this.materials.wood);
    this.peach=this.mesh(new THREE.SphereGeometry(.052,32,24),new THREE.MeshStandardMaterial({color:0xe4ae8b,roughness:.4,emissive:0xc28935,emissiveIntensity:.25}),this.root,[-1.02,1.18,-.7]);
    this.peach.scale.set(1,1.08,.9);
    this.gold=new THREE.PointLight(0xffcf68,0,1.3);this.root.add(this.gold);
    this.storyEffectUntil=0;
    this.freezer=new THREE.Group();this.root.add(this.freezer);this.freezer.position.set(-1.8,1.12,-.70);
    this.box([.34,.33,.32],[0,.165,0],this.materials.steel,this.freezer);
    this.freezerDoor=this.box([.30,.28,.022],[0,.165,.17],this.materials.white,this.freezer);
    this.box([.02,.09,.025],[.10,.17,.192],this.materials.steel,this.freezer);
    this.peach.position.set(-1.8,1.28,-.7);
    this.packet=this.box([.058,.08,.006],[-.84,1.26,-.52],new THREE.MeshStandardMaterial({color:0xb18b5d,roughness:.8}));this.packet.visible=false;
    this.flask=new THREE.Group();this.root.add(this.flask);
    this.mesh(new THREE.SphereGeometry(.047,32,20),this.materials.glass,this.flask,[0,0,0]);
    this.cylinder(.012,.018,.11,[0,.087,0],this.materials.glass,this.flask);
    this.flaskLiquid=this.mesh(new THREE.SphereGeometry(.043,32,20),new THREE.MeshStandardMaterial({color:0xa86034,transparent:true,opacity:.8}),this.flask);this.flaskLiquid.scale.y=.65;
    this.box([.028,.001,.001],[0,.107,.013],this.materials.white,this.flask);this.flask.visible=false;
    this.powder=this.cylinder(.022,.022,.007,[0,0,0],new THREE.MeshStandardMaterial({color:0x4b2c1b}));this.powder.visible=false;

    // Beaded cup rim, a separate base and glove fingers carry the close view.
  }
  createCup(sl){
    const group=new THREE.Group();this.root.add(group);
    const halo=this.mesh(new THREE.RingGeometry(.065,.074,48),new THREE.MeshBasicMaterial({color:0xe6c280,transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false}),group,[0,-.105,0]);halo.rotation.x=-Math.PI/2;
    const vessel=new THREE.Group();group.add(vessel);
    this.cylinder(.052,.036,.205,[0,0,0],this.materials.glass,vessel);
    const rim=this.mesh(new THREE.TorusGeometry(.052,.0017,10,64),this.materials.glass,vessel,[0,.103,0]);rim.rotation.x=Math.PI/2;
    const base=this.mesh(new THREE.TorusGeometry(.036,.0018,10,48),this.materials.glass,vessel,[0,-.101,0]);base.rotation.x=Math.PI/2;
    for(let i=0;i<5;i++)this.box([.008,.0007,.0005],[.017,-.065+i*.029,.047],this.materials.white,vessel);
    const hands=new THREE.Group();group.add(hands);
    const glove=new THREE.MeshStandardMaterial({color:0xe0e2db,roughness:.83});
    const sleeve=new THREE.MeshStandardMaterial({color:0x263941,roughness:.9});
    const palm=this.mesh(new THREE.CapsuleGeometry(.027,.065,8,20),glove,hands,[-.056,-.09,.022]);palm.rotation.z=.35;
    for(let i=0;i<3;i++){const finger=this.mesh(new THREE.CapsuleGeometry(.008,.038,6,16),glove,hands,[-.026+i*.016,-.071,.048]);finger.rotation.z=1.3;}
    const thumb=this.mesh(new THREE.CapsuleGeometry(.011,.037,6,16),glove,hands,[-.052,-.017,.026]);thumb.rotation.z=.5;
    const cuff=this.cylinder(.035,.041,.18,[-.074,-.20,.04],sleeve,hands);cuff.rotation.z=-.12;
    hands.visible=false;
    const liquid=this.cylinder(.048,.033,.19,[0,0,0],new THREE.MeshStandardMaterial({color:0xe0d2a2,roughness:.4}),vessel);
    const lid=this.cylinder(.055,.055,.007,[0,.105,0],this.materials.white,vessel);
    const dryice=this.box([.032,.025,.027],[0,-.08,0],new THREE.MeshStandardMaterial({color:0xc1e1e9}),vessel);
    const ingredient=this.mesh(new THREE.SphereGeometry(.031,20,12),new THREE.MeshStandardMaterial({color:0xe8d36a}),vessel,[.008,.04,0]);ingredient.rotation.z=.5;
    const cone=new THREE.Group();group.add(cone);this.cylinder(.044,.005,.17,[0,-.025,0],this.materials.wood,cone);this.cylinder(.052,.052,.022,[0,.07,0],this.materials.dark,cone);
    this.cylinder(.042,.042,.06,[0,.108,0],this.materials.dark,cone);
    for(let i=0;i<10;i++){const a=i*Math.PI/5;this.box([.009,.014,.005],[Math.cos(a)*.042,.102,Math.sin(a)*.042],this.materials.steel,cone);}
    const lip=this.mesh(new THREE.TorusGeometry(.042,.003,10,48),this.materials.wood,cone,[0,.14,0]);lip.rotation.x=Math.PI/2;
    for(let i=0;i<20;i++){const a=i*2.4;this.mesh(new THREE.SphereGeometry(.0018,8,6),this.materials.white,cone,[Math.cos(a)*.032,.142,Math.sin(a)*.032]);}
    const geo=new THREE.BufferGeometry(),points=[];for(let i=0;i<80;i++)points.push(Math.sin(i*7.1)*.11,(i%20)/140,Math.cos(i*2.7)*.11);geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    const fog=this.mesh(geo,new THREE.PointsMaterial({color:0xe0edf0,size:.08,map:this.fogTexture,transparent:true,opacity:.4,depthWrite:false}),vessel);
    // Replace the generic Mesh wrapper with Points so billboards face the camera.
    vessel.remove(fog);const cloud=new THREE.Points(geo,fog.material);vessel.add(cloud);cloud.position.y=.10;
    const model={group,hands,halo,vessel,liquid,liquidBase:new Float32Array(liquid.geometry.attributes.position.array),lid,dryice,ingredient,cone,cloud,target:new THREE.Vector3(),restTarget:new THREE.Vector3(),slip:sl,removed:0};
    this.models.set(sl.id,model);return model;
  }
  sync(state,selectedCupId){
    this.selectedCupId=selectedCupId;
    this.state=state;this.visible(state?.afterwork?.phase==='business');for(const node of this.cutaway||[])node.visible=state?.afterwork?.phase==='outdoors';if(!this.active)return;
    const counts={},live=new Set();
    for(const sl of state.slips||[]){
      if(!sl.ready&&!sl.started&&!sl.slotReady&&!sl.next?.noSlot)continue;
      live.add(sl.id);let model=this.models.get(sl.id);if(!model)model=this.createCup(sl);
      model.slip=sl;model.removed=0;
      model.halo.visible=false;
      const station=sl.ready?'delivery':sl.next?.st||sl.station||'shake';counts[station]=(counts[station]||0)+1;
      const anchor=station==='delivery'?DELIVERY_POSITION:station==='brew'?brewDevice(sl).point:STATIONS[station].position;
      model.target.set(...anchor);model.target.x+=((counts[station]-1)%3)*.13;
      if(!model.placement){const previous=sl.steps.filter(x=>x.ok).at(-1),savedStation=sl.ready?'pack':previous?.st;model.placement=sl.recipe!=='qilin'&&savedStation?{mode:sl.ready||sl.waitLeft>0?'machine':'bench',station:savedStation,device:savedStation==='brew'?brewDevice({recipe:sl.recipe,next:previous}).id:undefined,point:[...(savedStation==='brew'?brewDevice({recipe:sl.recipe,next:previous}).point:STATIONS[savedStation].position)]}:sl.id===selectedCupId?{mode:'held'}:{mode:'bench',station,point:model.target.toArray()};}
      if(model.placement.mode!=='held')model.target.set(...model.placement.point);
      model.restTarget.copy(model.target);model.hands.visible=sl.id===selectedCupId&&model.placement.mode==='held';
      if(!model.initialized){model.group.position.copy(model.target);model.initialized=true;}
      const v=cupVisual(sl);model.vessel.visible=!v.cone;const compression=sl.recipe==='dryice'?Math.min(1,((sl.steps[1]?.done||0)+(sl.steps[2]?.done||0))/12):0;model.vessel.scale.set(1-compression*.06,1,1-compression*.06);model.cone.visible=v.cone;
      model.liquid.visible=v.fill>0;model.liquid.scale.y=Math.max(.01,v.fill);model.liquid.position.y=-.098+.095*v.fill;
      if(model.lastFill!==v.fill){const vertices=model.liquid.geometry.attributes.position;for(let i=0;i<vertices.count;i++){const x=model.liquidBase[i*3],y=model.liquidBase[i*3+1],z=model.liquidBase[i*3+2],u=(y+.095)/.19,ratio=(.033+(liquidTopRadius(v.fill)-.033)*u)/(.033+.015*u);vertices.setX(i,x*ratio);vertices.setZ(i,z*ratio);}vertices.needsUpdate=true;model.liquid.geometry.computeVertexNormals();model.lastFill=v.fill;}
      model.liquid.material.color.setRGB(...v.color.map(c=>c/255),THREE.SRGBColorSpace);
      model.lid.visible=v.sealed;model.ingredient.visible=!!v.add.length;model.dryice.visible=v.dryice;model.cloud.visible=v.fog||v.steam;
      model.ingredient.position.y=v.fill>0?-.098+.19*v.fill:-.075;model.ingredient.scale.set(1,v.add[0]==='lemon'?.16:1,1);model.ingredient.material.color.setHex(v.add[0]==='apple'?0xa3b168:v.add[0]==='peach'?0xd99668:0xe8d36a);
    }
    for(const [id,model] of this.models)if(!live.has(id)&&!model.removed)model.removed=performance.now()+750;
    for(const [id,tag]of Object.entries(this.tags)){
      const sl=this.selectedSlip(id);tag.classList.toggle('available',!!sl);tag.classList.toggle('compact',!sl);tag.classList.toggle('selected',id===this.selected);
      if(id==='brew'&&sl)tag.querySelector('b').textContent='P · '+brewDevice(sl).name;
      if(id==='pack')tag.querySelector('b').textContent=sl?.ready?'空格 · 出餐口':'空格 · 封杯机';
      tag.querySelector('span').textContent=sl?(sl.ready?'已封杯 · 前往出餐':sl.next.t):'';
      tag.querySelector('i').style.width=sl?.next?.taps?`${100*(sl.next.done||0)/sl.next.taps}%`:'0%';
      tag.dataset.slip=sl?.id||'';
      STATIONS[id].ring.material.opacity=sl?.8:.12;
    }
  }
  clearCups(){
    for(const m of this.models.values()){m.group.removeFromParent();m.group.traverse(o=>{o.geometry?.dispose();if(o.material&&!Object.values(this.materials).includes(o.material))o.material.dispose();});}
    this.models.clear();this.animations=[];
  }
  cupModel(){return this.models.get(this.selectedCupId);}
  needsPickup(sl,id){const m=this.cupModel();return !!m&&m.placement?.mode!=='held'&&!cupHandling(sl).toolOnly&&(sl?.ready||m.placement.station!==id||(id==='brew'&&m.placement.device!==brewDevice(sl).id));}
  cupPoint(){const m=this.cupModel();return m?this.worldPoint(m.restTarget.toArray()):null;}
  place(station,mode='bench',point){
    const m=this.cupModel();if(!m)return;
    const device=station==='brew'?brewDevice(m.slip):null;
    m.placement={mode,station,device:device?.id,point:[...(point||device?.point||STATIONS[station]?.position||DELIVERY_POSITION)]};m.restTarget.set(...m.placement.point);m.hands.visible=false;
  }
  pickup(){const m=this.cupModel();if(m){m.placement={mode:'held'};m.hands.visible=true;}}
  canPickup(){const m=this.cupModel();return !!m&&!(m.slip.waitLeft>0)&&performance.now()>(m.lockUntil||0);}
  prepare(sl){const plan=cupHandling(sl),m=this.cupModel();if(!m)return;if(plan.mode!=='held'&&m.placement.mode==='held')this.place(plan.station,plan.mode);}
  handlingText(){const m=this.cupModel();if(!m)return '';return m.placement?.mode==='held'?'手持 · F 放到操作台':m.placement?.mode==='machine'?'杯子在机器内 · 完成后 F 取回':'杯子在台面 · F 拿起';}
  fireStage(now){const a=this.animations.find(a=>a.station==='fire'&&a.result.visual?.pulse==='flash');if(!a)return 'idle';const age=now-a.start;return age<600?'ignition':age<1400?'jet':age<2250?'retrieve':'handoff';}
  fireActive(){return performance.now()<this.fireUntil;}
  feedback(station,result){
    if(!result.ok)return;this.selected=station;const current=this.models.get(result.slipId);if(current){current.lockUntil=performance.now()+(station==='pack'?1000:450);if(result.delivered||result.served)current.placement={mode:'delivered'};}
    const fire=station==='fire'&&result.visual?.pulse==='flash';
    if(fire&&current){current.roastStart=performance.now();current.roastEnd=current.roastStart+3400;current.removed=result.served?current.roastEnd:current.removed;this.fireUntil=current.roastEnd;}
    const device=station==='brew'?brewDevice({recipe:result.recipeId,next:{vis:result.visual}}):null;const dispensing=station==='brew'&&result.visual?.fill!==undefined;
    if(dispensing)this.dispenseUntil=performance.now()+1600;
    this.animations.push({station,result,device,start:performance.now(),duration:station==='pack'?850:fire?3400:dispensing?1600:400});
    if(result.visual?.tool==='coffee')this.grounds.visible=true;
    if(result.visual?.tool==='fallenApple'){this.applePicked=true;this.storyEffectUntil=performance.now()+1600;}
    if(result.visual?.pulse==='gold'||result.visual?.tool==='agedPeach')this.storyEffectUntil=performance.now()+1800;
    if(result.visual?.tool==='heavenFreezer')this.storyEffectUntil=performance.now()+1200;
  }
  update(now,dt){
    if(!this.active)return;
    for(const [id,model]of this.models){
      if(model.removed&&now>model.removed){model.group.removeFromParent();model.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&!Object.values(this.materials).includes(o.material))o.material.dispose();});this.models.delete(id);continue;}
      model.target.copy(model.restTarget);model.group.rotation.z=0;model.group.scale.setScalar(model.roastStart?1:model.removed?Math.max(.02,Math.min(1,(model.removed-now)/750)):1);
      model.cloud.rotation.y=now*.0007;model.cloud.position.y=.11+Math.sin(now*.003)*.025;
    }
    this.waterLever.rotation.x=0;this.roasting.hide();this.hammer.position.y=1.53;this.hammer.visible=false;this.jug.rotation.z=0;this.jug.position.y=1.17;this.filter.rotation.y=0;this.stream.visible=false;this.teaPitcher.visible=false;this.lemon.visible=false;
    for(const {node,position,rotation}of Object.values(this.moving||{})){node.position.copy(position);node.rotation.copy(rotation);}
    this.animations=this.animations.filter(a=>now-a.start<a.duration);
    for(const a of this.animations){
      const t=(now-a.start)/a.duration,k=Math.sin(t*Math.PI),m=a.sample||this.models.get(a.result.slipId);
      if(a.station==='shake'){
        if(a.result.press==='hammer'){this.hammer.visible=true;this.hammer.position.y=1.53-k*.16;if(m){this.hammer.position.x=m.group.position.x;this.hammer.position.z=m.group.position.z;}}
        else if(m)m.group.rotation.z=Math.sin(t*Math.PI*6)*(a.result.step?.kind==='hold'?.02:.13);
      }
      if(a.station==='brew'||a.station==='sample'){
        if(a.result.recipeId==='instcoffee')this.filter.rotation.y=k*.3;
        if(a.result.visual?.fill!==undefined&&m){
          if(a.device?.lever){
            const outlet=new THREE.Vector3(...a.device.nozzle),start=outlet.clone().add(new THREE.Vector3(0,-.12,.02));
            const move=THREE.MathUtils.smoothstep(t,.3,.65);this.teaPitcher.visible=true;this.teaPitcher.position.lerpVectors(start,m.group.position.clone().add(new THREE.Vector3(.10,.16,0)),move);this.teaPitcher.rotation.z=THREE.MathUtils.smoothstep(t,.6,.8)*.7;
            if(t<.32){const lever=this.moving?.[a.device.lever];if(lever)lever.node.rotation.x-=Math.sin(t/.32*Math.PI)*.55;}
            this.stream.visible=t<.3||t>.65;
            if(t<.3)this.setStream(outlet,outlet.clone().add(new THREE.Vector3(0,-.025,0)));
            else this.setStream(this.teaPitcher.position.clone().add(new THREE.Vector3(-.035,.075,0)),m.group.position.clone().add(new THREE.Vector3(0,.09,0)));
            this.stream.material.color.setHex(a.device.id==='redTea'?0xa9652e:a.device.id==='greenTea'?0xa6ba69:a.device.id==='hotWater'?0xe6e4c7:0xb8a966);
          }else if(a.device?.pitcher){this.teaPitcher.visible=true;this.teaPitcher.position.copy(m.group.position).add(new THREE.Vector3(.10,.16,0));this.teaPitcher.rotation.z=k*.7;this.stream.visible=true;this.setStream(this.teaPitcher.position.clone().add(new THREE.Vector3(-.035,.07,0)),m.group.position.clone().add(new THREE.Vector3(0,.09,0)));this.stream.material.color.setHex(a.device.id==='redTea'?0xa9652e:a.device.id==='greenTea'?0xa6ba69:a.device.id==='hotWater'?0xe6e4c7:0xb8a966);
          }else{this.stream.visible=true;this.setStream(new THREE.Vector3(...a.device.nozzle),m.group.position.clone().add(new THREE.Vector3(0,.09,0)));this.stream.material.color.setHex(a.device.id==='coffee'?0x69442c:0xe6e4c7);if(a.device.id==='drinkingWater')this.waterLever.rotation.x=k*.45;}
        }
        if(a.result.visual?.add==='lemon'&&m){this.lemon.visible=true;this.lemon.position.lerpVectors(new THREE.Vector3(-1.05,1.1,-.51),m.group.position,t);this.lemon.position.y+=Math.sin(t*Math.PI)*.23;}
      }
      if(a.station==='chem'&&a.result.visual?.tool!=='flask'){this.jug.rotation.z=k*.65;this.jug.position.y+=k*.2;this.stream.visible=true;this.stream.position.set(2.20,1.49,.32);this.stream.scale.y=k;}
      if(a.station==='fire'&&m)m.cone.rotation.z=k*.02;
      if(a.station==='pack'){
        const drawer=this.moving?.Sealer_CUP_DRAWER_Y,head=this.moving?.Sealer_HEAT_HEAD_Z;
        if(!a.result.delivered){if(drawer)drawer.node.position.z-=k*.16;if(head)head.node.position.y-=Math.max(0,Math.sin(t*Math.PI*2))*.035;if(m){m.target.set(...STATIONS.pack.position);m.target.x-=k*.16;}}
        for(const name of ['Sealer_SUPPLY_REEL_X','Sealer_WASTE_REEL_X'])if(this.moving?.[name])this.moving[name].node.rotation.x+=t*.8;
        if(m&&a.result.delivered){m.target.set(2.03,1.4,1.6);}
      }
    }
    for(const model of this.models.values()){
      const roasting=model.roastEnd>now;const held=model.slip.id===this.selectedCupId&&((!model.removed&&model.placement?.mode==='held')||roasting);
      if(held){
        const pass=roasting?THREE.MathUtils.smoothstep(now-model.roastStart,2650,3400):0;const world=this.camera.localToWorld(new THREE.Vector3(.16+pass*.40,-.18,-.52-pass*.35));
        this.root.updateMatrixWorld(true);if(roasting){const age=(now-model.roastStart)/1000,grab=THREE.MathUtils.smoothstep(age,1.65,2.25);world.lerpVectors(this.worldPoint(FIRE_PRESENT_POSITION),world.clone(),grab);}
        const target=this.root.worldToLocal(world);if(model.wasHeld===undefined)model.group.position.copy(target);else model.group.position.lerp(target,1-Math.exp(-dt*14));model.wasHeld=true;
        const q=this.root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(this.camera.quaternion);
        if(roasting)q.slerp(new THREE.Quaternion(),1-THREE.MathUtils.smoothstep((now-model.roastStart)/1000,1.65,2.25));model.group.quaternion.slerp(q,1-Math.exp(-dt*14));
        const recent=this.animations.find(a=>a.result.slipId===model.slip.id);
        const t=recent?(now-recent.start)/recent.duration:0,k=recent?Math.sin(t*Math.PI):0;
        if(recent?.result.press==='shake')model.group.rotateZ(Math.sin(t*20)*.08);
        if(recent?.result.press==='hammer'){
          this.hammer.position.copy(model.group.position);this.hammer.position.y+=.30-k*.11;
        }




        if(recent?.result.visual?.add==='lemon'){this.lemon.position.copy(model.group.position);this.lemon.position.y+=.12+(1-t)*.12;}
        this.gold.position.copy(model.group.position);this.gold.intensity=now<this.storyEffectUntil?1.8:0;
        model.group.traverse(o=>{if(!o.isMesh&&!o.isPoints)return;o.renderOrder=50;if(!o.userData.heldMaterial){o.material=o.material.clone();o.userData.heldMaterial=true;}o.material.depthTest=false;o.material.depthWrite=false;});
      }else{model.wasHeld=false;model.hands.visible=false;model.group.quaternion.slerp(new THREE.Quaternion(),1-Math.exp(-dt*14));model.group.position.lerp(model.target,1-Math.exp(-dt*10));model.group.traverse(o=>{if(o.material&&o.userData.heldMaterial){o.material.depthTest=true;o.material.depthWrite=!o.material.transparent;o.renderOrder=0;}});}
    }
    const fireAnimation=this.animations.find(a=>a.station==='fire'&&a.result.visual?.pulse==='flash');
    if(fireAnimation){
      const m=this.models.get(fireAnimation.result.slipId);
      if(m){
        const age=(now-fireAnimation.start)/1000,ignition=THREE.MathUtils.smoothstep(age,.35,.6),jet=1-THREE.MathUtils.smoothstep(age,1.4,1.65);
        const mouth=new THREE.Vector3(0,.145,0).applyQuaternion(m.group.quaternion).add(m.group.position);
        const nozzle=new THREE.Vector3(...ICE_CREAM_NOZZLE);
        const leverPull=THREE.MathUtils.smoothstep(age,0,.25)*(1-THREE.MathUtils.smoothstep(age,1.4,1.7));
        for(const [name,part]of Object.entries(this.moving||{}))if(name.startsWith('ICE_CREAM_LEVER_01'))part.node.rotation.x-=leverPull*.52;
        this.roasting.update(now,{mouth,nozzle,intensity:ignition,jet,burn:.18+.82*THREE.MathUtils.smoothstep(age,1.5,2.2),overlay:false});
        if(!m.hotLip){const lip=m.cone.children.find(o=>o.geometry?.type==='TorusGeometry');if(lip){lip.material=lip.material.clone();m.hotLip=lip;}}
        if(m.hotLip){m.hotLip.material.color.setRGB(.37+.12*jet,.14,.035);m.hotLip.material.emissive.setHex(0xe75113);m.hotLip.material.emissiveIntensity=ignition*.55;}
      }
    }
    const held=this.models.get(this.selectedCupId);
    if(held&&held.placement?.mode!=='held'){if(held.slip.waitLeft>0){this.stream.visible=true;this.stream.material.color.setHex(0x69442c);this.setStream(new THREE.Vector3(...DRINK_DEVICES.coffee.nozzle),held.group.position.clone().add(new THREE.Vector3(0,.09,0)));}this.gold.position.copy(held.group.position);this.gold.intensity=now<this.storyEffectUntil?1.8:0;}
    if(held){
      const recent=this.animations.find(a=>a.result.slipId===held.slip.id);
      const tool=recent?.result.visual?.tool;
      if(held.slip.recipe==='newton'&&held.slip.steps.some(x=>x.ok&&x.vis?.tool==='fallenApple')&&!held.slip.steps.some(x=>x.ok&&x.vis?.add==='apple')){this.apple.visible=true;this.apple.position.copy(held.group.position);this.apple.position.x-=.11;this.apple.position.y+=.10;}
      else{this.apple.position.set(-1.05,.22,.3);this.apple.visible=held.slip.recipe==='newton'&&!held.slip.steps.some(x=>x.ok&&x.vis?.tool==='fallenApple');}
      this.packet.visible=held.slip.recipe==='instcoffee'&&held.slip.steps.filter(x=>x.ok).length>0&&held.slip.steps.filter(x=>x.ok).length<=2;
      this.powder.visible=this.packet.visible;
      if(this.packet.visible){this.packet.position.copy(held.group.position).add(new THREE.Vector3(.10,.20,0));this.packet.rotation.z=.5;this.powder.position.copy(this.filter.getWorldPosition(new THREE.Vector3()));this.root.worldToLocal(this.powder.position);this.powder.position.y+=.025;}
      this.flask.visible=held.slip.recipe==='bromine'&&held.slip.steps[0]?.ok&&!held.slip.steps.some(x=>x.ok&&x.vis?.fill===1);
      if(this.flask.visible){this.flask.position.copy(held.group.position).add(new THREE.Vector3(-.15,.04,0));this.flask.rotation.z=recent?.result.visual?.tool==='flask'?Math.sin(now*.018)*.15:0;this.flaskLiquid.scale.y=held.slip.steps[2]?.ok ? .85:.20;}
      const freezerOpened=held.slip.recipe==='peach'&&held.slip.steps[0]?.ok;
      this.freezerDoor.position.x=freezerOpened?-.22:0;
      this.peach.visible=held.slip.recipe==='peach';
      if(held.slip.steps.some(x=>x.ok&&x.vis?.tool==='agedPeach'))this.peach.position.copy(held.group.position).add(new THREE.Vector3(-.10,.06,0));else this.peach.position.set(-1.8,1.28,-.7);
      if(held.slip.steps.some(x=>x.ok&&x.vis?.add==='peach'))this.peach.visible=false;
    }

    this.peach.rotation.y=now*.00015;
    const pumpTime=(now-(this.pumpStart||-10000))/850,pumping=pumpTime>=0&&pumpTime<1;
    this.pumpHead.position.y=.30-(pumping?Math.sin(pumpTime*Math.PI)*.025:0);this.pumpStream.visible=pumping&&pumpTime>.15&&pumpTime<.8;
    this.syrupLiquid.visible=this.syrupLevel>0;this.syrupLiquid.scale.y=Math.max(.01,this.syrupLevel);this.syrupLiquid.position.y=.006+.055*this.syrupLevel;
    for(const [id,tag]of Object.entries(this.sampleTags)){const p=this.worldPoint(DRINK_DEVICES[id].label).project(this.camera);const selected=this.selectedSlip('brew');tag.style.visibility=syrupVisible(p)&&!(selected&&brewDevice(selected).id===id)?'visible':'hidden';tag.style.left=(p.x*.5+.5)*innerWidth+'px';tag.style.top=(-p.y*.5+.5)*innerHeight+'px';}
    const syrupScreen=this.worldPoint(DRINK_DEVICES.syrup.label).project(this.camera);this.syrupTag.style.visibility=syrupVisible(syrupScreen)?'visible':'hidden';this.syrupTag.style.left=(syrupScreen.x*.5+.5)*innerWidth+'px';this.syrupTag.style.top=(-syrupScreen.y*.5+.5)*innerHeight+'px';


    for(const [id,tag]of Object.entries(this.tags)){
      const ready=id==='pack'&&this.selectedSlip('pack')?.ready;
      const tool=this.selectedSlip(id)?.next?.vis?.tool,anchor=tool==='fallenApple'?[-1.05,.45,.3]:tool==='heavenFreezer'||tool==='agedPeach'?[-1.8,1.6,-.70]:ready?[2.03,1.6,.95]:id==='brew'?brewDevice(this.selectedSlip(id)).label:STATIONS[id].label;
      this.projected.copy(this.worldPoint(anchor)).project(this.camera);
      const behind=this.projected.z>1||Math.abs(this.projected.x)>1.1||Math.abs(this.projected.y)>1.1;tag.style.visibility=behind||!this.selectedSlip(id)?'hidden':'visible';
      tag.style.left=THREE.MathUtils.clamp((this.projected.x*.5+.5)*innerWidth,65,innerWidth-65)+'px';tag.style.top=(-this.projected.y*.5+.5)*innerHeight+'px';
    }
  }
}

function syrupVisible(p){return p.z<1&&Math.abs(p.x)<.9&&Math.abs(p.y)<.9;}
