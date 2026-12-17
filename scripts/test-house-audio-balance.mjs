import assert from 'node:assert/strict';
import {createHouseAudio} from '../src/house-audio.mjs';
const prefs=new Map([['brooklyn.audio.music','0.42']]);
globalThis.localStorage={getItem:k=>prefs.get(k)??null,setItem:(k,v)=>prefs.set(k,String(v))};
globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});
const nodes=[];
globalThis.AudioContext=class{
 state='running';currentTime=1;destination={};
 createGain(){const g={connect(){},gain:{value:0,setTargetAtTime(v){this.value=v;}}};nodes.push(g);return g;}
 decodeAudioData(){return Promise.resolve({});}
};
const audio=createHouseAudio();
assert.equal(await audio.toggle(true),true);
const [,fx,music,bed]=nodes;
assert.equal(audio.volume.music,.42);
assert.equal(nodes[0].gain.value,.8);
assert.equal(music.gain.value,.42*.74);
assert.equal(fx.gain.value,.65);assert.equal(bed.gain.value,.53);
audio.setVolume('music',.8);assert.equal(music.gain.value,.8*.74);
assert.equal(prefs.get('brooklyn.audio.music'),'0.8');
audio.setVolume('music',1);assert.equal(music.gain.value,.74);
audio.setVolume('music',0);assert.equal(music.gain.value,0);
audio.setVolume('fx',.7);audio.setVolume('bed',.2);
assert.equal(fx.gain.value,.7);assert.equal(bed.gain.value,.2);
await audio.toggle(false);await audio.toggle(true);
assert.equal(music.gain.value,0);
console.log('Persistent slider unchanged while only music bus is 0.74x; effects, ambient, and mute are unchanged.');
