// Usage: node scripts/validate-ambient-practice.mjs /path/to/three.module.mjs
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {createAmbientPracticeClock,sampleAmbientPractice,PRACTICE_CONTACT_REACH} from "../src/ambient-practice.mjs";
import {createHousePopulation} from "../src/house-population.js";
const T=await import(pathToFileURL(resolve(process.argv[2])).href);
const events=[
 [.05,0,false,"approach"],[.85,0,false,"ready"],[1.23,1,false,"strike"],
 [1.76,1,false,"guard"],[2.37,2,false,"strike"],[2.89,2,false,"guard"],
 [3.51,3,true,"breaking"],[5.2,3,true,"between-bouts"],[6.66,0,false,"approach"]
];
for(const [time,hits,broken,state] of events){
 const v=sampleAmbientPractice(time);
 assert.equal(v.impacts,hits);assert.equal(v.broken,broken);assert.equal(v.state,state);
 assert(Number.isFinite(v.tipDepth));
}
const contact=sampleAmbientPractice(1.23);
assert.equal(contact.strike,1);
assert(Math.abs(contact.tipDepth-(1.6-contact.studentAdvance-contact.shabtiAdvance-.13))<1e-8);
assert(contact.tipDepth<=PRACTICE_CONTACT_REACH);
assert.equal(sampleAmbientPractice(4.5,2.8).impacts,0,"out-of-reach pose cannot deal damage");
const clock=createAmbientPracticeClock();
assert.equal(clock.update(0,true),0);
assert.equal(clock.update(.05,true),.05);
clock.update(.1,false);
assert.equal(clock.update(500,true),.05,"no catchup after an official class or room exit");
for(const isTouchDevice of [false,true]){
 const roomRoots={training:new T.Group()},interactables=[];
 const world=createHousePopulation({THREE:T,roomRoots,interactables,isTouchDevice});
 world.ensure("training");
 const timeStep=isTouchDevice?1/30:1/60;
 const update=(time,status={})=>world.update("training",time,null,status);
 let foundBreak=false,fragments=null,lastFrame;
 const m=new T.Matrix4(),size=new T.Vector3(),origin=new T.Vector3();
 const readFragments=()=>{
  const mesh=roomRoots.training.children[0].children.find(v=>v.name.endsWith("taper"));
  let count=0;
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,m);origin.setFromMatrixPosition(m);size.setFromMatrixScale(m);
   if(Math.abs(origin.x+30.1)<.62&&Math.abs(origin.z+5.1)<.60&&size.z<.076&&size.x<.102&&size.y<.17)count++;
  }
  return count;
 };
 for(let dt=0;dt<=5;dt+=timeStep){
  update(dt);
  const [tariq]=world.getStatus().ambientPractice;
  lastFrame=tariq;
  if(tariq.state==="breaking"&&!foundBreak){foundBreak=true;fragments=readFragments();}
 }
 assert(foundBreak);
 assert(fragments>=7,"visual break draws seven existing batched tapered shards");
 assert(lastFrame.broken);
 assert.equal(world.getStatus().ambientPractice.length,isTouchDevice?2:3);
 update(7,{challengeActive:true});
 assert.equal(world.getStatus().visible,0);assert.equal(world.getStatus().ambientPractice.length,0);
 update(35,{targetPracticeActive:true});
 assert.equal(world.getStatus().visible,0);assert.equal(world.getStatus().ambientPractice.length,0);
 update(60);
 assert(world.getStatus().ambientPractice[0].broken,"resumption keeps prior bout outcome until reset window");
 assert(world.getStatus().activities.some(n=>n.name==="Tariq"));
}
console.log("Ambient training: closing distance, measured contact, three damage events, stagger, rendered fragments, reset between bouts and official class isolation (desktop/touch).");
