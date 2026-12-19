import assert from 'node:assert/strict';
import {cameraWalkDistance,shoulderDuelPose} from '../src/shoulder-camera.mjs';
assert.equal(cameraWalkDistance(1.77),2.55);
assert.equal(cameraWalkDistance(.62),2.75);
for(const aim of [{x:0,z:10},{x:10,z:0},{x:0,z:-10},{x:-10,z:0},{x:4,z:-7}]){
 const p={x:12,y:3,z:8},q={x:p.x+aim.x,y:p.y+1.13,z:p.z+aim.z};
 for(const aspect of [.48,1.78]){
  const hit=shoulderDuelPose(p,q,{aspect,zoom:cameraWalkDistance(aspect)});
  const d=Math.hypot(aim.x,aim.z),x=hit.camera.x-p.x,z=hit.camera.z-p.z;
  const along=(x*aim.x+z*aim.z)/d;const lateral=(z*aim.x-x*aim.z)/d;
  assert(along<-3&&along>-3.5);assert(lateral>0&&lateral<.31);
  assert(hit.camera.y-p.y>3.0&&hit.focus.y<p.y+1);
  const bend=(hit.focus.x-p.x)*aim.z-(hit.focus.z-p.z)*aim.x;assert(Math.abs(bend)<1e-7);
  const tilt=Math.atan2(hit.camera.y-hit.focus.y,Math.hypot(hit.focus.x-hit.camera.x,hit.focus.z-hit.camera.z))*180/Math.PI;
  assert(tilt>16&&tilt<32,'a raised rear view, not top-down');
  assert.equal(hit.pivot.y,4.3);
 }
}
assert.equal(shoulderDuelPose({x:0,y:0,z:0},{x:0,y:1,z:0},{aspect:1,zoom:2.55}),null);
console.log('Shoulder camera is behind Carter on either side of the arena, in portrait and landscape.');
