import assert from 'node:assert/strict';
import {createVoicePreview,VOICE_PREVIEW_IDS} from '../src/voice-preview.mjs';
const p={x:4,y:1,z:2},played=[],play=(id,pos,volume)=>played.push({id,pos,volume});let t=0;
assert.equal(createVoicePreview({play}).spell('a-max','Carter',p),false);
const bus=createVoicePreview({play,enabled:true,clock:()=>t});
assert(bus.spell('a-max','Carter',p));assert(!bus.spell('ha-di','Carter Kane',p));
assert(bus.spell('a-max','Walt',p));assert(!bus.spell('ha-di','Walt Stone',p));
t+=700;assert(bus.spell('ha-di','Walt Stone',p));assert(bus.spell('hi-nehm','Carter',p));
for(const [who,words] of [['Walt',['hi-nehm','kuke','protection','khefa']],['Amir',['a-max','ha-di']],['Carter',['protection','kuke']]]){
 t+=700;for(const spell of words)assert(!bus.spell(spell,who,p));
}
assert.equal(played[0].id,'voice-studio-carter-a-max');assert.equal(played[1].id,'voice-studio-walt-a-max');
assert.equal(played[0].pos,p);assert(bus.breath('effort','Carter',p));
assert.equal(VOICE_PREVIEW_IDS.length,11);
console.log('Exact assigned actors, accepted and unsupported spell routing, scope flag, world position, aliases, debounce, and original effort pass.');
