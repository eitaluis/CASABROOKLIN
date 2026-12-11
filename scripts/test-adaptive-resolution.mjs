import assert from 'node:assert/strict';
import { applyRenderPixelRatio, CONTEXT_RECOVERY_PIXEL_RATIO, createAdaptiveResolution } from '../src/adaptive-resolution.js';

function feed(controller, ms, duration) {
  let changes = 0;
  for (let t = 0; t < duration; t += ms) changes += Number(controller.sample(ms));
  return changes;
}
const mobile = createAdaptiveResolution();
assert.equal(mobile.cap, 1, 'phone opens balanced');
assert.equal(feed(mobile, 1000/30, 10_000), 0, '30 fps remains balanced');
assert.equal(feed(mobile, 16.67, 4300), 1);
assert.equal(mobile.cap, 1.15, 'stable headroom earns sharp');
assert.equal(feed(mobile, 24, 10_000), 0, 'small variation does not oscillate');
mobile.sample(2_000);
assert.equal(feed(mobile, 16.67, 4_000), 0, 'single hitch cannot downgrade');
assert.equal(feed(mobile, 32, 3_300), 1);
assert.equal(mobile.cap, 1, 'sharp falls one tier after repeated pressure');
assert.equal(feed(mobile, 48, 3_300), 1);
assert.equal(mobile.cap, 0.8, 'fallback only after sustained pressure');
assert.equal(feed(mobile, 27, 10_000), 0);
assert.equal(feed(mobile, 16.67, 4_000), 0, 'short recovery does not promote');
mobile.resetSamples();
assert.equal(feed(mobile, 16.67, 4_000), 0, 'resize/tab switch discards prior evidence');
assert.equal(feed(mobile, 16.67, 3_000), 1);
assert.equal(mobile.cap, 1);

let dpr = 1;
let resizes = 0;
const renderer = {
  getPixelRatio() { return dpr; },
  setPixelRatio(value) { dpr = value; resizes += 1; }
};
assert.equal(applyRenderPixelRatio(renderer, 3, 1), false);
assert.equal(applyRenderPixelRatio(renderer, 3, 1.15), true);
assert.equal(applyRenderPixelRatio(renderer, 3, 1.15), false);
assert.equal(applyRenderPixelRatio(renderer, 1, 1.15), true);
assert.equal(applyRenderPixelRatio(renderer, 1, 1), false, 'equal effective DPR does not resize');
assert.equal(applyRenderPixelRatio(renderer, 3, CONTEXT_RECOVERY_PIXEL_RATIO), true);
assert.equal(dpr, 0.65);
assert.equal(resizes, 3);
console.log('Adaptive resolution tests passed: balanced/sharp/fallback, jitter, resize, context recovery.');

const training = createAdaptiveResolution();
assert.equal(feed(training, 48, 3_300), 1);
assert.equal(training.cap, 0.8, 'a slow exterior can reduce its own tier');
assert.equal(training.setTrainingFocus(true), true);
assert.equal(training.cap, 1, 'training does not inherit the exterior fallback');
assert.equal(feed(training, 1000 / 30, 8_000), 0);
assert.equal(feed(training, 45, 8_000), 0, 'moderate slowdowns do not pixelate training');
assert.equal(training.setTrainingFocus(true), false, 'same-area notifications do not reset the tier');
assert.equal(feed(training, 60, 2_000), 0, 'fallback needs three full severe windows');
assert.equal(feed(training, 60, 2_000), 1, 'fallback still protects the frame rate');
assert.equal(training.cap, 0.8);
assert.equal(feed(training, 1000 / 30, 6_000), 1, 'healthy 30 fps restores balanced training');
assert.equal(training.cap, 1);
assert.equal(feed(training, 16.67, 4_300), 1);
assert.equal(training.cap, 1.15, 'fast training retains the sharp tier');
assert.equal(training.setTrainingFocus(false), true);
assert.equal(training.cap, 0.8, 'leaving training restores the general adaptive tier');
console.log('Training clarity tests passed: zone isolation, stable 30fps, severe fallback/recovery, sharp.');
