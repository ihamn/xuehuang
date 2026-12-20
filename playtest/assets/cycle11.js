import {wrapGeometry,labelWidth} from './printer11.js'
import {pickupZ} from './aisle11.js'
import {bromKit,brewSteps,labText,labSlip,labNext,labCarry} from './brom11.js'
import {newtonKit,appleSteps,appleNext,appleText,receipt,pushProfile,chargeTime,pressTime} from './newton11.js'
import {bindQilin,qilinKit} from './qilin11.js'
import {bindDrawer,peachKit,peachSteps,peachNext,peachText} from './peach11.js'
import {lemonKit} from './lemon11.js'
import * as T from 'three'

// shop10.glb contains both named moving parts and material-batched static props.
// Work in world space, before the static draw-call merge.
export function separate(o,g,v,moving){
 if(bindQilin(o,g,v,moving)||bindDrawer(o,g,v,moving))return true
 const name=o.name
 if(/^Turned\.?00[5-8]$/.test(name)&&v.x>3.2&&v.x<3.8&&v.z< -2)return true
 // Replace the baked floor apple, stem and leaf with the pickable fruit.
 if(/^(Dropped[ _]apple|Trim\.?049|Bead\.?997)$/.test(name))return true
 if(/^(Film[ _](web|feed)|Clutch|Inner_rolled_edge|Laminate|Machined_spool|Retaining_rim|Rivet|Sealer_fixed_Pearlescent)/.test(name))return true
 if(/^(Sliding_tray|Sliding tray|Nest[ _]rim|Press$|Trim\.?046$)/.test(name)){
  const key=name==='Press'?'press':name.startsWith('Trim')?'handle':'tray'
  const part=new T.Mesh(g,o.material)
  ;(moving[key]??=[]).push(part)
  return true
 }
 if(!/^(Espresso|Sealer)/.test(name))return false
 const a=g.attributes.position,ids=[]
 for(let i=0;i<a.count;i+=3){
  const x=(a.getX(i)+a.getX(i+1)+a.getX(i+2))/3
  const y=(a.getY(i)+a.getY(i+1)+a.getY(i+2))/3
  const z=(a.getZ(i)+a.getZ(i+1)+a.getZ(i+2))/3
  if(Math.abs(x-1.243)<.058 && Math.abs(z+2.088)<.061 && y>1.137 && y<1.268)continue
  if(Math.abs(x-2.66)<.062 && Math.abs(z+1.982)<.067 && y>1.209 && y<1.357)continue
  if(y>1.806 && z< -1.92 && z> -2.35 && Math.abs(Math.abs(x-2.66)-.2005)<.17)continue
  ids.push(i,i+1,i+2)
 }
 if(!ids.length)return true
 if(ids.length!==a.count){g.setIndex(ids);g.copy(g.toNonIndexed());g.setIndex(null)}
 return false
}

