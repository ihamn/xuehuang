import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {appleNext,appleSteps,chargeTime,pressTime,newtonKit,pressure,pushProfile,receipt} from '../assets/newton11.js'

test('牛顿奶绿先调饮，再捡苹果擦净、长按切片，送杯封口不插入问答',()=>{
 let state='idle'
 const path=[]
 while(state!=='seal'&&path.length<16){
  path.push(state)
  state=appleNext[state]
  if(state==='charge')state='ready'
  if(appleSteps[state]){
   assert.equal(appleNext[state],undefined)
   state=appleSteps[state][1]
  }
 }
 assert.deepEqual(path,['idle','tea','mixed','ground','dirty','clean','split','full','ready'])
 assert.equal(state,'seal')
 assert.equal(receipt('tea',0),null)
 assert.equal(pressure(40,2),20000000)
 assert.match(receipt('crush',pressTime/2).join(' '),/20 N.*20 N.*10,000,000 Pa/)
 assert.match(receipt('split',0).join(' '),/40 N.*40 N.*20,000,000 Pa/)
})

test('蓄力改变水平加速度和时间，两段运动在中点衔接并在同一杯托处刹停',()=>{
 const slow=pushProfile(0),fast=pushProfile(chargeTime)
 assert.ok(slow.duration>fast.duration)
 assert.equal(pushProfile(8).duration,fast.duration)
 for(const p of [slow,pushProfile(.64),fast]){
  assert.equal(p.force/.5,p.acceleration)
  assert.equal(p.progress(0),0)
  assert.equal(p.progress(p.duration/2),.5)
  assert.equal(p.progress(p.duration),1)
  assert.equal(p.progress(10),1)
  const dx=p.progress(.2)*3.49
  assert.ok(Math.abs(dx-.5*p.acceleration*.2**2)<1e-6)
 }
})

test('绿茶阀复位、同一杯入模、拾取和重置后场景内只有一个苹果',()=>{
 const scene=new T.Scene(),cup=new T.Group(),tap=new T.Group()
 const kit=newtonKit(scene,cup,()=>new T.Texture(),tap)
 const frame=(state,t=0,move=0,slide=0)=>kit.update(true,state,t,move,slide)
 frame('green',.5)
 assert.ok(tap.position.y<1.487)
 assert.ok(cup.position.distanceTo(new T.Vector3(-.94,1.076,-1.83))<1e-6)
 frame('ground')
 const apple=scene.children.find(o=>o.isGroup&&o.position.y<.1&&o.position.y>0)
 assert.ok(apple.visible)
 for(let i=0;i<=210;i++){
  const {camera,target,fov}=frame('retrieve',i/100)
  const eye=new T.PerspectiveCamera(fov,1.4,.025,60)
  eye.position.copy(camera);eye.lookAt(target);eye.updateMatrixWorld()
  const screen=apple.position.clone().project(eye)
  assert.ok(Math.abs(screen.x)<.6&&Math.abs(screen.y)<.5)
  if(apple.position.y>.93&&apple.position.y<1.14)assert.ok(apple.position.z> -1.18||apple.position.y>1.13)
 }
 frame('dirty')
 assert.ok(apple.position.y>1.07)
 assert.equal(tap.position.y,1.487)
 frame('split',.55)
 assert.ok(apple.children[0].position.x<-.06)
 frame('full')
 assert.equal(apple.visible,false)
 const pieces=cup.children[0].children.filter(o=>o.isGroup)
 assert.equal(pieces.length,9)
 frame('seal',1.5,1,-.197)
 assert.ok(cup.position.distanceTo(new T.Vector3(2.66,1.209,-2.179))<1e-6)
 assert.ok(pieces.every(o=>o.visible&&o.position.y<.16))
 frame('idle')
 assert.ok(apple.visible&&apple.position.y<.1)
 assert.ok(pieces.every(o=>!o.visible))
 assert.equal(kit.update(false,'idle',0,0,0),null)
 assert.equal(cup.children[0].visible,false)
})
