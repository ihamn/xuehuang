import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {STATIONS} from '../kitchen-visuals.js';

test('front counter cup and drawer share a position and move toward the staff aisle',()=>{
 const glb=fs.readFileSync(new URL('../assets/equipment.glb',import.meta.url));
 const data=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString());
 const nodes=data.nodes.map(n=>{const o=new THREE.Object3D();o.name=n.name||'';if(n.matrix){o.matrix.fromArray(n.matrix);o.matrix.decompose(o.position,o.quaternion,o.scale);}else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);}return o;});
 data.nodes.forEach((n,i)=>n.children?.forEach(j=>nodes[i].add(nodes[j])));
 const root=new THREE.Group();data.scenes[data.scene||0].nodes.forEach(i=>root.add(nodes[i]));root.updateMatrixWorld(true);
 const drawer=root.getObjectByName('Sealer_CUP_DRAWER_Y');assert.ok(drawer);
 const frame=new THREE.Group();frame.position.set(1.4,0,-2);frame.rotation.y=-Math.PI/2;frame.updateMatrixWorld(true);
 const cup=frame.localToWorld(new THREE.Vector3(...STATIONS.pack.position));
 const carrier=drawer.getWorldPosition(new THREE.Vector3());
 assert.ok(Math.hypot(cup.x-carrier.x,cup.z-carrier.z)<.002,'cup stays centred in the exported carrier');
 const extendedCup=frame.localToWorld(new THREE.Vector3(...STATIONS.pack.position).add(new THREE.Vector3(-.16,0,0)));
 assert.ok(extendedCup.z<cup.z-.15,'cup drawer opens toward the staff');
 assert.ok(Math.abs(cup.x-.15)<.002);
});
