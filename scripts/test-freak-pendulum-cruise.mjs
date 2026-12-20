import assert from 'node:assert/strict';
import {createFreakCarriage} from '../src/freak-carriage.js';
const dt=1/60, base={x:0,y:10,z:0}, bounds={x:[-1500,1500],z:[-1500,1500],y:[0,130],assemblyCeiling:140};
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function rig(){
 const c=createFreakCarriage({isReady:()=>true,canBoard:()=>true,canDock:()=>true,canExit:()=>true,
  sweep:(a,b)=>flat(a.hull,b.hull)<1.4&&flat(a.freak,b.freak)<1.4,freakAltitude:3.1});
 assert(c.board({hull:base,rider:base,yaw:0,bounds,zone:'dock',grounded:true}));assert(c.takeoff());
 for(let i=0;i<120&&c.snapshot().phase!=='flight';i++)c.update(dt);
 assert.equal(c.snapshot().phase,'flight');return c;
}
const run=(c,n,input={},continuousCruise=true)=>{let s;for(let i=0;i<n;i++)s=c.update(dt,{manual:true,cameraRelative:true,continuousCruise,...input});return s.pose;};
const c=rig(), mirror=rig(), reverse=rig(), start=c.snapshot().pose;
const ahead=run(c,180), same=run(mirror,180,{forward:1}), back=run(reverse,180,{forward:-1});
assert(flat(ahead.freak,start.freak)>32,'no thrust input still yields cruise');
assert.deepEqual(ahead,same);assert.deepEqual(ahead,back);
const deflected=run(c,40,{right:-1});
const deflect=Math.abs(wrap(deflected.pullerYaw-ahead.pullerYaw));
assert(deflect>.60);
const following=run(c,48);
assert(Math.abs(wrap(following.pullerYaw-deflected.pullerYaw))<1e-7,'neutral holds Freak heading');
assert(flat(following.freak,deflected.freak)>12,'Freak flies on after steering is released');
assert(Math.abs(wrap(following.yaw-deflected.yaw))>.18,'hull continues to sweep after release');
const pivot=rig(), prev=pivot.snapshot().pose;
const pivoted=run(pivot,55,{right:-1},false);
const residual=run(pivot,56,{},false);
assert(flat(prev.freak,residual.freak)<.001,'bird is the pivot, stays fixed under stationary test');
assert(flat(pivoted.hull,residual.hull)>1.5,'suspended hull continues its arc after bird stops in place');
const settled=run(pivot,600,{},false);
assert(Math.abs(wrap(settled.yaw-settled.pullerYaw))<.02,'oscillation decays behind the puller');
console.log(JSON.stringify({neutralCruiseDistance:flat(ahead.freak,start.freak),turnDegrees:deflect*180/Math.PI,
 hullTurnAfterRelease:Math.abs(wrap(following.yaw-deflected.yaw))*180/Math.PI,
 hullArcWithoutLeaderTranslation:flat(pivoted.hull,residual.hull)}));
