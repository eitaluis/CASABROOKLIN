import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFormalDuel} from '../src/formal-duel.mjs';
const pack=JSON.parse(readFileSync(new URL('../assets/animations/formal-duel-celebration.ara-pack.json',import.meta.url),'utf8'));
assert.equal(pack.author,'Quaternius / Universal Animation Library, distributed by KinemIQ');
assert.equal(pack.license,'CC0-1.0');
const a=pack.animations[0];assert.equal(a.id,'celebration');assert.equal(a.motion.frames,121);assert.equal(a.motion.duration,4);assert.equal(a.motion.loop,false);
assert(a.motion.bones.includes('RightArm')&&a.motion.bones.includes('LeftArm')&&a.motion.bones.includes('Hips'));
const play=(winner,reason)=>{
 let result=null;const f=createFormalDuel({launch:()=>true,onOutro:s=>{result=s;}});
 assert(f.offer('Walt'));f.accept();f.arrive();for(let i=0;i<28;i++)f.tick(.1);f.resolve(winner,reason);return result;
};
assert.equal(play('carter','ko').phaseRemaining,4.28);
assert.equal(play('npc','ko').phaseRemaining,4.28);
assert.equal(play(null,'time').phaseRemaining,3.15);
assert.equal(play(null,'double-ko').phaseRemaining,3.15);
assert.equal(play('npc','ring-out').phaseRemaining,3.15);
console.log('Original CC0 121-frame Celebration, anchored rig routes, useful four-second beat reserved only for true winner.');
