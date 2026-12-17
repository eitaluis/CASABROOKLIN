import assert from 'node:assert/strict';
import {FILIPE_POOL as P,swimRoute,dryRoute,breachMotion,baconFlight} from '../src/filipe-terrace.mjs';
for(let i=0;i<=360;i++){
 const t=i*Math.PI/180,p=swimRoute(t);
 assert(p.x>P.minX&&p.x<P.maxX&&p.z>P.minZ&&p.z<P.maxZ);
 // Base hull footprint projection before tail motion. No crossing of the coping.
 const half=.46*P.length,side=.44;
 for(const s of [-1,1])for(const v of [-1,1]){
  const x=p.x+s*half*Math.sin(p.yaw)+v*side*Math.cos(p.yaw);
  const z=p.z+s*half*Math.cos(p.yaw)-v*side*Math.sin(p.yaw);
  assert(x>P.minX&&x<P.maxX&&z>P.minZ&&z<P.maxZ,`swim hull outside basin at phase ${t}: ${x}, ${z}`);
 }
}
for(let t=0;t<23;t+=.1){
 const r=dryRoute(t);assert(r.x>=14&&r.x<17.1&&r.z>=16.9&&r.z<21.9&&r.dry>=0&&r.dry<=1);
}
assert(dryRoute(23).done);
assert(breachMotion(0).lift===0&&breachMotion(.49).lift>.98&&breachMotion(1).lift<.0001);
assert(!breachMotion(.47).caught&&breachMotion(.53).caught);
const hand=[11.2,14.3,22.23], mouth=[14.1,14,24.4];
assert.deepEqual(baconFlight(.08,hand,mouth),hand);
assert.deepEqual(baconFlight(.53,hand,mouth),mouth);
assert(baconFlight(.29,hand,mouth)[1]>15.2);
console.log('Filipe: pool footprint, adjacent dry landing, visible leap, bait handoff and arc verified.');
