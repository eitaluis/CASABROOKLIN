import assert from 'node:assert/strict';
import {alignTrainingGableUV} from '../src/training-wall-uv.mjs';
const coords=[[-12,0],[12,0],[0,12],[1,5]],norms=[1,-1,1,0],uv=Array.from({length:4},()=>[8,8]);
const uvAttr={setXY(i,x,y){uv[i]=[x,y]},needsUpdate:false};
const geometry={getAttribute:k=>k==='position'?{count:4,getX:i=>coords[i][0],getY:i=>coords[i][1]}:k==='normal'?{getZ:i=>norms[i]}:uvAttr};
assert.equal(alignTrainingGableUV(geometry,12,6),geometry);
assert.deepEqual(uv,[[0,1],[1,1],[.5,3],[8,8]]);
assert.equal(uvAttr.needsUpdate,true);
console.log('Vault cap UVs aligned with flat end walls; side geometry retained.');
