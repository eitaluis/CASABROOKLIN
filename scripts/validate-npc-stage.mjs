// Both pilots run in the same population, even when Carter changes rooms mid-task.
// Use: node scripts/validate-npc-stage.mjs /path/to/three.module.mjs
import assert from "node:assert/strict";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {createHousePopulation} from "../src/house-population.js";

const THREE=await import(pathToFileURL(resolve(process.argv[2])).href);
for(const isTouchDevice of [false,true]){
 const roomRoots={library:new THREE.Group(),training:new THREE.Group()};
 const interactables=[],house=createHousePopulation({THREE,roomRoots,isTouchDevice,interactables});
 house.ensure('library');house.ensure('training');
 const studyAt=new THREE.Vector3(3.19,-17.4,.73),courtAt=new THREE.Vector3(-29,16.875,-8.8);
 let time=0;
 function tick(room,duration,status={}){
  for(let t=0;t<duration;t+=1/30){
   time+=1/30;house.update(room,time,room==='library'?studyAt:courtAt,status);
  }
  return house.getStatus();
 }
 assert.equal(tick('library',.8).expression.Mina.mode,'notice');
 const mina=interactables.find(i=>i.name==='Mina');
 assert(mina.isAvailable());
 assert.match(mina.onInteract(),/sinais com o dedo, Carter/);
 const reply=tick('library',1);
 assert.equal(reply.expression.Mina.mode,'reply');
 assert(reply.expression.Mina.gesture>.55);
 assert.equal(reply.ambientPractice.length,0);
 const tempStudy=reply.expression.Mina.studyTime;
 let court=tick('training',1.6);
 assert.deepEqual(court.expression,{});
 assert(!mina.isAvailable());
 assert(court.ambientPractice[0].impacts>=1);
 court=tick('training',2.2);
 assert(court.ambientPractice[0].broken);
 const course=tick('training',2,{challengeActive:true});
 assert.equal(course.visible,0);assert.equal(course.ambientPractice.length,0);
 const restored=tick('library',.65);
 assert.notEqual(restored.expression.Mina.mode,'reply');
 assert(restored.expression.Mina.studyTime>=tempStudy);
 assert.equal(restored.ambientPractice.length,0);
 assert.equal(tick('training',.85).ambientPractice[0].broken,true,"leaving room/class does not resurrect the ambient target early");
 console.log(isTouchDevice?'touch':'desktop','both pilots coherent across room/class transitions');
}
