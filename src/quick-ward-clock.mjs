// Shared wall-clock window for Carter’s reactive protection. Times are monotonic ms.
export const QUICK_WARD = Object.freeze({ windowMs:820, cooldownMs:480, energyCost:18 });
export function createQuickWardClock({ now = () => performance.now(), canSpend, spend, rules = QUICK_WARD }) {
  let activeUntil = -Infinity;
  let readyAt = -Infinity;
  return Object.freeze({
    trigger({ repeated = false, eligible = true } = {}) {
      const t=now();
      if (repeated || !eligible) return {ok:false,reason:'input'};
      if (t < readyAt) return {ok:false,reason:'cooldown'};
      if (!canSpend(rules.energyCost) || spend(rules.energyCost)!==true) return {ok:false,reason:'energy'};
      activeUntil=t+rules.windowMs;
      readyAt=activeUntil+rules.cooldownMs;
      return {ok:true,activeUntil,readyAt};
    },
    blocksHit() { return now() < activeUntil; },
    snapshot() {
      const t=now();
      return {active:t<activeUntil, remainingMs:Math.max(0,activeUntil-t), ready:t>=readyAt};
    }
  });
}
