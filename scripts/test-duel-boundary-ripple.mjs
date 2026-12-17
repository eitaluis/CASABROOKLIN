import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createDuelBoundaryRipple} from '../src/ward-boundary-ripple.mjs';
const T=await import(pathToFileURL(resolve(process.argv[2])).href);
for(const mobile of [false,true]){
 const scene=new T.Scene(),wave=createDuelBoundaryRipple({THREE:T,scene,mobile});
 assert.equal(scene.children.length,mobile?2:4);
 const count=()=>scene.children.filter(x=>x.visible);
 assert.equal(wave.strike({center:{x:4,y:1,z:10},radius:2,point:{x:8,y:2.12,z:10}}),true);
 let [entry]=count();assert.equal(count().length,1);
 assert(Math.abs(entry.position.x-6.018)<1e-7);assert.equal(entry.position.z,10);assert.equal(entry.position.y,2.12);
 assert.equal(entry.children.length,1);
 assert.equal(Boolean(entry.children[0].material.uniforms.lensPhoto.value),!mobile);
 wave.update(.16);assert(entry.visible);
 assert(entry.children[0].material.uniforms.rim.value>.13);
 wave.update(.23);
 wave.update(.20);assert(!entry.visible);
 assert(!wave.strike({center:{x:4,y:1,z:10},radius:2,point:{x:4,y:2,z:10}}));
 wave.dispose();assert.equal(scene.children.length,0);
}
console.log('Local perimeter contact, growing ripple, <=.58s, desktop lens and mobile no-transmission pass.');
