import assert from 'node:assert/strict';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';
import {createWaltSkeletons,BONES} from '../src/walt-skeletons.mjs';
import {partitionSkeletonSkin} from '../src/walt-skeleton-remains.mjs';
// Real existing Duznot mesh, skin and animation clips; omit texture references
// only for Node's CPU-only fixture (browser uses original materials unchanged).
const raw=readFileSync(new URL('../assets/models/house-npcs/walt-skeleton-duznot.glb',import.meta.url));
const n=raw.readUInt32LE(12),j=JSON.parse(raw.subarray(20,20+n)),bin=raw.subarray(20+n+8);
for(const mat of j.materials){delete mat.emissiveTexture;delete mat.normalTexture;delete mat.occlusionTexture;delete mat.pbrMetallicRoughness.baseColorTexture;delete mat.pbrMetallicRoughness.metallicRoughnessTexture;}
delete j.images;delete j.textures;delete j.samplers;
let json=Buffer.from(JSON.stringify(j));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const glb=Buffer.alloc(12+8+json.length+8+bin.length);glb.writeUInt32LE(0x46546c67,0);glb.writeUInt32LE(2,4);glb.writeUInt32LE(glb.length,8);glb.writeUInt32LE(json.length,12);glb.writeUInt32LE(0x4e4f534a,16);json.copy(glb,20);glb.writeUInt32LE(bin.length,20+json.length);glb.writeUInt32LE(0x004e4942,24+json.length);bin.copy(glb,28+json.length);
const model=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'');
const skin=model.scene.getObjectByProperty('isSkinnedMesh',true),parts=partitionSkeletonSkin(skin);
assert(parts.length>=14,JSON.stringify(parts.map(p=>p.part)));assert.equal(parts.reduce((s,a)=>s+a.indices.length,0),skin.geometry.index.count);
assert(parts.some(p=>p.part==='skull')&&parts.some(p=>p.part==='left-thigh')&&parts.some(p=>p.part==='right-forearm'));
const root=new T.Group(),carter=new T.Vector3(0,0,4),walt=new T.Vector3(0,0,0);let hit=0,alliedHit=0;
const portalFactory=()=>({object:new T.Group(),prepare:async()=>true,stop(){},play(){},advance(){}});
const bones=createWaltSkeletons({THREE:T,root,canStand:()=>true,allowed:()=>true,hit:()=>hit++,rival:()=>walt,rivalVisible:()=>true,hitRival:()=>{alliedHit++;return true;},portalFactory,
 loadModel:async url=>{if(url.includes('duznot'))return model;throw Error('Caster donor not required in CPU fixture');}});
assert(await bones.prepare());assert(bones.summon(walt,carter,0));
const tick=t=>{for(let e=0;e<t;e+=1/60)bones.update(1/60,carter,true);};
tick(3.9);assert.equal(bones.targets().length,3);assert.equal(bones.remainsTargets().length,0);assert.equal(bones.repair(0,1),false);
const a=bones.targets()[0],b=bones.targets()[1],c=bones.targets()[2];
assert.equal(a.health,BONES.health);
assert.equal(bones.affect(a.id,'fire',carter).remaining,1);assert(bones.snapshot().flash[a.id]>.2);
assert.equal(bones.affect(a.id,'ha-wi',carter).remaining,0);assert(!bones.targets().some(t=>t.id===a.id));assert(!bones.repair(a.id,1));
assert.equal(bones.affect(b.id,'ha-di',carter).remaining,1);assert.equal(bones.affect(b.id,'khopesh',carter).remaining,0);
assert.equal(bones.affect(c.id,'wax-guardian',carter).remaining,1);
tick(1.2);const r=bones.remainsTargets();assert.equal(r.length,2);const r0=r.find(t=>t.id===a.id),r1=r.find(t=>t.id===b.id);
assert(bones.snapshot().remains[a.id].pieces>=14);assert(bones.snapshot().remains[a.id].visible);
assert(!bones.repair(a.id,r0.version+1));assert(bones.repair(a.id,r0.version));assert(!bones.repair(a.id,r0.version));
assert(!bones.targets().some(t=>t.id===a.id));assert(!bones.alliedTargets().length);
tick(1.4);let ally=bones.alliedTargets()[0];assert(ally);assert.equal(ally.id,'ally-skeleton-'+a.id);assert.equal(ally.health,BONES.health);
assert(!bones.targets().some(t=>t.id===a.id));assert(!bones.remainsTargets().some(t=>t.id===a.id));assert.equal(bones.affect(a.id,'fire',carter),null);
walt.copy(ally.position).add(new T.Vector3(.6,0,0));tick(2.4);assert(alliedHit>0,'reconstructed ally actually walks/strikes rival');
tick(7);assert(!bones.remainsTargets().some(t=>t.id===b.id));assert(!bones.repair(b.id,r1.version));assert(!bones.snapshot().remains[b.id].visible);
console.log('Real Duznot skin '+parts.length+' anatomical parts / '+skin.geometry.index.count/3+' triangles; A’MAX/HA-WI/HA-DI/khopesh/guardian HP, flash, defeated-only version, actual ally strike, grace/fade PASS');
// Water affinity extends hostile constructs without replacing the native rig.
bones.reset();walt.set(0,0,0);carter.set(0,0,4);assert(bones.summon(walt,carter,0));tick(3.9);
const frozenBone=bones.targets()[0],initial=frozenBone.position.clone(),freezeHit=bones.affect(frozenBone.id,'ice',carter);
assert.equal(freezeHit.remaining,1);assert(Math.abs(freezeHit.freezeDuration-1.75)<1e-8);carter.set(0,0,9);
tick(1.45);assert(frozenBone.position.distanceTo(initial)<.001,'alive ice victim cannot move during restraint');
tick(1.3);assert(frozenBone.position.distanceTo(initial)>.02,'original locomotion resumes once thawed');bones.reset();
console.log('Water freeze: real animated Duznot hostile stays rooted while frozen, original locomotion resumes after 1.75 seconds PASS.');
