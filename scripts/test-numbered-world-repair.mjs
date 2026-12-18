import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createSpellProps} from '../src/spell-props.js';
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const roomRoots={arsenal:new THREE.Group(),infirmary:new THREE.Group(),hall:new THREE.Group()},outdoors=new THREE.Group();
const add=(root,name,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.27,.27,.3));m.name=name;m.position.set(x,y,z);root.add(m);return m;};
const scroll=add(roomRoots.arsenal,'Rolo de papiro em uso',0,.9,2);
const wall=add(roomRoots.arsenal,'Parede',0,0,3);
const staff=add(roomRoots.arsenal,'Cajado pronto para retirar',0,0,1);
const deco=add(roomRoots.infirmary,'Frasco de tintura',0,.9,2);
const pickup=add(roomRoots.infirmary,'Frasco de cura de Jaz',0,0,1);
const crate=add(outdoors,'caixote industrial de madeira',2,.2,4);
let zone='arsenal',energy=100,blocked=false,los=true,position=v(0,0,0),forward=v(0,0,1);
const readPlayer=()=>({zone,position,forward}),messages=[],colliders=[],interactables=[];
const w=createSpellProps({THREE,roomRoots,outdoors,zones:{hall:{base:0}},colliders,interactables,crateModels:[crate],
 readPlayer,lineClear:()=>los,spendEnergy:n=>{if(energy<n)return false;energy-=n;return true;},canSpendEnergy:n=>energy>=n,
 blocked:()=>blocked,onMessage:m=>messages.push(m)});
['arsenal','infirmary','dock','hall'].forEach(z=>w.ensure(z)); w.ensure('arsenal');
assert.equal(w.status().filter(p=>p.zone==='arsenal').length,1);
assert.equal(w.status().filter(p=>p.zone==='infirmary').length,1);
function breakHere(){
 const aim=w.findHaDiTarget(readPlayer());assert(aim);assert(w.applyHaDi(aim));assert(!w.applyHaDi(aim));w.update(2.3);
 const t=w.getHiNehmTargets(readPlayer());assert.equal(t.length,1);return t[0];
}
const a=breakHere();assert(!scroll.visible);assert(staff.visible&&wall.visible);
los=false;assert.equal(w.getHiNehmTargets(readPlayer()).length,0);assert(!w.applyHiNehm(a, readPlayer()).ok);
los=true;assert(w.applyHiNehm(a,readPlayer()).ok);assert(!w.applyHiNehm(a,readPlayer()).ok);assert.equal(energy,100);
zone='infirmary';w.update(.1);assert.equal(energy,100);assert.equal(w.getHiNehmTargets(readPlayer()).length,0);
zone='arsenal';assert(w.applyHiNehm(w.getHiNehmTargets(readPlayer())[0],readPlayer()).ok);w.update(1.1);
assert.equal(energy,84);assert(scroll.visible);assert.deepEqual(scroll.position.toArray(),[0,.9,2]);assert.equal(messages.length,1);
assert(!w.applyHiNehm(a,readPlayer()).ok);
zone='infirmary';const f=breakHere();assert(!deco.visible&&pickup.visible);blocked=true;assert(!w.applyHiNehm(f,readPlayer()).ok);
blocked=false;energy=15;assert(!w.applyHiNehm(f,readPlayer()).ok);
energy=50;assert(w.applyHiNehm(f,readPlayer()).ok);w.update(1.1);assert.equal(energy,34);assert(deco.visible);
zone='hall';position=v(3.45,0,5.2);const target=w.findHaDiTarget(readPlayer());assert.equal(target.id,'hall-supply-crate-east');
const box=w.fireTargets('hall').find(p=>p.key===target.id);
assert(box.onFire()); w.update(3.25);w.update(.43);
const [burn]=w.getHiNehmTargets(readPlayer());assert(burn);
assert(w.applyHiNehm(burn,readPlayer()).ok);w.update(1.1);assert.equal(energy,18);
assert(w.status().find(p=>p.id===target.id).solid);
console.log('Passed approved props and exclusions; HA-DI and A’MAX breaks; line of sight; cancel on room change; exact restore and one charge.');
