import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createInteriorLightContinuity} from '../src/interior-light-continuity.mjs';
const THREE=await import(pathToFileURL(resolve(process.argv[2])).href);
const world=new THREE.Scene(), room=new THREE.Group();world.add(room);
const continuity=createInteriorLightContinuity({THREE,scene:world,count:4});
for(let i=0;i<12;i++){const a=new THREE.PointLight(i<6?0xffaa70:0x91bbff,2,20,1.65);a.position.set(i*3,2,0);room.add(a);}
continuity.register(room);continuity.register(room);
assert.deepEqual(continuity.stats(),{sources:12,shaderCount:4,energy:0});
let previous=0;
for(let i=0;i<180;i++){
 continuity.update(new THREE.Vector3(8+i/16,0,0),true,1/60);
 const snap=continuity.stats();
 assert.equal(snap.shaderCount,4);
 assert(Math.abs(snap.energy-previous)<2);
 previous=snap.energy;
}
assert(previous>3);
for(let i=0;i<180;i++)continuity.update(new THREE.Vector3(8,0,0),false,1/60);
assert(continuity.stats().energy<.01);
assert.equal(room.children.filter(x=>x.visible).length,0);
console.log('Constant light budget; no same-frame geometry/light-count pop; source changes fade safely.');
