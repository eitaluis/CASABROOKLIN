import assert from 'node:assert/strict';
import {createFreakCarriage} from '../src/freak-carriage.js';
import {EXTERIOR_FLIGHT} from '../src/exterior-flight-altitude.mjs';
const dt=1/60;
const bounds={x:[-700,700],z:[-700,700],y:[0,EXTERIOR_FLIGHT.carriageManhattan],
 assemblyCeiling:EXTERIOR_FLIGHT.carriageManhattan+EXTERIOR_FLIGHT.assemblyHeadroom};
const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const base={x:0,y:0,z:0};
const core=createFreakCarriage({isReady:()=>true,canBoard:()=>true,canDock:()=>true,canExit:()=>true,freakAltitude:3.1,
 sweep:(a,b)=>len(a.hull,b.hull)<1.3&&len(a.freak,b.freak)<1.3});
assert(core.board({hull:base,rider:base,yaw:0,bounds,zone:'dock',grounded:true}));
assert(core.takeoff());
function run(sec,input){let s;for(let i=0;i<Math.round(sec/dt);i++)s=core.update(dt,{manual:true,cameraRelative:true,...input});return s;}
const launch=run(2.5,{});
assert.equal(launch.phase,'flight');
const cruise=run(2.5,{forward:1});
assert(cruise.pose.freak.z<cruise.pose.hull.z-7.5);
const turning=run(.5,{forward:1,right:1});
const turnBird=Math.abs(wrap(turning.pose.pullerYaw-cruise.pose.pullerYaw));
const turnBoat=Math.abs(wrap(turning.pose.yaw-cruise.pose.yaw));
assert(turnBird>.53&&turnBoat>.05&&turnBoat<turnBird*.64,{turnBird,turnBoat});
const xBefore=turning.pose.hull.x;
const alongCurve=run(1.3,{forward:1,right:0});
assert(Math.abs(alongCurve.pose.hull.x-xBefore)>1,'boat follows the curve, not just turns in place');
const finish=run(3,{});
assert(Math.abs(wrap(finish.pose.yaw-finish.pose.pullerYaw))<.05,'settles behind Freak');
const pullingUp=run(.6,{vertical:1});
assert(pullingUp.pose.freak.y-finish.pose.freak.y>pullingUp.pose.hull.y-finish.pose.hull.y+.75,'puller climbs first');
const flyHigh=run(12,{vertical:1});
assert(flyHigh.pose.hull.y>81&&flyHigh.pose.hull.y<=bounds.y[1]);
const atCeiling=run(20,{vertical:1});
assert(atCeiling.pose.hull.y>131&&atCeiling.pose.freak.y<bounds.assemblyCeiling);
const dive=run(.5,{vertical:-1});
assert(atCeiling.pose.freak.y-dive.pose.freak.y>atCeiling.pose.hull.y-dive.pose.hull.y+.45,'boat descends after the lead');
const atLevel=run(4,{});
assert(atLevel.pose.hull.y>=bounds.y[0]);
console.log(JSON.stringify({turnBird,turnBoat,hullTop:atCeiling.pose.hull.y,freakTop:atCeiling.pose.freak.y,initialClimbGap:pullingUp.pose.freak.y-finish.pose.freak.y-(pullingUp.pose.hull.y-finish.pose.hull.y),initialDiveGap:atCeiling.pose.freak.y-dive.pose.freak.y-(atCeiling.pose.hull.y-dive.pose.hull.y)},null,2));
