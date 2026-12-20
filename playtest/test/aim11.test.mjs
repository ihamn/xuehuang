import {test} from 'node:test'
import assert from 'node:assert/strict'
import {aisle,employeeZ,inReach} from '../assets/aisle11.js'
import {aim,defaultSpeed,speedValue,facingPrinter} from '../assets/aim11.js'

test('撕底纸只在前台近距离看向小票机时可用',()=>{
 const printer={x:.99,y:1.046,z:1.08}
 const player=view(Math.PI,-.45,1)
 assert.ok(!facingPrinter(player,printer))
 player.position.z=employeeZ(true)
 assert.ok(facingPrinter(player,printer))
 player.rotation.x=.5
 assert.ok(!facingPrinter(player,printer))
 player.rotation.x=-.45;player.rotation.y=0
 assert.ok(!facingPrinter(player,printer))
})

function view(yaw,pitch=-.22,x=1.5){
 return {position:{x,y:1.57,z:-.88},rotation:{x:pitch,y:yaw}}
}

test('取餐垫和咖啡机隔着员工通道，转身后只有面前的一侧可用',()=>{
 for(const angle of [Math.PI, -Math.PI, 5*Math.PI]){
  assert.equal(aim(view(angle),1.52,true),'')
  assert.ok(aim(view(angle),1.24,false))
 }
 assert.equal(aim(view(0),1.24,false),'')
 assert.ok(aim(view(0),1.52,true))
})

test('侧身和抬头过高时提示正确的转向',()=>{
 assert.equal(aim(view(Math.PI/2),1.5,false),'向右转')
 assert.equal(aim(view(-Math.PI/2),1.5,false),'向左转')
 assert.equal(aim(view(0,.65),1.5,false),'低头')
 assert.equal(aim(view(Math.PI,-.95),1.5,true),'抬头')
 assert.equal(aim(view(.45),1.5,false),'')
})

test('视角灵敏度读取本地偏好，异常值回退到默认',()=>{
 assert.equal(defaultSpeed,2.25)
 for(const bad of [null,'',0,'abc',99])assert.equal(speedValue(bad),defaultSpeed)
 for(const good of ['0.75','1.5','4'])assert.equal(speedValue(good),Number(good))
})

test('前后两排可同时站人，隔着过道不能接单或取咖啡',()=>{
 assert.ok(aisle.front-aisle.back>=1.6)
 const back={x:1.24,z:employeeZ(false)},front={x:1.52,z:employeeZ(true)}
 assert.ok(front.z-back.z>1)
 assert.ok(inReach(back,1.24,14))
 assert.ok(inReach(front,1.52,8))
 assert.ok(!inReach(back,1.52,8))
 assert.ok(!inReach(front,1.24,14))
 for(let z=aisle.back;z<=aisle.front;z+=.01){
  const p={x:1.38,z}
  assert.ok(!(inReach(p,1.24,14)&&inReach(p,1.52,8)))
 }
})
