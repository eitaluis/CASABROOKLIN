import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const pack=JSON.parse(readFileSync(new URL('../assets/animations/carter-movement.ara-pack.json',import.meta.url),'utf8'));
const credits=JSON.parse(readFileSync(new URL('../assets/animations/carter-movement-source-credits.json',import.meta.url),'utf8'));
for(const [id,frames] of [['ninjajump_start',30],['ninjajump_double',28],['ninjajump_land',39],['jump_land',39]]){
 const entry=pack.animations.find(a=>a.id===id);
 assert(entry && !entry.loop && entry.motion.frames===frames);
 const motion=entry.motion;
 assert.equal(Buffer.from(motion.hips,'base64').length,frames*6);
 assert(['Hips','LeftFoot','RightFoot','RightHand','LeftHand'].every(b=>motion.bones.includes(b)));
 assert.equal(credits.clips.find(c=>c.id===id)?.license,'CC0-1.0');
}
assert.notEqual(pack.animations.find(a=>a.id==='ninjajump_start').motion.rot,pack.animations.find(a=>a.id==='ninjajump_double').motion.rot);
console.log('Native ninja takeoff, distinct double-jump and landing tracks; conventional landing preserved for falcon.');
