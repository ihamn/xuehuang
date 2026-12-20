import {frontShift} from './aisle11.js'
import * as T from 'three'
import {RoastingFire} from './roasting-fire.js'

const smooth=T.MathUtils.smoothstep
const axis=new T.Vector3(0,1,0)
export const socket=new T.Vector3(-3.96,1.595,-1.75)
const dock=new T.Vector3(-3.96,1.164,-1.75)
const lipHeight=.18
const flameRoot=lipHeight-.019
const finish=new T.Vector3(.98,1.094,.59+frontShift)
const holdTime=1.35

// Start below the rolled edge so the flame rises out of the hollow wafer.
const torchShader=`
varying vec2 vUv;
uniform float time,strength;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
void main(){
 float y=vUv.y;
 float x=vUv.x-.5;
 float n=noise(vec2(x*6.,y*5.-time*5.));
 float swirl=(sin(10.*y-time*6.)*.073+(n-.5)*.27)*y;
 float heat=noise(vec2(x*16.+swirl,y*7.-time*9.));
 float width=(.15+.22*sin(3.14*sqrt(y)))*(1.-y)+.012;
 float d=abs(x+swirl)/width+y*.51-(heat-.5)*.44;
 float a=smoothstep(.005,.19,y)*(1.-smoothstep(.59,1.15,d))*(1.-smoothstep(.62,1.,y));
 vec3 c=mix(vec3(1.,.12,.015),vec3(1.,.64,.075),1.-smoothstep(.28,.91,d));
 c=mix(c,vec3(1.,.96,.61),1.-smoothstep(.07,.57,d+.3*y));
 gl_FragColor=vec4(c,a*strength*.86);
}`

export function bindQilin(o,g,v,moving){
 if(o.name==='fire')return true
 if(Math.abs(v.x+3.96)>.01)return false
 if(/^(Drum\.?105|Bead\.?983)$/.test(o.name)){
  ;(moving.trigger??=[]).push(new T.Mesh(g,o.material))
  return true
 }
 return false
}

export function relay(){
 let state='idle',start=0
 function set(next,now){state=next;start=now}
 return {
  get state(){return state},
  reset(){set('idle',0)},
  down(now){
   if(state==='idle')set('present',now)
   else if(state==='aim')set('pull',now)
   else if(state==='served')set('idle',now)
  },
  up(now){
   if(state==='pull')set(now-start>=holdTime*1000?'relay':'aim',now)
  },
  frame(now){
   const elapsed=(now-start)/1000
   if(state==='present'&&elapsed>=.94)set('aim',now)
   if(state==='pull'&&elapsed>=holdTime)set('relay',now)
   if(state==='relay'&&elapsed>=6.3)set('served',now)
   const t=Math.max(0,(now-start)/1000)
   const pull=state==='pull'?Math.min(1,t/holdTime):0
   const run=state==='served'?6.3:state==='relay'?t:0
   const hot=state==='relay'||state==='served'
   return {state,t,pull,run,hot,
    jet:hot?1-smooth(run,0,.19):smooth(pull,.07,.23),
    burn:hot?1:smooth(pull,.36,.96),
    lever:hot?1-smooth(run,0,.32):smooth(pull,0,.23)}
  }
 }
}

