import {profile,glassware,liquid} from './glass11.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export function worktop(s,paint){
 const material=(color,metalness=.1,roughness=.48)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const steel=material(0xc6d7e4,.69,.28),ink=material(0x13243a),rim=material(0xe4bb79,.6,.3)
 function put(g,m,x,y,z){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);s.add(o);return o
 }
 const box=(x,y,z,w,h,d,m,r=.005)=>put(new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)
 const cyl=(x,y,z,r,h,m)=>put(new T.CylinderGeometry(r,r,h,48),m,x,y,z)
 const screen=map=>new T.MeshBasicMaterial({map,toneMapped:false})
 const face=(x,y,z,w,h,map)=>put(new T.PlaneGeometry(w,h),screen(map),x,y,z)
 const tube=(pts,r,m)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),24,r,10,false),m,0,0,0)
 const shade=paint((g,w,h)=>{
  const grad=g.createRadialGradient(128,128,6,128,128,128)
  grad.addColorStop(0,'#0a1429aa');grad.addColorStop(.64,'#12234060');grad.addColorStop(1,'#13284400')
  g.fillStyle=grad;g.fillRect(0,0,w,h)
 },256,256)
 const shadow=(x,z,w,d)=>put(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),x,1.048,z).rotation.x=-Math.PI/2
 // Cool and warm reflection bands on a continuous turned shell.
 const satin=paint((g,w,h)=>{
  const a=g.createLinearGradient(0,0,w,0)
  const colors=['#8095b1','#eff8ff','#98acc1','#516478','#d2deea','#ffefcf','#859db7','#b1c9e3','#8095b1']
  colors.forEach((c,i)=>a.addColorStop(i/8,c))
  g.fillStyle=a;g.fillRect(0,0,w,h)
  for(let i=0;i<h;i++){g.fillStyle=i%3?'#1833530b':'#ffffff20';g.fillRect(0,i,w,1)}
 },1024,768)
 const shell=new T.MeshStandardMaterial({map:satin,metalness:.34,roughness:.38})
 const grille=paint((g,w,h)=>{
  g.fillStyle='#8196a5';g.fillRect(0,0,w,h)
  for(let i=12;i<w-10;i+=16){
   g.fillStyle='#d0dbe2';g.fillRect(i,10,10,h-18)
   g.fillStyle='#19293a';g.fillRect(i,10,8,h-22)
  }
 },512,256)
 let springTap,greenTap
 const labels=['红茶','绿茶','四季春','热水']
 const accents=['#ad4753','#478679','#987239','#477698']
 for(let i=0;i<4;i++){
  const x=-1.6+i*.66
  cyl(x,1.558,-2.24,.2573,.655,shell)
  for(const y of [1.343,1.776])cyl(x,y,-2.24,.260,.006,rim)
  shadow(x,-2.19,.75,.84)
  const nameplate=paint(g=>{
   g.fillStyle='#f9f4e6';g.fillRect(0,0,600,204)
   g.fillStyle=accents[i];g.fillRect(0,0,113,204)
   g.textAlign='center';g.font='bold 50px Georgia';g.fillStyle='#fff6df';g.fillText('0'+(i+1),56,120)
   g.fillStyle='#162937';g.font='bold 79px Microsoft YaHei';g.fillText(labels[i],351,108)
   g.font='27px Georgia';g.fillText(['BLACK TEA','GREEN TEA','FOUR SEASONS','HOT WATER'][i],351,163)
   g.strokeStyle='#c19951';g.lineWidth=5;g.strokeRect(3,3,594,198)
  },600,204)
  put(new T.CylinderGeometry(.260,.260,.111,48,1,true,-.635,1.27),screen(nameplate),x,1.586,-2.24)
  const outlet=cyl(x,1.35,-1.965,.064,.058,steel)
  outlet.rotation.x=Math.PI/2
  cyl(x,1.298,-1.83,.038,.036,steel)
  cyl(x,1.277,-1.83,.024,.009,ink)
  const handle=box(x,1.487,-1.828,.086,.034,.045,ink,.012)
  const trim=box(x,1.488,-1.804,.066,.014,.004,material(accents[i]))
  if(i===1){greenTap=handle;handle.attach(trim)}
  if(i===2){springTap=handle;handle.attach(trim)}
  put(new T.PlaneGeometry(.35,.192),screen(grille),x,1.076,-1.84).rotation.x=-Math.PI/2
 }
 // A single roughness map carries streaks and cup rings across the work surface.
 const finish=paint((g,w,h)=>{
  g.fillStyle='#cecece';g.fillRect(0,0,w,h)
  for(let j=0;j<h;j++){
   g.fillStyle=j%3?'#19191916':'#ffffff42';g.fillRect(0,j,w,1)
  }
  for(const [x,y] of [[.54,.25],[.57,.34],[.34,.29]]){
   g.strokeStyle='#666';g.lineWidth=3;g.beginPath();g.ellipse(x*w,y*h,18,34,0,.6,5.9);g.stroke()
  }
 },2048,512)
 finish.colorSpace=T.NoColorSpace
 const slab=box(-.52,1.029,-2.22,8.96,.036,1.024,new T.MeshStandardMaterial({color:0xbacbdb,metalness:.56,roughnessMap:finish,roughness:.52}),.009)
 slab.receiveShadow=true
 // Broad warm illumination below the upper cabinets.
 for(const x of [-1.25,1.56,2.69]){
  const beam=new T.SpotLight(0xffe7c6,2.8,3,1.12,.9)
  beam.position.set(x,2.36,-1.44);beam.target.position.set(x,1.02,-2.13);s.add(beam,beam.target)
 }
 const filter=new T.Group();s.add(filter);filter.position.set(1.243,1.39,-2.088)
 let needle
 for(const x of [1.243,1.637]){
  const dial=paint(g=>{
   g.fillStyle='#eef1e9';g.fillRect(0,0,320,320);g.translate(160,160)
   for(let j=0;j<=32;j++){
    g.save();g.rotate((j/32-.5)*4.6);g.fillStyle=j>25?'#b03539':'#193048';g.fillRect(-2,-143,4,j%4?14:25);g.restore()
   }
   g.fillStyle='#233749';g.font='bold 25px Arial';g.textAlign='center';g.fillText('bar',0,71)
   if(x<1.4)return
   g.rotate(x>1.5?.48:-.52);g.fillStyle='#a43339';g.fillRect(-4,-119,8,145)
   g.beginPath();g.arc(0,0,13,0,7);g.fill()
  },320,320)
  const gauge=put(new T.CircleGeometry(.055,64),screen(dial),x,1.579,-1.889)
  if(x<1.4){
   needle=new T.Group();needle.position.copy(gauge.position);needle.position.z+=.001;s.add(needle)
   const red=new T.MeshBasicMaterial({color:0xa43339})
   const hand=new T.Mesh(new T.PlaneGeometry(.003,.05),red)
   hand.position.y=.016;needle.add(hand,new T.Mesh(new T.CircleGeometry(.0045,24),red))
  }
  const start=s.children.length
  cyl(x,1.39,-2.088,.083,.025,steel)
  for(const side of [-1,1])tube([[x,1.379,-2.088],[x+.018*side,1.36,-2.088],[x+.021*side,1.335,-2.088]],.007,steel)
  if(x<1.4)for(const o of s.children.slice(start))filter.attach(o)
 }
 shadow(1.44,-2.17,1.55,.88);shadow(2.66,-2.16,1.02,.89)
 const display=paint(g=>{
  g.fillStyle='#101f30';g.fillRect(0,0,864,240)
  g.fillStyle='#b7f5ee';g.font='bold 74px Consolas';g.fillText('032',42,105)
  g.fillStyle='#ffdb97';g.fillText('READY',535,105)
  g.fillStyle='#e6edf5';g.font='40px Microsoft YaHei';g.fillText('封  膜    /    自 动',44,188)
  for(let i=0;i<8;i++){g.fillStyle=i<6?'#7de0dd':'#243846';g.fillRect(533+i*35,161,26,21)}
 },864,240)
 box(2.66,1.681,-1.878,.48,.149,.106,ink,.018)
 const monitor=face(2.66,1.681,-1.823,.438,.121,display)
 const logo=paint(g=>{
  g.fillStyle='#122030';g.fillRect(0,0,512,192)
  g.fillStyle='#f2d298';g.font='bold 45px Georgia';g.textAlign='center';g.fillText('F R O S T',256,86)
  g.fillStyle='#c1e3fa';g.font='30px Georgia';g.fillText('E S P R E S S O',256,145)
 },512,192)
 face(1.44,1.58,-1.916,.225,.085,logo)
 const highlight=new T.MeshBasicMaterial({color:0xd2edff,transparent:true,opacity:.7,depthWrite:false})
 const ring=(x,y,z,r)=>put(new T.TorusGeometry(r,.0028,8,48),highlight,x,y,z).rotation.x=Math.PI/2
 for(const x of [-.08,.16]){
  ring(x,1.275,-1.98,.084)
  ring(x,1.053,-1.98,.074)
  tube([[x+.078,1.23,-1.98],[x+.119,1.221,-1.98],[x+.112,1.14,-1.98],[x+.077,1.12,-1.98]],.007,highlight)
  tube([[x-.056,1.066,-1.93],[x-.064,1.264,-1.925]],.002,highlight)
 }
 for(const [i,x] of [3.345,3.64].entries()){
  const bottle=new T.Group();s.add(bottle);bottle.position.set(x,1.156,-2.19)
  const r=i?.082:.104,h=i?.265:.216
  const curve=profile([[r*.77,0],[r*.96,.009],[r,.028],[r,h-.041],[r*.92,h-.008],[r*.54,h+.027],[.033,h+.049],[.032,h+.115]])
  glassware(bottle,curve,i?0x94cbca:0xffda9d)
  const contents=curve.map(p=>new T.Vector2(p.x-.004,p.y))
  liquid(bottle,contents,...(i?[0x09383d,0x3b8f87,0x8dc9b3]:[0x561829,0xaf4826,0xf59c48]))(h*.69)
  for(const y of [.016,h+.068,h+.103])ring(x,1.156+y,-2.19,y<.02?r:.033)
  cyl(x,1.156+h+.124,-2.19,.04,.038,ink)
  cyl(x,1.156+h+.112,-2.19,.041,.006,rim)
  const label=paint(g=>{
   g.fillStyle='#f3ead4';g.fillRect(0,0,480,208)
   g.strokeStyle='#ad8544';g.lineWidth=5;g.strokeRect(8,8,464,192)
   g.fillStyle='#16363a';g.textAlign='center';g.font='bold 62px Microsoft YaHei'
   g.fillText(i?'薄荷':'浓缩果浆',240,99);g.font='35px Georgia';g.fillText(i?'02   /   MINT':'01   /   FRUIT',240,159)
  },480,208)
  put(new T.CylinderGeometry(r+.002,r+.002,.071,48,1,true,-.92,1.84),screen(label),x,1.156+h*.39,-2.19)
 }
 return {filter,needle,monitor,springTap,greenTap}
}
