import assert from 'node:assert/strict';
import {THOTH_SEATING as s,thothSeatAnchor,thothSeatPoint} from '../src/thoth-seating.mjs';
assert(s.backRadius-s.backHalfDepth>s.cushionInnerRadius-.01);
assert(s.backRadius+s.backHalfDepth<s.hipRadius-.5);
assert(s.hipRadius<s.cushionOuterRadius-.1);
for (const angle of [...s.arcs.map(({start,end})=>(start+end)/2),.84,1.1,Math.PI+.91,Math.PI+1.28]) {
  const {x,y,z,yaw,floorY}=thothSeatAnchor(angle);
  assert.equal(y,s.cushionY); assert.equal(floorY,s.floorY);
  const outward=new Array(Math.sin(yaw),Math.cos(yaw));
  assert(Math.abs(x*outward[0]+(z-s.centerZ)*outward[1]-s.hipRadius)<1e-8);
  for (const foot of [-.14,.14]) {
    const ankleX=x+.52*outward[0]+foot*outward[1];
    const ankleZ=z+.52*outward[1]-foot*outward[0];
    assert(Math.hypot(ankleX,ankleZ-s.centerZ)-s.baseOuterRadius>.20);
  }
  const [exitX,exitZ]=thothSeatPoint(angle,s.exitRadius);
  assert(Math.hypot(exitX,exitZ-s.centerZ)-s.baseOuterRadius>.60);
}
console.log('Both crescent backs inside, all resident seats/ankles and Carter aisle exits facing outward.');
