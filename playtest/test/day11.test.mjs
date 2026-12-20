import test from 'node:test'
import assert from 'node:assert/strict'
import {Day, hours, grace, rent} from '../assets/day11.js'

function serve(day,o){
 assert.ok(day.start(o))
 day.place()
 assert.ok(day.deliver()>0)
}

test('opening shift covers all six, overlapping extraction and a two-cup handoff',()=>{
 const d=new Day(()=>.5)
 serve(d,d.queue[0])
 d.advance(23)
 const coffee=d.queue[0]
 assert.ok(d.start(coffee))
 assert.ok(d.extract())
 assert.equal(d.start(coffee),false)
 d.advance(8)
 serve(d,d.queue[1])
 d.advance(22)
 assert.equal(coffee.stage,'brewed')
 serve(d,coffee)
 d.advance(1)
 serve(d,d.queue[0])
 d.advance(23)
 const pair=d.queue[0]
 assert.ok(d.start(pair))
 d.place()
 assert.equal(d.deliver(),undefined)
 assert.equal(d.cups,4)
 assert.equal(pair.stage,'next')
 assert.ok(d.nextCup())
 assert.equal(d.nextCup(),false)
 d.place()
 d.deliver()
 assert.deepEqual(d.history.flatMap(o=>o.items).sort(),[0,1,2,3,4,5])
 assert.equal(d.cups,6)
 assert.equal(d.best,5)
 assert.equal(d.queue.length,0)
})

test('queue cap, waiting and ready patience, timeout frees the machine',()=>{
 const d=new Day(()=>.5)
 const first=d.queue[0]
 d.advance(10)
 assert.equal(first.left,44)
 d.start(first);d.place();d.advance(10)
 assert.equal(first.left,45.5)
 d.deliver()
 d.advance(3)
 d.start(d.queue[0]);d.extract()
 d.advance(8);d.advance(23);d.advance(23)
 assert.equal(d.queue.length,3)
 d.advance(25)
 assert.equal(d.brewing,null)
 assert.equal(d.combo,0)
 assert.equal(d.lost,1)
 assert.equal(d.cash,d.sales-30)
})

test('closing freezes patience, permits final handoff, charges rent once',()=>{
 const d=new Day()
 d.time=hours-1
 const o=d.queue[0]
 d.start(o)
 d.advance(2)
 const left=o.left
 d.advance(25)
 assert.equal(o.left,left)
 assert.equal(d.history.length,1)
 d.place();d.deliver()
 assert.ok(d.finished)
 const profit=d.sales-rent
 d.advance(grace);d.finish()
 assert.equal(d.profit,profit)
 assert.equal(d.lost,0)
})

test('grace expiry accounts for unfinished tickets once',()=>{
 const d=new Day()
 d.time=hours
 d.advance(grace)
 assert.ok(d.finished)
 assert.equal(d.lost,1)
 assert.equal(d.profit,-rent)
 assert.equal(d.queue.length,0)
})

test('切单保留半成品工位，咖啡萃取独立运行，反复暂存不能刷耐心',()=>{
 const d=new Day(()=>.5)
 const fruit=d.queue[0]
 d.start(fruit)
 d.advance(12)
 const coffee=d.queue[1]
 assert.equal(d.store(coffee,8),false)
 assert.equal(d.store(coffee,12),true)
 assert.equal(fruit.resumeAt,12)
 assert.equal(fruit.left,48)
 d.start(coffee);d.extract()
 d.advance(8)
 assert.equal(d.store(fruit,13),false)
 assert.ok(d.start(fruit))
 const patience=fruit.left
 assert.equal(d.store(coffee,13),false)
 assert.equal(d.active,fruit)
 assert.equal(d.store(d.queue[2],13),true)
 assert.equal(fruit.left,patience)
 assert.equal(fruit.resumeAt,13)
 d.advance(22)
 assert.equal(coffee.stage,'brewed')
 assert.equal(d.cups,0)
 serve(d,fruit)
 assert.equal(d.cups,1)
})

test('双杯单换单保留已完成杯数，暂存单超时不能复活',()=>{
 const d=new Day()
 d.sequence=[[4,0],[1]]
 serve(d,d.queue[0])
 d.advance(12)
 const pair=d.queue[0]
 d.start(pair);d.place()
 d.advance(30)
 assert.equal(d.store(d.queue[1],4),true)
 assert.equal(pair.count,1)
 assert.equal(d.cups,1)
 d.advance(90)
 assert.equal(pair.stage,'lost')
 assert.equal(d.start(pair),false)
})
