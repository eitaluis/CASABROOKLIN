// Intentional readable openings, not an omniscient every-hit parry.
export const WALT_TACTICS=Object.freeze({
  readDelay:.18, warnLead:.16, firstAction:1.05, minWardTime:.12,
  firstCounterGap:.36, thinkStep:.10,
  rotations:Object.freeze(['walt-pulse','walt-ember','walt-pulse'])
});
export function shouldAttemptWaltGuard({attackNumber,kind,circleHits}){
  if(kind!=='a-max'&&kind!=='ha-di')return false;
  // Never spend both layers on a shot the outer ring already catches, except
  // for an occasional anticipatory tell on its final available charge.
  if(circleHits>1)return false;
  if(circleHits===1)return kind==='a-max'&&attackNumber%2===0;
  return attackNumber%3!==2; // predictable punishable openings
}
