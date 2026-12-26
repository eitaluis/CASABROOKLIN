import assert from 'node:assert/strict';
import {stairBelow} from '../src/stair-gait.mjs';
const stairs={stair:true,centerX:0,width:2,bottomY:0,topY:2,startZ:0,endZ:4};
const sample=(x,y,z,d=1,r=stairs)=>stairBelow({x,y,z},{x:0,z:d},[r],[]);
assert.equal(sample(0,1,2).direction,'up');assert.equal(sample(0,1,2,-1).direction,'down');
assert.equal(sample(0,1,2).grade,.5);
assert(!sample(0,1,2,1,{...stairs,stair:false}),'unmarked ramps must not engage');
assert(!sample(2,1,2));assert(!sample(0,4,2));assert(!sample(0,2,6));
assert(!stairBelow({x:0,y:1,z:2},{x:1,z:0},[stairs]));
const flight={stair:true,width:1.8,points:[{x:0,y:0,z:0},{x:0,y:0,z:1},{x:5,y:2,z:1}]};
assert(!stairBelow({x:0,y:0,z:.5},{x:0,z:1},[],[flight]),'flat landing must not engage');
assert.equal(stairBelow({x:2.5,y:1,z:1},{x:-1,z:0},[],[flight]).direction,'down');
console.log('Identified signed stair motion; rejects untagged ramps, landings, edges, other floors and transverse travel.');
const steps={stair:true,treadMode:'end',width:1.8,points:[
 {x:0,y:0,z:0},{x:0,y:.15,z:.5},{x:0,y:.30,z:1},{x:0,y:.45,z:1.5}]};
const step=stairBelow({x:0,y:.38,z:1.25},{x:0,z:1},[],[steps]);
assert.equal(step.floorAt(0,.24),.15);assert.equal(step.floorAt(0,.72),.30);assert.equal(step.floorAt(0,1.24),.45);
assert.equal(step.treadDepth,.5);
console.log('Curved-flight contact resolves each adjacent authored tread independently.');