const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
export function cycle(scene,paint,moving,{filter,needle,monitor,springTap,greenTap},spot,haze,gauge,clock=()=>performance.now()){
 const $=id=>document.getElementById(id)
 const panel=$('machine'),action=$('action'),speed=$('speed'),phase=$('phase')
 const group=(x=0,y=0,z=0)=>{const o=new T.Group();scene.add(o);o.position.set(x,y,z);return o}
 const mesh=(parent,g,m,x,y,z)=>{const o=new T.Mesh(g,m);parent.add(o);o.position.set(x,y,z);return o}
 const metal=new T.MeshStandardMaterial({color:0xc7d6e6,roughness:.34,metalness:.54})
 const brown=new T.MeshStandardMaterial({color:0x522312,roughness:.43})
 const cream=new T.MeshStandardMaterial({color:0xe0aa6a})
 const dark=new T.MeshStandardMaterial({color:0x18283e})
 const print=map=>new T.MeshBasicMaterial({map,toneMapped:false})
 const cylinder=(p,x,y,z,r,h,m,b=r)=>mesh(p,new T.CylinderGeometry(r,b,h,56),m,x,y,z)
 const tray=group(),press=group()
 for(const [key,parent] of Object.entries({tray,press,handle:filter})){
  if(!moving[key])throw Error('Missing machine component '+key)
  for(const part of moving[key]){
   if(key==='tray' && part.geometry.boundingBox.min.y>1.19)part.position.z=-.031
   parent.attach(part)
  }
 }
 const insert=mesh(tray,new T.RingGeometry(.029,.079,64),dark,2.66,1.209,-1.982)
 insert.rotation.x=-Math.PI/2
 mesh(tray,new T.TorusGeometry(.031,.002,8,48),metal,2.66,1.21,-1.982).rotation.x=Math.PI/2
 // Sliding piston stays inside the housing at the top of the stroke.
 cylinder(press,2.66,1.562,-2.179,.043,.154,metal)
 const radii=[.149,.093],pitch=.212
 const reels=[2.46,2.86].map((x,i)=>{
  const reel=group(x,1.977,-2.18)
  const roll=cylinder(reel,0,0,0,radii[i],.207,i?metal:cream);roll.rotation.x=Math.PI/2
  const plate=new T.Shape();plate.absarc(0,0,.167,0,Math.PI*2,false)
  for(let j=0;j<6;j++){
   const hole=new T.Path(),a=j*Math.PI/3
   hole.absarc(.104*Math.cos(a),.104*Math.sin(a),.04,0,Math.PI*2,true);plate.holes.push(hole)
  }
  const disk=new T.ExtrudeGeometry(plate,{depth:.013,bevelThickness:.002,bevelSize:.002,bevelSegments:2,curveSegments:20})
  for(const z of [-.135,.122])mesh(reel,disk,metal,0,0,z)
  cylinder(reel,0,0,.148,.047,.045,dark).rotation.x=Math.PI/2
  cylinder(reel,0,0,.174,.032,.018,cream).rotation.x=Math.PI/2
  mesh(reel,new T.BoxGeometry(.045,.006,.003),dark,0,0,.184)
  mesh(reel,new T.BoxGeometry(.04,.017,.004),new T.MeshStandardMaterial({color:0x9b2338}),.142,0,.139)
  return reel
 })
 // Distance along the web, measured from the die. Split at the last cut
 // so unpunched stock enters from the left and perforated scrap exits right.
 const webs=[false,true].map(scrap=>{
  const map=paint(g=>{
   g.fillStyle='#fff4db';g.fillRect(0,0,512,512)
   g.fillStyle='#982435'
   for(const y of [8,489]){g.fillRect(0,y,512,4);g.fillRect(215,y,82,15)}
   g.strokeStyle='#982435';g.lineWidth=7;g.beginPath();g.arc(256,256,104,0,7);g.stroke()
   g.font='86px serif';g.textAlign='center';g.fillText('❄',256,286)
   if(scrap){g.globalCompositeOperation='destination-out';g.beginPath();g.arc(256,256,116,0,7);g.fill()}
  },512,512)
  map.wrapS=T.RepeatWrapping
  const geo=new T.PlaneGeometry(1,1,1,20)
  const web=mesh(scene,geo,new T.MeshStandardMaterial({map,side:T.DoubleSide,alphaTest:.45,roughness:.39}),2.66,0,-2.179)
  web.frustumCulled=false
  return web
 })
 for(const side of [-1,1])for(const y of [1.82,1.445]){
  const x=2.66+side*.406
  cylinder(scene,x,y,-2.179,.026,.222,metal).rotation.x=Math.PI/2
  cylinder(scene,x,y,-2.054,.031,.03,dark).rotation.x=Math.PI/2
  cylinder(scene,x,y,-2.034,.016,.012,cream).rotation.x=Math.PI/2
 }
 let lastFeed=''
 function feed(distance,drop){
  const key=[distance,drop].join('/')
  if(key===lastFeed)return
  lastFeed=key
  const split=distance-1.5*pitch
  const routes=[-1,1].map((sign,i)=>{
   const r=radii[i],angle=Math.atan2(.157,.206)-Math.acos((r-.026)/Math.hypot(.157,.206))
   const pts=[[0,1.419-drop],[.109,1.419-drop],[.406,1.419]]
   for(let j=1;j<=5;j++)pts.push([.406+.026*Math.sin(j*Math.PI/10),1.445-.026*Math.cos(j*Math.PI/10)])
   pts.push([.432,1.82],[.406+.026*Math.cos(angle),1.82-.026*Math.sin(angle)],[.2+r*Math.cos(angle),1.977-r*Math.sin(angle)])
   let d=0
   return pts.map(([x,y],j)=>{
    if(j)d+=Math.hypot(x-pts[j-1][0],y-pts[j-1][1])
    return [sign*x,y,sign*d]
   })
  })
  const path=routes[0].reverse().slice(0,-1).concat(routes[1])
  webs.forEach(({geometry:g},i)=>{
   const {position,uv}=g.attributes
   for(let j=0;j<path.length;j++){
    const [x,y,d]=path[j],u=i?Math.max(d,split):Math.min(d,split)
    let a=x,b=y
    if(u!==d){
     const k=path.findIndex(v=>v[2]>=u),l=path[k-1],h=path[k],f=(u-l[2])/(h[2]-l[2])
     a=l[0]+f*(h[0]-l[0]);b=l[1]+f*(h[1]-l[1])
    }
    for(let side=0;side<2;side++){
     position.setXYZ(j*2+side,a,b,(side-.5)*.212)
     uv.setXY(j*2+side,.5+(u-distance)/pitch,side)
    }
   }
   position.needsUpdate=uv.needsUpdate=true;g.computeVertexNormals()
  })
  reels.forEach((o,i)=>o.rotation.z=distance/radii[i]+(i?.2:0))
 }
 // Reference silhouette: 280 px mouth, 168 px base, 520 px tall.
 const cup=group()
 const height=.16,top=.043,base=.026
 const rimY=1.209+height+.0015,stroke=1.419-rimY
 const glass=new T.MeshPhysicalMaterial({color:0xe2f5ff,transparent:true,opacity:.27,roughness:.17,depthWrite:false,side:T.DoubleSide})
 mesh(cup,new T.CylinderGeometry(top,base,height,64,1,true),glass,0,height/2,0)
 for(const [h,r] of [[height,top],[.002,base]])mesh(cup,new T.TorusGeometry(r,.00145,8,64),metal,0,h,0).rotation.x=Math.PI/2
 const label=paint(g=>{
  g.fillStyle='#fff9ed';g.fillRect(0,0,384,168);g.fillStyle='#192943';g.font='bold 56px Arial';g.fillText('# 032',16,62)
  g.font='bold 40px Microsoft YaHei';g.fillText('现萃速溶咖啡',16,126)
 },384,168)
 const ticket=mesh(cup,wrapGeometry(),print(label),0,.118,0)
 const wrapped=ticket.geometry.attributes.position.clone()
 const liquid=cylinder(cup,0,0,0,.040,1,brown,.025)
 const foam=cylinder(cup,0,0,0,.040,.003,cream)
 // Keep the unattended extraction visible when the player takes another order.
 const parked=cup.clone()
 const parkedLiquid=parked.children[cup.children.indexOf(liquid)]
 const parkedFoam=parked.children[cup.children.indexOf(foam)]
 const parkedTicket=parked.children[cup.children.indexOf(ticket)]
 parkedTicket.geometry=wrapGeometry()
 parkedTicket.material=print(label)
 parked.position.set(1.243,1.14,-2.088)
 parked.visible=false;scene.add(parked)
 const lidMap=paint(g=>{
  g.fillStyle='#fff7e3';g.fillRect(0,0,256,256);g.fillStyle=g.strokeStyle='#892638';g.lineWidth=5;g.beginPath();g.arc(128,128,116,0,7);g.stroke()
  g.font='95px serif';g.textAlign='center';g.fillText('❄',128,160)
 },256,256)
 const sheet=new T.MeshStandardMaterial({map:lidMap,roughness:.27,side:T.DoubleSide})
 // Two consecutive printed discs sit inside the punched web until the die releases them.
 const discs=[0,1].map(()=>mesh(scene,new T.CircleGeometry(.048,80),sheet,0,0,0))
 for(const disc of discs)disc.rotation.x=-Math.PI/2
 const steamMap=paint(g=>{const a=g.createRadialGradient(64,64,1,64,64,64);a.addColorStop(0,'#fff9ed');a.addColorStop(1,'#ffffff00');g.fillStyle=a;g.fillRect(0,0,128,128)},128,128)
 const steam=Array.from({length:6},()=>{const o=new T.Sprite(new T.SpriteMaterial({map:steamMap,transparent:true,depthWrite:false}));cup.add(o);return o})
 const streams=[-.021,.021].map(dx=>cylinder(scene,1.243+dx,0,-2.088,.004,1,brown))
 const packet=group()
 mesh(packet,new T.BoxGeometry(.131,.18,.012),new T.MeshStandardMaterial({color:0x8e1e33}),0,0,0)
 mesh(packet,new T.PlaneGeometry(.128,.176),print(paint(g=>{
  g.fillStyle='#942335';g.fillRect(0,0,256,352);g.strokeStyle='#dfaf73';g.lineWidth=6;g.strokeRect(9,9,238,334)
  g.fillStyle='#ffe7b4';g.textAlign='center';g.font='bold 74px Microsoft YaHei';g.fillText('速溶',128,142);g.font='36px Georgia';g.fillText('COFFEE',128,238)
 },256,352)),0,0,.007)
 const grounds=cylinder(filter,0,.019,0,.063,.013,brown)
 const dust=Array.from({length:34},()=>mesh(scene,new T.IcosahedronGeometry(.003),brown,0,0,0))
 const light=new T.PointLight(0xffc674,0,.52);scene.add(light);light.position.set(1.243,1.32,-1.94)
 const screen=monitor.material.map,ctx=screen.image.getContext('2d')
 let previous=''
 function status(text,k){
  const n=Math.round(8*k)
  if(previous===text+n)return
  previous=text+n;ctx.fillStyle='#101f30';ctx.fillRect(490,0,374,240)
  ctx.fillStyle='#ffd58b';ctx.font='bold 64px Consolas';ctx.fillText(text,515,103)
  for(let j=0;j<8;j++){ctx.fillStyle=j<n?'#7de0dd':'#243846';ctx.fillRect(533+j*35,161,26,21)}
  screen.needsUpdate=true
 }
 const kit=lemonKit(scene,cup,paint,haze,gauge)
 const torch=qilinKit(scene,moving,paint)
 const orchard=peachKit(scene,cup,paint,haze,moving,springTap)
 const newton=newtonKit(scene,cup,paint,greenTap),slip=$('slip')
 const lab=bromKit(scene,cup,paint)
 let order=null
 const shiftLabel=print(label)
 const coneTag=mesh(torch.product,wrapGeometry(.0336,.2656),shiftLabel,0,.086,0)
 coneTag.visible=false
 const sleeveShape=coneTag.geometry.attributes.position.clone()
 const turn=new T.Quaternion(),offset=new T.Vector3(),worldTurn=new T.Quaternion()
 function stick(tag,shape,now){
  const t=ease(now-peel.start,0,415),arc=Math.sin(t*Math.PI)
  const bend=ease(t,.53,1)
  const pos=tag.geometry.attributes.position,uv=tag.geometry.attributes.uv
  const center=tag===ticket ? .0393 : .0336
  for(let i=0;i<pos.count;i++){
   pos.setX(i,T.MathUtils.lerp((uv.getX(i)-.5)*labelWidth,shape.getX(i),bend))
   pos.setZ(i,T.MathUtils.lerp(0,shape.getZ(i)-center,bend))
  }
  pos.needsUpdate=true
  // Move the flat sticker from the slot, then wrap the edges around the cup.
  const parent=tag.parent
  parent.getWorldQuaternion(worldTurn).invert()
  turn.copy(tag.quaternion)
  tag.quaternion.copy(worldTurn).multiply(peel.origin.rotation).slerp(turn,t)
  offset.set(0,0,center).applyQuaternion(turn).add(tag.position)
  tag.position.copy(peel.origin.position).sub(parent.position).applyQuaternion(worldTurn).lerp(offset,t)
  tag.position.y+=.083*arc
  if(t===1){
   pos.copyArray(shape.array)
   tag.position.set(0,tag===ticket ? .118 : .086,0)
   tag.quaternion.copy(turn)
   peel=null
  }
 }
 let peel=null
 function begin(job,resume=false,origin=null){
  peel=origin?{origin,start:clock()}:null
  for(const [tag,shape] of [[ticket,wrapped],[coneTag,sleeveShape]]){
   tag.geometry.attributes.position.copyArray(shape.array)
   tag.geometry.attributes.position.needsUpdate=true
   tag.position.set(0,tag===ticket ? .118 : .086,0)
   tag.rotation.set(0,0,0)
  }
  coneTag.visible=!!job?.label&&job.name==='白芝麻火麒麟'
  reset();torch.control.reset()
  order=job
  shiftLabel.map=job?.label??label
  const num=job?.number??'032'
  ctx.fillStyle='#101f30';ctx.fillRect(0,0,365,128)
  ctx.fillStyle='#b7f5ee';ctx.font='bold 74px Consolas';ctx.fillText(num,42,105);screen.needsUpdate=true
  if(!job)return
  if(station===10||job.name==='白芝麻火麒麟')torch.number(num)
  if(resume)set('full')
 }
 let brom=false
 let apple=false,profile=pushProfile(0)
 function sendCup(seconds){profile=pushProfile(seconds);set('carry')}
 function release(now,cancel){
  if(state==='crush')set(!cancel&&(now-last)/1000+elapsed>=pressTime?'split':'clean')
  if(state==='charge'){
   if(cancel)set('full')
   else sendCup(elapsed+(now-last)/1000)
  }
 }
 let peach=false,focus=null
 const coffeeLabel=ticket.material
 const lemonLabel=print(paint(g=>{
  g.fillStyle='#fff9ed';g.fillRect(0,0,384,168);g.fillStyle='#192943';g.font='bold 56px Arial';g.fillText('# 032',16,62)
  g.font='bold 40px Microsoft YaHei';g.fillText('干冰干柠檬水',16,126)
 },384,168))
 let lemon=false,count=0,held=0,hit=-1e5,ice=0,slice=0,water=0
 function reset(){brom=station===6;apple=station===15;profile=pushProfile(0);peach=station===5;lemon=station===4;cup.visible=true;focus=null;count=held=ice=slice=water=0;hit=-1e5;set('idle')}
 function down(now=clock()){
  if(panel.hidden)return
  if(station===10){torch.control.down(now);return}
  if(lemon&&state==='idle'){held=clock();return}
  act()
 }
 function up(now=clock(),cancel=false){held=0
  if(apple)release(now,cancel);if(station===10)torch.control.up(now)}
 let state='idle',elapsed=0,last=0,fast=false,station=0
 function set(next){state=next;elapsed=0;last=clock()}
 function view(i){
  if((station===10)!==(i===10))torch.control.reset()
  if(apple)release(clock(),true)
  station=i
  const end=['ready','seal','done'].includes(state)
  const switchRecipe=(i===6&&(!brom||end))||(i===15&&(!apple||end))||(i===5&&(!peach||end))||(i===4&&(!lemon||end))||((brom||apple||lemon||peach)&&[3,14].includes(i))
  if(switchRecipe||i===10)reset()
  held=0
  panel.hidden=![3,4,5,6,10,13,14,15].includes(i)||((brom||apple||lemon||peach)&&i===13&&!end)
 }
 function act(){
  if(panel.hidden)return
  if(station===10){down();return}
  if(brom){
   if(state==='done'){spot(6);return}
   const step=labNext[state]
   if(step)set(step)
   return
  }
  if(apple){
   if(state==='done'){spot(15);return}
   if(appleNext[state])set(appleNext[state])
   return
  }
  if(peach){
   if(state==='done'){spot(5);return}
   if(peachNext[state])set(peachNext[state])
   return
  }
  if(lemon){
   const time=clock()
   if(state==='idle')return
   if(state==='pump'){
    count++;hit=time
    if(count===12){ice=time+300;set('frost')}
    return
   }
   if(state==='frost'){if(time>=ice+300){slice=time;set('fruit')}return}
   if(state==='fruit'){if(time>=slice+800){water=time;set('burst')}return}
   if(state==='done'){spot(4);reset();return}
  }
  if(state==='idle' && station===13){set('seal');return}
  if(state==='idle'){if(station!==14)spot(14);set('take')}
  else if(state==='powder')set('pour')
  else if(state==='loaded')set('brew')
  else if(state==='full')set('carry')
  else if(state==='ready')set('seal')
  else if(state==='done'){spot(14);set('idle')}
 }
 action.onpointerdown=e=>{action.setPointerCapture(e.pointerId);down()}
 action.onpointerup=e=>up()
 action.onpointercancel=e=>up(clock(),true)
 action.onclick=e=>{if(!e.detail&&station!==10&&!apple&&!brom)act()}
 action.onkeydown=e=>{
  if((station===10||apple||brom)&&['Space','Enter'].includes(e.code)){e.preventDefault();if(!e.repeat)down()}
 }
 action.onkeyup=e=>{if(['Space','Enter'].includes(e.code))up()}
 $('resetRun').onclick=()=>{if(station===10)torch.control.reset();if(peach)spot(5);if(apple)spot(15);if(brom)spot(6);reset();view(station)}
 speed.onclick=()=>{fast=!fast;speed.textContent=fast?'恢复 ×1':'快览 ×6'}
 function update(now,camera,background=null,hand=null){
  elapsed+=Math.max(0,now-last)/1000*(state==='brew'&&fast?6:1);last=now
  if(held&&now-held>=750){held=0;set('pump')}
  if(apple&&state==='charge'&&elapsed>=chargeTime)sendCup(chargeTime)
  const duration=brom?labCarry:apple?profile.duration:peach?2.35:lemon?3:1.6
  const next=brewSteps[state]??appleSteps[state]??peachSteps[state]??{steady:[.75,'pump'],burst:[6,'full'],take:[.7,'powder'],pour:[1.8,'loaded'],brew:[30,'full'],carry:[duration,'ready'],seal:[4.15,'done']}[state]
  if(next&&elapsed>=next[0]&&!(order&&state==='carry')){set(next[1]);if(state==='ready'){
   if([4,5,6,13,14,15].includes(station))spot(13)
  }}
  const t=elapsed,standby=state==='idle'&&station===13
  const types={idle:standby?'演示封口':'取速溶咖啡粉',powder:'倒入粉碗',loaded:'按下萃取键',full:'移杯到封口机',ready:'启动封口',done:'重新练习'}
  const info={idle:standby?'已备样杯 · 032':'现萃速溶咖啡',take:'取粉 · 解锁手柄',powder:'粉碗已取出',pour:t<1?'倒入速溶粉':'旋紧手柄',loaded:'粉碗里是速溶粉',brew:'萃取中 · '+Math.ceil(30-t)+' 秒',full:'萃取完成',carry:'转移同一杯咖啡',ready:'032 · 杯托已就位',seal:t<.8?'杯托送入':t<2?'压合封膜':t<3.3?'放膜 · 回收废膜':'杯托送出',done:'032 · 已封杯'}
  if(lemon){
   info.steady='固定杯身 · '+Math.floor(t/.75*100)+'%'
   Object.assign(info,{idle:held?'稳住杯子 · '+Math.min(100,Math.floor((now-held)/7.5))+'%':'干冰干柠檬水 · 虚构操作',pump:count<6?'快速压缩空气至 25000 千帕':'继续压缩至出现固态干冰',frost:'0.04% 也是本店的客人。',fruit:'干柠檬片已加入',burst:t<1.55?'加水中 · 七分满':t<4?'干冰遇水 · 白雾爆发':'等待白雾散去',full:'干冰干柠檬水 · 待封口',carry:'转移柠檬水',done:'032 · 干冰干柠檬水已出餐'})
   Object.assign(types,{idle:'长按稳杯',pump:'连按 '+(count%6)+'/6',frost:now>=ice+300?'放入干柠檬片':null,fruit:now>=slice+800?'加水至七分满':null})
  }
  const lines=!panel.hidden&&(brom?labSlip(state,t):apple&&receipt(state,t,profile))
  if(slip.classList.contains('lab')!==brom)slip.classList.toggle('lab',brom)
  slip.hidden=!lines
  if(lines){
   if(order)lines[0]=lines[0].replace('032',order.number)
   const body=lines.slice(1).join('\n')
   if(slip.firstChild.textContent!==lines[0])slip.firstChild.textContent=lines[0]
   if(slip.lastChild.textContent!==body)slip.lastChild.textContent=body
  }
  const direction=brom?labText(state,t):apple?appleText(state,t):peach&&peachText(state,t)
  if(direction){
   const [text,button]=direction
   info[state]=text;types[state]=button
  }
  if(order&&apple&&state==='full')types.full='长按蓄力，松开端杯'
  if(order&&state==='done')info.done=order.number+' · 已封杯'
  if(order&&info[state])info[state]=info[state].replace('032',order.number)
  if(station!==10){
  if(phase.textContent!==info[state])phase.textContent=info[state]
  action.disabled=!types[state];const title=types[state]?'E · '+types[state]:'运行中';if(action.textContent!==title)action.textContent=title
  }
  torch.update(station===10,now,camera,phase,action,hand,!!order)
  speed.hidden=!['brew','loaded'].includes(state)
  const out=state==='take'?ease(t,0,.7):state==='powder'?1:state==='pour'?1-ease(t,1,1.8):0
  filter.position.set(1.243-.17*out,1.39-.122*out,-2.088+.34*out)
  filter.rotation.y=.68*out
  packet.visible=out>0
  const tilt=state==='pour'?ease(t,0,.55)-ease(t,.93,1.24):0
  packet.position.set(.765+.263*out-.032*tilt,1.15+.376*out,-1.895+.147*out)
  packet.rotation.z=-2.24*tilt
  grounds.visible=(state==='pour'&&t>.55)||['loaded','brew','full'].includes(state)
  dust.forEach((o,j)=>{
   const k=(t-.34-j*.014)/.26
   o.visible=state==='pour'&&k>=0&&k<1
   o.position.set(1.07+.02*Math.sin(j*8),1.46-.17*k*k,-1.75+.023*Math.cos(j))
  })
  const brew=state==='brew',progress=brew?ease(t,0,30):0
  const packed=state==='done',closing=state==='seal'
  const run=packed?4.15:closing?t:0
  const slide=ease(run,0,.78)-ease(run,3.3,4.15)
  const push=ease(run,.81,1.23)-ease(run,1.66,2.02)
  const wind=ease(run,2.03,3.3)
  tray.position.z=-.197*slide
  press.position.y=-(1.463-rimY)*push
  feed(wind*pitch,stroke*push)
  status(packed?'DONE':closing?run<.78?'LOAD':run<2?'PRESS':run<3.3?'FEED':'OUT':'READY',run/4.15)
  const transfer=state==='carry'?(order?0:apple?profile.progress(t):ease(t,0,duration)):standby||closing||packed||state==='ready'?1:0
  cup.position.set(1.243+1.417*transfer,1.14+.069*transfer+.158*Math.sin(transfer*Math.PI),-2.088+.106*transfer+.42*Math.sin(transfer*Math.PI)+tray.position.z)
  if(lemon)cup.position.set(-2.94+5.6*transfer,1.155+.054*transfer+.16*Math.sin(transfer*Math.PI),-2+.018*transfer+.51*Math.sin(transfer*Math.PI)+tray.position.z)
  focus=orchard.update(peach,state,t,transfer,tray.position.z,now)
  const appleFocus=newton.update(apple,state,t,transfer,tray.position.z)
  if(apple)focus=appleFocus
  const labFocus=lab.update(brom,state,t,transfer,tray.position.z)
  if(brom)focus=labFocus
  if(station===10)cup.visible=false
  else if(!peach)cup.visible=true
  ticket.material=order?.label?shiftLabel:(brom?lab.label:apple?newton.label:peach?orchard.label:lemon?lemonLabel:coffeeLabel)
  ticket.rotation.set(0,brom?-.21+.78*transfer:apple?-.16+.73*transfer:peach?-.88+1.46*transfer:lemon?1.68*(1-transfer):0,0)
  const ageOf=start=>start?(now-start)/1000:-1
  kit({active:lemon,count,hit:ageOf(hit),age:ageOf(ice),drop:ageOf(slice),water:ageOf(water),move:transfer,now})
  const fill=brom||lemon||peach||apple?0:brew?progress:state==='carry'||transfer>0||state==='full'?1:0
  liquid.visible=foam.visible=fill>.001
  liquid.scale.x=liquid.scale.z=.65+.35*fill
  liquid.scale.y=.143*fill;liquid.position.y=.0715*fill
  foam.position.y=.143*fill;foam.scale.x=foam.scale.z=.65+.35*fill
  const cut=run>=1.48
  discs[0].position.set(cup.position.x,cut?cup.position.y+height+.0015:1.419-stroke*push,cut?cup.position.z:-2.179)
  discs[1].position.set(2.66-pitch+pitch*wind,1.419-stroke*push*.194/.297,-2.179)
  discs[1].rotation.z=-Math.atan2(stroke*push,.297)
  if(!cut)discs[0].position.x=2.66
  parked.visible=!!background
  const seconds=background?.elapsed??t
  const level=background?ease(seconds,0,30):fill
  if(background){
   parkedTicket.material.map=background.label
   parkedLiquid.scale.set(.65+.35*level,.143*level,.65+.35*level)
   parkedLiquid.position.y=.0715*level
   parkedFoam.position.y=.143*level;parkedFoam.scale.set(.65+.35*level,1,.65+.35*level)
  }
  const flowing=(brew||!!background)&&seconds<30
  light.intensity=flowing?.065:0
  needle.rotation.z=.52+(flowing?-1.34*(ease(seconds,0,1)-ease(seconds,28.8,30)):0)
  for(const o of streams){
   o.visible=flowing&&seconds>.06&&seconds<29.95
   const h=.198-.143*level
   o.position.y=1.338-h/2;o.scale.y=h;o.scale.x=o.scale.z=1+.13*Math.sin(now*.04)
  }
  steam.forEach((o,j)=>{
   const k=(now*.00065+j/6)%1
   o.visible=fill>.3&&!cut
   o.position.set(.021*Math.sin(j+k*3),.16+k*.115,.028*Math.cos(j))
   o.scale.set(.055,.085,1);o.material.opacity=.21*Math.sin(k*Math.PI)
  })
  if(order&&station===10)phase.textContent=phase.textContent.replace('032',order.number)
  if(order&&(station===8||station===11))cup.visible=false
  if(peel&&hand?.kind==='cone'){
   coneTag.position.set(0,.086,0);coneTag.rotation.set(0,-.27,0)
   stick(coneTag,sleeveShape,now)
  }
  if(hand&&hand.kind!=='lit'&&hand.kind!=='cone'){
   cup.visible=true
   cup.position.copy(hand.position)
   ticket.rotation.set(0,hand.yaw-.32,0)
   if(peel){
    ticket.position.set(0,.118,0)
    stick(ticket,wrapped,now)
   }
   if(hand.kind==='sealed'){
    discs[0].position.copy(cup.position);discs[0].position.y+=height+.0015
   }
  }
  return !order&&!brom&&!apple&&!peach&&state==='carry'?transfer:null
 }
 // Park a visual copy on the staff edge of the mat. Keep the number independent of the active ticket.
 const stored=new Map()
 function storeCup(o,empty,map){
  const cone=o.items[o.count]===1
  const model=(cone?torch.product:cup).clone()
  model.visible=true
  const slot=[0,1,2].find(j=>![...stored.values()].some(v=>v.slot===j))
  model.position.set(1.16+.15*slot,1.06,pickupZ-.21)
  model.rotation.set(0,Math.PI,0)
  const index=cone?torch.product.children.indexOf(coneTag):cup.children.indexOf(ticket)
  if(empty)model.children.forEach((child,i)=>child.visible=i<=index)
  const tag=model.children[index]
  tag.visible=true
  tag.geometry=cone?wrapGeometry(.0336,.2656):wrapGeometry()
  tag.material=print(map)
  tag.position.set(0,cone ? .086 : .118,0)
  tag.rotation.set(0,0,0)
  scene.add(model)
  stored.set(o,{model,tag,slot})
 }
 function clearStored(){
  for(const [o,{model,tag}] of stored){
   if(o.stage==='stored')continue
   scene.remove(model);tag.geometry.dispose();tag.material.dispose()
   stored.delete(o)
  }
 }
 function restore(target){
  if(target===12)set('sliced')
  if(target===13){
   set('full')
   if(lemon){const now=clock();count=12;ice=now-9200;slice=now-8100;water=now-7000}
  }
 }
 // In a shift the player has already confirmed the first action with F.
 // Preserve the recipe at the sealer and tea tap, including its contents.
 function startStation(target){
  if(target===13){
   set('seal')
   spot(13)
  }else if(target===12){
   spot(5)
   set('steeping');elapsed=2.76
  }else{
   spot(target)
   begin(order)
   if(lemon)set('steady')
   else act()
  }
 }
 return {update,act,view,down,up,begin,storeCup,clearStored,restore,
  startStation,
  get lit(){return station===10&&torch.lifted},
  get stage(){return station===10?torch.control.state:state},focus:()=>station===6||station===5||station===15?focus:null,lemon:()=>lemon,detail:()=>station===13&&state==='seal'?ease(elapsed,0,.9)-ease(elapsed,2.03,2.82):0}
}
