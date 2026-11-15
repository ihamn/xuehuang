import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../lua-bridge.mjs';
import {ExteriorStream} from '../streamer.js';

function closeDay(g) {
  // Test-only clock injection, inaccessible from HTTP or product controls.
  g.run('G.s.dayLeft = 0; G.s.orders = {}; G.s.slips = {}');g.tick(.1);
  assert.equal(g.snapshot().afterwork.phase,'settlement');
}
test('serve the original dryice recipe through G.act, then settle and stroll',()=>{
  const g=createGame();try{
    g.start();g.run("require('order').setRng(function() return 0.01 end)");
    assert.equal(g.action('open').ok,false,'cannot skip an open business day');
    for(let i=0;i<4;i++)g.tick(1);
    let snap=g.snapshot();assert.equal(snap.slips[0].recipe,'dryice');
    let presses=0;
    while(g.snapshot().served===0 && presses<40){
      const sl=g.snapshot().slips[0];assert.ok(sl);
      const result=g.action(sl.ready?'pack':sl.next.st);assert.equal(result.ok,true);presses++;
    }
    assert.equal(g.snapshot().served,1);assert.ok(presses>=16,'mash still requires individual presses');
    closeDay(g);const before=g.snapshot();
    assert.equal(g.action('shake').ok,false);assert.equal(g.run("return G.startCup('dryice').ok"),false);
    assert.equal(g.action('rest').ok,true);
    const loading=g.action('exit');assert.equal(loading.ok,true);
    assert.equal(g.action('open').ok,false,'door readiness gate');
    assert.equal(g.action('loaded',loading.request).ok,true);
    assert.equal(g.action('open').ok,false,'cannot open shop from the river');
    for(let i=0;i<600;i++)g.tick(1);
    const after=g.snapshot();for(const k of ['money','rentPaid','rentDebt','score','day','dayLeft','totalLeft'])assert.equal(after[k],before[k],k+' freezes');
    assert.equal(after.dayStats.length,1,'one rent charge per day');
    assert.equal(g.action('return').ok,true);assert.equal(g.snapshot().afterwork.phase,'shop');
    g.tick(1);assert.equal(g.snapshot().day,1,'return does not auto-open');
    assert.equal(g.action('open').ok,true);assert.equal(g.snapshot().day,2);
    assert.equal(g.action('open').ok,false,'double click cannot skip another day');
  }finally{g.close();}
});
test('cancel, retry, stale completion and load failure',()=>{
  const g=createGame();try{
    g.start();closeDay(g);g.action('rest');const first=g.action('exit');
    assert.equal(g.action('cancel').ok,true);const second=g.action('exit');
    assert.equal(g.action('loaded',first.request).ok,false);
    assert.equal(g.action('failed',first.request).ok,false,'stale failure must not cancel retry');
    assert.equal(g.snapshot().afterwork.phase,'loading');
    assert.equal(g.action('failed',second.request).ok,true);
    const third=g.action('exit');assert.equal(g.action('loaded',third.request).ok,true);
    g.action('return');assert.equal(g.snapshot().afterwork.assets,'work');
  }finally{g.close();}
});
test('last night remains available and cannot produce a sixth day',()=>{
  const g=createGame();try{
    g.start('quick');closeDay(g);assert.equal(g.snapshot().ended,true);
    g.action('rest');const request=g.action('exit');g.action('loaded',request.request);
    assert.equal(g.snapshot().afterwork.phase,'outdoors');g.action('return');
    assert.equal(g.action('open').ok,false);g.reset();assert.equal(g.snapshot().started,false);
  }finally{g.close();}
});
test('legacy UI remains opt-out and normal day progression still works',()=>{
  const g=createGame();try{
    g.run("G.newGame('fast');G.s.dayLeft=0;G.tick(.1)");
    assert.equal(g.snapshot().afterwork,undefined);assert.equal(g.action('open').ok,true);
  }finally{g.close();}
});
test('exterior attaches once, releases on return, disposes stale async results',async()=>{
  const pending=[],attached=[],disposed=[];
  const stream=new ExteriorStream({load:()=>new Promise(resolve=>pending.push(resolve)),attach:o=>attached.push(o),dispose:o=>disposed.push(o)});
  const first=stream.request();stream.unload();const second=stream.request();
  pending[0]('stale');assert.equal(await first,false);assert.deepEqual(disposed,['stale']);
  pending[1]('full');assert.equal(await second,true);assert.deepEqual(attached,['full']);
  stream.unload();stream.unload();assert.deepEqual(disposed,['stale','full']);assert.equal(stream.current,null);
});
