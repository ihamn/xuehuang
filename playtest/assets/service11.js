import {frontShift} from './aisle11.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export function dress(s,paint,art,names){
 const mat=(color,metalness=0,roughness=.72)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const ink=mat(0x17364d),paper=mat(0xfff7df),gold=mat(0xf3c483,.55,.34),red=mat(0x91253c),silver=mat(0xbacddd,.6,.27)
 function mesh(geo,m,x,y,z){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;s.add(o);return o}
 const box=(x,y,z,w,h,d,m,r=.005)=>mesh(new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)
 const lat=(x,y,z,r,b,h,m)=>mesh(new T.CylinderGeometry(r,b,h,48),m,x,y,z)
 const print=(fn,w,h)=>new T.MeshBasicMaterial({map:paint(fn,w,h),transparent:true,toneMapped:false,depthWrite:false})
 const decal=(x,y,z,w,h,m)=>mesh(new T.PlaneGeometry(w,h),m,x,y,z)
 const front=new T.Group();front.position.z=frontShift;s.add(front)
 const frontStart=s.children.length
 const pad=box(1.55,1.052,.65,1.15,.014,.53,ink)
 box(1.55,1.061,.897,1.10,.002,.004,gold)
 const glass=new T.MeshPhysicalMaterial({color:0xf3ffff,transparent:true,opacity:.15,depthWrite:false,roughness:.27,clearcoat:.65})
 const contact=print(g=>{
  const a=g.createRadialGradient(64,64,20,64,64,64)
  a.addColorStop(0,'#040c1ec9');a.addColorStop(1,'#040c1e00')
  g.fillStyle=a;g.fillRect(0,0,128,128)
 },128,128)
 const sets=[[],[]],products=[]
 const options=['少冰  三分糖','正常冰  半糖','多冰  无糖','少冰  无糖','去冰  半糖','少冰  微糖']
 for(const [slot,idx] of [0,5,3,1,2,4].entries()){
  const batch=Math.floor(slot/3),i=slot%3,num=26+slot
  const x=[1.23,1.52,1.8][i],z=[.66,.70,.60][i]
  const first=s.children.length
  const seal=print(g=>{
   g.translate(256,256)
   g.fillStyle='#fff6e9';g.fillRect(-256,-256,512,512)
   g.strokeStyle=g.fillStyle='#902841';g.textAlign='center'
   for(const radius of [237,226,114]){
    g.lineWidth=radius===237?7:2;g.beginPath();g.arc(0,0,radius,0,7);g.stroke()
   }
   for(let k=0;k<12;k++){
    g.rotate(Math.PI/6)
    g.beginPath();g.moveTo(0,126);g.lineTo(5,142);g.lineTo(0,158);g.lineTo(-5,142);g.fill()
   }
   g.font='142px serif';g.fillText('❄',0,48)
   g.font='bold 34px Microsoft YaHei';g.fillText('雪 皇 茶 饮',0,-166)
   g.font='bold 24px Georgia';g.fillText('WINTER   •   TEA',0,191)
  },512,512)
  const wrap=paint((g,w,h)=>{
   const center=210+idx*351
   for(let j=0;j<h;j++){
    const t=j/h,half=129-52*t
    g.drawImage(art,center-half,143+t*483,2*half,1.8,0,j,w,1)
   }
   for(let j=0;j<95;j++){
    const u=(j*173)%w,v=(j*j*17+31*j)%h,r=.8+j%4*.52
    g.fillStyle='#55473824';g.beginPath();g.arc(u,v,r,0,7);g.fill()
    g.fillStyle='#ffffffaf';g.beginPath();g.arc(u-.4,v-.55,r*.51,0,7);g.fill()
   }
  },384,640)
  const body=new T.CylinderGeometry(.091,.059,.27,80,1,true)
  const uv=body.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setX(j,.5+.5*Math.sin(uv.getX(j)*2*Math.PI))
  mesh(body,new T.MeshStandardMaterial({map:wrap,emissiveMap:wrap,emissive:0xffffff,emissiveIntensity:.34,roughness:.52}),x,1.195,z)
  lat(x,1.195,z,.092,.06,.27,glass)
  lat(x,1.332,z,.098,.098,.005,paper)
  mesh(new T.CircleGeometry(.097,64),seal,x,1.335,z).rotation.x=-Math.PI/2
  const shade=decal(x,1.0603,z,.216,.216,contact)
  shade.castShadow=false;shade.rotation.x=-Math.PI/2
  const ticket=print(g=>{
   g.fillStyle='#fffaf2';g.fillRect(0,0,384,258)
   g.fillStyle='#132f46';g.font='bold 58px Arial';g.fillText('# 0'+num,17,63)
   g.font='bold 29px Microsoft YaHei';g.fillText('外带  1/1',221,55)
   g.fillRect(16,78,350,3)
   g.font='bold 39px Microsoft YaHei';g.fillText(names[idx],16,130)
   g.font='32px Microsoft YaHei';g.fillText(options[idx],16,176)
   for(let j=0;j<57;j++)g.fillRect(18+j*6,195,1+(j+idx)%5,43)
  },384,258)
  ticket.side=T.DoubleSide
  mesh(new T.CylinderGeometry(.090,.081,.073,40,1,true,Math.PI-.68+.13*(i-1),1.36),ticket,x,1.266,z)
  // Match the brewing cup silhouette, anchored at the counter surface.
  const parts=s.children.slice(first)
  for(const part of parts){
   part.position.y=1.06+(part.position.y-1.06)*(.16/.27)
   part.scale.multiply(new T.Vector3(.043/.092,.16/.27,.043/.092))
  }
  products[idx]={parts,x,z,ticket}
  sets[batch].push(...parts)
 }
 let pickupSign
 function show(n){
  if(pickupSign?.original){
   pickupSign.image.getContext('2d').putImageData(pickupSign.original,0,0);pickupSign.needsUpdate=true
  }
  sets.forEach((set,j)=>set.forEach(o=>o.visible=n===j))}
 show(0)
 // Folded paper carrier with twin cord handles and foil print.
 const bag=mat(0xf2ead8)
 bag.side=T.DoubleSide
 const panels=[[-.16,-.106],[.16,-.106],[.13,0],[.16,.106],[-.16,.106],[-.13,0]]
 const rim=[[-.154,-.052],[.154,-.052],[.092,0],[.154,.052],[-.154,.052],[-.092,0]]
 const fold=[]
 for(let i=0;i<6;i++){
  const j=(i+1)%6
  const point=(k,h)=>[2.74+(h?rim:panels)[k][0],h?1.429:1.045,.41+(h?rim:panels)[k][1]]
  fold.push(...point(i,0),...point(j,0),...point(j,1),...point(i,0),...point(j,1),...point(i,1))
 }
 const shell=new T.BufferGeometry()
 shell.setAttribute('position',new T.Float32BufferAttribute(fold,3))
 shell.computeVertexNormals()
 mesh(shell,bag,0,0,0)
 box(2.74,1.048,.41,.302,.005,.197,ink)
 for(const dz of [-.052,.052]){
  const line=new T.CatmullRomCurve3([[-.084,0],[-.068,.086],[.003,.119],[.067,.093],[.084,0]].map(([u,v])=>new T.Vector3(2.74+u,1.427+v,.41+dz+v*dz)))
  mesh(new T.TubeGeometry(line,36,.004,8,false),ink,0,0,0)
 }
 const logo=print(g=>{
  g.textAlign='center';g.fillStyle='#17364d';g.font='195px serif';g.fillText('❄',256,254)
  g.font='bold 51px Microsoft YaHei';g.fillText('雪 皇 茶 饮',256,342)
  g.font='25px Georgia';g.fillText('W I N T E R    T E A',256,397)
  g.fillStyle='#9d3545';g.fillRect(0,478,512,34)
 },512,512)
 decal(2.74,1.212,.494,.307,.317,logo).rotation.x=-.14
 decal(2.74,1.212,.326,.307,.317,logo).rotation.set(.14,Math.PI,0)
 box(2.33,1.133,.52,.32,.17,.19,paper,.016)
 box(2.33,1.216,.52,.313,.012,.18,gold)
 for(let i=0;i<30;i++){
  let h=.18+.034*Math.sin(i*31)
  box(2.33+(i%10-4.5)*.029,1.213+h/2,.466+Math.floor(i/10)*.05,.023,h,.014,i%3?red:paper).rotation.z=Math.cos(i)*.105
 }
 // Counter display and low pickup sign
 box(-2.65,1.067,.62,.44,.044,.27,ink)
 box(-2.65,1.16,.62,.15,.19,.054,gold)
 const sign=(title,sub)=>print(g=>{
 g.fillStyle='#143347';g.fillRect(0,0,768,320);g.strokeStyle='#e9c993';g.lineWidth=4;g.strokeRect(12,12,744,296)
 g.textAlign='center';g.fillStyle='#fff4dc';g.font='bold 100px Microsoft YaHei';g.fillText(title,384,157)
 g.font='38px Georgia';g.fillStyle='#efcd9a';g.fillText(sub,384,241)
 },768,320)
 for(const [x,y,z,w,n,k] of [[-2.65,1.319,.63,.62,'点 单','O R D E R'],[.71,1.162,.71,.48,'取 餐','P I C K   U P']]){
  box(x,y,z,w,w*.43,.045,ink,.014)
  const board=decal(x,y,z+.024,w-.012,w*.41,sign(n,k))
  if(x>0)pickupSign=board.material.map
 }
 front.add(...s.children.slice(frontStart))
 // Recessed framed artwork on the former shelf wall
 box(-5.83,1.79,1.49,.09,2.25,1.81,gold)
 const poster=print(g=>{
  g.fillStyle='#092d35';g.fillRect(0,0,800,1000);g.drawImage(art,1788,0,350,724,225,140,350,724)
  g.textAlign='center';g.fillStyle='#ffe4aa';g.font='38px Georgia';g.fillText('✦    W I N T E R    T E A    ✦',400,100)
  g.font='50px Microsoft YaHei';g.fillText('蟠 桃 四 季 春',400,924)
 },800,1000)
 decal(-5.78,1.79,1.49,1.74,2.17,poster).rotation.y=Math.PI/2
 const glow=print((g,w,h)=>{
  const a=g.createLinearGradient(0,0,0,h)
  a.addColorStop(0,'#ffda8e77');a.addColorStop(.26,'#ffcc7622');a.addColorStop(1,'#ffbc6400')
  g.fillStyle=a;g.fillRect(0,0,w,h)
 },16,256)
 const strip=decal(0,.72,1.045,7.06,.41,glow)
 strip.castShadow=false;front.add(strip)
 front.add(box(0,.934,1.047,7.1,.018,.015,new T.MeshBasicMaterial({color:0xffe2a1})))
 for(const x of [-.08,.16]){
  lat(x,1.16,-1.98,.085,.074,.23,glass)
  lat(x,1.105,-1.98,.076,.072,.117,mat(0xe09a47))
  for(let j=0;j<6;j++)box(x,1.09+j*.028,-1.896,j%2?.026:.046,.003,.003,paper)
 }
 for(let j=0;j<3;j++)box(.724,1.059+j*.021,-2.211,.226,.023,.168,ink,.011).rotation.y=.08*j
 show.pickup=(items,num)=>{
  show(-1)
  const signCtx=pickupSign.image.getContext('2d')
  pickupSign.original??=signCtx.getImageData(0,0,768,320)
  signCtx.fillStyle='#143347';signCtx.fillRect(22,26,724,260)
  signCtx.fillStyle='#ffe3a4';signCtx.textAlign='center';signCtx.font='bold 116px Arial';signCtx.fillText('# '+num,384,157)
  signCtx.fillStyle='#fff4dc';signCtx.font='52px Microsoft YaHei';signCtx.fillText('取 餐',384,245)
  pickupSign.needsUpdate=true
  items.forEach((id,j)=>{
   const {parts,ticket}=products[id]
   for(const o of parts){
    if(o.material===ticket)o.rotation.y=Math.PI
    o.visible=true;o.position.x=1.52+.18*(j-(items.length-1)/2);o.position.z=.66
   }
   const g=ticket.map.image.getContext('2d')
   g.fillStyle='#fffaf2';g.fillRect(0,0,384,75);g.fillRect(0,139,384,49)
   g.fillStyle='#132f46';g.font='bold 61px Arial';g.fillText('# '+num,16,64)
   g.font='bold 38px Arial';g.fillText((j+1)+'/'+items.length,278,58)
   g.font='34px Microsoft YaHei';g.fillText('外带 · 已封口',16,176);ticket.map.needsUpdate=true
  })
 }
 // Keep completed cups of a parked multi-cup order visible while the pad is reused.
 const held=new Map()
 show.hold=o=>{
  const group=new T.Group()
  for(const id of o.items.slice(0,o.count)){
   const {parts,ticket}=products[id]
   for(const part of parts){
    const copy=part.clone()
    if(part.material===ticket){
     const canvas=ticket.map.image
     copy.material=print(g=>g.drawImage(canvas,0,0),canvas.width,canvas.height)
     copy.userData.heldLabel=true
    }
    copy.position.x-=.36
    group.add(copy)
   }
  }
  front.add(group);held.set(o,group)
 }
 show.clearHeld=()=>{
  for(const [o,group] of held){
   if(o.stage==='stored')continue
   front.remove(group)
   for(const part of group.children)if(part.userData.heldLabel){
    part.material.map.dispose();part.material.dispose()
   }
   held.delete(o)
  }
 }
 return show
}
