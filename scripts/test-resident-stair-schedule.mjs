import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createHousePopulation} from '../src/house-population.js';
import {libraryApproachPoint} from '../src/library-approach.js';
const names=['Nour','Hana','Yasmin','Amir','Omar'],h=new THREE.Group(),l=new THREE.Group(),t=new THREE.Group();
const pts=Array.from({length:121},(_,i)=>libraryApproachPoint(i/120));
let closed=false,checks=0;
const population=createHousePopulation({THREE,roomRoots:{hall:h,library:l,training:t},transitRoot:new THREE.Group(),routeClear(a,b){
 if(Math.abs(a.x)<.1&&Math.abs(b.x)<.1&&Math.min(a.z,b.z)<-14&&Math.max(a.z,b.z)>-13){checks++;return !closed;}
 return true;
}});
const seen=new Map(names.map(n=>[n,new Set()])),prior=new Map();
let maxHop=0;
function update(time){population.update('dock',time,null,{challengeActive:false},true,{dt:.25,ready:false});}
for(let i=0;i<=4800;i++){
 update(i*.25);
 for(const n of names){
  const p=population.getResidentPose(n);assert(p,n+' invisible transit');const prev=prior.get(n);prior.set(n,p);
  seen.get(n).add(p.zone);
  if(prev){const d=Math.hypot(prev.x-p.x,prev.y-p.y,prev.z-p.z);maxHop=Math.max(maxHop,d);assert(d<.42,n+' route jump '+d);}
  if(p.zone==='archive'&&p.y<12.9){const d=Math.min(...pts.map(v=>Math.hypot(v[0]-p.x,v[1]-p.y,v[2]-p.z)));assert(d<.43,n+' left actual authored steps '+d);}
 }
}
for(const [name,zones] of seen){assert(zones.has('archive')&&zones.has('hall')&&zones.has('library')&&zones.has('training'),name+' did not cross all rooms');}
closed=true;let waiter=null,waitTime=1200;
for(let i=1;i<4800&&!waiter;i++){
 waitTime=1200+i*.25;update(waitTime);
 for(const n of names){const p=population.getResidentPose(n);if(p.gate&&p.activity==='listen'){waiter=n;break;}}
}
assert(waiter,'closed library door should pause NPC at actual gate');
const at=population.getResidentPose(waiter);
for(let i=1;i<=20;i++){update(waitTime+i*.25);const p=population.getResidentPose(waiter);assert(p.activity==='listen');assert(Math.hypot(p.x-at.x,p.y-at.y,p.z-at.z)<.01);}
closed=false;update(waitTime+5.25);const after=population.getResidentPose(waiter);assert(after.activity==='walk');assert(Math.hypot(after.x-at.x,after.y-at.y,after.z-at.z)>.05);
console.log('5 scheduled residents physically crossed all four rooms; closed door holds then resumes; max segment displacement',maxHop.toFixed(3),'m per 250ms',checks,'gate checks');
