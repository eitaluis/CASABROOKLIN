// Shared simulation state for the health and magic bars. Time is gameplay
// time, so returning from a hidden tab never grants an instant refill.
export const VITALS_REGEN = Object.freeze({
  healthRate: 3,
  healthDelay: 4,
  energyRate: 8,
  energyDelay: 1.25,
  injuredEnter: 50,
  injuredExit: 55
});

export function createPlayerVitals() {
  const maxHealth = 100, maxEnergy = 100;
  let health = maxHealth, energy = maxEnergy;
  let healthDelay = 0, energyDelay = 0, injured = false;
  const valid = (n) => Number.isFinite(n) && n >= 0;

  function updateInjury() {
    const percent = 100 * health / maxHealth;
    if (injured) {
      if (percent >= VITALS_REGEN.injuredExit) injured = false;
    } else if (percent <= VITALS_REGEN.injuredEnter) injured = true;
  }

  function canSpendEnergy(amount) {
    return valid(amount) && amount <= energy;
  }

  return {
    get health() { return health; },
    get maxHealth() { return maxHealth; },
    get energy() { return energy; },
    get maxEnergy() { return maxEnergy; },
    get injured() { return injured; },
    canSpendEnergy,
    spendEnergy(amount) {
      if (!canSpendEnergy(amount)) return false;
      energy = Math.max(0, energy - amount);
      if (amount > 0) energyDelay = VITALS_REGEN.energyDelay;
      return true;
    },
    takeDamage(amount) {
      if (!valid(amount) || amount === 0 || health === 0) return false;
      health = Math.max(0, health - amount);
      healthDelay = VITALS_REGEN.healthDelay;
      updateInjury();
      return true;
    },
    tryRecoverHealth(amount) {
      if(!valid(amount)||amount===0)return {ok:false,amount:0,reason:'blocked'};
      if(health<=0)return {ok:false,amount:0,reason:'defeated'};
      const restored=Math.min(amount,maxHealth-health);
      if(restored<=0)return {ok:false,amount:0,reason:'full'};
      health+=restored;
      updateInjury();
      return {ok:true,amount:restored};
    },
    advance(dt) {
      if (!valid(dt) || dt === 0) return;
      const healingTime = Math.max(0, dt - healthDelay);
      const restoringTime = Math.max(0, dt - energyDelay);
      healthDelay = Math.max(0, healthDelay - dt);
      energyDelay = Math.max(0, energyDelay - dt);
      // A loss at zero stays a loss. Only the existing manual retry of the
      // defeated trial has authority to reset Carter's health.
      if (health > 0) health = Math.min(maxHealth, health + VITALS_REGEN.healthRate * healingTime);
      energy = Math.min(maxEnergy, energy + VITALS_REGEN.energyRate * restoringTime);
      updateInjury();
    },
    retryAfterDefeat() {
      if (health > 0) return false;
      health = maxHealth;
      healthDelay = 0;
      updateInjury();
      return true;
    }
  };
}
