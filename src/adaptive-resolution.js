// Resolution is independent from scene content and simulation time.
export const MOBILE_PIXEL_RATIOS = Object.freeze({ fallback: 0.8, balanced: 1, sharp: 1.15 });
export const CONTEXT_RECOVERY_PIXEL_RATIO = 0.65;
const WINDOW_MS = 1000;
const SETTLE_MS = 750;
const MAX_SAMPLE_MS = 100;
const TRAINING_SLOW_MS = 52;
const TRAINING_RECOVER_MS = 34;

export function createAdaptiveResolution({ initialTier = 'balanced' } = {}) {
  let tier = Object.hasOwn(MOBILE_PIXEL_RATIOS,initialTier) ? initialTier : 'balanced';
  let previousRoomTier = null;
  let samples = 0;
  let duration = 0;
  let slowWindows = 0;
  let fastWindows = 0;
  let settle = SETTLE_MS;

  function resetSamples() {
    samples = duration = slowWindows = fastWindows = 0;
    settle = SETTLE_MS;
  }

  // A busy dock can legitimately end up at .8. It must not dictate the
  // training room's resolution, whose visible scene and workload differ.
  function setTrainingFocus(active) {
    if (active === (previousRoomTier !== null)) return false;
    const before = tier;
    if (active) {
      previousRoomTier = tier;
      tier = 'balanced';
    } else {
      tier = previousRoomTier;
      previousRoomTier = null;
    }
    resetSamples();
    return tier !== before;
  }

  function sample(frameMs) {
    if (!Number.isFinite(frameMs) || frameMs <= 0) return false;
    const elapsed = Math.min(frameMs, MAX_SAMPLE_MS);
    if (settle > 0) {
      settle -= elapsed;
      return false;
    }
    duration += elapsed;
    samples += 1;
    if (duration < WINDOW_MS) return false;

    const average = duration / samples;
    samples = duration = 0;
    // A 30 fps display can stay balanced. Only ample headroom earns sharp,
    // and promotion takes longer than a fallback under sustained pressure.
    const training = previousRoomTier !== null;
    const slow = tier === 'sharp' ? average >= 27 :
      tier === 'balanced' && average >= (training ? TRAINING_SLOW_MS : 36);
    const fast = tier === 'fallback' ? average <= (training ? TRAINING_RECOVER_MS : 24) :
      tier === 'balanced' && average <= 20;
    slowWindows = slow ? slowWindows + 1 : 0;
    fastWindows = fast ? fastWindows + 1 : 0;
    if (slowWindows >= (training && tier === 'balanced' ? 3 : 2)) {
      tier = tier === 'sharp' ? 'balanced' : 'fallback';
    } else if (fastWindows >= (tier === 'fallback' ? 5 : 3)) {
      tier = tier === 'fallback' ? 'balanced' : 'sharp';
    } else {
      return false;
    }
    resetSamples();
    return true;
  }

  return {
    get tier() { return tier; },
    get cap() { return MOBILE_PIXEL_RATIOS[tier]; },
    resetSamples,
    setTrainingFocus,
    sample
  };
}

// Three's setPixelRatio already rebuilds the drawing buffer. Never call it
// for a tier change that maps to the same physical DPR, nor for every frame.
export function applyRenderPixelRatio(renderer, deviceDpr, cap) {
  const ratio = Math.min(deviceDpr || 1, cap);
  if (renderer.getPixelRatio() === ratio) return false;
  renderer.setPixelRatio(ratio);
  return true;
}
