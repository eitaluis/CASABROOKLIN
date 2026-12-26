import {NPC_JUMP_CLIPS,npcJumpClipTime} from './npc-combat-jump.mjs?v=humanoid-parity-20261226';
import {HAWI_ACTION} from './hawi-combo.mjs?v=hawi-01';
import {RESIDENT_CHEST_HIT_SECONDS,residentImpactSeconds} from './resident-chest-hit.mjs';
import {AMAX_DONOR,AMAX_STAB_ID,amaxStabSample,LMUN_WRAP_ID,LMUN_WRAP_RELEASE,CARTER_SPELL_MOTIONS} from './carter-spell-motion.mjs?v=kaykit-stab-20261226';
const modeAlias={fire:'a-max',force:'ha-di',veil:'l-mun',guard:'protection'};
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>(x=clamp(x),x*x*(3-2*x));
const start='carter-falcon/spell_start',release='carter-incantations/spell_cast',end='carter-incantations/spell_end';
export const RESIDENT_POSE_CLIPS=Object.freeze([start,release,end,AMAX_STAB_ID,'fight_idle','point',LMUN_WRAP_ID,'carter-ward-bash-preview/shield_bash','carter-moves/protection_block',HAWI_ACTION,...Object.values(NPC_JUMP_CLIPS)]);
const pick=(clip,age,extra)=>({clip,age,...extra});
export const RESIDENT_SPELL_DURATIONS=Object.freeze({'a-max':AMAX_DONOR.duration,'ha-di':1.5,'l-mun':CARTER_SPELL_MOTIONS.veil.duration,protection:.94,'ha-wi':4.3333});
export function residentSpellSample(mode,age,duration={}){
 mode=modeAlias[mode]??mode;
 age=Math.max(0,Number.isFinite(age)?age:0);
 if(NPC_JUMP_CLIPS[mode]){const clip=NPC_JUMP_CLIPS[mode],d=duration[clip]??0;return pick(clip,npcJumpClipTime(mode,age,d),{hips:true});}
 if(mode==='ha-wi')return pick(HAWI_ACTION,Math.min(duration[HAWI_ACTION]??4.3333,age),{hips:true});
 if(['hit-stomach','hit-stomach-seated','hit-head'].includes(mode)){
  const seated=mode==='hit-stomach-seated',key=seated?'hit-stomach':mode;
  const full=residentImpactSeconds(key),native=duration[key]??0;
  return pick(key,Math.min(native,age),{weight:ease(age/.045)*(1-ease((age-(full-.14))/.14)),upperOnly:seated,preserveBase:seated});
 }
 if(mode==='hit'||mode==='hit-seated')return pick('hit',Math.min(1,age/RESIDENT_CHEST_HIT_SECONDS)*(duration.hit??0),{weight:ease(age/.06)*(1-ease((age-.36)/.16)),upperOnly:mode==='hit-seated',preserveBase:mode==='hit-seated'});
 if(mode==='a-max'){
  if(age>=AMAX_DONOR.duration)return pick('fight_idle',age,{loop:true});
  return pick(AMAX_STAB_ID,amaxStabSample(age,duration[AMAX_STAB_ID]??1.6),{weight:ease(age/.055)*(1-ease((age-AMAX_DONOR.duration+.07)/.07))});
 }
 if(mode==='ha-di-native'){
  if(age>=AMAX_DONOR.duration)return pick('fight_idle',age,{loop:true});
  const halfway=AMAX_DONOR.prepare+AMAX_DONOR.cast;
  const weight=ease(age/.055)*(1-ease((age-AMAX_DONOR.duration+.07)/.07));
  return age<AMAX_DONOR.prepare?pick(start,age,{weight}):age<halfway?pick(release,age-AMAX_DONOR.prepare,{weight}):pick(end,age-halfway,{weight});
 }
 if(mode==='ha-di')return age<.26?pick('fight_idle',age,{loop:true}):pick('point',age-.26,{weight:ease((age-.26)/.18)*(1-ease((age-1.25)/.25))});
 if(mode==='l-mun'){
  const p=CARTER_SPELL_MOTIONS.veil;
  if(age>=p.duration)return pick('fight_idle',age,{loop:true});
  const local=clamp((age-.11)/(LMUN_WRAP_RELEASE-.11))*(duration[LMUN_WRAP_ID]??.76);
  return pick(LMUN_WRAP_ID,local,{upperOnly:true,weight:ease(age/.18)*(1-ease((age-LMUN_WRAP_RELEASE-.04)/(p.duration-LMUN_WRAP_RELEASE-.04)))});
 }
 if(mode==='protection'){
  const bash='carter-ward-bash-preview/shield_bash',d=duration[bash]??0;
  return d&&age<d?pick(bash,age,{weight:ease(age/.07)}):pick('carter-moves/protection_block',age,{weight:ease(age/.08)});
 }
 if(mode==='victory'&&duration.victory>0)return pick('victory',age);
 if(mode==='fall')return pick('fall',age,{hips:true});
 return pick('fight_idle',age,{loop:true});
}
