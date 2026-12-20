import {profile,glassware,fillCurve,liquid,capacity,levelAt} from './glass11.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const ease=T.MathUtils.smoothstep, mix=T.MathUtils.lerp, pi=Math.PI
export const brewSteps={
 measure:[4.15,'sample'],dropOne:[.65,'second'],dropTwo:[.65,'third'],dropThree:[1.1,'levelled'],
 blendTea:[2.05,'mixedTea'],decantTea:[3.25,'full']
}
export const labNext={idle:'measure',sample:'dropOne',second:'dropTwo',third:'dropThree',levelled:'blendTea',mixedTea:'decantTea',full:'carry',ready:'seal'}
export const labCarry=1.95
const steps=['idle','measure','sample','dropOne','second','dropTwo','third','dropThree','levelled','blendTea','mixedTea','decantTea','full','carry','ready','seal','done']
function drops(state,t){
 const i=steps.indexOf(state)
 return ['dropOne','dropTwo','dropThree'].reduce((n,key)=>n+(state===key?ease(t,.36,.54):Number(i>steps.indexOf(key))),0)
}
export function labText(state,t){
 return ({
  idle:['满杯百香果 · 去冰补满','量取果浆'],
  measure:[t<.95?'十倍浓缩 · 量取 10 mL':t<2.32?'移入容量瓶':'补水至瓶颈'],
  sample:['液面还差一点。品名差三点。','滴入第一滴'],
  dropOne:['定容中 · 第一滴'],second:['氵 · 已加一点','再加一滴'],
  dropTwo:['定容中 · 第二滴'],third:['还差最后一点','滴至刻度'],
  dropThree:[t<.56?'观察液面':'氵＋臭 ＝ 溴'],
  levelled:['空杯满杯千溴水 · 定容完成','摇匀'],
  blendTea:['盖紧瓶塞 · 摇匀果茶'],mixedTea:['果茶已摇匀 · 右边还是空杯','倒入空杯'],
  decantTea:['倒入空杯'],full:['空杯已满','移杯到封口机'],
  carry:['送至封口机'],ready:['032 · 空杯满杯千溴水','封杯出餐'],
  done:['032 · 空杯满杯千溴水已出餐','再做一杯']
 })[state]
}
export function labSlip(state,t){
 if(state==='done')return ['出餐报告　032','空杯满杯千溴水','实验前　空杯','实验后　满杯','顾客：我只说了句补满。']
 if(['idle','measure'].includes(state))return ['取餐号　032',state==='idle'?'满杯百香果':'满杯千香果','去冰，麻烦补满。']
 const n=Math.floor(drops(state,t))
 return [n===3?'空杯满杯千溴水':'满杯千臭果','百 → 千　十倍浓缩','香 → 臭　香味反转','────────────',
  n===3?'氵＋臭 ＝ 溴':'●  '.repeat(n)+'○  '.repeat(3-n)+'＋ 臭',
  n===3?'已补齐三点水':'请补齐三点水']
}
export function bromKit(scene,cup,paint){
 const group=(p,x=0,y=0,z=0)=>{const o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
 const mesh=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);return o}
 const mat=(color,metalness=0,roughness=.36)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const cyl=(p,x,y,z,r,h,m,b=r)=>mesh(p,new T.CylinderGeometry(r,b,h,48),m,x,y,z)
 const glass=new T.MeshPhysicalMaterial({color:0xc8efff,transparent:true,opacity:.22,roughness:.15,depthWrite:false,side:T.DoubleSide})
 const bright=mat(0xe0f6ff,.3),steel=mat(0xa2b8ce,.68),ink=mat(0x14344d),gold=mat(0xffbc4e,.4),juice=mat(0xff970e)
 const ring=(p,y,r,m=bright)=>{mesh(p,new T.TorusGeometry(r,.00135,8,48),m,0,y).rotation.x=pi/2}
 const tube=(p,y,r,h,m=glass,b=r)=>mesh(p,new T.CylinderGeometry(r,b,h,48,1,true),m,0,y)
 const box=(p,x,y,z,w,h,d,m)=>mesh(p,new RoundedBoxGeometry(w,h,d,2,.002),m,x,y,z)
 const root=group(scene,3.52,1.076,-1.735)
 box(root,0,-.025,0,.599,.049,.256,ink)
 box(root,0,-.004,0,.59,.006,.249,gold)
 box(root,0,-.001,0,.586,.003,.245,mat(0x224348,.08,.68))
 const shadowMap=paint(g=>{
  const a=g.createRadialGradient(64,64,4,64,64,64)
  a.addColorStop(0,'#041020dd');a.addColorStop(1,'#05132800')
  g.fillStyle=a;g.fillRect(0,0,128,128)
 },128,128)
 const shadows=[[-.186,.01,.138],[0,0,.19],[.09,-.054,.087],[.177,0,.106]].map(([x,z,w])=>{
  const o=mesh(root,new T.PlaneGeometry(w,w),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}),x,.001,z)
  o.rotation.x=-pi/2;return o
 })
 const label=new T.MeshBasicMaterial({toneMapped:false,map:paint(g=>{
  g.fillStyle='#fff8e7';g.fillRect(0,0,384,168);g.fillStyle='#833923';g.font='bold 50px Arial';g.fillText('# 032',16,62)
  g.font='bold 39px Microsoft YaHei';g.fillText('空杯满杯千溴水',16,127)
 },384,168)})
 // A glass pipette rests on the left of the workstation.
 const pipette=group(root);pipette.name='Pipette'
 const bulb=mesh(pipette,new T.SphereGeometry(.017,32,16),ink,0,.117)
 cyl(pipette,0,.092,0,.011,.014,gold)
 tube(pipette,.055,.009,.064)
 cyl(pipette,0,.012,0,.009,.023,bright,.002)
 cyl(pipette,0,.052,0,.007,.06,mat(0x9ecbd7))
 cyl(root,-.186,.032,.01,.024,.064,ink,.032)
 const drop=mesh(root,new T.SphereGeometry(.0048,20,14),mat(0x89deff,.18,.14));drop.name='Water drop'
 const flask=group(root,0,0,0)
 const outline=profile([[.034,0],[.043,.003],[.055,.014],[.064,.032],[.067,.053],[.063,.077],[.051,.099],[.028,.119],[.016,.137],[.014,.153],[.014,.206],[.016,.214],[.016,.218]])
 glassware(flask,outline)
 ring(flask,.217,.016);ring(flask,.004,.043);ring(flask,.164,.0143,ink)
 ring(flask,.205,.0146,gold);ring(flask,.012,.053,gold)
 for(let j=0;j<9;j++)box(flask,-.005,.17+.0037*j,.013,j%4?.004:.01,.00075,.0008,ink)
 const stock=group(flask);stock.name='Fruit base'
 const inside=outline.filter(p=>p.y>.004).map(p=>new T.Vector2(p.x-.002,p.y))
 const prime=fillCurve(inside,inside[0].y,.028)
 const reserve=.148
 const refillLevel=fillCurve(inside,.028,reserve,.002)

 const cupLevel=fillCurve(Array.from({length:49},(_,i)=>new T.Vector2(.025+.015*i/48,.001+.143*i/48)),.001,.144)
 // Nearly constant flow with a short opening and closing ramp.
 function rate(time,start,end){
  const u=T.MathUtils.clamp((time-start)/(end-start),0,1),r=.14
  return (u<r?u*u/(2*r):u>1-r?1-r-(1-u)**2/(2*r):u-r/2)/(1-r)
 }
 const jet=(o,age,duration,width,top,bottom)=>{
  const head=ease(age,0,.072),tail=ease(age,duration-.075,duration)
  const y0=mix(top,bottom,tail),y1=mix(top,bottom,head)
  o.visible=age>0&&age<duration&&y0>y1
  o.scale.set(width,Math.max(.0001,y0-y1),width)
  o.position.y=(y0+y1)/2
 }
 const setStock=liquid(stock,inside,0xa33209,0xffab15,0xffb845)
 const spout=group(root)
 const bend=new T.CatmullRomCurve3([[-.112,0,0],[-.112,.238,0],[-.096,.264,0],[-.018,.264,0],[0,.251,0],[0,.24,0]].map(p=>new T.Vector3(...p)))
 mesh(spout,new T.TubeGeometry(bend,64,.005,12,false),steel)
 cyl(spout,0,.239,0,.007,.012,gold)
 cyl(spout,-.112,.008,0,.018,.016,ink)
 const water=mat(0xbce8ef,.08,.14)
 water.transparent=true;water.opacity=.64;water.depthWrite=false
 const refill=cyl(root,0,0,0,.003,1,water)
 const stopper=cyl(flask,0,.222,0,.023,.026,ink,.018)
 const meter=group(root,.09,0,-.054)
 tube(meter,.071,.017,.142);ring(meter,.142,.017);cyl(meter,0,.004,0,.028,.008,steel)
 for(let i=0;i<9;i++)box(meter,-.005,.03+.011*i,.016,i%2?.008:.018,.0015,.001,ink)
 const dose=group(meter)
 const doseShape=[new T.Vector2(.015,.009),new T.Vector2(.015,.142)]
 const setDose=liquid(dose,doseShape,0x9d2906,0xf98c17,0xffba3e)
 const flow=cyl(root,0,0,0,.005,1,juice)
 const drink=group(cup)
 const setDrink=liquid(drink,[new T.Vector2(.025,.001),new T.Vector2(.040,.144)],0xcf4906,0xffb31c,0xffbe40)
 const camera=new T.Vector3(),target=new T.Vector3()
 let prev=''
 return {label,update(on,state,t,move,slide){
  root.visible=on;drink.visible=false
  if(!on){prev='';return null}
  const index=steps.indexOf(state)
  const measured=state==='measure'?t:state==='idle'?0:5
  const n=drops(state,t)
  const rise=ease(measured,3.42,4.15)
  const travel=rise-(state==='dropThree'?ease(t,.56,1.1):Number(index>=steps.indexOf('levelled')))
  const across=ease(travel,.32,.88)
  pipette.position.set(-.186*(1-across),.028+.247*ease(travel,0,.63)-.036*ease(travel,.79,1),.01*(1-across)+.065*Math.sin(pi*across))
  const dripping=['dropOne','dropTwo','dropThree'].includes(state)
  const squeeze=dripping?ease(t,0,.17)-ease(t,.19,.53):0
  bulb.scale.set(1-.28*squeeze,1.57+.13*squeeze,1-.28*squeeze)
  drop.visible=dripping&&t>.06&&t<.45
  const levelLine=mix(reserve,.164,n/3)
  drop.position.y=.237-(.237-levelLine)*ease(t,.17,.45)**2
  drop.scale.setScalar(ease(t,.06,.17));drop.scale.y*=1.32
  const pour=state==='decantTea'?t:index>=steps.indexOf('full')?4:0
  const fill=rate(pour,.86,2.48)
  const swivel=ease(measured,1.93,2.32)-ease(measured,3.38,3.75)
  spout.rotation.y=1.19*(1-swivel)
  spout.position.set(-.112*(1-Math.cos(spout.rotation.y)),0,-.112*Math.sin(spout.rotation.y))
  refill.visible=false
  const decant=ease(measured,.75,1.43)-ease(measured,1.92,2.55)
  meter.rotation.z=1.86*decant
  meter.position.set(.09+.046*decant,.284*decant,-.054*(1-decant))
  const level=.117*(rate(measured,.035,.68)-rate(measured,1.42,1.91))
  dose.visible=level>0;if(dose.visible)setDose(decant?levelAt(doseShape,meter.rotation.z,level*Math.PI*.015**2):.009+level,meter.rotation.z)
  stock.visible=measured>1.49&&fill<1
  const blend=state==='blendTea'?t:0
  const rock=ease(blend,.24,.65)-ease(blend,1.33,1.83)
  const shake=Math.sin((blend-.24)*8)*rock
  const tilt=ease(pour,0,.79)-ease(pour,2.48,3.21)
  stopper.visible=blend>.04&&blend<2
  stopper.position.y=.222+.073*(1-ease(blend,.04,.28)+ease(blend,1.8,2))
  shadows[1].material.opacity=1-Math.max(tilt,rock)
  shadows[2].material.opacity=1-decant
  shadows[3].material.opacity=1-Math.min(1,move*8)
  flask.rotation.z=.36*shake-(1.72+.86*fill)*tilt
  flask.position.set(.032*shake+(.177+.218*Math.sin(flask.rotation.z))*tilt,
    .094*rock+(.242-.218*Math.cos(flask.rotation.z))*tilt,0)
  const h=cupLevel(fill)
  const height=measured>=3.38?levelLine:measured<2.1?prime(rate(measured,1.49,1.98)):refillLevel(rate(measured,2.39,3.38))
  const lip=pour?flask:meter,neck=pour?.218:.142
  const source=lip.position.y+neck*Math.cos(lip.rotation.z)
  flow.position.set(lip.position.x-neck*Math.sin(lip.rotation.z),0,lip.position.z)
  if(pour)jet(flow,pour-.79,1.69,.97+.035*Math.sin(t*29),source,h-.001)
  else jet(flow,measured-1.42,.56,.75,source,height-.001)
  if(stock.visible){
   const angle=flask.rotation.z
   const y=angle===0?height:levelAt(inside,angle,capacity(inside,height)*(1-fill))
   const age=measured-2.32
   jet(refill,age,1.06,1.32-.99*ease(age,.54,1.05),.233,y-.001)
   const impact=ease(measured,1.48,1.57)-ease(measured,1.92,2.18)+ease(age,.06,.15)-ease(age,.56,.97)
   setStock(y,angle,measured,impact)
  }
  cup.position.set(3.697-1.037*move,1.076+.133*move+.126*Math.sin(pi*move),-1.735-.247*move+.22*Math.sin(pi*move)+slide)
  drink.visible=fill>0;if(drink.visible)setDrink(h,0,pour,ease(pour,.86,1.02)-ease(pour,2.32,2.72))
  const zoom=travel
  camera.set(3.52-.05*move,1.457-.07*zoom+.493*move,-1.017+.045*zoom+.077*move)
  target.set(3.52-.75*move,1.23+.035*zoom+.43*move,-1.735-.285*move)
  const lift=.14*ease(pour,0,.79)*(1-ease(pour,2.48,3.21))
  target.y+=lift*.57
  camera.z+=lift
  const track=prev!==state||['measure','dropThree','decantTea','carry'].includes(state);prev=state
  return {camera,target,track,fov:39-zoom+20*move}
 }}
}
