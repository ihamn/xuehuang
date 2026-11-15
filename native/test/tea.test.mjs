import test from 'node:test';
import assert from 'node:assert/strict';
import {TeaModel} from '../../playtest/assets/native-v003/tea-model.js';

test('cannot dispense into a missing cup',()=>{
 const m=new TeaModel();assert.equal(m.command(2),false);m.advance(8);assert.equal(m.fill,0);assert.equal(m.valve,false);
});
test('pickup, place, open valve, fill, auto-stop, pickup preserves contents',()=>{
 const m=new TeaModel();m.command(1);assert.equal(m.place,1);m.command(1);assert.equal(m.place,2);
 m.command(2);assert.equal(m.valve,true);m.advance(3.2);assert.equal(m.fill,16);assert.equal(m.valve,false);
 m.command(1);assert.equal(m.place,1);assert.equal(m.fill,16);assert.equal(m.command(2),false);m.advance(30);assert.equal(m.fill,16);
});
test('cannot pick up while pouring; manual stop preserves partial fill and supports resume',()=>{
 const m=new TeaModel();m.command(1);m.command(1);m.command(2);m.advance(.8);
 assert.equal(m.fill,4);assert.equal(m.command(1),false);assert.equal(m.place,2);
 m.command(2);m.advance(8);assert.equal(m.fill,4);m.command(1);assert.equal(m.place,1);
 m.command(1);m.command(2);m.advance(.4);assert.equal(m.fill,6);
});
test('walking away stops water without moving the cup',()=>{
 const m=new TeaModel();m.command(1);m.command(1);m.command(2);m.advance(.4);
 m.advance(4,2);assert.equal(m.fill,2);assert.equal(m.valve,false);assert.equal(m.place,2);
 assert.equal(m.command(1,2),false);assert.equal(m.place,2);
});
test('fill never leaves range across arbitrary input sequences',()=>{
 const m=new TeaModel();let seed=91237;
 for(let i=0;i<10000;i++){
  seed=(seed*1664525+1013904223)>>>0;
  m.command(seed%2+1,seed%7===0?2:1);m.advance((seed%100)/100,seed%11===0?2:1);
  assert(m.fill>=0&&m.fill<=16);assert(!m.valve||m.place===2);assert(!m.valve||m.fill<16);
 }
});

test('only an empty held cup can be returned to the chute',()=>{
 const m=new TeaModel();assert.equal(m.command(3),false);m.command(1);
 assert.equal(m.command(3),true);assert.equal(m.place,0);
 m.command(1);m.command(1);m.command(2);m.advance(.4);m.command(2);m.command(1);
 assert.equal(m.command(3),false);assert.equal(m.fill,2);assert.equal(m.place,1);
});
test('restoring the page preserves the cup and its contents and closes the valve',()=>{
 const m=new TeaModel();m.command(1);m.command(1);m.command(2);m.advance(1.2);
 const restored=new TeaModel(m.snapshot());assert.equal(restored.place,2);assert.equal(restored.fill,6);assert.equal(restored.valve,false);
 restored.command(1);assert.equal(restored.fill,6);assert.equal(restored.command(3),false);
});
