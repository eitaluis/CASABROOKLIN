// Creature-only cues use the active animation time. The listener is the existing spatial FX bus.
const beats=Object.freeze({
 Pigeon_Takeoff:[[.19,'freak-wing',.81],[.49,'freak-wing-alt',.79],[.77,'freak-wing',.76]],
 Pigeon_Flapping:[[.38,'freak-wing',.66]],
 Pigeon_Landing:[[.18,'freak-wing-alt',.62],[.61,'freak-wing',.54]],
 Smilodon_Walk:[[.11,'freak-paw',.48],[.31,'freak-paw',.37],[.58,'freak-paw',.47],[.82,'freak-paw',.39]],
 Smilodon_Run:[[.17,'freak-paw',.62],[.60,'freak-paw',.57]],
});
function cross(a,b,m){return a<=b?(a<m&&b>=m):(a<m||b>=m);}
export function createFreakAudio(play){
 let mode=null, prev=0, quiet=12.5, flip=false, flapAgo=1,lastCall=-Infinity,time=0;
 const duration=new Map(); const cue=(id,p,level)=>play(id,p,level);
 function call(p,level=.74){
  if(!p||time-lastCall<2.5)return false;
  lastCall=time;quiet=18;cue('freak-call',p,level);return true;
 }
 function frame({rig,p,listener,dt=0}){
  dt=Number.isFinite(dt)?Math.max(0,Math.min(dt,.12)):0;
  time+=dt;flapAgo+=dt;
  if(!rig?.selected||!rig.visible||!p||!listener||!rig.mode){mode=null;prev=0;quiet=Math.max(8,quiet);return;}
  const near=Math.hypot(p.x-listener.x,p.y-listener.y,p.z-listener.z);
  if(near>35){mode=null;prev=0;quiet=Math.max(8,quiet);return;}
  const next=rig.mode;
  if(!duration.has(next))for(const clip of rig.clips??[])duration.set(clip.name,clip.duration);
  const t=(rig.time||0)/(duration.get(next)||1);
  if(next!==mode){
   if(next==='Pigeon_Takeoff')call(p,.87);
   if(mode==='Pigeon_Landing'&&next.startsWith('Smilodon_'))cue('freak-land',p,.84);
   prev=0;mode=next;
  }
  // Cruise-body pose can glide while the wing-only tracks still flap.
  // Keep accent samples sparse rather than firing the bus fifteen times/s.
  if((next==='Pigeon_Flapping'||next==='Pigeon_Gliding')&&rig.wingBeats>0&&flapAgo>.34){
   cue(flip?'freak-wing-alt':'freak-wing',p,.59);flip=!flip;flapAgo=0;
  }
  for(const [when,id,level] of beats[next]??[]){
   if(!cross(prev,t,when))continue;
   if(id.startsWith('freak-wing')){
    if(flapAgo<.28)continue;
    const effect=next==='Pigeon_Flapping'?(flip?'freak-wing-alt':'freak-wing'):id;
    flapAgo=0;flip=!flip;cue(effect,p,level);
   }else cue(id,p,level);
  }
  if(next==='Smilodon_Idle'&&near<12){
   quiet-=dt;
   if(quiet<=0){cue('freak-chuff',p,.56);quiet=17;}
  }else quiet=Math.max(4,quiet);
  prev=t;
 }
 return {frame,call};
}
