// The player controller remains the authority for Carter. Both humanoid
// duelists and exhibitions use the same approved physical jump constants.
export const DUEL_JUMP_PROFILE=Object.freeze({firstImpulse:4.6,secondImpulse:4.05,gravity:9.3,minSecondAge:.12,maxHeight:2.4,landingClipSeconds:1.2667,landingRate:1.65});
export const NPC_JUMP_CLIPS=Object.freeze({'jump-normal':'carter-airflip/jump_start_normal','jump-flip':'carter-airflip/jogtoflip_airborne','jump-land':'carter-moves/ninjajump_land'});
export function npcJumpMotion(snapshot){return snapshot.phase==='landing'?'jump-land':snapshot.airborne?snapshot.stage===2?'jump-flip':'jump-normal':null;}
export function npcJumpClipTime(mode,age,duration){
 const p=DUEL_JUMP_PROFILE;
 const rate=mode==='jump-normal'?Math.min(2,Math.max(1,duration/(2*p.firstImpulse/p.gravity*.70))):mode==='jump-flip'?Math.min(1.8,Math.max(1,duration/(2*p.secondImpulse/p.gravity*.78))):p.landingRate;
 return Math.max(0,Math.min(duration,age*rate));
}
export function createNpcCombatJump(){
 const p=DUEL_JUMP_PROFILE;let floor=0,height=0,velocity=0,age=0,elapsed=0,phase='grounded',stage=0,landed=false;
 const snapshot=()=>({phase,stage,age,elapsed,height,offset:height-floor,airborne:phase==='airborne',landed});
 function reset(floorY=0){floor=height=Number.isFinite(floorY)?floorY:0;velocity=age=elapsed=stage=0;phase='grounded';landed=false;return snapshot();}
 function start(floorY){if(phase!=='grounded'||!Number.isFinite(floorY))return false;floor=height=floorY;velocity=p.firstImpulse;age=elapsed=0;phase='airborne';stage=1;landed=false;return true;}
 function boost(){if(phase!=='airborne'||stage!==1||elapsed+1e-8<p.minSecondAge)return false;stage=2;age=0;velocity=p.secondImpulse;return true;}
 function advance(dt){
  landed=false;let remainder=Math.min(.12,Math.max(0,Number(dt)||0));
  while(remainder>1e-8){const step=Math.min(1/60,remainder);remainder-=step;if(phase==='grounded')break;
   age+=step;elapsed+=step;
   if(phase==='airborne'){
    velocity-=p.gravity*step;height+=velocity*step;
    if(height-floor>p.maxHeight-.015){height=floor+p.maxHeight-.015;velocity=Math.min(0,velocity);}
    if(height<=floor){height=floor;velocity=0;phase='landing';stage=0;age=0;landed=true;}
   }else if(age>=p.landingClipSeconds/p.landingRate){phase='grounded';stage=0;age=0;velocity=0;height=floor;}
  }return snapshot();
 }
 return {start,boost,advance,reset,snapshot,airborne:()=>phase==='airborne',active:()=>phase!=='grounded'};
}
