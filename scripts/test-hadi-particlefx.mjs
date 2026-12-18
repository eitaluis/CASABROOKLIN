import assert from 'node:assert/strict';
import {shockwaveFrame,shockwaveCell} from '../src/hadi-particlefx.mjs';
assert.equal(shockwaveFrame(0),0);
assert.equal(shockwaveFrame(.03),1);
assert.equal(shockwaveFrame(.07),2);
assert.equal(shockwaveFrame(1.399),41);
assert.equal(shockwaveFrame(1.4),null);
for(let i=0;i<42;i++){const p=shockwaveCell(i);assert(p.x>=0&&p.y>=0&&p.x+p.w<1&&p.y+p.h<1);}
console.log('Original 42-frame timing and atlas gutters verified.');
