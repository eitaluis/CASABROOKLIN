import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadKhufuVisual,KHUFU_PACE} from '../src/khufu-visual.mjs';
// Headless Three.js: decode image metadata in a stub, but parse the true buffers/skin/clips.
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const root=new T.Group(),loader=new GLTFLoader();
const bytes=await readFile(new URL('../assets/models/khufu/khufu-private-v2.glb',import.meta.url));
let imported;
const view=await loadKhufuVisual(T,root,{loadAsync:async()=>{
 imported=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 return imported;
}});
assert.equal(view.pace,KHUFU_PACE);assert.equal(imported.animations.length,4);
const ankle=root.getObjectByName('FootL')??root.getObjectByName('Foot.L');
assert(ankle);
const world=()=>{root.updateMatrixWorld(true);return ankle.getWorldPosition(new T.Vector3());};
const first=world(),frames=[];
for(let i=0;i<30;i++){
 view.update(1/30,{heading:0},KHUFU_PACE/30);
 frames.push(world());
}
assert(frames.some(p=>Math.abs(p.z-first.z)>.04));
assert(frames.every(p=>[p.x,p.y,p.z].every(Number.isFinite)));
const height=root.children[0].position.y;
assert(height<.001&&height>-.026);
for(let i=0;i<18;i++)view.update(1/30,{heading:Math.PI/2},0);
assert(Math.abs(root.children[0].rotation.y-Math.PI/2)<.001);
assert(Math.abs(root.children[0].position.y)<.001);
console.log('Exact GLB parsed by Three 0.165: walk animates rig, correct heading, correction fades when stationary.');
