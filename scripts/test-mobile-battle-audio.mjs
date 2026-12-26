import assert from 'node:assert/strict';
import {createHouseAudio} from '../src/house-audio.mjs';
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const effects=[],nodes=[];
globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>({id:url.pathname.split('/').pop().replace('.m4a','')})});
const link=()=>{const n={connect(){},disconnected:false,disconnect(){this.disconnected=true;}};nodes.push(n);return n;};
const context={state:'running',currentTime:0,destination:{},
 createGain:()=>Object.assign(link(),{gain:{value:0,setTargetAtTime(){},cancelScheduledValues(){}}}),
 createStereoPanner:()=>Object.assign(link(),{pan:{value:0}}),
 decodeAudioData:async({id})=>({id,length:1024,numberOfChannels:2}),
 createBufferSource(){const n=Object.assign(link(),{loop:false,onended:null,buffer:null,playbackRate:{value:1},start(){},stop(){this.stopped=true;}});effects.push(n);return n;},
};
const a=createHouseAudio({lowMemory:true}),p={x:0,y:0,z:0};
await a.toggle(true,context);a.frame('training',false,p,{x:1,z:0});
a.play('freak-wing',p);await flush();await flush();assert.equal(a.diagnostics().oneShots,1);
// 180 simulated seconds of repeated high-density audio during bursts; effects
// end in normal playing, as they do on device, and tails still have a hard cap.
for(let t=0;t<180;t++){
 context.currentTime=t;
 for(let i=0;i<24;i++)a.play('freak-wing',p);
 assert(a.diagnostics().oneShots<=12);
 for(const s of effects.filter(n=>n.buffer?.id==='freak-wing'))s.onended?.();
 assert.equal(a.diagnostics().oneShots,0);
}
assert.equal(a.diagnostics().voiceHighWater,12);assert(a.diagnostics().voiceRetired>4000);
a.play('freak-wing',p);await a.toggle(false);assert.equal(a.diagnostics().oneShots,0);
assert(effects.filter(n=>!n.loop).every(n=>n.disconnected&&n.buffer===null));
console.log('180 simulated seconds: max 12 active effects, completed/evicted nodes detached, mute removes remaining voices',a.diagnostics());
