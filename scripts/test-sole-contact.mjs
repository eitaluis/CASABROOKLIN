import fs from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createImportedResidents} from '../src/imported-house-residents.js';
import {createSoleContact} from '../src/sole-contact.mjs';
import assert from 'node:assert/strict';
globalThis.self=globalThis;
const source=()=>{let l=new GLTFLoader();l.register(()=>({name:'NO_TEXTURES',loadTexture:()=>Promise.resolve(null)}));return l;};
const load=async url=>{let b=fs.readFileSync('assets/models/house-npcs/'+url.pathname.split('/').pop());return {ok:true,arrayBuffer:()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};};
function min(group){group.updateWorldMatrix(true,false);group.updateMatrixWorld(true);let v=new THREE.Vector3(),lower=Infinity;group.traverse(mesh=>{if(mesh.isSkinnedMesh)for(let i=0;i<mesh.geometry.attributes.position.count;i++){mesh.getVertexPosition(i,v);mesh.localToWorld(v);lower=Math.min(lower,v.y);}});return lower;}
const names=['Nadia','Amir','Leila','Ibrahim','Omar','Hana','Salim','Rami','Tariq','Zara','Farid','Nabil','Jaz','Yasmin','Layla','Maya','Mina','Sami','Nour','Samir'];
const results={};
const versions={after:createImportedResidents};
if(process.env.BASELINE_NPCS)versions.before=(await import(process.env.BASELINE_NPCS)).createImportedResidents;
for(let [label,ctor] of Object.entries(versions)){
const actors=ctor(THREE,false,{assetFetch:load,loaderFactory:source});
results[label]={};
for(let name of names){
 for(let i=0;i<60&&!actors.loadedActor(name);i++){actors.warmActor(name);await new Promise(r=>setTimeout(r,10));}
 const group=actors.loadedActor(name);if(!group)continue;
 const room={group:new THREE.Group()},n={name,activity:'talk',zone:'training'};
 actors.draw(room,n,{x:0,y:16.875,z:0,yaw:0,time:1.2,distance:1});
 const angles=[];group.traverse(b=>{if(b.isBone&&/^(LeftFoot|RightFoot|Bip02_[LR]_Foot)$/i.test(b.name))angles.push(b.getWorldQuaternion(new THREE.Quaternion()).toArray().map(n=>+n.toFixed(4)));});
 results[label][name]={min:+(min(group)-16.875).toFixed(4),angles};
}
}
let checked=0;for(let name of names){if(!results.after[name])continue;checked++;console.log(name,'old floor',results.before?.[name]?.min,'new floor',results.after[name].min);assert(Math.abs(results.after[name].min)<.035);}
assert(checked>=18);
const b=fs.readFileSync('assets/models/training-shabti-terracotta.glb');const gl=await source().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');const root=gl.scene;root.scale.setScalar(1.78);const actor=new THREE.Group();actor.position.y=16.875;actor.add(root);const sole=createSoleContact(THREE,root);
const m=new THREE.AnimationMixer(root);for(let name of ['sword_idle','sword_block','walk_formal_loop']){
const clip=gl.animations.find(x=>x.name===name);m.stopAllAction();m.clipAction(clip).play();
let old=0,after=0;for(let i=0;i<20;i++){root.position.y=0;m.setTime(i/20*clip.duration);old=Math.max(old,Math.abs(min(root)-16.875));root.position.y+=sole.correction(.14);after=Math.max(after,Math.abs(min(root)-16.875));}
console.log(name,'max ground error old',old.toFixed(4),'new',after.toFixed(4));assert(after<.04);}
