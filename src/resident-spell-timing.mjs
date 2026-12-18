import {RESIDENT_CHEST_HIT_SECONDS,residentImpactSeconds} from './resident-chest-hit.mjs';
import {AMAX_DONOR,LMUN_WRAP_ID,LMUN_WRAP_RELEASE,CARTER_SPELL_MOTIONS} from './carter-spell-motion.mjs?v=brooklyn-ritual-real-palm-20261217';
const modeAlias={fire:'a-max',force:'ha-di',veil:'l-mun',guard:'protection'};
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>(x=clamp(x),x*x*(3-2*x));
const start='carter-falcon/spell_start',release='carter-incantations/spell_cast',end='carter-incantations/spell_end';
export const RESIDENT_POSE_CLIPS=Object.freeze([start,release,end,'fight_idle','point',LMUN_WRAP_ID,'carter-ward-bash-preview/shield_bash','carter-moves/protection_block']);
const pick=(clip,age,extra)=>({clip,age,...extra});
export const RESIDENT_SPELL_DURATIONS=Object.freeze({'a-max':AMAX_DONOR.duration,'ha-di':1.5,'l-mun':CARTER_SPELL_MOTIONS.veil.duration,protection:.94});
export function residentSpellSample(mode,age,duration={}){
 mode=modeAlias[mode]??mode;
 age=Math.max(0,Number.isFinite(age)?age:0);
 if(['hit-stomach','hit-head'].includes(mode)){
  const full=residentImpactSeconds(mode),native=duration[mode]??0;
  return pick(mode,Math.min(native,age),{weight:ease(age/.045)*(1-ease((age-(full-.14))/.14))});
 }
 if(mode==='hit'||mode==='hit-seated')return pick('hit',Math.min(1,age/RESIDENT_CHEST_HIT_SECONDS)*(duration.hit??0),{weight:ease(age/.06)*(1-ease((age-.36)/.16)),upperOnly:mode==='hit-seated',preserveBase:mode==='hit-seated'});
 if(mode==='a-max'||mode==='ha-di-native'){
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
