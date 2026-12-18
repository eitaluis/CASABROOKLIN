import assert from 'node:assert/strict';
import {stairBelow} from '../src/stair-gait.mjs';
import {CMU_STAIR_SOURCE,CMU_CYCLE_SECONDS,sampleCmuAscent,cmuStairCadence} from '../src/cmu-stair-ascent.mjs';
assert.equal(CMU_STAIR_SOURCE,'CMU #83-34');
assert(CMU_CYCLE_SECONDS>1.65&&CMU_CYCLE_SECONDS<1.85);
const m={stair:true,centerX:0,width:2,bottomY:0,topY:2,startZ:0,endZ:4,treads:10};
assert.equal(stairBelow({x:0,y:1,z:2},{x:0,z:1},[m]).treadDepth,.4);
assert.equal(stairBelow({x:0,y:1,z:2},{x:0,z:-1},[m]).direction,'down');
assert.equal(stairBelow({x:0,y:1,z:2},{x:0,z:1},[{...m,stair:false}]),null);
assert(cmuStairCadence(2.2,.4)>cmuStairCadence(1.4,.4)+.2);
assert(cmuStairCadence(5,.4)<=1.78);
const L=Array.from({length:64},(_,i)=>sampleCmuAscent(i/64,0,[])[1]);
const R=Array.from({length:64},(_,i)=>sampleCmuAscent(i/64,1,[])[1]);
assert(Math.max(...L)-Math.min(...L)>.16);
assert(Math.max(...R)-Math.min(...R)>.16);
assert(Math.abs(L.indexOf(Math.max(...L))-R.indexOf(Math.max(...R)))>20);
for(const side of [0,1]){
 const a=sampleCmuAscent(.0001,side,[]),b=sampleCmuAscent(.9999,side,[]);
 assert(a.every((v,i)=>Math.abs(v-b[i])<.002),'loop seam');
}
console.log('CMU alternating stance, smooth loop seam, fast cadence cap, and authored stair support passed.');
