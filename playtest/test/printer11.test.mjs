import test from 'node:test'
import assert from 'node:assert/strict'
import {Day} from '../assets/day11.js'
import * as T from 'three'
import {pendingLabels,printer,labelWidth,labelHeight,wrapGeometry} from '../assets/printer11.js'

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
