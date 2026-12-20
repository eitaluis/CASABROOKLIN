import assert from 'node:assert/strict';
import {freakLaunchProfile} from '../src/freak-launch-profile.mjs';
import {createFreakCarriage} from '../src/freak-carriage.js';
import {sweepRiverAssembly,RIVER_BOUNDS,FREAK_TOW_ALTITUDE,reachedWaypoint} from '../src/freak-river-course.js';
import {FREAK_ROOF_BERTH as b,FREAK_ROOF_LAUNCH as launch,atRoofBerth,onRoofBoardingLane,roofFlightBounds,roofReturnWaypoints} from '../src/freak-roof-berth.mjs';
const bounds=roofFlightBounds(RIVER_BOUNDS),dock={hull:b,rider:b.exit,yaw:b.yaw,bounds,zone:'dock',grounded:true};
const rail=(minX,maxX,minZ,maxZ)=>({minX,maxX,minZ,maxZ,minY:13.10,maxY:14.16});
const rails=[rail(33.3,48.58,7.66,7.78),rail(33.3,48.58,13.99,14.11),rail(48.52,48.64,7.66,14.12)];
const craft=(obstacles=rails)=>createFreakCarriage({isReady:()=>true,freakAltitude:FREAK_TOW_ALTITUDE,roofDeparture:launch,
 canBoard:p=>onRoofBoardingLane(p),sweep:(a,z)=>sweepRiverAssembly(a,z,obstacles,bounds),
 canDock:a=>atRoofBerth(a.hull,a.yaw),canExit:p=>onRoofBoardingLane(p)});
const go=craft(),dt=1/60;
assert(!go.board({...dock,rider:{x:28.15,y:0,z:40.5}}),'The lower water dock does not board this preview.');
assert(go.board(dock));const moored=go.snapshot().pose;
assert(Math.abs(moored.freak.y-13.10)<1e-5);assert(go.takeoff());
for(let i=0;i<17;i++)go.update(dt);
let ss=go.snapshot();
assert.equal(ss.phase,'takeoff');assert(ss.pose.freak.y>13.65);assert.equal(ss.pose.hull.y,b.y);
let maxStep=0,last=ss.pose;
for(let i=0;i<180&&go.snapshot().phase==='takeoff';i++){
  ss=go.update(dt);maxStep=Math.max(maxStep,Math.abs(ss.pose.freak.y-last.freak.y));last=ss.pose;
}
assert.equal(ss.phase,'flight');assert(ss.pose.hull.y>b.y+14.5);assert(maxStep>.35&&maxStep<.76);
assert(ss.pose.freak.x>ss.pose.hull.x+8&&ss.pose.freak.y>ss.pose.hull.y+2.7);
for(const u of [.24,.58,.86])assert(freakLaunchProfile(u).impulse>.94);
for(const u of [.08,.38,.71,1])assert(freakLaunchProfile(u).impulse<.04);
assert(freakLaunchProfile(.17).boatY===0&&freakLaunchProfile(.17).birdY>.4);
for(const [from,to,expected] of [[.19,.42,4.3],[.47,.73,4.8],[.75,1,5.5]]){
 const h=t=>freakLaunchProfile(t).boatY;
 assert(Math.abs(h(to)-h(from)-expected)<1e-6);
 const e=.01,m=(from+to)/2;
 assert(h(m+e)-h(m)>6*(h(from+e)-h(from)));
 assert(h(m)-h(m-e)>6*(h(to)-h(to-e)));
}
assert(Math.abs(freakLaunchProfile(1).boatY-launch.rise)<1e-6);
for(let i=0;i<150;i++)ss=go.update(dt,{manual:true,throttle:1,lift:.6});
assert(ss.pose.hull.x>45);
for(const waypoint of roofReturnWaypoints(ss.pose,bounds)){
 let reached=false;
 for(let i=0;i<1800;i++){
   ss=go.update(dt,{waypoint});
   if(reachedWaypoint(ss.pose,waypoint)){reached=true;break;}
 }
 assert(reached,'Assisted return blocked at '+JSON.stringify(waypoint));
}
assert(go.land(b,b.yaw));
for(let i=0;i<930&&go.snapshot().phase==='landing';i++)go.update(dt);
ss=go.snapshot();assert.equal(ss.phase,'boarded');assert(atRoofBerth(ss.pose.hull,ss.pose.yaw));
assert.deepEqual(ss.pose.freak,moored.freak);assert(go.leave(b.exit));assert.equal(go.snapshot().phase,'idle');
const blocked=craft([...rails,{minX:43,maxX:54,minZ:8,maxZ:13,minY:17.5,maxY:24}]);
assert(blocked.board(dock));assert(!blocked.takeoff());assert.equal(blocked.snapshot().phase,'boarded');assert(blocked.leave(b.exit));
console.log('Roof berth, dry gate, collision-blocked preflight rollback, grounded Freak-first leap, cruise and exact nest return passed.');
