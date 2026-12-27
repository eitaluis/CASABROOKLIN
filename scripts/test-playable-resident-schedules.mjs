import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHousePopulation} from '../src/house-population.js';
const THREE=await import(pathToFileURL(resolve(process.argv[2]??'node_modules/three/build/three.module.js')).href);
for(const [selected,other,startZone] of [['carter','Sadie Kane','library'],['sadie','Carter Kane','hall']]){
 const rooms=Object.fromEntries(['hall','library','training','infirmary'].map(n=>[n,new THREE.Group()]));
 const interactables=[],house=createHousePopulation({THREE,roomRoots:rooms,activePlayerId:selected,interactables});
 const activeName=selected==='carter'?'Carter Kane':'Sadie Kane';
 assert(!interactables.some(i=>i.name===activeName));
 assert.equal(interactables.filter(i=>i.name===other).length,1);
 assert.equal(interactables.filter(i=>i.name==='Alyssa').length,1);assert.equal(interactables.filter(i=>i.name==='Amos Kane').length,1);
 assert(!house.getResidentPose(activeName));
 house.ensure(startZone);house.update(startZone,100,null,{});
 assert.equal(house.getResidentPose(other).zone,startZone);
 assert(!interactables.find(i=>i.name===other).isAvailable(),'Unloaded named asset must not offer invisible dialogue');
 const observed=new Set();for(let t=100;t<1300;t+=2){house.update(startZone,t,null,{});const pose=house.getResidentPose(other);if(pose)observed.add(pose.zone+':'+pose.activity);}
 for(const duty of ['library:read','hall:listen','training:observe','hall:walk','library:walk','training:walk'])assert(observed.has(duty),other+' '+duty);
 assert.equal(house.getStatus().namedIdentities.length,3);
}
console.log('Actual schedule controller: both selected identities exclude themselves, other has exactly one model/interactable slot and shared study/hall/training travel, additional named resident slots do not unlock legacy player.');
