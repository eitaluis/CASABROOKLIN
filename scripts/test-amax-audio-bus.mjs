import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHouseAudio} from '../src/house-audio.mjs';
import {AUDIO_ASSETS} from '../src/house-audio-assets.mjs';

const ids=['amax-conjure','amax-release','amax-impact'], pending=[],sources=[],gain=[],pan=[], requests=[];
for(const id of ids)assert.equal((await readFile(new URL('../assets/audio/'+AUDIO_ASSETS[id],import.meta.url))).subarray(4,8).toString(),'ftyp');
globalThis.fetch=async url=>{const id=url.pathname.split('/').at(-1).replace(/\.m4a$/,'');requests.push(id);return {ok:true,arrayBuffer:async()=>({id})};};
globalThis.localStorage={getItem(){return null;},setItem(){}};
globalThis.AudioContext=class{
 state='running';currentTime=3;destination={};
 createGain(){const o={connect(x){this.to=x;},gain:{value:0,setTargetAtTime(v){this.value=v;}}};gain.push(o);return o;}
 createStereoPanner(){const p={connect(x){this.to=x;},pan:{value:null}};pan.push(p);return p;}
 createBufferSource(){return {connect(o){this.to=o;},playbackRate:{value:1},start(){sources.push(this);}};}
 decodeAudioData(v){pending.push(v.id);return Promise.resolve(v);}
};
const audio=createHouseAudio();
assert.equal(await audio.toggle(true),true);await new Promise(r=>setTimeout(r,0));
assert(ids.every(id=>requests.includes(id)&&pending.includes(id)),'FX were not predecoded');
assert(!requests.some(id=>id.startsWith('music-')),'music remains independently lazy');
audio.frame('dock',false,{x:0,y:0,z:0},{x:1,y:0,z:0});
const at={x:0,y:0,z:0},away={x:6,y:0,z:0};
audio.play(ids[0],at,.48);audio.play(ids[1],at,.82);audio.play(ids[2],away,.94);
assert.deepEqual(sources.map(x=>x.buffer.id),ids);assert(sources.every(x=>x.playbackRate.value===1));
const [conjure,launch,impact]=sources.map(x=>x.to.to);assert(conjure.to===gain[1]&&launch.to===gain[1]&&impact.to===gain[1]);
assert.equal(gain[2].gain.value,.32*.74);assert.equal(gain[3].gain.value,.53);assert.equal(gain[1].gain.value,.65);
assert.equal(conjure.gain.value,.48);assert.equal(launch.gain.value,.82);assert(impact.gain.value>0&&impact.gain.value<launch.gain.value);
assert.equal(pan[2].pan.value,.88);
await audio.toggle(false);audio.play(ids[2],away,.94);assert.equal(sources.length,3);
console.log('A’MAX: 3 distinct AAC buffers preloaded, exact-rate playback, spatial impact, original music/FX/ambient gains and mute.');
