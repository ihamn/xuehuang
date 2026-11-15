import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createGame} from '../lua-bridge.mjs';
import {cupVisual} from '../kitchen-visuals.js';

// This oracle is the earlier HTML specification, not another implementation's output.
const html=fs.readFileSync(new URL('../../雪皇的后厨.html',import.meta.url),'utf8');
test('Newton, peach and bromine retain the earlier HTML operations and order',()=>{
  const g=createGame();try{
    for(const id of ['newton','peach','bromine']){
      const block=html.slice(html.indexOf(`{ id:'${id}'`)).split(']},')[0];
      const expected=[...block.matchAll(/\bt:'([^']+)'/g)].map(x=>x[1]);
      const actual=g.practice(id).slips[0].steps.map(x=>x.t);
      assert.deepEqual(actual,expected,id+' must follow source text');
    }
  }finally{g.close();}
});
test('instant coffee must actually wait thirty seconds; practice patience stays frozen',()=>{
  const g=createGame();try{
    let s=g.practice('instcoffee');const initial=s.dayLeft,pat=s.orders[0].pat;
    g.action('brew',undefined,1);g.action('brew',undefined,1);g.action('brew',undefined,1);
    s=g.snapshot();assert.equal(s.slips[0].waitLeft,30);assert.equal(cupVisual(s.slips[0]).fill,0);
    assert.equal(g.action('pack',undefined,1).ok,false);
    for(let i=0;i<15;i++)g.tick(1);
    s=g.snapshot();assert.equal(s.slips[0].waitLeft,15);assert.equal(cupVisual(s.slips[0]).fill,.5);
    assert.equal(g.action('pack',undefined,1).ok,false);
    for(let i=0;i<15;i++)g.tick(1);
    s=g.snapshot();assert.equal(s.dayLeft,initial);assert.equal(s.orders[0].pat,pat);
    assert.equal(cupVisual(s.slips[0]).fill,1);assert.equal(g.action('pack',undefined,1).ok,true);
    assert.equal(g.action('pack',undefined,1).delivered,true);
  }finally{g.close();}
});
