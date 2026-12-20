import test from 'node:test'
import assert from 'node:assert/strict'
import {Day} from '../assets/day11.js'
import * as T from 'three'
import {pendingLabels,printer,labelWidth,labelHeight,wrapGeometry} from '../assets/printer11.js'

test('多单共用一条蓝底纸，进纸、切单和撕纸时白签都排在正面',()=>{
 const scene=new T.Scene()
 const ctx={fillText(){},fillRect(){},createRadialGradient(){return {addColorStop(){}}}}
 const pos=printer(scene,draw=>{draw(ctx);return new T.Texture({getContext:()=>ctx})})
 pos.mute(true);pos.start()
 const queue=['037','038','039'].map(number=>({number,items:[1],count:0,stage:'waiting'}))
 const blue=scene.getObjectByName('Blue release liner')
 function check(order){
  const normal=new T.Vector3(0,0,1).applyQuaternion(pos.take(order[0]).rotation)
  const along=new T.Vector3(0,-1,0).applyQuaternion(pos.take(order[0]).rotation)
  const origin=blue.getWorldPosition(new T.Vector3())
  let edge=0
  for(const o of order.toReversed()){
   const delta=pos.take(o).position.sub(origin)
   const paper=scene.getObjectByName('Thermal printer').children.find(c=>c.userData.number===o.number).children[0]
   const height=paper.geometry.attributes.position.getY(0)*2
   assert.ok(delta.dot(normal)>0)
   assert.ok(Math.abs(delta.dot(along)-edge-height/2)<1e-6)
   assert.ok(Math.abs(delta.dot(new T.Vector3().crossVectors(normal,along)))<1e-6)
   edge+=height+.0025
  }
 }
 const [first,second,third]=queue
 pos.frame([first],0);pos.frame(queue,600);pos.frame(queue,845)
 check(queue)
 pos.frame(queue,1200,third)
 check([third,first,second])
 assert.ok(pos.tear(1200))
 pos.frame(queue,1650,third)
 check([third,first,second])
 third.stage='working'
 pos.frame(queue,1700)
 check([first,second])
})

test('蓝底纸积长后越过台沿并回卷，撕底纸不动待贴签或已贴杯',()=>{
 const scene=new T.Scene()
 const ctx={fillText(){},fillRect(){},createRadialGradient(){return {addColorStop(){}}}}
 const pos=printer(scene,draw=>{draw(ctx);return new T.Texture({getContext:()=>ctx})})
 pos.mute(true);pos.start()
 const blue=scene.getObjectByName('Blue release liner')
 const scrap=scene.getObjectByName('Torn liner')
 const o={number:'036',count:0,items:[4,0],stage:'waiting'}
 pos.frame([o],0);pos.frame([o],1000)
 const first=pos.label(o),second=pos.label(o,1)
 // The printed face is on top of the backing, pointing towards the employee.
 const face=new T.Vector3(0,0,1).applyQuaternion(pos.take(o).rotation)
 assert.ok(face.y>0&&face.z<0)
 const normal=new T.Vector3().fromBufferAttribute(blue.geometry.attributes.normal,0)
 assert.ok(normal.applyQuaternion(blue.getWorldQuaternion(new T.Quaternion())).dot(face)>.99)
 o.stage='working';pos.frame([o],1001);pos.frame([o],1600)
 const a=blue.geometry.attributes.position
 const tip=i=>blue.localToWorld(new T.Vector3().fromBufferAttribute(a,i))
 const low=Math.min(...Array.from({length:a.count},(_,i)=>tip(i).y))
 assert.ok(tip(a.count-1).y>low+.025)
 assert.ok(pos.tear(1600))
 pos.frame([o],1601)
 assert.ok(scrap.visible&&blue.visible)
 assert.equal(pos.label(o),first)
 assert.equal(pos.label(o,1),second)
 assert.ok(pos.take(o))
 assert.ok(!pos.tear(2000))
 o.stage='stored'; pos.frame([o],2100)
 assert.ok(!scrap.visible&&!pos.canTear(2100))
 o.count=1;o.stage='working';pos.frame([o],2200);pos.frame([o],2700)
 assert.ok(pos.canTear(2700))
 assert.ok(pos.tear(2700));pos.frame([o],3200)
 assert.ok(!blue.visible&&!scrap.visible)
 pos.start()
 for(let i=0;i<10;i++){
  const single={number:'040',count:0,items:[0],stage:'waiting'}
  pos.frame([single],4000+i*1000)
  single.stage='working';pos.frame([single],4500+i*1000)
 }
 pos.frame([],14000)
 assert.ok(tip(a.count-1).y<1.045)
 // The loose end turns back towards the cabinet (+Z), away from the aisle.
 assert.ok(tip(a.count-1).z>tip(Math.floor(a.count*.75)).z+.03)
 for(let i=0;i<a.count;i++)if(tip(i).y<1.045)assert.ok(tip(i).z<.9)
 pos.clear()
 assert.ok(!blue.visible&&!pos.canTear(15000))
})

