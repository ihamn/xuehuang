import test from 'node:test'
import assert from 'node:assert/strict'
import {Day} from '../assets/day11.js'
import {pendingLabels} from '../assets/printer11.js'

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
