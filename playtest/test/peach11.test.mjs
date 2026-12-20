import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {peachKit,peachSteps,peachNext,peachText,bindDrawer} from '../assets/peach11.js'

test('桃柜到封杯的顺序与原始产品表一致，动画中不能跳步',()=>{
 let state='idle'
 const path=[]
 while(state!=='seal'&&path.length<10){
  path.push(state)
  state=peachNext[state]
  if(state==='carry')state='ready'
  if(peachSteps[state]){
   assert.equal(peachNext[state],undefined)
   state=peachSteps[state][1]
  }
 }
 assert.deepEqual(path,['idle','stored','picked','sliced','full','ready'])
 assert.equal(state,'seal')
 assert.match(peachText('stored',0)[1],/存放四年/)
 assert.match(peachText('slicing',1)[0],/金光/)
})

test('冷库玻璃随柜体移动，保留原杯与果肉，接茶口和封口压模对齐',()=>{
 const scene=new T.Scene(),cup=new T.Group(),moving={},tap=new T.Group()
 const cover=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial())
 cover.name='Panel167';cover.material.name='Tinted cover'
 assert.ok(bindDrawer(cover,cover.geometry,new T.Vector3(-4.24,.528,-1.616),moving))
 const kit=peachKit(scene,cup,()=>new T.Texture(),new T.Texture(),moving,tap)
 const frame=(state,t=0,move=0,slide=0)=>kit.update(true,state,t,move,slide,0)
 frame('stored')
 const drawer=moving.drawer[0].parent
 assert.ok(drawer.position.z>.4)
 assert.equal(cup.visible,false)
 frame('picked')
 assert.equal(drawer.position.z,0)
 assert.equal(cup.visible,true)
 frame('sliced')
 const fruit=cup.children[0].children.filter(o=>o.isGroup)
 assert.ok(fruit.length>0)
 for(const o of fruit)assert.ok(o.visible&&o.position.y>0&&o.position.y<.16)
 frame('steeping',3.8)
 assert.ok(tap.position.y<1.487)
 assert.ok(cup.position.distanceTo(new T.Vector3(-.28,1.076,-1.83))<1e-6)
 frame('full')
 assert.equal(tap.position.y,1.487)
 frame('seal',1.5,1,-.197)
 assert.ok(cup.position.distanceTo(new T.Vector3(2.66,1.209,-2.179))<1e-6)
 assert.ok(fruit.every(o=>o.visible))
 frame('idle')
 assert.ok(fruit.every(o=>!o.visible))
 assert.equal(kit.update(false,'idle',0,0,0,0),null)
 assert.equal(cup.children[0].visible,false)
})
