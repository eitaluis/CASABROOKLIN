import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createDuelBoundaryImpact,isWithinFrontWard} from '../src/ward-field.mjs';
import {frontWardContactUV} from '../src/ward-front-hex.mjs';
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
const mesh=scene.getObjectByName('N’Dah · disco hexagonal dourado frontal');
const u=mesh.material.uniforms;
const verts=mesh.geometry.getAttribute('position');let min=Infinity,max=-Infinity;
for(let i=0;i<verts.count;i++){min=Math.min(min,verts.getZ(i));max=Math.max(max,verts.getZ(i));}
assert(min>.65&&max<1.01,'the shallow geometry is front only, never surrounding the caster');
assert.deepEqual(frontWardContactUV(0,0,Math.PI/3),[0,0]);
const [sx,sy]=frontWardContactUV(.9,.75,Math.PI/3);assert(sx>0&&sy>0&&Math.hypot(sx,sy)<=.9100001);
assert(!ward.isActive);
assert(ward.activate().success&&pose&&ward.isActive);
assert.equal(available,18);
assert(!ward.activate().success);
assert.equal(available,18);
t=200;ward.update();
assert.equal(weight,1);assert.equal(elapsedSeen,200);assert(u.amount.value>.9);
const front={x:2.5,z:2},side={x:4,z:4},back={x:2,z:5};
assert(isWithinFrontWard(position,forward,front));
assert(!isWithinFrontWard(position,forward,side)&&!isWithinFrontWard(position,forward,back));
assert(!ward.tryBlockHit({attacker:back})&&!ward.tryBlockHit({attacker:side})&&!ward.tryBlockHit({}));
assert(ward.tryBlockHit({attacker:front,contact:{y:14.35}}));ward.update();
assert(u.hitAmount.value>.95 && u.contact.value.x<0 && u.contact.value.y>0);
forward.set(1,0,0);ward.update();
assert(!ward.tryBlockHit({attacker:front})&&ward.tryBlockHit({attacker:side}));
assert(Math.abs(mesh.rotation.y-Math.PI/2)<1e-8);
t=721;ward.update();assert.equal(u.hitAmount.value,0);
t=819;assert(ward.tryBlockHit({attacker:side}));
t=820;assert(!ward.tryBlockHit({attacker:side}));assert(!pose);assert(!scene.getObjectByName('CarterQuickFrontProtection').visible);
t=1299;assert(!ward.activate().success);
t=1300;assert(ward.activate().success);assert.equal(available,0);
t=2600;ward.update();assert(!ward.activate().success);assert.equal(available,0);
ward.dispose();assert.equal(scene.children.length,0);

const boundary=createDuelBoundaryImpact({THREE,scene});
assert(scene.children.every(m=>!m.visible));
const center={x:20,y:13,z:-15};
assert(boundary.strike({center,radius:3,point:{x:23,y:14.12,z:-15}}));
const lit=scene.children.find(m=>m.visible);assert(lit);
lit.updateMatrixWorld(true);
const middle=lit.getWorldPosition(new THREE.Vector3());
assert(Math.abs(lit.rotation.y-Math.PI/2)<1e-6);
assert(Math.abs(middle.x-23)<.15,'arc centered on exact contact');
const surface=lit.children[0].geometry;surface.computeBoundingSphere();
const span=surface.boundingSphere.radius;
assert(span<1.1,'do not light the full 6 m diameter');
boundary.update(.55);assert(lit.visible);
boundary.update(.04);assert(scene.children.every(m=>!m.visible));
boundary.dispose();assert.equal(scene.children.length,0);
console.log('Front-only guard, rotation, hit direction, unchanged 820/480 ms and energy; temporary localized duel ripple passed.');