test('出纸与贴杯共用同一张横签，取走后不重绘第二杯，订单结束释放材质贴图',()=>{
 const scene=new T.Scene()
 const ctx={fillText(){},fillRect(){},createRadialGradient(){return {addColorStop(){}}}}
 const pos=printer(scene,draw=>{
  draw(ctx)
  return new T.Texture({getContext:()=>ctx})
 })
 const o={number:'036',count:0,items:[4,0],stage:'waiting'}
 const paper=()=>scene.getObjectByName('Thermal printer').children.find(c=>c.isGroup)
 pos.frame([o],0)
 pos.frame([o],1000)
 const [front,back]=paper().children
 assert.ok(Math.abs(back.position.y-front.position.y-labelHeight-.0025)<1e-6)
 const [first,second]=paper().children.map(child=>child.material.map)
 assert.notEqual(first,second)
 assert.equal(pos.label(o),first)
 assert.equal(pos.label(o,1),second)
 assert.equal(second.name,'Ticket 036 2/2')
 assert.ok(pos.take(o).position.y>1)
 const {width,height}=paper().children[0].geometry.parameters
 assert.equal(width,labelWidth)
 assert.equal(height,labelHeight)
 assert.ok(width>height*2)
 const wrapped=wrapGeometry().parameters
 assert.equal(wrapped.height,height)
 assert.ok(Math.abs(wrapped.thetaLength*(wrapped.radiusTop+wrapped.radiusBottom)/2-width)<1e-6)
 let disposed=0
 for(const tex of [first,second])tex.addEventListener('dispose',()=>disposed++)
 o.stage='working'
 pos.frame([o],1100)
 assert.equal(paper().children[0].material.map,second)
 o.stage='stored'
 pos.frame([o],1200)
 assert.equal(pos.label(o),first)
 assert.equal(disposed,0)
 pos.frame([],1300)
 assert.equal(disposed,2)
 assert.equal(paper(),undefined)
})

test('双杯单按杯序分签，切单、暂存、取回均不补打已贴过的签',()=>{
 const day=new Day()
 const [pair]=day.queue
 pair.items=[4,0]
 const first={number:'032',part:'1/2',name:'牛顿苹果奶绿'}
 const second={number:'032',part:'2/2',name:'干冰干柠檬水'}
 assert.deepEqual(pendingLabels(pair),[first,second])
 day.start(pair)
 day.advance(12)
 const coffee=day.queue[1]
 assert.ok(day.store(coffee,15))
 assert.deepEqual(pendingLabels(pair),[second])
 day.start(coffee);day.extract()
 assert.deepEqual(pendingLabels(coffee),[])
 day.start(pair);day.place()
 assert.deepEqual(pendingLabels(pair),[second])
 day.nextCup()
 assert.deepEqual(pendingLabels(pair),[])
 day.place();day.deliver()
 assert.deepEqual(pendingLabels(pair),[])
})

test('第一杯已经交到垫上时换单，留在前台的第二只空杯已贴签',()=>{
 const day=new Day()
 const [pair]=day.queue
 pair.items=[4,0]
 day.start(pair);day.place();day.advance(12)
 assert.equal(pendingLabels(pair).length,1)
 assert.ok(day.store(day.queue[1],4))
 assert.deepEqual(pendingLabels(pair),[])
 day.start(pair)
 assert.deepEqual(pendingLabels(pair),[])
})
