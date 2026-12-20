// World-space bounds above the existing river corridors; dock/horizontal limits
// stay in their sector modules and the physical sweeps still decide clearance.
export const EXTERIOR_FLIGHT=Object.freeze({
  falconDock:44, falconWaterfront:54,
  carriageRiver:90, carriageWaterfront:115, carriageManhattan:142,
  falconCity:225, carriageCity:215,
  // Freak flies ~3.1m above the hull. Include both bodies, tethers, bank and pitch.
  assemblyHeadroom:8
});
export const GROUND_FOG=.00056;
const clamp01=x=>Math.max(0,Math.min(1,x));
export function exteriorFlightFog(height,groundDensity=GROUND_FOG){
  if(!Number.isFinite(height))return groundDensity;
  const t=clamp01((height-9)/34);
  return groundDensity*(1-.24*t*t*(3-2*t));
}
