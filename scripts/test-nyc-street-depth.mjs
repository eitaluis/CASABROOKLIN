import assert from 'node:assert/strict';
import * as T from 'three';
import {NYC_ROADBED,NYC_DISTANT} from '../src/nyc-street-depth-data.mjs';
import {NYC_LAND} from '../src/nyc-land-data.mjs';
import {installNYCStreetDepth} from '../src/nyc-street-depth.mjs';
const has=([x,z],r)=>r.reduce((inside,p,i)=>{const q=r[(i+1)%r.length];return (p[1]>z)!==(q[1]>z)&&x<(q[0]-p[0])*(z-p[1])/(q[1]-p[1])+p[0]?!inside:inside;},false);
assert.equal(NYC_ROADBED.length,274);
assert.equal(NYC_DISTANT.length,520);
for(const [,rings] of NYC_ROADBED) for(const p of rings[0])assert(NYC_LAND.some(([r,...holes])=>has(p,r)&&!holes.some(h=>has(p,h))),'No visible municipal road vertex off the processed shoreline');
for(const isTouchDevice of [false,true]){
  const parent=new T.Group();
  const detail=installNYCStreetDepth({THREE:T,parent,isTouchDevice});
  const stats=detail.stats();
  assert.equal(stats.intersectionStamps,63);
  assert.equal(stats.distantBuildings,isTouchDevice?360:520);
  assert.equal(parent.children.length,1);
  assert.equal(detail.root.children.length,8);
  for(const m of detail.root.children){
    assert(m.geometry.attributes.position.count>0);
    assert(m.geometry.attributes.position.array.every(Number.isFinite));
  }
}
console.log('274 municipal roads, 63 artistic crossings: all 2,843 outline vertices backed by coastal land. 360/520 height silhouettes, eight draw-group batches.');
