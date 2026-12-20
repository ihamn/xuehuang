import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {brewSteps,labNext,labCarry,labSlip,labText,bromKit} from '../assets/brom11.js'

test('定容、摇匀、倒杯和封口各自等待操作，动画中不跳步',()=>{
 const path=[]
 let state='idle'
 while(state!=='seal'&&path.length<20){
  path.push(state)
  assert.doesNotMatch(labSlip(state,0).join('')+labText(state,0).join(''),/糖|粉灯/)
  state=labNext[state]
  if(state==='carry')state='ready'
  else if(brewSteps[state]){
   assert.equal(labNext[state],undefined)
   state=brewSteps[state][1]
  }
 }
 assert.deepEqual(path,['idle','sample','second','third','levelled','mixedTea','full','ready'])
 assert.equal(state,'seal')
 assert.ok(labCarry>=1.6&&brewSteps.decantTea[0]>3)
})
test('装杯前保持空杯，满杯送入封口机',()=>{
 const scene=new T.Scene(),cup=new T.Group()
 const kit=bromKit(scene,cup,()=>new T.Texture())
 const frame=(state,t=0,m=0,z=0)=>kit.update(true,state,t,m,z)
 const juice=cup.children[0]
 for(const state of ['idle','measure','sample','dropTwo','levelled','blendTea','mixedTea']){
  frame(state,.5)
  assert.equal(juice.visible,false)
 }
 frame('decantTea',1.48)
 const height=()=>juice.children[1].geometry.attributes.position.getY(0)
 const base=()=>juice.children[0].geometry.attributes.position.getZ(0)
 assert.ok(height()>0&&height()<.144)
 const width=base()
 assert.ok(Math.abs(width-.025)<1e-6)
 frame('decantTea',2.1)
 assert.ok(height()>.10)
 assert.equal(base(),width)
 frame('seal',1.5,1,-.197)
 assert.ok(cup.position.distanceTo(new T.Vector3(2.66,1.209,-2.179))<1e-6)
 assert.ok(Math.abs(height()-.144)<1e-6)
 kit.update(false,'idle',0,0,0,'')
 assert.equal(juice.visible,false)
})

test('倾倒时液面保持水平，容器不随剩余量缩放',()=>{
 const scene=new T.Scene(),cup=new T.Group()
 const kit=bromKit(scene,cup,()=>new T.Texture())
 for(const t of [1.28,1.6,1.94]){
  kit.update(true,'decantTea',t,0,0)
  scene.updateMatrixWorld()
  const bottle=scene.getObjectByName('Fruit base')
  assert.equal(bottle.scale.x,1)
  const cap=bottle.children[1]
  const points=cap.geometry.attributes.position
  const y=i=>new T.Vector3().fromBufferAttribute(points,i).applyMatrix4(cap.matrixWorld).y
  assert.ok(cap.geometry.drawRange.count>0)
  for(let i=0;i<cap.geometry.drawRange.count/3;i++)assert.ok(Math.abs(y(i)-y(0))<1e-6)
 }
})

test('补水至瓶颈后才切换到定容视角',()=>{
 const scene=new T.Scene(),cup=new T.Group()
 const kit=bromKit(scene,cup,()=>new T.Texture())
 const flask=scene.getObjectByName('Fruit base')
 let last=0
 for(let frame=0;frame<=249;frame++){
  const t=frame/60
  const focus=kit.update(true,'measure',t,0,0,'')
  if(t<3.42)assert.equal(focus.fov,39)
  if(t<1.49){assert.equal(flask.visible,false);continue}
  const y=flask.children[1].geometry.attributes.position.getY(0)
  assert.ok(y>=last&&y-last<.009)
  last=y
 }
 assert.ok(Math.abs(last-.148)<1e-6)
})

test('三滴水对准瓶口，液面逐次升到刻度，品名同时补全',()=>{
 const scene=new T.Scene(),cup=new T.Group()
 const kit=bromKit(scene,cup,()=>new T.Texture())
 const fruit=scene.getObjectByName('Fruit base'),drop=scene.getObjectByName('Water drop')
 const pos=o=>o.getWorldPosition(new T.Vector3())
 let last=.148
 for(const key of ['dropOne','dropTwo','dropThree']){
  kit.update(true,key,.26,0,0)
  assert.ok(drop.visible)
  assert.ok(Math.abs(pos(drop).x-pos(fruit).x)<1e-6)
  assert.ok(Math.abs(pos(drop).z-pos(fruit).z)<1e-6)
  kit.update(true,key,.55,0,0)
  const h=fruit.children[1].geometry.attributes.position.getY(0)
  assert.ok(h>last)
  last=h
 }
 assert.ok(Math.abs(last-.164)<1e-6)
 assert.match(labSlip('levelled',0)[0],/千溴水/)
 assert.ok(!drop.visible)
})
