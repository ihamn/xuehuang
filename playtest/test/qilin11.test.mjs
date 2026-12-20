import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {relay,qilinKit,socket} from '../assets/qilin11.js'

test('只在枪筒就位后允许点火，短按取消，重新按住可以完成接力',()=>{
 const r=relay()
 r.down(0);r.down(20)
 assert.equal(r.frame(400).jet,0)
 assert.equal(r.frame(1000).state,'aim')
 r.down(1050)
 assert.ok(r.frame(1520).jet>0)
 r.up(1600)
 assert.equal(r.frame(2000).state,'aim')
 assert.equal(r.frame(2000).burn,0)
 r.down(2050);r.up(3400)
 assert.equal(r.frame(3500).state,'relay')
 assert.equal(r.frame(9900).state,'served')
 r.reset()
 assert.equal(r.frame(10000).state,'idle')
})

test('同一支枪筒从中间喷嘴到取餐架全程在画面内，离开机器后只保留火炬火焰',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1.4,.025,60)
 const {control,product,fire,update}=qilinKit(scene,{trigger:[]},()=>new T.Texture())
 const frame=t=>update(true,t,camera,{}, {})
 control.down(0);frame(1000)
 const bounds=new T.Box3().setFromObject(product)
 const top=bounds.max.y-product.position.y
 assert.ok(top>.18&&top<.19,'蛋卷上方没有额外造型')
 assert.ok(product.getObjectByName('Waffle').geometry.parameters.openEnded)
 const ray=new T.Raycaster(product.position.clone().add(new T.Vector3(0,.3,0)),new T.Vector3(0,-1,0))
 assert.ok(ray.intersectObject(product).every(hit=>hit.distance>.28),'筒口保持中空')
 control.down(1000);frame(1950)
 assert.ok(fire.jet.group.position.distanceTo(socket)<1e-6)
 assert.ok(fire.jet.group.scale.y>.1)
 frame(2400)
 const pos=new T.Vector3()
 for(let ms=2650;ms<=8900;ms+=50){
  frame(ms)
  assert.equal(scene.getObjectByName('Qilin_Torch_032'),product)
  assert.ok(product.visible)
  assert.equal(fire.jet.material.uniforms.strength.value,0)
  assert.ok(fire.burn.material.uniforms.strength.value>0)
  const root=product.worldToLocal(pos.copy(fire.burn.group.position))
  assert.ok(Math.hypot(root.x,root.z)<1e-6&&root.y>top-.03&&root.y<top,'火焰始终从蛋卷内升起')
  for(const h of [0,top,.43]){
   const point=product.localToWorld(pos.set(0,h,0)).project(camera)
   assert.ok(Math.abs(point.x)<1&&Math.abs(point.y)<1&&point.z<1)
  }
 }
 assert.equal(control.state,'served')
 update(false,9100,camera,{}, {})
 assert.equal(fire.root.visible,false)
 assert.equal(product.visible,false)
})

test('营业时同一支火炬留在玩家手中，超过练习接力时长也不会自行交付',()=>{
 const camera=new T.PerspectiveCamera(64,1.4,.025,60)
 const kit=qilinKit(new T.Scene(),{trigger:[]},()=>new T.Texture())
 const hand={kind:'cone',yaw:.5,position:new T.Vector3(-2,1.4,-1)}
 const frame=t=>kit.update(true,t,camera,{}, {},hand,true)
 frame(0)
 assert.ok(kit.product.position.equals(hand.position))
 kit.control.down(10)
 kit.update(true,1100,camera,{}, {},null,true)
 kit.control.down(1100)
 kit.control.up(2500)
 kit.update(true,3900,camera,{}, {},null,true)
 assert.ok(kit.lifted)
 hand.kind='lit'
 for(const x of [-3.9,0,1.5]){
  hand.position.x=x
  frame(14000+1000*x)
  assert.ok(kit.product.position.equals(hand.position))
  assert.ok(kit.fire.burn.group.visible)
 }
})
