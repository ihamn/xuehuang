import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const smooth=T.MathUtils.smoothstep, mix=T.MathUtils.lerp, pi=Math.PI
const boardX=-.94, boardY=1.074, boardZ=-1.425, cupX=boardX+.11
const travel=2.66-cupX, mass=.5, area=2, load=40
export const pressTime=1.15, chargeTime=1.2
export const appleSteps={
 green:[1.9,'tea'],milk:[3.7,'mixed'],look:[1.25,'ground'],retrieve:[2.1,'dirty'],
 polish:[1.35,'clean'],crush:[pressTime,'split'],toss:[1.85,'full']
}
export const appleNext={idle:'green',tea:'milk',mixed:'look',ground:'retrieve',dirty:'polish',clean:'crush',split:'toss',full:'charge',ready:'seal'}
const sequence=['idle','green','tea','milk','mixed','look','ground','retrieve','dirty','polish','clean','crush','split','toss','full','charge','carry','ready','seal','done']
// Horizontal components only. Equal time accelerating and braking to stop under the die.
export function pushProfile(seconds){
 const force=1+Math.round(150*T.MathUtils.clamp(seconds/chargeTime,0,1))/100
 const acceleration=force/mass, duration=2*Math.sqrt(travel/acceleration)
 return {force,acceleration,duration,progress(t){
  const u=T.MathUtils.clamp(t/duration,0,1)
  return u<.5?2*u*u:1-2*(1-u)**2
 }}
}
export const pressure=(force,mm2)=>Math.round(force*1e6/mm2)
export function appleText(state,t){
 return ({
  idle:['牛顿苹果奶绿 · 02 号茶桶','接绿茶'],green:['正在接绿茶'],tea:['绿茶已接好','加入鲜奶'],
  milk:[t<1?'移到操作台':t<2.45?'倒入鲜奶':'摇匀奶绿'],
  mixed:['奶绿好了。苹果呢？','低头找苹果'],look:['检查地砖'],ground:['本店苹果由万有引力配送','捡起地上的苹果'],
  retrieve:['将苹果放到砧板上'],dirty:['按本店标准，擦一擦就行','擦一擦'],polish:['抛光中'],
  clean:['刀拿反了。没事，你是无情铁手。','长按刀刃切苹果'],
  crush:['无情铁手 · '+Math.floor(load*t/pressTime)+' N','按住刀刃 '+Math.floor(t/pressTime*100)+'%'],
  split:['刚才你的手承受了多少帕？','切片入杯'],toss:['加入苹果片'],
  full:['送到封口机 · 默念牛顿定律','按住蓄力，松开送杯'],
  charge:['水平推力 '+pushProfile(t).force.toFixed(2)+' N','松开送杯'],
  carry:['正在默念牛顿定律…'],ready:['032 · 牛顿苹果奶绿','封杯出餐'],
  done:['032 · 牛顿苹果奶绿已出餐','再做一杯']
 })[state]
}
export function receipt(state,t,profile){
 const at=key=>sequence.indexOf(state)>=sequence.indexOf(key)
 if(state==='done')return ['出餐凭证　032','牛顿苹果奶绿 × 1','惯性摇匀　　已完成','铁手受压　　'+pressure(load,area).toLocaleString('en-US')+' Pa','送杯加速度　'+profile.acceleration.toFixed(2)+' m/s²','顾客备注','我点的少冰，没点受力分析。']
 if(at('charge')){
  const p=state==='charge'?pushProfile(t):profile
  return ['Ⅱ　加速度','这杯有半公斤。','起步水平合力　'+p.force.toFixed(2)+' N','质量　　　　　'+mass.toFixed(2)+' kg','a = F / m = '+p.acceleration.toFixed(2)+' m/s²',at('ready')?'已刹车。奶绿没有追尾。':'用力越大，下班越快。']
 }
 if(at('crush')){
  const f=state==='crush'?Math.floor(load*t/pressTime):load
  return ['Ⅲ　作用与反作用','刀也按了你一下。','铁手向下按刀刃　'+f+' N','刀刃向上顶铁手　'+f+' N','接触面积　'+area+' mm²','平均压强　'+pressure(f,area).toLocaleString('en-US')+' Pa',at('split')?'店长：年轻人要学会抗压。':'']
 }
 if(state==='mixed'||state==='milk'&&t>=3.1)return ['Ⅰ　惯性','杯子停了，奶绿还在晃。','摇匀工时　1.2 秒','其中惯性代班　0.6 秒']
 return null
}

