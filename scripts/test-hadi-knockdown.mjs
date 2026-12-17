import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {buildHaDiFall,HA_DI_FALL_ID,HA_DI_FALL_SECONDS} from '../src/hadi-knockdown.mjs';
globalThis.ProgressEvent??=class extends Event{};
globalThis.createImageBitmap??=async()=>({width:4,height:4,close(){}});
globalThis.self??=globalThis;
const originalFetch=globalThis.fetch;
globalThis.fetch=async (url,opt)=>String(url).startsWith('file:')
  ? new Response(await readFile(new URL(url))) : originalFetch(url,opt);
for(const asset of ['horus-ara-silhouette.glb','house-npcs/walt.glb']){
  const bytes=await readFile(new URL('../assets/models/'+asset,import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const clip=await buildHaDiFall(THREE,scene);
  assert.equal(clip.name,HA_DI_FALL_ID);
  assert.equal(clip.duration,HA_DI_FALL_SECONDS);
  assert(clip.tracks.length>=49);
  assert(clip.tracks.every(t=>!/^root\./i.test(t.name)));
  const position=clip.tracks.filter(t=>t.name.endsWith('.position'));
  assert.equal(position.length,1);
  for(let i=0;i<position[0].values.length;i+=3){
    assert.equal(position[0].values[i],position[0].values[0]);
    assert.equal(position[0].values[i+2],position[0].values[2]);
  }
  const mixer=new THREE.AnimationMixer(scene),action=mixer.clipAction(clip);action.play();
  const hip=scene.getObjectByName('Hips'),head=scene.getObjectByName('Head');
  function sample(t){
    action.time=t;mixer.update(0);
    return [hip,head].map(b=>b.getWorldPosition(new THREE.Vector3()).y);
  }
  const floor=sample(.67),rest=sample(2.69);
  assert(floor[0]<.24&&floor[1]<.48, JSON.stringify({asset,floor}));
  assert(rest[0]>.70&&rest[1]>1.33,JSON.stringify({asset,rest}));
  console.log(asset,clip.tracks.length,'tracks',floor,rest);
}
