import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const smooth=T.MathUtils.smoothstep, mix=T.MathUtils.lerp
const stage=(state,t,key)=>state===key?t:0
export const peachSteps={
 opening:[1.25,'stored'], picking:[2.2,'picked'], slicing:[2.65,'sliced'],
 steeping:[5.35,'full']
}
export const peachNext={idle:'opening',stored:'picking',picked:'slicing',sliced:'steeping',full:'carry',ready:'seal'}
export function peachText(state,t){
 return ({
  idle:['蟠桃四季春 · 备料','打开「天庭贡品」冷库'],
  opening:['拉开冷藏抽屉'],
  stored:['保鲜记录 · 已过四个春天','取出存放四年的新鲜蟠桃'],
  picking:['正在取桃 · 冷库自动回位'],
  picked:['桃龄四年 · 鲜度如初','切片入杯'],
  slicing:[t<1.5?'切片时有金光溢出，正常现象':'蟠桃果肉入杯'],
  sliced:['蟠桃已切好','加入四季春茶汤'],
  steeping:[t<2.75?'移杯至 03 号茶桶':'四季春 · 接茶中'],
  full:['茶汤已接好','移杯到封口机'],
  carry:['转移蟠桃四季春'],
  ready:['032 · 蟠桃四季春','封杯出餐'],
  done:['032 · 蟠桃四季春已出餐','重新练习']
 })[state]
}

// The glass, pull and gasket were baked into the original static shop.
// Bind them before merging. Replace the flat peaches with the actual fruit.
export function bindDrawer(o,g,v,moving){
 if(o.material.name==='Peach'||(o.material.name==='Fruit.003'&&Math.abs(v.z+1.678)<.01&&v.y<.6)||o.name==='frost')return true
 if(!/^Panel\.?1(6[7-9]|7[0-5])$/.test(o.name)||Math.abs(v.x+4.24)>.7)return false
 const m=o.material.clone()
 if(m.name==='Tinted cover'){m.transparent=true;m.opacity=.22;m.depthWrite=false}
 ;(moving.drawer??=[]).push(new T.Mesh(g,m))
 return true
}

