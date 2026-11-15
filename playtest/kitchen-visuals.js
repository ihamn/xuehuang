// Presentation only. Recipe steps/vis come from Lua, never complete a step here.
export const STATIONS = {
  shake:{name:'捣锤台',key:'Y',position:[-.22,1.223,-.47],hit:[.70,.40,.55],label:[-.22,1.58,-.45]},
  brew:{name:'萃取 / 加料',key:'P',position:[-.73,1.263,-.58],hit:[.48,.72,.65],label:[-.95,2.18,-.8]},
  pack:{name:'封杯机 / 出餐',key:'空格',position:[2.07,1.34,1.25],hit:[.44,.65,.55],label:[2.28,1.88,1.25]},
  fire:{name:'喷火冰淇淋机',key:'H',position:[1.77,1.41,-.355],hit:[.65,.75,.65],label:[1.77,1.95,-.355]},
  chem:{name:'量取 / 加奶',key:'K',position:[2.18,1.273,.32],hit:[.75,.55,.65],label:[2.25,1.85,.42]}
};
export const DELIVERY_POSITION=[2.03,1.283,.95];
export function stationSlip(state,id,selectedId){
  return state?.slips?.find(sl=>(selectedId===undefined||sl.id===selectedId)&&((id==='pack'&&sl.ready)||(!sl.ready&&sl.next?.st===id)));
}
export function chooseCup(state,selectedId){const all=state?.slips||[];if(selectedId!==undefined)return all.find(s=>s.id===selectedId);return all.find(s=>s.ready||s.started||s.slotReady||s.next?.noSlot)||all[0];}
export function liquidTopRadius(fill){return .033+.015*Math.max(0,Math.min(1,fill));}
export function cupVisual(sl){
  const out={fill:0,color:[224,210,162],add:[],fog:false,steam:false,dryice:false,sealed:false,cone:sl.recipe==='qilin',progress:0};
  const colors={lemon:[228,216,127],coffee:[90,53,29],brom:[172,72,31],milk:[233,225,203],peach:[220,159,122]};
  for(const step of sl.steps||[]){
    const vis=step.vis||{},progress=step.ok?1:step.taps?Math.min(1,(step.done||0)/step.taps):0;
    if(vis.fill!==undefined&&progress>0)out.fill=out.fill+(vis.fill-out.fill)*progress;
    if(progress>0&&vis.color)out.color=Array.isArray(vis.color)?vis.color:colors[vis.color]||out.color;
    if(!step.ok)continue;
    if(vis.add||vis.onDone?.add)out.add.push(vis.add||vis.onDone.add);
    if(vis.state==='steam')out.steam=true;
    if(vis.state==='fogburst')out.fog=true;
    if(vis.onDone?.state==='dryice')out.dryice=true;
    if(vis.lid)out.sealed=true;
    if(vis.mix==='milky')out.color=out.color.map(c=>c*.35+230*.65);
  }
  if(sl.recipe==='instcoffee'&&sl.waitLeft>0){out.fill=Math.max(0,1-sl.waitLeft/30);out.steam=out.fill>.1;}
  if(out.sealed){out.steam=false;out.fog=false;}
  return out;
}

// Handling is presentation policy, not an extra recipe step.
export function cupHandling(sl){
  if(!sl||sl.recipe==='qilin'||sl.ready)return {mode:'held'};
  if(sl.waitLeft>0)return {mode:'machine',station:'brew'};
  const n=sl.next||{},tool=n.vis?.tool;
  if(['fallenApple','heavenFreezer','agedPeach'].includes(tool))return {mode:'bench',station:'brew',toolOnly:true};
  if(n.vis?.pulse==='newton')return {mode:'held',station:'brew',toolOnly:true};
  if(tool==='flask')return {mode:'bench',station:'chem',toolOnly:true};
  if(tool==='coffee')return {mode:'machine',station:'brew'};
  if(n.st==='pack')return {mode:'machine',station:'pack'};
  if(n.vis?.fill!==undefined||n.vis?.add||(sl.recipe==='dryice'&&n.vis?.pulse==='ripple')||n.vis?.pulse==='gold')return {mode:'bench',station:n.st};
  return {mode:'held'};
}

// Coordinates checked against v006 centre outlet (the machine was raised 160 mm).
export const ICE_CREAM_NOZZLE=[1.77,1.531,-.355];
export const FIRE_PRESENT_POSITION=[1.77,1.315,-.355];

// One physical device per brew operation. Sharing the Lua station never shares a spout.
export const DRINK_DEVICES={
 coffee:{id:'coffee',name:'咖啡萃取机',point:[.20,1.263,-.67],label:[.20,1.77,-.67],nozzle:[.20,1.42,-.67]},
 redTea:{id:'redTea',name:'红茶桶',point:[.10,1.223,-.38],label:[.10,1.95,-.61],nozzle:[.10,1.972,-.61],lever:'Tea_tap_lever'},
 greenTea:{id:'greenTea',name:'绿茶桶',point:[-.50,1.223,-.38],label:[-.50,1.95,-.61],nozzle:[-.50,1.972,-.61],lever:'Tea_tap_lever001'},
 hotWater:{id:'hotWater',name:'热水桶',point:[-1.10,1.223,-.38],label:[-1.10,1.95,-.61],nozzle:[-1.10,1.972,-.61],lever:'Tea_tap_lever002'},
 drinkingWater:{id:'drinkingWater',name:'直饮水机',point:[.90,1.9775,-.63],label:[.90,2.3975,-.63],nozzle:[.90,2.1675,-.63]},
 springTea:{id:'springTea',name:'四季春茶桶',point:[-1.70,1.223,-.38],label:[-1.70,1.95,-.61],nozzle:[-1.70,1.972,-.61],lever:'Tea_tap_lever003'},
 prep:{id:'prep',name:'备料台',point:[-.22,1.223,-.47],label:[-.22,1.65,-.47]},
 syrup:{id:'syrup',name:'糖浆泵',point:[1.03,1.17,-.64],label:[1.03,1.72,-.64],nozzle:[1.03,1.46,-.64]}
};
export function brewDevice(sl){
 const n=sl?.next||{};
 if(sl?.recipe==='instcoffee'||sl?.waitLeft>0)return DRINK_DEVICES.coffee;
 if(n.vis?.fill!==undefined){if(sl?.recipe==='newton')return DRINK_DEVICES.greenTea;if(sl?.recipe==='peach')return DRINK_DEVICES.springTea;if(sl?.recipe==='dryice')return DRINK_DEVICES.drinkingWater;}
 return DRINK_DEVICES.prep;
}
