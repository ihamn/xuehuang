import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {RoastingFire} from '../assets/roasting-fire.js';
import {ICE_CREAM_NOZZLE,FIRE_PRESENT_POSITION} from '../kitchen-visuals.js';

test('machine jet begins at the outlet and reaches the presented cone after layout rotation',()=>{
 const parent=new THREE.Group();parent.position.set(1.4,0,-2);parent.rotation.y=-Math.PI/2;
 const fire=new RoastingFire(parent),nozzle=new THREE.Vector3(...ICE_CREAM_NOZZLE),mouth=new THREE.Vector3(...FIRE_PRESENT_POSITION).add(new THREE.Vector3(0,.145,0));
 fire.update(1000,{mouth,nozzle,intensity:1});parent.updateMatrixWorld(true);
 const actualStart=fire.jet.group.getWorldPosition(new THREE.Vector3());
 assert.ok(actualStart.distanceTo(parent.localToWorld(nozzle.clone()))<1e-6);
 const end=fire.jet.group.localToWorld(new THREE.Vector3(0,1,0));
 assert.ok(end.distanceTo(parent.localToWorld(mouth.clone()))<.005,'jet must contact cone mouth');
 assert.ok(nozzle.y>mouth.y,'machine sprays down from its existing outlet');
 fire.hide();assert.equal(fire.root.visible,false);assert.equal(fire.light.intensity,0);
});
test('runtime equipment retains the centre dispensing lever for the fire action',()=>{
 const glb=fs.readFileSync(new URL('../assets/equipment.glb',import.meta.url));
 const json=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString());
 assert.ok(json.nodes.some(n=>n.name?.startsWith('ICE_CREAM_LEVER_01')));
});
