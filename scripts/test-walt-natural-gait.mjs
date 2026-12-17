import assert from 'node:assert/strict';
import {createWaltEscort,WALT_CARVING} from '../src/walt-escort.mjs';
const e=createWaltEscort(),dt=1/60;
assert(e.request('hall',{x:WALT_CARVING[0],y:WALT_CARVING[1],z:WALT_CARVING[2]}));
let last=e.state(),stairFrames=0,runFrames=0;
for(let i=0;i<2800&&e.state().phase==='escorting';i++){
 const a=e.update(dt,{zone:last.zone,position:last.point,speed:4});
 assert(Math.hypot(a.point.x-last.point.x,a.point.y-last.point.y,a.point.z-last.point.z)<.053);
 if(a.moving&&Math.abs(a.grade)>.12&&last.segment===a.segment){assert.equal(a.pace,'walk');stairFrames++;}
 if(a.pace==='run')runFrames++;
 last=a;
}
assert(stairFrames>120&&runFrames>30);
assert.equal(e.state().phase,'arrived');
e.returnHome();
let down=0;
for(let i=0;i<2800&&e.state().phase==='returning';i++){
 const a=e.update(dt);
 if(a.grade<-.12)down++;
}
assert(down>120);assert.equal(e.state().phase,'crafting');
console.log('Smooth acceleration, portal continuity, Carter walk uphill/downhill, run only on level route.');
