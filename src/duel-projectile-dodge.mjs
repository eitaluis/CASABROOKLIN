// A released bolt travels to its original aim, never re-locks to a jumping target.
// The player's foot position is the bottom of the body capsule.
export const DUEL_FIRE_RADIUS=.23,DUEL_BODY_RADIUS=.36,DUEL_BODY_HEIGHT=1.63;
export const duelChestHeight=id=>id==='carter'?1.14:1.12;
export function duelProjectileImpactAt(position,id){
 return {x:position.x,y:position.y+duelChestHeight(id),z:position.z};
}
export function duelProjectileHits(targetFeet,impact){
 if(!targetFeet||!impact)return false;
 const horizontal=Math.hypot(targetFeet.x-impact.x,targetFeet.z-impact.z);
 return horizontal<=DUEL_BODY_RADIUS+DUEL_FIRE_RADIUS&&
  impact.y+DUEL_FIRE_RADIUS>=targetFeet.y+.07&&impact.y-DUEL_FIRE_RADIUS<=targetFeet.y+DUEL_BODY_HEIGHT;
}
export function projectileFallbackEnd(source,forward,range,actor){
 const n=Math.hypot(forward?.x??0,forward?.z??0);
 return {x:source.x+(n?forward.x/n:0)*range,y:source.y+duelChestHeight(actor),z:source.z+(n?forward.z/n:0)*range};
}
