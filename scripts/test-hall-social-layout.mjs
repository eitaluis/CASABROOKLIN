import assert from 'node:assert/strict';
import {HALL_LOUNGE as f} from '../src/hall-social-layout.mjs';
const footprint=[f.table,...f.sofas].map(i=>({
  left:i.x-(i.width??i.span)/2,right:i.x+(i.width??i.span)/2,
  front:i.z-(i.depth??i.span)/2,back:i.z+(i.depth??i.span)/2,
}));
assert(footprint.every(b=>b.right< -6.9&&b.left>-14.2&&b.front>-10.4&&b.back<9.7));
for(let i=0;i<footprint.length;i++)for(let j=i+1;j<footprint.length;j++){
 const a=footprint[i], b=footprint[j];
 assert(a.left>=b.right||a.right<=b.left||a.back<=b.front||a.front>=b.back,'lounge furniture must not intersect');
}
assert.equal(f.sofas[0].rotation,0);assert.equal(f.sofas[1].rotation,Math.PI);
console.log('Side lounge leaves the entrance, library and hall stair axes free of furniture.');
