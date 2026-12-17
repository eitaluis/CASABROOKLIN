import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createCombatSound,nearbyConversation,createConversationAudio} from '../src/combat-audio.mjs';
import {AUDIO_ASSETS} from '../src/house-audio-assets.mjs';
const people=[
 {name:'A',age:'adult',x:0,y:13,z:1,activity:'talk'},
 {name:'B',age:'teen',x:1,y:13,z:1,activity:'listen'},
 {name:'C',age:'adult',x:0,y:16,z:1,activity:'talk'},
 {name:'D',age:'teen',x:1,y:16,z:1,activity:'listen'},
 {name:'E',age:'shabti',x:1,y:13,z:1,activity:'listen'},
 {name:'F',age:'teen',x:0,y:20,z:1,activity:'read'},
];
assert.equal(nearbyConversation(people,{x:.3,y:13,z:0})?.key,'A|B');
assert.equal(nearbyConversation(people,{x:.3,y:16,z:0})?.key,'C|D');
assert.equal(nearbyConversation(people,{x:.3,y:14.5,z:0}),null);
assert.equal(nearbyConversation(people,{x:7,y:13,z:0}),null);
assert.equal(nearbyConversation([people[0],people[4]],{x:.2,y:13,z:0}),null);
assert.equal(nearbyConversation([people[5]],{x:.2,y:20,z:0}),null);
const out=[],play=createCombatSound((id,p,s)=>out.push({id,p,s})),group=createConversationAudio(play), pos={x:0,y:13,z:0};
assert(!group('hall',people,pos,0));assert(group('hall',people,pos,1));
assert(!group('hall',people,pos,2));assert(!group('library',people,pos,6.9));
assert(group('library',people,pos,7.9));
assert(!group(null,[],null,8.2));
assert(!play('bogus',pos));assert(!play('punch',{x:NaN,y:0,z:0}));
for(const cue of ['conjure','release','impact','punch','kick','clay','break'])assert(play(cue,pos));
assert.deepEqual(out.map(o=>o.id),['nearby-murmur','nearby-murmur','spell-conjure','spell-release','spell-impact','melee-punch-contact','melee-kick-contact','clay-contact','shabti-break']);
for(const {id} of out)assert.equal((await readFile(new URL('../assets/audio/'+AUDIO_ASSETS[id],import.meta.url))).subarray(4,8).toString(),'ftyp');
console.log('Combat FX roles, AAC, actual paired-resident proximity, same-floor filtering, and no room chatter spam pass.');
