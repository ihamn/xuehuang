import * as T from 'three'
const smooth=T.MathUtils.smoothstep
export function lemonKit(scene,cup,paint,haze,gauge){
 const steel=new T.MeshStandardMaterial({color:0xb4cadc,metalness:.6,roughness:.32})
 const make=(p,g,m,x,y,z)=>{const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);return o}
 const cyl=(p,r,b,h,m,x,y,z)=>make(p,new T.CylinderGeometry(r,b,h,48),m,x,y,z)
 const piston=new T.Group();scene.add(piston)
 cyl(piston,.013,.013,.36,steel,0,.18,0)
 cyl(piston,.034,.029,.036,steel,0,0,0)
 const needle=make(gauge,new T.PlaneGeometry(.083,.007),new T.MeshBasicMaterial({color:0xff5940}),0,0,.003)
 needle.geometry.translate(.041,0,0)
 const body=new T.Group();cup.add(body)
 const ice=make(body,new T.DodecahedronGeometry(.018),new T.MeshStandardMaterial({color:0xf3fcff,emissive:0x678ca3}),0,.017,0)
 const translucent=(color,opacity)=>new T.MeshPhysicalMaterial({color,opacity,transparent:true,depthWrite:false,roughness:.12})
 const juice=cyl(body,.037,.025,1,translucent(0xffdf76,.38),0,0,0)
 const flow=cyl(body,.004,.003,1,translucent(0xc3edff,.78),0,0,0)
 const rind=new T.MeshStandardMaterial({color:0xffb40c})
 const pulp=new T.MeshBasicMaterial({map:paint(g=>{
  g.translate(128,128);g.fillStyle='#fff3bf';g.fillRect(-128,-128,256,256)
  for(let j=0;j<10;j++){
   g.rotate(Math.PI/5);g.fillStyle=j%2?'#ffcf42':'#ffdc60';g.beginPath();g.moveTo(11,3);g.arc(0,0,112,.03,.59);g.fill()
   g.strokeStyle='#fff7bf88';for(let k=1;k<7;k++){g.beginPath();g.moveTo(23,2*k);g.lineTo(95,8*k);g.stroke()}
  }
 },256,256)})
 const slices=[0,1].map(i=>{const o=cyl(body,.025,.025,.005,[rind,pulp,pulp],i?.007:-.005,0,.012);o.rotation.x=1.43;o.rotation.z=i?.16:-.18;return o})
 const pearl=translucent(0xe4faff,.68),ball=new T.SphereGeometry(1,12,8)
 const bubbles=Array.from({length:28},()=>make(body,ball,pearl,0,0,0))
 const mist=Array.from({length:96},()=>{const o=new T.Sprite(new T.SpriteMaterial({map:haze,transparent:true,depthWrite:false,color:0xe4f7ff}));scene.add(o);return o})
 const lamp=new T.PointLight(0xa9eaff,0,.45);scene.add(lamp);lamp.position.set(-2.94,1.31,-1.87)
 return function({active,count,hit,age,drop,water,move,now}){
  body.visible=active
  needle.rotation.z=3.83-4.55*count/12
  const stroke=Math.sin(Math.PI*smooth(hit,0,.25))
  piston.position.set(-2.94,1.637-(count&&age<0?.264:0)-.158*stroke,-2)
  if(!active||age>=0)piston.position.y=1.637
  const rise=smooth(water,0,1.55),h=.112*rise
  const energy=smooth(water,.04,.5)*(1-smooth(water,3.2,6))
  lamp.intensity=.042*energy+.015*stroke
  juice.visible=h>.001;juice.scale.y=h;juice.position.y=h/2
  flow.visible=water>=0&&water<1.55;flow.scale.y=.458-h;flow.position.y=(.458+h)/2
  ice.visible=age>=0&&water<5;ice.scale.setScalar(smooth(age,0,.28)*(1-smooth(water,1,5)))
  slices.forEach((o,i)=>{const t=drop-i*.31;o.visible=t>=0;o.position.y=.27-(.23-i*.048)*smooth(t,0,.48)+rise*.009})
  bubbles.forEach((o,j)=>{
   const k=(now*.001*(1.4+j%4*.38)+j*.391)%1
   o.visible=h>.02&&energy>.01
   o.position.set(.019*Math.sin(j*4+k*3),.012+k*(h-.012),.018*Math.cos(j+k*3))
   const r=(.002+j%6*.00095)*energy*(.6+k*.7);o.scale.set(r,r*(1.25-.58*k),r)
  })
  mist.forEach((o,j)=>{
   const k=(now*.00048+j*.618)%1,a=j*1.712+k*.66
   const front=water-.18-k*1.85
   o.visible=active&&energy>0&&front>0&&move===0
   if(!o.visible)return
   const r=.018+.11*smooth(k,0,.32)+.19*smooth(k,.32,.8)+.27*smooth(k,.76,1)
   const y=1.30+.075*Math.sin(Math.min(1,k*2.6)*Math.PI)-.124*smooth(k,.26,.56)-.104*smooth(k,.68,.85)
   o.position.set(-2.94+r*Math.cos(a),y+.018*Math.sin(j+k*13),-2+r*Math.sin(a))
   o.scale.set(.083+k*.25,.092+.034*Math.sin(j)-.015*k,1)
   o.material.opacity=.39*energy*(1-k*k)*smooth(front,0,.22)
  })
 }
}
