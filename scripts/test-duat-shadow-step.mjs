import assert from 'node:assert/strict';
import {shadowStepFrame,SHADOW_STEP_DURATION} from '../src/duat-shadow-step.mjs';
assert.deepEqual(shadowStepFrame(0),{frame:0,x:0,y:7/8});
assert.deepEqual(shadowStepFrame(8/30+.00001),{frame:8,x:0,y:6/8});
assert.deepEqual(shadowStepFrame(63/30+.00001),{frame:63,x:7/8,y:0});
assert.equal(shadowStepFrame(SHADOW_STEP_DURATION),null);
assert.equal(shadowStepFrame(-.1),null);
console.log('Duat uses all 64 original tiles in forward row-major order at 30fps.');