export function qilinKit(scene,moving,paint){
 const group=(p,x=0,y=0,z=0)=>{const o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
 const mesh=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
 const mat=(color,metalness=0,roughness=.48)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const cyl=(p,top,base,h,m,x,y,z)=>mesh(p,new T.CylinderGeometry(top,base,h,56),m,x,y,z)
 const ring=(p,r,w,m,y)=>mesh(p,new T.TorusGeometry(r,w,10,56),m,0,y,0).rotation.x=Math.PI/2
 const gold=mat(0xf5ba64,.54,.31),steel=mat(0xb3c8d8,.52,.28),blue=mat(0x162843)
 const badge=map=>new T.MeshBasicMaterial({map,toneMapped:false})
 const lever=group(scene,-3.96,1.9,-1.51)
 for(const part of moving.trigger)lever.attach(part)
 const sign=paint(g=>{
  g.fillStyle='#1a273a';g.fillRect(0,0,704,168);g.strokeStyle='#ffce8c';g.lineWidth=5;g.strokeRect(6,6,692,156)
  g.textAlign='center';g.fillStyle='#ffe7ac';g.font='bold 86px Microsoft YaHei';g.fillText('火 麒 麟 机',352,113)
 },704,168)
 mesh(scene,new T.PlaneGeometry(.254,.066),badge(sign),-4.151,2.045,-1.586)
 const callboard=paint(g=>{
  g.fillStyle='#11263a';g.fillRect(0,0,800,320)
  g.strokeStyle='#dfa956';g.lineWidth=5;g.strokeRect(14,14,772,292)
  g.fillStyle='#ffde99';g.font='bold 126px Georgia';g.fillText('032',58,195)
  g.fillStyle='#fff7df';g.font='bold 66px Microsoft YaHei';g.fillText('请接棒',413,155)
  g.fillStyle='#dda85f';g.font='30px Georgia';g.fillText('F I N A L    L E G',416,220)
 },800,320)
 const caller=mesh(scene,new T.PlaneGeometry(.449,.177),badge(callboard),.71,1.162,.685+frontShift)
 caller.rotation.y=Math.PI
 const nozzle=group(scene,...socket.toArray())
 cyl(nozzle,.049,.046,.033,blue,0,.01,0)
 ring(nozzle,.043,.003,gold,-.006)
 const pilot=new T.MeshBasicMaterial({color:0x9fe7ff})
 cyl(nozzle,.027,.027,.004,pilot,0,-.007,0)
 const product=group(scene)
 product.name='Qilin_Torch_032'
 const crust=paint(g=>{
  g.fillStyle='#c77533';g.fillRect(0,0,512,512)
  for(const direction of [1,-1])for(let k=-512;k<=1024;k+=32){
   for(const [dy,col,w] of [[3,'#994724',6],[0,'#ffba61',5],[-2,'#ffe2a0',1]]){
    g.beginPath();g.moveTo(k,dy);g.lineTo(k+direction*512,512+dy);g.lineWidth=w;g.strokeStyle=col;g.stroke()
   }
  }
 },512,512)
 const waffle=mat(0xffffff);waffle.map=crust
 // The outer wafer and darker inner wall leave the entire mouth open.
 const outer=mesh(product,new T.CylinderGeometry(.054,.009,.178,56,1,true),waffle,0,.089,0)
 outer.name='Waffle'
 const inner=mat(0xffffff)
 inner.side=T.BackSide
 inner.vertexColors=true
 const lining=new T.CylinderGeometry(.047,.005,.175,56,12,true)
 const shades=[]
 for(let i=0;i<lining.attributes.position.count;i++){
  const h=lining.attributes.uv.getY(i)
  shades.push(...new T.Color(0x451c0b).lerp(new T.Color(0xd2883d),h**5).toArray())
 }
 lining.setAttribute('color',new T.Float32BufferAttribute(shades,3))
 mesh(product,lining,inner,0,.0905,0)
 cyl(product,.009,.009,.003,mat(0x925024),0,.0015,0)
 const sleeve=paint(g=>{
  g.fillStyle='#8d2435';g.fillRect(0,0,768,320)
  g.strokeStyle='#eabe78';g.lineWidth=8;g.strokeRect(-10,10,800,300)
  g.translate(384,152);g.fillStyle='#fff3cb';g.font='bold 92px Georgia';g.textAlign='center';g.fillText('032',0,15)
  g.font='bold 46px Microsoft YaHei';g.fillText('火 麒 麟',0,88)
  for(const j of [-1,1])for(let k=0;k<4;k++){
   g.beginPath();g.moveTo(j*(126+42*k),-64);g.lineTo(j*(149+42*k),0);g.lineTo(j*(126+42*k),64);g.stroke()
  }
 },768,320)
 mesh(product,new T.CylinderGeometry(.041,.024,.064,56,1,true,-Math.PI,2*Math.PI),badge(sleeve),0,.086,0)
 ring(product,.052,.004,gold,.172)
 ring(product,.05,.005,mat(0xe7a450),lipHeight)
 // Keep the sesame on the baked rim, visible even before ignition.
 const sesame=new T.InstancedMesh(new T.SphereGeometry(1,10,6),mat(0xffebbd),38)
 const kernel=new T.Object3D()
 for(let i=0;i<sesame.count;i++){
  const a=(i+.14*Math.sin(i*31))*2*Math.PI/sesame.count
  kernel.position.set(.0546*Math.sin(a),lipHeight+.0014*Math.cos(i*9),.0546*Math.cos(a))
  kernel.rotation.set(0,a,.64*Math.sin(i*7),'YXZ')
  kernel.scale.set(.00145,.00272,.001)
  kernel.updateMatrix();sesame.setMatrixAt(i,kernel.matrix)
 }
 product.add(sesame)
 const rest=group(scene,dock.x,1.145,dock.z)
 cyl(rest,.05,.059,.013,steel,0,.0065,0)
 cyl(rest,.018,.03,.017,blue,0,.019,0)
 ring(rest,.016,.0025,gold,.027)
 const stand=group(scene,finish.x,1.046,finish.z)
 cyl(stand,.069,.08,.019,blue,0,.01,0)
 cyl(stand,.023,.048,.043,steel,0,.04,0)
 ring(stand,.023,.004,gold,.063)
 const fire=new RoastingFire(scene)
 fire.sparks.frustumCulled=false
 fire.jet.group.scale.x=fire.jet.group.scale.z=.074
 fire.burn.material.blending=T.NormalBlending
 fire.burn.material.fragmentShader=torchShader
 fire.burn.group.scale.x=fire.burn.group.scale.z=.18
 const flameGlow=new T.Sprite(new T.SpriteMaterial({map:paint(g=>{
  const q=g.createRadialGradient(64,64,0,64,64,64)
  q.addColorStop(0,'#ff8831ad');q.addColorStop(1,'#ff650000')
  g.fillStyle=q;g.fillRect(0,0,128,128)
 },128,128),transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 fire.root.add(flameGlow)
 flameGlow.scale.set(.18,.23,1)
 const control=relay(),mouth=new T.Vector3(),local=new T.Vector3()
 let lifted=false
 return {control,product,fire,lever,get lifted(){return lifted},
  number(num){
   for(const tex of [callboard,sleeve]){
    const g=tex.image.getContext('2d');g.save();g.resetTransform()
    const plate=tex===callboard
    g.fillStyle=plate?'#11263a':'#8d2435'
    if(plate)g.fillRect(42,70,335,150)
    else g.fillRect(272,86,224,91)
    g.fillStyle=plate?'#ffde99':'#fff3cb';g.textAlign=plate?'left':'center'
    g.font='bold '+(plate?126:92)+'px Georgia';g.fillText(num,plate?58:384,plate?195:167)
    g.restore();tex.needsUpdate=true
   }
  },
  update(enabled,now,camera,phase,action,hand,shift){
   lifted=false
   if(hand?.kind==='cone'){
    caller.visible=stand.visible=false;product.visible=true;fire.hide()
    product.position.copy(hand.position);product.rotation.set(0,hand.yaw,0)
    return
   }
   if(!enabled){
    caller.visible=stand.visible=product.visible=false;lever.rotation.x=0;fire.hide();pilot.color.setHex(0x9fe7ff)
    return
   }
   const {state,t,pull,run:elapsed,hot,jet,burn,lever:angle}=control.frame(now)
   const run=shift?Math.min(elapsed,1.31):elapsed
   lifted=shift&&elapsed>=1.3
   const text={
    idle:['白芝麻火麒麟',shift?'放到中间喷嘴下':'掏出「枪筒」'],
    present:['将甜筒放到中间喷嘴下'],
    aim:['枪筒就位','长按拉下手柄点火'],
    pull:['正在点火 · '+Math.floor(100*pull)+'%','按住手柄'],
    relay:[run<1.2?'点火成功！':run<4.95?'奥林匹克火炬接力 · 最后一棒':'请 032 号选手接棒'],
    served:['白芝麻火麒麟已出餐 · 请 032 号接棒','重新练习']
   }[state]
   if(phase.textContent!==text[0])phase.textContent=text[0]
   action.disabled=!text[1]
   const line=text[1]?'E · '+text[1]:'进行中'
   if(action.textContent!==line)action.textContent=line
   caller.visible=hot;stand.visible=hot
   product.visible=shift||state!=='idle'
   lever.rotation.x=angle*1.28
   pilot.color.setHex(jet>.01?0xffa43b:0x9fe7ff)
   const lift=smooth(run,.24,1.37),turn=smooth(run,1.32,3.51),travel=smooth(run,1.56,5.02),pass=smooth(run,5.02,6.18)
   const step=Math.sin(run*10)*Math.sin(travel*Math.PI)
   camera.position.set(-3.96+4.94*travel,1.644+.022*step,-.47+frontShift*travel)
   camera.rotation.set(-.018-.17*pass,-Math.PI*turn,0,'YXZ')
   camera.fov=64;camera.updateProjectionMatrix();camera.updateMatrixWorld()
   local.set(.106+.014*step,-.199+.015*step,-.607)
   camera.localToWorld(local)
   product.position.copy(dock)
   if(state==='present'||(shift&&state==='idle')){
    const k=state==='idle'?0:smooth(t,0,.94)
    product.position.x+=.148*(1-k)
    product.position.z+=.47*(1-k)
    product.position.y+=.042*Math.sin(k*Math.PI)-.058*(1-k)
   }
   if(hot){
    // Pull the tip clear of the nozzle before raising the torch.
    product.position.y+=.04*smooth(run,0,.19)*(1-lift)
    product.position.z+=.23*smooth(run,.15,.51)*(1-lift)
    product.position.lerp(local,lift).lerp(finish,pass)
   }
   product.rotation.set(0,-Math.PI*turn,.08*lift*(1-pass)+.031*step,'YXZ')
   if(hand?.kind==='lit'){
    product.position.copy(hand.position)
    product.rotation.set(0,hand.yaw,.035,'YXZ')
   }
   product.updateMatrixWorld()
   product.localToWorld(mouth.copy(axis).multiplyScalar(flameRoot))
   if(jet||burn){
    fire.update(now,{mouth,nozzle:socket,intensity:1,jet,burn})
    flameGlow.position.copy(mouth);flameGlow.position.y+=.05
    flameGlow.material.opacity=.51*burn
    inner.emissive.setRGB(.85*burn,.19*burn,.012*burn)
    fire.light.intensity*=.014*(jet+burn)
    fire.sparks.material.opacity*=burn
    fire.burn.group.scale.y*=.93+.4*lift
   }else {fire.hide();inner.emissive.setHex(0)}
  }
 }
}
