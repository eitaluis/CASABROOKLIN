import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NATURAL_IDLE_A,NATURAL_IDLE_B,playerIdleId,residentIdleMode,idlePhaseSeed} from '../src/natural-idle-policy.mjs';
const has=()=>true;
assert.equal(playerIdleId({has}),NATURAL_IDLE_A);assert.equal(playerIdleId({has,duel:true}),NATURAL_IDLE_B);
assert.equal(playerIdleId({has,isCarter:true}),'idle');assert.equal(playerIdleId({has,isCarter:true,duel:true}),NATURAL_IDLE_B);
assert.equal(playerIdleId({has,isCarter:false,duel:false}),NATURAL_IDLE_A);
for(const held of ['staff','khopesh','wax'])assert.equal(playerIdleId({has,duel:true,held}),'idle');
assert.equal(playerIdleId({has:()=>false}),'idle');assert.equal(playerIdleId({has,injured:true}),'idle');
for(const activity of ['read','sit','walk','run','spar'])assert.equal(residentIdleMode({zone:'training',activity},{}),null);
assert.equal(residentIdleMode({zone:'training',activity:'observe'},{}),'idle');
assert.equal(residentIdleMode({zone:'hall',activity:'observe'},{}),'idle');
assert.equal(residentIdleMode({zone:'hall',activity:'listen'},{}),'idle');
assert.equal(residentIdleMode({zone:'hall',activity:'observe',exhibition:true},{}),null);
assert.equal(residentIdleMode({zone:'training',activity:'observe'},{stair:{}}),null);
assert.equal(residentIdleMode({zone:'training',activity:'observe'},{practice:true}),null);
assert.equal(idlePhaseSeed('Carter'),idlePhaseSeed('Carter'));assert.notEqual(idlePhaseSeed('Nadia'),idlePhaseSeed('Samir'));
const resident=JSON.parse(readFileSync(new URL('../assets/animations/resident-natural-idles.json',import.meta.url)));
assert.equal(resident.names.length,22);
for(const [mode,id] of [['idle','idle'],['alert',NATURAL_IDLE_B]]){
 const a=resident.clips[mode];assert.equal(a.id,id);assert(a.duration>2);assert(a.data.length>60);
 for(const row of a.data){assert(row.every(Number.isFinite));assert.equal(row.length,89);
  for(let k=1;k<89;k+=4)assert(Math.abs(row.slice(k,k+4).reduce((s,q)=>s+q*q,0)-1)<.001);
 }
}
const f=readFileSync(new URL('../assets/animations/sadie-natural-idles.bin',import.meta.url));const n=f.readUInt32LE(0),meta=JSON.parse(f.subarray(4,4+n)),max=(f.length-4-n)/4;
assert.deepEqual(Object.keys(meta.clips),[NATURAL_IDLE_A,NATURAL_IDLE_B]);
const m=readFileSync(new URL('../assets/models/sadie/sadie-kane-compact.glb',import.meta.url)),gltf=JSON.parse(m.subarray(20,20+m.readUInt32LE(12))),bones=new Set(gltf.nodes.map(n=>n.name));
for(const [id,[name,duration,tracks]] of Object.entries(meta.clips)){
 assert.equal(id,name);assert(tracks.length===70);assert(duration>2);
 for(const [target,type,ti,nt,vi] of tracks){const dim=type==='quaternion'?4:3;assert(bones.has(target.split('.')[0]));assert(ti+nt<=max&&vi+nt*dim<=max);let last=-1;
  for(let i=0;i<nt;i++){const t=f.readFloatLE(4+n+4*(ti+i));assert(t>=last&&t<=duration+.01);last=t;
   const values=Array.from({length:dim},(_,k)=>f.readFloatLE(4+n+4*(vi+i*dim+k)));assert(values.every(Number.isFinite));
   if(type==='quaternion')assert(Math.abs(values.reduce((s,x)=>s+x*x,0)-1)<.0001);
  }
 }
}
console.log('Original 3.2s native resident idle, preserved A/B player context and weapon/injury fallback, independent named NPC phase, active scene/action exclusions, 22-joint motion deltas and 140 Sadie native track targets PASS.');
