import assert from 'node:assert/strict';
import {formalVictoryShot} from '../src/formal-duel-camera.mjs';
const a={x:-26,y:16.875,z:5.1},b={x:-27,y:16.875,z:-4.9};
const s={phase:'outro',resultReason:'ko',outcome:'player',phaseSeconds:0};
const p=formalVictoryShot(s,a,b,{x:0,z:-1});
assert.equal(p.target.x,a.x);assert.equal(p.target.z,a.z);assert(p.target.y-a.y>1.3);
const q=formalVictoryShot({...s,outcome:'opponent',phaseSeconds:1.2},a,b);
assert.equal(q.target.x,b.x);assert.equal(q.target.z,b.z);assert(q.fov<p.fov);
assert(q.views[0].x!==q.views[1].x);
for(const shot of [p,q]){
 assert(shot.views.every(v=>shot.target.y-v.y>.4));
 assert(shot.views.every(v=>v.y-a.y>=1&&v.y-a.y<1.2));
}
const mobile=formalVictoryShot({...s,phaseSeconds:1.2},a,b,{x:0,z:-1},.56);
assert(mobile.fov>=48&&mobile.fov<=52);
assert(mobile.target.y-mobile.views[0].y>.4);
for(const reason of ['time','ring-out','double-ko','withdrawn','interrupted'])
 assert.equal(formalVictoryShot({...s,resultReason:reason},a,b),null);
assert.equal(formalVictoryShot({...s,outcome:'draw'},a,b),null);
console.log('Winner-specific chest-up 3/4 push-in on both sides, no victory close-up on draws or non-KO exits.');
