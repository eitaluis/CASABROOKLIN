import {createAvatarFists} from './horus-fist-avatar.mjs';
import {createHorusHandGlow} from './horus-fist-skin-glow.mjs?v=horus-native-01';
export const FIST_COST=25,FIST_SECONDS=12,FIST_RELEASE=.44,FIST_RANGE=2.35;
export function createHorusFistState({canSummon,spend,attack,onPunch}){
 let remaining=0,zone=null,queued=false;
 return {
  summon(ctx,ready){
   if(remaining>0){this.stop();return {ok:true,message:'Os punhos de Hórus se desfazem.'};}
   if(!ready)return {ok:false,message:'Os punhos estão sendo preparados. Tente novamente.'};
   if(!ctx||!canSummon())return {ok:false,message:'Deixe as mãos livres e volte ao chão para usar KHEFA.'};
   if(!spend(FIST_COST))return {ok:false,message:'KHEFA precisa de 25 pontos de magia.'};
   remaining=FIST_SECONDS;zone=ctx.zone;
   return {ok:true,message:'KHEFA · Punhos de Hórus nas duas mãos. Acerte de perto com F.'};
  },
  strike(){
   if(remaining<=0)return false;
   if(!queued&&canSummon()&&attack())queued=true;
   return true; // suppress the ordinary fallback while KHEFA owns the strike
  },
  tick(dt,ctx,action,age,available=true){
   if(remaining<=0)return;
   if(!ctx||ctx.zone!==zone||!available||!(remaining>dt)){this.stop();return;}
   remaining-=dt;
   if(!queued)return;
   if(action!=='carter-moves/melee_combo'){queued=false;return;}
   if(age>=FIST_RELEASE){queued=false;onPunch(ctx);}
  },
  stop(){remaining=0;zone=null;queued=false;},
  status(){return {active:remaining>0,remaining,queued};}
 };
}
export function createHorusFists({THREE:T,scene,character,read,canSummon,spend,onPunch,available}){
 const state=createHorusFistState({canSummon,spend,attack:()=>character.attack(false),onPunch});
 const clasp=createHorusHandGlow(T,character.ara.scene);
 const donor=createAvatarFists(T,character.ara.scene);
 const ready=clasp.count>0;
 let t=0;
 return {
  summon(){return state.summon(read(),ready);},
  strike:state.strike,
  warm:()=>donor.warm(),
  update(dt){
   const ctx=read();state.tick(dt,ctx,character.activeActionId,character.activeActionElapsed,available());
   const s=state.status();character.setHorusFistGuard?.(s.active&&ready);
   t+=dt;
   const fade=s.active&&ready?T.MathUtils.smoothstep(s.remaining,0,.38)*T.MathUtils.smoothstep(FIST_SECONDS-s.remaining,0,.16):0;
   donor.set(s.active&&donor.count===2,t,fade);
   clasp.set(s.active&&ready&&donor.count!==2,t,fade);
  },
  status:()=>({...state.status(),ready,visible:state.status().active&&ready,fittedSurfaces:donor.count||clasp.count,source:donor.count===2?'Horus avatar':'Carter fallback'})
 };
}
