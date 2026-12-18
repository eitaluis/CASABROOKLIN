import assert from 'node:assert/strict';
import {createHouseAudio,inAir} from '../src/house-audio.mjs';
const decoded=[],fetches=[],started=[],stopped=[],disconnected=[], musicDecode=new Map();
const tick=()=>new Promise(resolve=>setImmediate(resolve));
globalThis.fetch=async(url,{signal}={})=>{
 const id=url.pathname.split('/').pop().slice(0,-4);
 fetches.push({id,signal});
 if(signal?.aborted)throw Error('aborted');
 return {ok:true,arrayBuffer:async()=>({id})};
};
const link={connect(){},disconnect(){}};
globalThis.AudioContext=class{
 constructor(options){this.options=options;this.state='running';this.currentTime=12;this.destination={};}
 createGain(){return {...link,gain:{value:0,setTargetAtTime(){},cancelScheduledValues(){}}};}
 decodeAudioData({id}){
  decoded.push(id);
  if(id.startsWith('music-'))return new Promise(resolve=>musicDecode.set(id,()=>resolve({id})));
  return Promise.resolve({id});
 }
 createBufferSource(){return {loop:false,buffer:null,playbackRate:{value:1},onended:null,connect(){},
  start(){started.push(this.buffer.id);},stop(time){stopped.push([this.buffer.id,time]);},
  disconnect(){disconnected.push(this.buffer.id);}
 };}
};
const a=createHouseAudio(),p={x:0,y:0,z:0},r={x:1,z:0};
const frame=(zone,flying=false)=>a.frame(zone,flying,p,r);
const finish=async id=>{assert.ok(musicDecode.get(id),id);musicDecode.get(id)();musicDecode.delete(id);await tick();};
assert.equal(a.enabled,false);
assert.equal(await a.toggle(true),true);await tick();
assert.ok(fetches.some(({id})=>id==='melee-kick-contact'),'active kick stays preloaded');
assert.ok(fetches.every(({id})=>!/^(music-|bed-|voice-preview-(?:carter|npc)-)/.test(id)),'startup preloads short FX and final speech, not beds, score or rejected placeholder voices');
assert.ok(fetches.some(({id})=>id==='voice-studio-carter-a-max')&&fetches.some(({id})=>id==='freak-wing'));
assert.ok(!decoded.some(id=>id.startsWith('music-')||id.startsWith('bed-')));
frame('dock');await tick();
assert.ok(started.includes('bed-dock')&&!started.some(id=>id.startsWith('music-')));
frame('hall');await tick();assert.equal(musicDecode.size,1);assert.ok(musicDecode.has('music-house'));
frame('training');frame('dock',inAir('human','flight'));await tick();
assert.equal(musicDecode.size,1,'at most one long decode, even after rapid movements');
assert.equal(fetches.find(x=>x.id==='music-house').signal.aborted,true);
await finish('music-house');
assert.ok(musicDecode.has('music-flight'));
assert.ok(!started.includes('music-house')&&!decoded.includes('music-training'));
await finish('music-flight');assert.ok(started.includes('music-flight'));
frame('hall');await tick();await finish('music-house');
assert.ok(stopped.some(([id,t])=>id==='music-flight'&&t>14),'real crossfade holds a short old tail');
frame('training');await tick();
assert.ok(disconnected.includes('music-flight'),'old tail disposed before another decode');
assert.ok(musicDecode.has('music-training'));
await a.toggle(false);assert.equal(a.enabled,false);await finish('music-training');
assert.ok(!started.includes('music-training'),'mute drains stale work');
assert.equal(await a.toggle(true),true);frame('training');await tick();await finish('music-training');
assert.equal(started.filter(id=>id==='music-training').length,1,'fresh decode alone plays after unmute');
await a.toggle(false);assert.equal(await a.toggle(true),true);frame('dock',inAir('flight','boarded'));await tick();
await finish('music-flight');assert.equal(started.filter(id=>id==='music-flight').length,2);
console.log('Cold start restricted to FX; serialized/aborted decodes; crossfade tail eviction; rapid routes; mute/unmute no stale sounds.');
