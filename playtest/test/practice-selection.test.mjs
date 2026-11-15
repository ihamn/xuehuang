import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../lua-bridge.mjs';
import {chooseCup,stationSlip} from '../kitchen-visuals.js';

test('each original recipe can be practised as one untimed cup',()=>{
  const g=createGame();try{
    for(const recipe of ['dryice','instcoffee','qilin','bromine','newton','peach']){
      let s=g.practice(recipe);assert.equal(s.slips.length,1);assert.equal(s.slips[0].recipe,recipe);assert.equal(s.orders[0].need,1);
      const initial={day:s.day,dayLeft:s.dayLeft,totalLeft:s.totalLeft,pat:s.orders[0].pat,rentPaid:s.rentPaid};
      for(let i=0;i<120;i++)g.tick(1);
      s=g.snapshot();for(const key of ['day','dayLeft','totalLeft','rentPaid'])assert.equal(s[key],initial[key]);assert.equal(s.orders[0].pat,initial.pat);
      let count=0;
      while(!s.practiceComplete&&count++<60){const cup=s.slips[0];assert.ok(cup);if(cup.waitLeft>0){for(let i=0;i<30;i++)g.tick(1);s=g.snapshot();continue;}assert.equal(g.action(cup.ready?'pack':cup.next.st,undefined,cup.id).ok,true);s=g.snapshot();}
      assert.equal(s.practiceComplete,true,recipe);assert.equal(s.served,1);assert.equal(s.slips.length,0);
    }
    const normal=g.start();assert.equal(normal.practice,undefined);assert.equal(normal.practiceComplete,false);g.tick(1);assert.ok(g.snapshot().dayLeft<normal.dayLeft);
  }finally{g.close();}
});
test('explicit cup input never falls back to another cup or another station',()=>{
  const g=createGame();try{
    g.start();g.run("local O=require('order');O.setRng(function()return .01 end);O.spawn(G.s);O.spawn(G.s);require('kitchen').refreshSlots(G.s)");
    const before=g.snapshot();assert.equal(before.slips.length,2);
    assert.equal(g.action('shake',undefined,2).ok,true);
    let s=g.snapshot();assert.equal(s.slips[0].steps[0].ok,false);assert.equal(s.slips[1].steps[0].ok,true);
    assert.equal(chooseCup(s,2).id,2);assert.equal(stationSlip(s,'shake',2).id,2);
    assert.equal(g.action('brew',undefined,2).ok,false);assert.equal(g.action('shake',undefined,999).ok,false);
    s=g.snapshot();assert.equal(s.slips[0].steps[0].ok,false);assert.equal(s.slips[1].next.done,0);
    assert.equal(stationSlip(s,'brew',2),undefined);
    assert.equal(chooseCup({...s,slips:s.slips.filter(c=>c.id!==2)},2),undefined,'removed cup requires an explicit new selection');
  }finally{g.close();}
});
