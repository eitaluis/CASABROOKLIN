import assert from 'node:assert/strict';
import {createIOSFrameGate,createIOSEntryGate} from '../src/ios-entry.mjs';
for(const hz of [60,90,120]){
 const gate=createIOSFrameGate(),entry=createIOSEntryGate();
 let drawn=0,openAt,extraAt;
 for(let i=0;i<3*hz;i++){
  const now=i*1000/hz;
  if(!gate.run(now))continue;
  drawn++;
  const a=entry.advance(now);
  if(a.ready){assert.equal(openAt,undefined);openAt=now;assert.equal(drawn,4);}
  if(a.optional){assert.equal(extraAt,undefined);extraAt=now;assert(drawn>=45);}
 }
 assert(drawn>=89&&drawn<=91,`${hz}hz: ${drawn}`);
 assert(openAt>=90&&extraAt>=1800);
 gate.reset();assert.equal(gate.run(0),true);
}
const gate=createIOSFrameGate();assert.equal(gate.run(NaN),false);
assert.equal(gate.run(0),true);assert.equal(gate.run(16),false);
console.log('Apple frame pacing, four-frame entry and stable-frame threshold passed.');
