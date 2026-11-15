import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGame} from '../lua-bridge.mjs';
import {brewDevice,DRINK_DEVICES} from '../kitchen-visuals.js';
import {KitchenWorld} from '../kitchen-world.js';

test('coffee, green tea, spring tea and drinking water use their own physical source',()=>{
 const g=createGame();try{
  assert.equal(brewDevice(g.practice('instcoffee').slips[0]).id,'coffee');
  assert.equal(brewDevice(g.practice('newton').slips[0]).id,'greenTea');
  g.practice('peach');g.action('brew',undefined,1);g.action('brew',undefined,1);g.action('shake',undefined,1);
  assert.equal(brewDevice(g.snapshot().slips[0]).id,'springTea');assert.equal(brewDevice(g.snapshot().slips[0]).lever,'Tea_tap_lever003');
  g.practice('dryice');for(let i=0;i<13;i++)g.action('shake',undefined,1);g.action('brew',undefined,1);
  assert.equal(brewDevice(g.snapshot().slips[0]).id,'drinkingWater');
 }finally{g.close();}
});
test('moving from prep to water requires collecting the cup even though both steps use Lua brew',()=>{
 const g=createGame();try{
  g.practice('dryice');for(let i=0;i<13;i++)g.action('shake',undefined,1);g.action('brew',undefined,1);
  const sl=g.snapshot().slips[0],model={slip:sl,placement:{mode:'bench',station:'brew',device:'prep'},restTarget:new THREE.Vector3(),hands:{visible:false}};
  const kitchen=Object.create(KitchenWorld.prototype);kitchen.selectedCupId=sl.id;kitchen.models=new Map([[sl.id,model]]);
  assert.equal(kitchen.needsPickup(sl,'brew'),true);
  kitchen.pickup();kitchen.prepare(sl);
  assert.equal(model.placement.device,'drinkingWater');assert.deepEqual(model.restTarget.toArray(),DRINK_DEVICES.drinkingWater.point);
 }finally{g.close();}
});
test('four urns stay on the original production bank and drinking water stays nearer the entrance',()=>{
 const urns=['redTea','greenTea','hotWater','springTea'];
 assert.equal(new Set(urns.map(id=>DRINK_DEVICES[id].lever)).size,4);
 for(const id of urns){const p=DRINK_DEVICES[id].point;assert.ok(p[0]-2>=-3.71&&p[0]-2<=-1.89);assert.equal(1.4-p[2],1.7799999999999998);}
 const water=DRINK_DEVICES.drinkingWater;
 assert.ok(water.point[0]>DRINK_DEVICES.redTea.point[0]);
 assert.ok(Math.abs((1.4-water.point[2])-2.03)<.001);
 assert.ok(water.point[1]>1.81&&water.nozzle[1]>water.point[1]+.17);
});
