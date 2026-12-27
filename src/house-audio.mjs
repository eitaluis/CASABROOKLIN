import {AUDIO_ASSETS} from './house-audio-assets.mjs?v=approved-20261227-01';
const root=new URL('../assets/audio/',import.meta.url);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
// Keep the score below the user's persistent slider without touching its balance across zones.
const busLevel=(key,value)=>key==='music'?value*.74:value;
export const musicFor=(zone,flight)=>flight?'flight':zone==='training'?'training':zone==='dock'?'':'house';
export const inAir=(falcon,boat)=>['takeoff','flight','landing'].includes(falcon)||['takeoff','flight','landing'].includes(boat);
export function surfaceFor(zone,mesh,p){
 const n=[mesh?.name,mesh?.material?.name].join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 if(/madeira|wood|nogueira|deck|parquet|carvalho|plank/.test(n))return 'wood';
 if(/metal|steel|aco|ferro/.test(n))return 'metal';
 if(/pedra|stone|limestone|calcario|concret|marmore|marble|asfalt|industrial/.test(n))return 'stone';
 if(zone==='dock')return p?.y>1.3?'metal':'wood';
 return ['training','bedroom'].includes(zone)?'wood':'stone';
}
export function createFootfalls(emit){
 let previous,travel=0,wasGrounded=true;
 return (p,ground,flight,dt)=>{
  if(!p){previous=null;travel=0;return;}
  const d=previous?Math.hypot(p.x-previous.x,p.z-previous.z):0;
  if(!previous||flight||d>Math.max(.22,dt*8)||Math.abs(p.y-previous.y)>.48||!ground)travel=0;
  else if(!wasGrounded)emit(p,.77);
  else if(d>dt*.16){
    travel+=d;const stride=d/dt>2.6?.77:.63;
    if(travel>=stride){travel-=stride;emit(p,clamp(.45+d/dt*.075,.45,.82));}
  }
  previous={x:p.x,y:p.y,z:p.z};wasGrounded=ground&&!flight;
 };
}
export function createHouseAudio({lowMemory=false}={}){
 let context,master,fx,music,bed,enabled=false,listener,ticket=0,nextPage=0,lastZone='';
 const desired={},layers={},loading={},fading={},decoded={},pending={};
 // Stereo PCM is much larger than the downloaded AAC. On touch devices,
 // stage the entire fetch/decode pipeline rather than retaining all clips.
 let audioTail=Promise.resolve(),cacheBytes=0;
 const cacheUse=new Map(),fxBudget=6*1024*1024;
 const oneShots=new Set(),voiceLimit=lowMemory?12:28;
 let voiceHighWater=0,voiceRetired=0;
 function releaseVoice(voice,stop=false){
  if(!oneShots.delete(voice))return;
  voiceRetired++;voice.src.onended=null;
  if(stop)try{voice.src.stop();}catch{}
  voice.src.disconnect();voice.pan?.disconnect();voice.g.disconnect();
  // Remove JS audio-buffer references where supported; some WebKit sources
  // reject changing buffer after start, and are still disconnected above.
  try{voice.src.buffer=null;}catch{}
 }
 function retireOneShots(){for(const voice of [...oneShots])releaseVoice(voice,true);}
 function schedule(task){
  if(!lowMemory)return task();
  const job=audioTail.then(task);
  audioTail=job.catch(()=>{});
  return job;
 }
 function cache(id,buffer){
  if(lowMemory){
   const size=buffer.length*buffer.numberOfChannels*4;
   if(size>fxBudget)return buffer;
   while(cacheBytes+size>fxBudget&&cacheUse.size){
    const oldest=cacheUse.keys().next().value;
    cacheBytes-=cacheUse.get(oldest);cacheUse.delete(oldest);delete decoded[oldest];
   }
   cacheUse.set(id,size);cacheBytes+=size;
  }
  return decoded[id]=buffer;
 }
 const saved=(key,fallback)=>{try{const value=localStorage.getItem('brooklyn.audio.'+key);return value==null?fallback:Number(value);}catch{return fallback;}};
 const volume={fx:saved('fx',.65),music:saved('music',.32),bed:saved('bed',.53)};
 function gain(node,value,rate=.13){if(node)node.gain.setTargetAtTime(value,context.currentTime,rate);}
 function load(id){
  if(!AUDIO_ASSETS[id])return Promise.resolve(null);
  if(decoded[id])return Promise.resolve(decoded[id]);
  if(lowMemory&&!pending[id]&&Object.keys(pending).length>=8)return Promise.resolve(null);
  return pending[id]??=schedule(async()=>{
   if(lowMemory&&!enabled)return null;
   const r=await fetch(new URL(AUDIO_ASSETS[id],root));
   if(!r.ok)throw Error('missing audio');
   return cache(id,await context.decodeAudioData(await r.arrayBuffer()));
  }).catch(()=>null).finally(()=>{delete pending[id];});
 }
 // FX are short and cached. Room/score layers decode only the selected file.
 // Keep at most the playing track, its one crossfade tail, and one incoming decode.
 function retire(channel,active,seconds){
  if(!active)return;
  const old=fading[channel];
  if(old)disposeTail(channel,old);
  fading[channel]=active;
  active.g.gain.cancelScheduledValues(context.currentTime);gain(active.g,0,seconds/5);
  active.src.onended=()=>disposeTail(channel,active);
  try{active.src.stop(context.currentTime+seconds);}catch{disposeTail(channel,active);}
 }
 function disposeTail(channel,active){
  if(fading[channel]===active)delete fading[channel];
  active.src.onended=null;
  try{active.src.stop();}catch{}
  active.src.disconnect();active.g.disconnect();
 }
 function pump(channel){
  const id=desired[channel];
  if(!enabled||!id||loading[channel]||layers[channel]?.id===id)return;
  const job={id,abort:new AbortController()};
  loading[channel]=job;
  void schedule(async()=>{
   if(job.abort.signal.aborted)return null;
   const r=await fetch(new URL(AUDIO_ASSETS[id],root),{signal:job.abort.signal});
   if(!r.ok)throw Error('missing audio layer');
   const bytes=await r.arrayBuffer();
   return job.abort.signal.aborted?null:context.decodeAudioData(bytes);
  })
   .then(buffer=>{
    if(!buffer||job.abort.signal.aborted||!enabled||desired[channel]!==id)return;
    retire(channel,layers[channel],2.2);
    const src=context.createBufferSource(),g=context.createGain();
    src.buffer=buffer;src.loop=true;src.connect(g);g.connect(channel==='music'?music:bed);
    g.gain.value=0;layers[channel]={id,src,g};src.start();gain(g,1,.48);
   })
   .catch(()=>{})
   .finally(()=>{
    delete loading[channel];
    // Existing decode cannot be aborted; serialize its completion before starting a newer one.
    // Do not keep layer buffers or their completed promises in the one-shot cache.
    if(enabled&&desired[channel]&& (desired[channel]!==id||job.abort.signal.aborted))pump(channel);
   });
 }
 function layer(channel,id){
  if(desired[channel]===id)return;
  desired[channel]=id;
  if(loading[channel]?.id!==id)loading[channel]?.abort.abort();
  if(!id){
   if(fading[channel])disposeTail(channel,fading[channel]);
   const current=layers[channel];delete layers[channel];
   retire(channel,current,enabled?1.5:.20);
   return;
  }
  if(layers[channel]?.id===id)return;
  // Retire a low-gain older tail before decoding another incoming long track.
  if(fading[channel])disposeTail(channel,fading[channel]);
  pump(channel);
 }
 async function toggle(on,startup){
  if(!on){enabled=false;ticket++;retireOneShots();if(context){gain(master,0);layer('music','');layer('bed','');}return false;}
  try{
   if(!context){
    const C=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!C&&!startup)return false;
    context=startup;
    if(!context){try{context=new C({sampleRate:32000});}catch{context=new C();}}
    master=context.createGain();master.gain.value=0;master.connect(context.destination);
    fx=context.createGain();fx.gain.value=volume.fx;fx.connect(master);
    music=context.createGain();music.gain.value=busLevel('music',volume.music);music.connect(master);
    bed=context.createGain();bed.gain.value=volume.bed;bed.connect(master);
   }
   const token=++ticket;
   if(context.state!=='running')await context.resume();
   if(token!==ticket)return false;
   enabled=context.state==='running';
   if(enabled)gain(master,.8);
   if(enabled&&!lowMemory){if(new URLSearchParams(globalThis.location?.search??'').get('voices')!=='0')Object.keys(AUDIO_ASSETS).filter(key=>/^(voice-preview-|voice-studio-)/.test(key)).forEach(load);Object.keys(AUDIO_ASSETS).filter(key=>/^(step-|door-|khufu-|freak-|latch$|page$|amax-|lmun-whoosh$|spell-|clay-contact$|shabti-break$|melee-(punch|kick)-contact$|nearby-murmur$)/.test(key)).forEach(load);}
   return enabled;
  }catch{return false;}
 }
 function play(id,p,strength=1){
  if(!enabled||context.state!=='running')return;
  const variant=id==='step-wood'&&Math.random()<.5?'step-wood-alt':id;
  const key=decoded[variant]?variant:id,buffer=decoded[key];
  if(!buffer){
   // Loop/repeated cues should not pile up delayed sounds behind a cold load.
   if(!lowMemory||pending[id]){void load(id);return;}
   const requested=context.currentTime,requestTicket=ticket;
   const origin=p&&{x:p.x,y:p.y,z:p.z};
   void load(id).then(next=>{
    if(next&&enabled&&ticket===requestTicket&&context.state==='running'&&context.currentTime-requested<.45)
     playBuffer(id,next,origin,strength);
   });
   return;
  }
  if(cacheUse.has(key)){const size=cacheUse.get(key);cacheUse.delete(key);cacheUse.set(key,size);}
  playBuffer(id,buffer,p,strength);
 }
 function playBuffer(id,buffer,p,strength){
  // Bound even a rapid back-to-back release/impact/voice/footfall burst.
  // Prefer removing an ambience/footfall tail over interrupting dialogue.
  while(oneShots.size>=voiceLimit){
   const old=[...oneShots].find(v=>!/^(voice-preview-|voice-studio-)/.test(v.id))??oneShots.values().next().value;
   releaseVoice(old,true);
  }
  const src=context.createBufferSource(),g=context.createGain();let pan=null;
  const amax=id.startsWith('amax-'),freakVoice=id==='freak-call'||id==='freak-chuff',freakWing=id.startsWith('freak-wing'),stableRate=freakVoice||freakWing||/^(voice-preview-|voice-studio-)/.test(id)||amax||id==='lmun-whoosh'||id.startsWith('spell-')||id==='nearby-murmur';
  src.buffer=buffer;src.playbackRate.value=stableRate?1:.93+Math.random()*.14;
  let scale=1;
  if(listener&&p){
   const dx=p.x-listener.p.x,dy=p.y-listener.p.y,dz=p.z-listener.p.z,d=Math.hypot(dx,dy,dz);
   scale=freakVoice?1/(1+.06*d+.011*d*d):freakWing?1/(1+.038*d+.006*d*d):amax?1/(1+.081*d+.019*d*d):1/(1+.12*d+.038*d*d);
   if(context.createStereoPanner){pan=context.createStereoPanner();pan.pan.value=clamp((dx*listener.right.x+dz*listener.right.z)/Math.max(d,1),-1,1)*.88;src.connect(pan);pan.connect(g);}else src.connect(g);
  }else src.connect(g);
  g.gain.value=strength*scale;g.connect(fx);
  const voice={id,src,g,pan};oneShots.add(voice);
  voiceHighWater=Math.max(voiceHighWater,oneShots.size);
  src.onended=()=>releaseVoice(voice);
  try{src.start();}catch{releaseVoice(voice);}
 }
 function frame(zone,flight,p,right){
  listener={p,right};if(!enabled)return;
  const song=musicFor(zone,flight);
  layer('music',song?'music-'+song:'');
  if(zone!==lastZone){nextPage=context.currentTime+11;lastZone=zone;}
  if(zone==='library'&&!flight&&context.currentTime>=nextPage){
    play('page',{x:5.8,y:p.y,z:-3.2},.32);nextPage=context.currentTime+15+Math.random()*16;
  }
  layer('bed','bed-'+(flight?'flight':zone==='dock'?'dock':zone==='library'?'library':zone==='training'?'training':'house'));
 }
 function setVolume(key,value){
  if(!(key in volume))return;volume[key]=clamp(value,0,1);
  try{localStorage.setItem('brooklyn.audio.'+key,volume[key]);}catch{}
  gain({fx,music,bed}[key],busLevel(key,volume[key]));
 }
 return {toggle,frame,play,setVolume,volume,diagnostics:()=>({oneShots:oneShots.size,voiceLimit,voiceHighWater,voiceRetired,decodedFxBytes:cacheBytes,decodesPending:Object.keys(pending).length}),get enabled(){return enabled;}};
}
