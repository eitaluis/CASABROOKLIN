import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const json=relative=>JSON.parse(readFileSync(new URL(relative,import.meta.url),'utf8'));
const pack=json('../assets/animations/carter-airflip.ara-pack.json');
const credit=json('../assets/animations/carter-airflip-source-credits.json');
const [normal,flip]=pack.animations.map(a=>a.motion);
const checksum=rot=>createHash('sha256').update(Buffer.from(rot,'base64')).digest('hex');
assert.equal(checksum(normal.rot),'f304d6a74087d441ec8acc80df0ade406188c976effccd6b5ab2b9a3510e73da');
assert.equal(checksum(flip.rot),'e671a7d5a8dffa582190691fe34e2ad43c715e7cc2289eb8f96bd4b145732d72');
assert.equal(normal.frames,41);assert.equal(flip.frames,21);
assert.equal(credit.clips.length,2);credit.clips.forEach(c=>assert.equal(c.license,'CC0-1.0'));
assert.equal(flip.travel,undefined);assert.equal(normal.loop,false);assert.equal(flip.loop,false);
function angularLength(m){
 const b=Buffer.from(m.rot,'base64'),index=m.bones.indexOf('Hips');assert(index>=0);let prev,sum=0;
 for(let f=0;f<m.frames;f++){
  let q=Array.from({length:4},(_,j)=>b.readInt16LE((f*m.bones.length+index)*8+j*2)/32767);const len=Math.hypot(...q);q=q.map(v=>v/len);
  if(prev)sum+=Math.acos(Math.min(1,Math.abs(q.reduce((s,v,j)=>s+v*prev[j],0))))*360/Math.PI;prev=q;
 }return sum;
}
assert(angularLength(normal)<80);assert(angularLength(flip)>300);
const hips=Buffer.from(flip.hips,'base64');assert.equal(hips.length,flip.frames*6);
for(let f=0;f<flip.frames;f++){assert.equal(hips.readInt16LE(f*6),0);assert.equal(hips.readInt16LE(f*6+2),9850);assert.equal(hips.readInt16LE(f*6+4),0);}
const src=readFileSync(new URL('../src/character.js',import.meta.url),'utf8'); assert.match(src,/normalTakeoff = hero.clip\(CARTER_MOVE_CLIPS.normalJump\)/);assert.match(src,/createClampedAction\(airFlip,/);
console.log('CC0 normal takeoff and original Jog into a Flip airborne quaternion hashes, 315° hip turn, neutral hip travel and distinct clip routing verified.');
