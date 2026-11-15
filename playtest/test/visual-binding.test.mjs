import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../lua-bridge.mjs';
import {cupVisual,liquidTopRadius} from '../kitchen-visuals.js';
test('partial liquid surface stays inside tapered cup walls',()=>{
  for(let i=0;i<=100;i++){
    const fill=i/100,surface=-.098+.19*fill;
    const innerWall=.036+(.052-.036)*(surface+.205/2)/.205-.003;
    assert.ok(liquidTopRadius(fill)<=innerWall,'liquid protrudes at '+fill);
  }
});
test('dryice is visibly solid in an empty cup, fog starts only after adding water',()=>{
  const g=createGame();try{
    g.start();g.run("require('order').setRng(function() return 0.01 end)");for(let i=0;i<4;i++)g.tick(1);
    const visual=()=>cupVisual(g.snapshot().slips[0]);
    assert.equal(visual().fill,0);assert.equal(visual().dryice,false);assert.equal(visual().fog,false);
    g.action('shake');for(let i=0;i<6;i++)g.action('shake');
    assert.equal(visual().dryice,false);
    let event;for(let i=0;i<6;i++)event=g.action('shake');
    assert.equal(event.press,'hammer');assert.equal(event.slipId,1);assert.equal(event.recipeId,'dryice');
    assert.equal(visual().dryice,true);assert.equal(visual().fill,0);assert.equal(visual().fog,false);
    g.action('brew');assert.deepEqual(visual().add,['lemon']);assert.equal(visual().fill,0);
    g.action('brew');assert.equal(visual().fill,.7);assert.equal(visual().fog,true);
    g.action('pack');assert.equal(visual().sealed,true);assert.equal(visual().fog,false,'sealed cup does not emit open-mouth fog');assert.equal(g.snapshot().slips[0].ready,true);
    const delivery=g.action('pack');assert.equal(delivery.delivered,true);assert.equal(delivery.slipId,1);
  }finally{g.close();}
});
test('coffee extraction tool and liquid are driven by the original recipe increments',()=>{
  const g=createGame();try{
    g.start();g.run("local O=require('order');O.setRng(function() return 0.01 end);O.drinkPlan=function(n)return {{rec=require('recipes').byId('instcoffee'),n=n}}end");for(let i=0;i<4;i++)g.tick(1);
    for(let i=0;i<2;i++){const e=g.action('brew');assert.equal(e.visual.tool,'coffee');assert.equal(cupVisual(g.snapshot().slips[0]).fill,0);}
    g.action('brew');for(let i=0;i<30;i++)g.tick(1);const v=cupVisual(g.snapshot().slips[0]);assert.equal(v.fill,1);assert.equal(v.steam,true);assert.deepEqual(v.color,[90,53,29]);
  }finally{g.close();}
});
test('fire cone leaves directly and never acquires a sealing step',()=>{
  const g=createGame();try{
    g.start();g.run("local O=require('order');O.setRng(function() return 0.01 end);O.drinkPlan=function(n)return {{rec=require('recipes').byId('qilin'),n=n}}end");for(let i=0;i<4;i++)g.tick(1);
    const first=g.action('fire');assert.equal(first.visual.pulse,undefined);assert.equal(g.snapshot().served,0);
    const second=g.action('fire');assert.equal(second.visual.pulse,'flash');assert.equal(second.served,true);assert.equal(g.snapshot().served,1);assert.equal(g.snapshot().slips.length,0);
  }finally{g.close();}
});
