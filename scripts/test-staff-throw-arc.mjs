import assert from 'node:assert/strict';
import {createStaffThrowArc,sampleStaffThrowArc,crossedStaffThrowApex} from '../src/staff-throw-arc.mjs';
for (const [from,floor] of [[1.34,0],[14.8,13.4],[0.6,0]]){
 const arc=createStaffThrowArc(from,floor),apex=sampleStaffThrowArc(arc,arc.apexTime);
 assert.ok(Math.abs(apex.y-arc.apexY)<1e-9);assert.ok(Math.abs(apex.vy)<1e-8);
 assert.ok(apex.y-from>.8);assert.ok(arc.travelTime-arc.apexTime>.4);
 for(const dt of [1/30,1/60,1/144]){
  let t=0,y=from,triggers=0,prev=null;
  while(t<arc.travelTime){
   let next=sampleStaffThrowArc(arc,t+dt);
   if(crossedStaffThrowApex(arc,t,next.t))triggers++;
   if(prev){assert.ok(Math.abs(next.y-prev.y)<Math.max(arc.launchY,Math.abs(next.vy))*dt+.01);}
   t=next.t;y=next.y;prev=next;
  }
  assert.equal(triggers,1);assert.equal(y,floor);
 }
}
console.log('staff ballistic arc: one apex at desktop/mobile rates, continuous and exact landing');
