import assert from 'node:assert/strict';
import {createHouseAudio} from '../src/house-audio.mjs';

const requested=[],played=[],tasks=[];
let active=0,peak=0;
const flush=()=>new Promise(resolve=>setImmediate(resolve));
globalThis.fetch=async url=>{
  const id=url.pathname.split('/').pop().replace('.m4a','');
  requested.push(id);
  return {ok:true,arrayBuffer:()=>({id})};
};
const link={connect(){},disconnect(){}};
const context={
  state:'running',currentTime:0,destination:{},
  createGain:()=>({...link,gain:{value:0,setTargetAtTime(){},cancelScheduledValues(){}}}),
  decodeAudioData({id}){
    active++;peak=Math.max(peak,active);
    return new Promise(resolve=>tasks.push(()=>{active--;resolve({id,length:524288,numberOfChannels:2});}));
  },
  createBufferSource:()=>({...link,loop:false,playbackRate:{value:1},start(){played.push(this.buffer.id);},stop(){}})
};
const a=createHouseAudio({lowMemory:true});
const p={x:0,y:0,z:0};
assert.equal(await a.toggle(true,context),true);
await flush();
assert.deepEqual(requested,[],'do not load fifty clips when the game is opening');
a.frame('dock',false,p,p);
a.play('voice-studio-carter-a-max',p);
a.play('voice-studio-carter-a-max',p);
a.play('freak-wing',p);
await flush();
assert.deepEqual(requested,['bed-dock']);
for(let i=0;i<3;i++){tasks.shift()();await flush();}
assert.equal(peak,1);
assert.deepEqual(played,['bed-dock','voice-studio-carter-a-max','freak-wing']);
a.play('voice-studio-carter-a-max',p);
await flush();
assert.equal(requested.filter(id=>id==='voice-studio-carter-a-max').length,2,'budget evicts oldest decoded FX');
tasks.shift()();
await flush();
assert.equal(played.at(-1),'voice-studio-carter-a-max');
console.log('Cold mobile audio: no eager FX, one decoder, budget eviction and first-use playback passed.');