export function newtonKit(scene,cup,paint,tap){
 const group=(parent,x=0,y=0,z=0)=>{const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o}
 const mesh=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);return o}
 const mat=(color,metalness=0,roughness=.46)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const block=(p,x,y,z,w,h,d,m,r=.004)=>mesh(p,new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)
 const print=map=>new T.MeshBasicMaterial({map,toneMapped:false})
 const ink=mat(0x17304c),steel=mat(0xc5d8e9,.68,.24),gold=mat(0xefbe69,.36),ivory=mat(0xfff4dd)
 const active=group(scene),prep=group(active,boardX,boardY,boardZ),contents=group(cup)
 const label=print(paint(g=>{
  g.fillStyle='#fff8e7';g.fillRect(0,0,384,168);g.fillStyle='#145549';g.font='bold 52px Arial';g.fillText('# 032',16,60)
  g.font='bold 44px Microsoft YaHei';g.fillText('牛顿苹果奶绿',16,127)
 },384,168))
 block(prep,0,-.033,0,.593,.046,.35,ink,.012)
 block(prep,0,-.009,0,.59,.018,.348,ivory,.008)
 block(prep,0,-.032,-.21,.57,.034,.2,steel)
 block(prep,0,-.027,.176,.44,.003,.002,gold)
 const blur=paint(g=>{
  const a=g.createRadialGradient(64,64,2,64,64,64)
  a.addColorStop(0,'#25162bd4');a.addColorStop(1,'#48211b00');g.fillStyle=a;g.fillRect(0,0,128,128)
 },128,128)
 function shadow(parent,x,y,z,w){
  const m=print(blur);m.transparent=true;m.depthWrite=false
  const o=mesh(parent,new T.PlaneGeometry(w,w*.81),m,x,y,z);o.rotation.x=-pi/2
  return o
 }
 const floorShadow=shadow(scene,-.72,.003,-1.22,.238)
 const boardShadows=[-1,1].map(()=>shadow(prep,-.104,.001,0,.179)),cupShadow=shadow(prep,.11,.001,0,.124)
 // Two lobed halves share a cut plane. Rotate them apart to reveal the core.
 const fruit=group(scene),flesh=mat(0xffe6a4),seed=mat(0x57231c),skin=mat(0xfb3631)
 const halves=[-1,1].map(side=>{
  const h=group(fruit)
  const geo=new T.SphereGeometry(1,48,42,side<0?-pi/2:pi/2,pi)
  const v=geo.attributes.position,colors=[],color=new T.Color()
  for(let i=0;i<v.count;i++){
   const x=v.getX(i),y=v.getY(i),z=v.getZ(i),a=Math.atan2(x,z)
   const r=.068*(1+.134*y+.024*Math.cos(5*a))
   v.setXYZ(i,x*r,.067*y*(1-.27*Math.abs(y)**12),z*r)
   color.set(0xab0921).lerp(new T.Color(0xff4230),.48+.27*y+.12*Math.sin(11*a+y)+.09*Math.cos(29*a))
   if(y>.83)color.lerp(new T.Color(0xffaf35),(y-.83)*3.9)
   colors.push(color.r,color.g,color.b)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
  mesh(h,geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.31,side:T.DoubleSide}))
  // Follow both seams exactly, including the stem dimple and the broad shoulders.
  const contour=[]
  for(let row=0;row<=42;row++)contour.push(row*49)
  for(let row=41;row>0;row--)contour.push(row*49+48)
  const cut=new T.BufferGeometry(),points=[]
  contour.forEach((k,j)=>{
   const next=contour[(j+1)%contour.length]
   points.push(0,0,0,0,v.getY(k),v.getZ(k),0,v.getY(next),v.getZ(next))
  })
  cut.setAttribute('position',new T.Float32BufferAttribute(points,3))
  cut.computeVertexNormals();flesh.side=T.DoubleSide
  mesh(h,cut,flesh)
  for(const z of [-.012,.012]){
   const pit=mesh(h,new T.SphereGeometry(.004,12,10),seed,-side*.001,0,z)
   pit.scale.set(.55,2,.88);pit.rotation.x=-z*24
  }
  return h
 })
 mesh(halves[1],new T.CylinderGeometry(.003,.004,.045,12),seed,.006,.065,0).rotation.z=-.29
 const leaf=mesh(halves[1],new T.SphereGeometry(1,20,12),mat(0x82aa35),.032,.081,0)
 leaf.scale.set(.028,.003,.013);leaf.rotation.set(.6,0,.34)
 const cloth=group(prep)
 block(cloth,0,0,0,.15,.026,.09,mat(0x245685),.012)
 for(const x of [.047,.055])block(cloth,x,0,0,.003,.0265,.09,ivory)
 // The bevel faces up. Opposed arrows meet at the edge, without a floating hand.
 const blade=group(prep)
 blade.rotation.y=.68
 block(blade,0,0,0,.006,.062,.2,steel,.002)
 block(blade,0,.031,0,.002,.009,.198,ivory,.0008)
 block(blade,0,-.016,.159,.026,.03,.13,ink,.01)
 block(blade,0,-.016,.108,.03,.034,.016,gold)
 for(const z of [.145,.185])mesh(blade,new T.CylinderGeometry(.003,.003,.027,12),gold,0,-.016,z).rotation.z=pi/2
 const arrows=[-1,1].map(side=>{
  const arrow=group(blade,side*.019,.083,.078)
  const m=new T.MeshBasicMaterial({color:side>0?0xff9937:0x2c87be})
  mesh(arrow,new T.CylinderGeometry(.003,.003,.04,12),m)
  mesh(arrow,new T.ConeGeometry(.011,.019,12),m,0,-side*.025).rotation.z=side>0?pi:0
  return arrow
 })
 const slices=Array.from({length:9},(_,i)=>{
  const slice=group(contents)
  block(slice,0,0,0,.019,.012,.014,flesh,.002)
  block(slice,0,.006,0,.019,.002,.014,skin,.001)
  return slice
 })
 const tea=mat(0xb2ae41),milk=mat(0xfff3d8)
 const pitcher=group(active)
 mesh(pitcher,new T.CylinderGeometry(.044,.038,.117,48,1,true),steel,0,-.057,0).material.side=T.DoubleSide
 mesh(pitcher,new T.CircleGeometry(.043,48),milk,0,-.005,0).rotation.x=-pi/2
 mesh(pitcher,new T.TorusGeometry(.044,.002,8,48),steel).rotation.x=pi/2
 mesh(pitcher,new T.TorusGeometry(.037,.005,8,36),steel,-.041,-.06,0).scale.x=.74
 const stream=mesh(active,new T.CylinderGeometry(.005,.004,1,16),tea)
 const drink=mat(0xcee687),surface=mat(0xf5f6ba)
 const liquid=mesh(contents,new T.CylinderGeometry(.039,.025,1,56),drink)
 const foam=mesh(contents,new T.CylinderGeometry(.039,.039,.002,56),surface)
 Array.from({length:19},(_,i)=>mesh(foam,new T.SphereGeometry(.001+.00036*(i%4),8,6),milk,.033*Math.cos(i*2.4),.001,.033*Math.sin(i*2.4)))
 const camera=new T.Vector3(),target=new T.Vector3()
 const pos=liquid.geometry.attributes.position,ring=[]
 for(let i=0;i<pos.count;i++){
  if(pos.getY(i)>0&&(pos.getX(i)||pos.getZ(i)))ring.push([i,pos.getX(i)/.039,pos.getZ(i)/.039])
 }
 let previous=''
 const baseColor=new T.Color(0xb5ac34),mixedColor=new T.Color(0xc6e77d)
 return {label,update(on,state,t,move,slide){
  active.visible=contents.visible=on
  tap.position.y=1.487
  fruit.visible=floorShadow.visible=true;fruit.scale.setScalar(1)
  fruit.position.set(-.72,.058,-1.22);fruit.rotation.y=0
  halves.forEach(o=>{o.position.x=0;o.rotation.y=0})
  if(!on){previous='';return null}
  const refocus=previous!==state
  previous=state
  const index=sequence.indexOf(state),after=key=>index>sequence.indexOf(key)
  const step=(key,a,b)=>state===key?smooth(t,a,b):Number(after(key))
  const teaIn=step('green',.12,1.8),moveCup=step('milk',0,.95),milkIn=step('milk',1.24,2.34)
  const shake=state==='milk'&&t>2.46&&t<3.1?Math.sin((t-2.46)*pi*6.25):0
  const lower=step('look',0,1.23),lift=step('retrieve',.08,1.96),down=lower-lift
  const wipe=step('polish',0,1.35),cut=step('crush',0,pressTime),split=step('split',0,.48)
  const toss=step('toss',0,1.55)
  prep.visible=moveCup>0
  prep.position.z=boardZ-.34*(1-smooth(moveCup,0,.72))
  cupShadow.visible=moveCup===1&&!shake&&!move
  boardShadows.forEach((o,i)=>{
   o.visible=lift===1&&toss<.38
   o.position.x=-.104+(i?1:-1)*.073*split
  })
  floorShadow.visible=lift===0
  fruit.visible=toss<.38
  fruit.scale.setScalar(1-smooth(toss,0,.38))
  // Lift clear of the projecting board before moving the apple over its edge.
  const approach=smooth(lift,.69,1)
  fruit.position.set(mix(-.72,boardX-.104,lift),
   .058+1.17*smooth(lift,0,.82)-.096*smooth(lift,.86,1),
   -1.22+.14*smooth(lift,0,.5)+(boardZ+1.08)*approach)
  fruit.rotation.y=.24*Math.sin(4*pi*wipe)+.68*(wipe-split)
  halves.forEach((o,i)=>{
   o.position.x=(i?1:-1)*(.004*cut+.073*split)
   o.rotation.y=(i?1:-1)*split*1.27
  })
  cloth.visible=state==='polish'
  cloth.position.set(-.104+.064*Math.sin(4*pi*wipe),.131+.14*(1-Math.sin(pi*wipe)**.35),.01)
  blade.visible=['clean','crush','split'].includes(state)&&split<1
  blade.position.set(-.104,.154-.119*cut+.32*split,0)
  arrows.forEach(o=>o.visible=split===0)
  cup.visible=true
  cup.position.set(boardX+.11*moveCup+.051*shake+travel*move,
   mix(1.076,boardY,moveCup)+.073*Math.sin(pi*moveCup)+.135*move+.16*Math.sin(pi*move),
   mix(-1.83,boardZ,moveCup)-.557*move+.45*Math.sin(pi*move)+slide)
  tap.position.y-=state==='green'&&t<1.82?.022:0
  const tilt=state==='milk'?smooth(t,.94,1.29)-smooth(t,2.31,2.58):0
  pitcher.visible=tilt>0
  pitcher.rotation.z=-tilt*1.22
  pitcher.position.set(cupX-.044*Math.cos(tilt*1.22)-.18*(1-tilt),1.384+.08*(1-tilt),boardZ)
  const height=.081*teaIn+.051*milkIn
  stream.visible=(state==='green'&&t>.07&&t<1.82)||(state==='milk'&&t>1.24&&t<2.34)
  stream.material=state==='green'?tea:milk
  const source=state==='green'?1.273:1.342
  stream.scale.y=source-cup.position.y-height;stream.position.copy(cup.position);stream.position.y+=height+stream.scale.y/2
  liquid.visible=foam.visible=height>.001
  drink.color.copy(baseColor).lerp(mixedColor,milkIn)
  surface.color.copy(drink.color).lerp(milk.color,.18+.47*milkIn)
  liquid.position.y=height/2;liquid.scale.y=height
  const radius=.025+.104*height
  foam.position.y=height;foam.scale.x=foam.scale.z=radius/.039
  // Damped free surface after the cup stops. Shear only the top ring.
  const age=state==='milk'?t-3.1:state==='mixed'?t+.6:state==='ready'?t:10
  const slope=age<0?-.19*shake:age>3?0:.33*Math.exp(-1.95*age)*Math.cos(15*age)
  foam.rotation.z=Math.atan(slope)
  for(const [i,x,z] of ring)pos.setXYZ(i,x*radius,.5+x*radius*slope/Math.max(.001,height),z*radius)
  pos.needsUpdate=true
  slices.forEach((o,i)=>{
   const k=step('toss',.12+i*.096,.92+i*.096),a=2.4*i,r=i===0?0:.021
   o.visible=k>0
   o.position.set(mix(-.214,r*Math.cos(a),smooth(k,0,.8)),mix(.058,.132-.008*(i%2),k)+.158*Math.sin(pi*k),r*Math.sin(a))
   o.rotation.set(.42*i,4*k+i,.28*Math.cos(i)+pi*2*k)
  })
  camera.set(boardX+.11*down+4.41*move,1.526-.68*down+.424*move,-.81+.21*down-.13*move+.26*Math.sin(pi*move))
  target.set(boardX+.22*down+3.71*move,mix(1.32,1.171,moveCup)-1.113*down+.49*move-.035*Math.sin(pi*move),mix(-1.85,boardZ,moveCup)+.205*down-.595*move+.38*Math.sin(pi*move))
  const arc=Math.sin(pi*lift)
  if(state==='retrieve'){
   camera.z+=.115*arc
   target.z=fruit.position.z
   target.y=fruit.position.y+.039*lift
  }
  return {camera,target,fov:40-5*moveCup-8*down+24*move+8*arc,track:refocus||['milk','look','retrieve','carry'].includes(state)}
 }}
}
