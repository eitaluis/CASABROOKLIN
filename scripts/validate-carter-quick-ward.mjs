import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createProtectionSystem} from '../src/protection-system.js';

const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
camera.position.set(0,2,4);
let t=0,pose=false,weight=0,available=36,elapsedSeen=0;
const forward=new THREE.Vector3(0,0,-1);
const position=new THREE.Vector3(2,13,4);
const hand=position.clone().add(new THREE.Vector3(.12,1.25,-.48));
const character={
  height:1.75,
  setProtectionPose(on){pose=on},
  setProtectionPoseWeight(w,elapsed){weight=w;elapsedSeen=elapsed},
  getHandWorldPosition(side,v){return v.copy(hand)},
  getHandWorldQuaternion(side,q){return q.identity()}
};
const ward=createProtectionSystem({THREE,scene,character,camera,now:()=>t,
  controller:{getPosition:()=>position,getForward:()=>forward},
  canSpendEnergy:e=>available>=e,spendEnergy(e){available-=e;return true;}});
const mesh=scene.getObjectByName('Aro · fio de ouro');
const arc=scene.getObjectByName('Impacto · trecho do aro');
assert(!ward.isActive);
assert(ward.activate().success&&pose&&ward.isActive);
assert.equal(available,18);
assert(!ward.activate().success);
assert.equal(available,18);
t=200;ward.update();
assert.equal(weight,1);assert.equal(elapsedSeen,200);assert(mesh.material.opacity>.9);
assert(Math.abs(mesh.geometry.parameters.radius-.77)<1e-8);
assert(ward.tryBlockHit({attacker:{x:6,z:1}}));ward.update();
assert(arc.visible && arc.material.opacity>.8);
t=348;ward.update();assert(!arc.visible);
t=819;assert(ward.tryBlockHit({}));
t=820;assert(!ward.tryBlockHit({}));assert(!pose);assert(!scene.getObjectByName('CarterQuickGoldProtection').visible);
t=1299;assert(!ward.activate().success);
t=1300;assert(ward.activate().success);assert.equal(available,0);
t=2600;ward.update();assert(!ward.activate().success);assert.equal(available,0);
ward.dispose();assert.equal(scene.children.length,0);
console.log('Unchanged 820 ms window, 480 ms cooldown and 18 energy; compact ring, directional impact and clean expiry.');
