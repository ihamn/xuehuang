import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../lua-bridge.mjs';
import {cupHandling} from '../kitchen-visuals.js';
test('dryice steadies in the hands, compresses on a bench, seals inside a machine',()=>{
 const g=createGame();try{
  let s=g.practice('dryice');assert.equal(cupHandling(s.slips[0]).mode,'held');
  g.action('shake',undefined,1);s=g.snapshot();assert.equal(cupHandling(s.slips[0]).mode,'bench');
  for(let i=0;i<12;i++)g.action('shake',undefined,1);
  g.action('brew',undefined,1);g.action('brew',undefined,1);
  s=g.snapshot();assert.equal(cupHandling(s.slips[0]).mode,'machine');assert.equal(cupHandling(s.slips[0]).station,'pack');
 }finally{g.close();}
});
test('coffee occupies its machine during extraction; fruit collection frees the hands',()=>{
 const g=createGame();try{
  g.practice('instcoffee');for(let i=0;i<3;i++)g.action('brew',undefined,1);
  assert.deepEqual(cupHandling(g.snapshot().slips[0]),{mode:'machine',station:'brew'});
  g.practice('newton');g.action('brew',undefined,1);
  assert.equal(cupHandling(g.snapshot().slips[0]).toolOnly,true);
 }finally{g.close();}
});