export function peachKit(scene,cup,paint,haze,moving,tap){
 const group=(p,x=0,y=0,z=0)=>{const o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
 const put=(p,g,m,x,y,z)=>{const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);return o}
 const mat=(color,metalness=0,roughness=.48)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const ink=mat(0x18344b),steel=mat(0xb2c5d3,.58,.28),rim=mat(0xeac483,.4),boardMat=mat(0xfff1da)
 const box=(p,x,y,z,w,h,d,m,r=.004)=>put(p,new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)
 const print=map=>new T.MeshBasicMaterial({map,toneMapped:false})
 const plate=(p,x,y,z,w,h,map)=>put(p,new T.PlaneGeometry(w,h),print(map),x,y,z)
 if(!moving.drawer?.length)throw Error("Missing cold drawer")
 const drawer=group(scene)
 drawer.add(...moving.drawer)
 box(drawer,-4.24,.345,-1.87,1.26,.035,.49,steel,.012)
 for(const x of [-4.86,-3.62])box(drawer,x,.435,-1.87,.018,.19,.49,steel)
 box(drawer,-4.24,.423,-2.105,1.24,.17,.02,ink)
 plate(drawer,-4.62,.682,-1.586,.34,.093,paint(g=>{
  g.fillStyle='#173448';g.fillRect(0,0,768,208);g.strokeStyle='#edcf91';g.lineWidth=5;g.strokeRect(9,9,750,190)
  g.fillStyle='#ffe5af';g.textAlign='center';g.font='bold 84px Microsoft YaHei';g.fillText('天 庭 贡 品',384,107)
  g.font='29px Georgia';g.fillText('C O L D    S T O R E    /    0 4',384,164)
 },768,208))
 const label=print(paint(g=>{
  g.fillStyle='#fff9ed';g.fillRect(0,0,384,168);g.fillStyle='#192943';g.font='bold 56px Arial';g.fillText('# 032',16,62)
  g.font='bold 40px Microsoft YaHei';g.fillText('蟠桃四季春',16,126)
 },384,168))
 const badge=plate(drawer,-3.903,.674,-1.584,.426,.124,paint(g=>{
  g.fillStyle='#fff7dd';g.fillRect(0,0,800,236);g.textAlign='center'
  g.fillStyle='#243c47';g.font='bold 49px Microsoft YaHei';g.fillText('蟠桃保鲜记录',400,62)
  for(let i=0;i<4;i++){
   const x=118+i*188;g.strokeStyle=g.fillStyle='#b73f43';g.lineWidth=5
   g.beginPath();g.arc(x,145,63,0,7);g.stroke()
   g.font='bold 45px Microsoft YaHei';g.fillText(['一春','二春','三春','四春'][i],x,160)
  }
 },800,236))
 const fruitSkin=new T.MeshStandardMaterial({vertexColors:true,roughness:.77,emissive:0x431409})
 const flesh=mat(0xffdb9c),leaf=mat(0x68994e)
 const fruitGeo=new T.SphereGeometry(1,56,36),verts=fruitGeo.attributes.position,colors=[]
 for(let i=0;i<verts.count;i++){
  const x=verts.getX(i),y=verts.getY(i),z=verts.getZ(i)
  const groove=Math.exp(-x*x*32)*Math.max(0,z+.5*y)
  verts.setXYZ(i,x*(1+.13*y),y-.3*Math.exp(-10*(x*x+z*z))*Math.max(0,y),z-.155*groove)
  const k=smooth(y+.22*x-.47*groove,-.67,.94)
  colors.push(...new T.Color(0xffd695).lerp(new T.Color(0xe83c56),k).toArray())
 }
 fruitGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));fruitGeo.computeVertexNormals()
 const fruits=[]
 for(let i=0;i<5;i++){
  const x=-4.24+(i-2)*.232
  const o=group(drawer,x,.441,-1.796)
  const peach=put(o,fruitGeo,fruitSkin,0,0,0);peach.scale.set(.085,.079,.081)
  const stem=put(o,new T.CylinderGeometry(.004,.005,.032),ink,.002,.075,0);stem.rotation.z=-.26
  const petal=put(o,new T.SphereGeometry(1,24,12),leaf,.039,.085,0)
  petal.scale.set(.047,.008,.021);petal.rotation.set(.56,0,.29)
  o.rotation.y=(i-2)*.32;o.scale.setScalar(i===2?1:.92+.053*Math.sin(i*5));fruits.push(o)
  put(drawer,new T.TorusGeometry(.052,.006,8,40),i===2?rim:ink,x,.374,-1.796).rotation.x=Math.PI/2
 }
 const active=group(scene),prep=group(active,-4.24,1.066,-1.451)
 box(prep,0,-.025,0,.594,.045,.34,ink,.014)
 box(prep,0,0,0,.59,.016,.337,boardMat,.008)
 box(prep,0,-.021,-.22,.57,.032,.2,steel)
 const contact=paint(g=>{
  const a=g.createRadialGradient(128,128,8,128,128,128)
  a.addColorStop(0,'#38251d96');a.addColorStop(1,'#43232d00')
  g.fillStyle=a;g.fillRect(0,0,256,256)
 },256,256)
 function shadow(x,w){
  const o=plate(prep,x,.0085,.005,w,w*.8,contact)
  o.material.transparent=true;o.material.depthWrite=false;o.rotation.x=-Math.PI/2
  return o
 }
 const peachShade=shadow(-.089,.21),cupShade=shadow(.113,.097)
 const hero=group(active)
 for(const child of fruits[2].children)hero.add(child.clone())
 const knife=group(prep)
 box(knife,0,0,0,.006,.066,.203,steel)
 box(knife,0,.019,.16,.025,.026,.124,ink,.008)
 box(knife,0,.019,.109,.028,.028,.014,rim)
 const pieces=group(cup)
 const parts=Array.from({length:10},(_,i)=>{
  const wedge=group(pieces)
  const r=.011+i%3*.001
  box(wedge,0,0,0,r*1.36,r,r*1.5,flesh,.003)
  box(wedge,0,0,r*.72,r*1.32,r,.0026,mat(i%2?0xfe806a:0xf36461),.001)
  return wedge
 })
 const amber=new T.MeshPhysicalMaterial({color:0xff8842,transparent:true,opacity:.63,depthWrite:false,roughness:.24,emissive:0x672813})
 const liquid=put(pieces,new T.CylinderGeometry(.0396,.025,1,56),amber,0,0,0)
 const surface=put(pieces,new T.CircleGeometry(.0395,48),mat(0xffb373),0,0,0)
 surface.rotation.x=-Math.PI/2
 const bubbles=Array.from({length:18},(_,i)=>{
  const bead=put(pieces,new T.SphereGeometry(.0009+.00038*(i%3),8,6),new T.MeshBasicMaterial({color:0xffecd0}),0,0,0)
  return bead
 })
 const stream=put(active,new T.CylinderGeometry(.005,.004,1,20),mat(0xefab55),-.28,0,-1.83)
 const lamp=new T.PointLight(0xffbc43,0,.53);prep.add(lamp);lamp.position.set(-.088,.222,.134)
 const mist=Array.from({length:30},()=>{const o=new T.Sprite(new T.SpriteMaterial({map:haze,transparent:true,color:0xd8f2ff,depthWrite:false}));active.add(o);return o})
 const sparks=Array.from({length:25},()=>put(prep,new T.OctahedronGeometry(.004),new T.MeshBasicMaterial({color:0xffdf7b}),0,0,0))
 const glow=new T.Sprite(new T.SpriteMaterial({map:haze,color:0xffbc33,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
 prep.add(glow);glow.position.set(-.09,.125,.107)
 const camera=new T.Vector3(),target=new T.Vector3()
 return {label,update(on,state,t,transfer,slide,now){
  active.visible=pieces.visible=on
  tap.position.y=1.487
  if(!on){
   drawer.position.z=0;fruits[2].visible=true;badge.visible=false;lamp.intensity=0
   return null
  }
  const shelf=['idle','opening','stored'].includes(state)
  const picking=stage(state,t,'picking'),cut=stage(state,t,'slicing')
  const open=state==='opening'?smooth(t,0,1.12):state==='stored'?1:state==='picking'?1-smooth(t,.96,1.9):0
  drawer.position.z=.46*open;badge.visible=open>.68
  fruits[2].visible=shelf
  mist.forEach((o,i)=>{
   const u=(now*.00053+i*.617)%1
   o.visible=open>0;o.position.set(-4.24+.55*Math.sin(i*5+u*.5),.495-.28*u,-1.57+open*.46+u*.14)
   o.scale.set(.15+.15*u,.09+.12*u,1);o.material.opacity=.25*Math.sin(u*Math.PI)*open
  })
  const lift=shelf?0:state==='picking'?smooth(t,.27,2.13):1
  prep.visible=lift>.24
  prep.position.z=-1.451-.33*(1-smooth(lift,.24,.88))
  hero.visible=state==='picking'||state==='picked'||state==='slicing'&&cut<1.24
  const rise=smooth(picking,.06,1.67)
  hero.position.set(-4.24-.089*lift,shelf?0:state==='picking'?mix(.441,1.153,rise)+.096*Math.sin(lift*Math.PI):1.153,
   -1.336-.115*lift+.14*Math.sin(lift*Math.PI))
  hero.scale.setScalar(1-smooth(cut,.91,1.24))
  peachShade.visible=hero.visible&&lift>.93;peachShade.scale.setScalar(hero.scale.x)
  cupShade.visible=lift>.88&&(state!=='steeping'||t<.12)&&!['full','carry','ready','seal','done'].includes(state)
  knife.visible=cut>0&&cut<1.42
  knife.position.set(-.13+.084*smooth(cut,.02,1.15),.245-.2*Math.abs(Math.sin(cut*Math.PI*2.15)),0)
  knife.rotation.set(.08,-.73,-.11)
  const flash=smooth(cut,.12,.57)*(1-smooth(cut,1.13,1.98))
  lamp.intensity=.018*flash;glow.scale.setScalar(.38*flash);glow.material.opacity=.61*flash
  sparks.forEach((o,i)=>{
   const k=(cut*1.5+.53*i)%1
   o.visible=flash>0;o.position.set(-.089+.114*k*Math.cos(i*9),.11+k*.19,.09*k*Math.sin(i*9))
   o.scale.set(flash,flash*(1+1.5*k),flash);o.rotation.z=i
  })
  const settled=['sliced','steeping','full','carry','ready','seal','done'].includes(state)
  const move=state==='steeping'?smooth(t,0,2.74):settled&&state!=='sliced'?1:0
  const pour=state==='steeping'?smooth(t,2.85,5.18):move===1?1:0
  cup.visible=!shelf&&lift>.24
  const arc=Math.sin(move*Math.PI),arch=Math.sin(transfer*Math.PI)
  cup.position.set(-4.127+3.847*move+2.94*transfer,
   1.074+.002*move+.133*transfer+.145*arc+.158*arch,
   prep.position.z-.379*move-.152*transfer+.56*arc+.5*arch+slide)
  parts.forEach((o,i)=>{
   const k=settled?1:smooth(cut,.93+.065*i,1.93+.065*i)
   o.visible=k>0
   const a=i*2.4,r=.015*(i%4===0?.2:1)
   o.position.set(mix(-.202,r*Math.cos(a),smooth(k,0,.7)),mix(.074,.011+Math.floor(i/4)*.014,k)+.198*Math.sin(Math.PI*k)+.006*pour,r*Math.sin(a))
   o.rotation.set(.25*i,k*5+i,k*4+i)
  })
  const level=.136*pour
  liquid.visible=surface.visible=level>.001
  liquid.position.y=level/2;liquid.scale.set(.64+.36*pour,level,.64+.36*pour)
  surface.position.y=level;surface.scale.setScalar(.64+.36*pour)
  bubbles.forEach((o,i)=>{
   const r=.036*(.64+.36*pour),a=i*2.32
   o.visible=pour>.08
   o.position.set(r*Math.cos(a),level+.00035,r*Math.sin(a))
  })
  stream.visible=state==='steeping'&&t>2.8&&t<5.2
  stream.scale.y=.225-level;stream.position.y=1.301-stream.scale.y/2
  if(stream.visible)tap.position.y-=.021
  // Track the work continuously from cold drawer to board, tap and die.
  camera.set(-4.24,mix(1.375,1.472,lift),mix(-.145,-.822,lift))
  target.set(-4.24,mix(.493,1.182,lift),mix(-1.64+.36*open,-1.451,lift))
  if(state==='picking'){
   target.y=hero.position.y+mix(.052,.029,lift)
   target.z=hero.position.z+.056*(1-lift)
  }
  camera.x+=3.96*move+3.75*transfer;camera.y+=.035*move+.443*transfer
  camera.z+=.1*move-.218*transfer+.33*(arc+arch)
  target.x+=3.96*move+3.03*transfer;target.y+=.11*move+.36*transfer+.063*(arc+arch)
  target.z+=-.379*move-.22*transfer+.46*arc+.38*arch
  return {camera,target,track:['opening','picking','steeping','carry'].includes(state),fov:46-7*lift+3*move+17*transfer}
 }}
}
