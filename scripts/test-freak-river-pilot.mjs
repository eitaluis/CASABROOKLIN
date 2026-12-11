import assert from 'node:assert/strict';
import {createFreakCarriage} from '../src/freak-carriage.js';
import {MOORING,WALKING_EXIT,RIVER_BOUNDS,RIVER_ROUTE,atDryExit,atRiverDock,clearWalkingExit,reachedWaypoint,sweepRiverAssembly,validateRiverCourse} from '../src/freak-river-course.js';
let ready=true, obstacles=[];
const core=createFreakCarriage({
  isReady:()=>ready,
  canBoard:(rider,_,zone)=>zone==='dock'&&atDryExit(rider),
  sweep:(a,b)=>sweepRiverAssembly(a,b,obstacles),
  canDock:({hull,yaw})=>atRiverDock(hull,yaw),
  canExit:(p,{hull,yaw})=>atRiverDock(hull,yaw)&&clearWalkingExit(p,obstacles),
  freakAltitude:3.1
});
const launch={hull:MOORING,rider:WALKING_EXIT,grounded:true,zone:'dock',yaw:MOORING.yaw,bounds:RIVER_BOUNDS};
ready=false;
assert.equal(core.board(launch),false,'missing exact approved rig cannot board');
ready=true;
assert.equal(core.board({...launch,zone:'hall'}),false);
assert.equal(core.board({...launch,grounded:false}),false);
assert.equal(core.board({...launch,rider:{x:33,y:0,z:42}}),false);
assert.equal(core.board(launch),true);
const launchPose=core.snapshot().pose;
const midpoint={...launchPose,hull:{...launchPose.hull,x:32},freak:{...launchPose.freak,x:32}};
assert.equal(sweepRiverAssembly(launchPose,midpoint,[]),false,'puller, hull and tether cannot cross low quay');
assert.equal(core.takeoff(),true);
for(let i=0;i<120&&core.snapshot().phase!=='flight';i++)core.update(1/60);
assert.equal(core.snapshot().phase,'flight');
assert.equal(core.leave(WALKING_EXIT),false,'no airborne exit');
const airborne=core.snapshot().pose;
const obstacle={minX:32,maxX:35,minY:.1,maxY:6,minZ:40,maxZ:55};
assert.equal(sweepRiverAssembly(airborne,airborne,[obstacle]),false);
for(let leg=0;leg<RIVER_ROUTE.length;leg++){
  let n=0;
  for(;n<900&&!reachedWaypoint(core.snapshot().pose,RIVER_ROUTE[leg]);n++)core.update(1/60,{waypoint:RIVER_ROUTE[leg]});
  assert.ok(n<900, 'course passed each swept leg: '+leg+' '+JSON.stringify(core.snapshot()));
}
assert.equal(core.land({...MOORING,x:MOORING.x+4}),false,'only exact planned mooring');
assert.equal(core.land(MOORING,MOORING.yaw),true);
for(let i=0;i<260&&core.snapshot().phase!=='boarded';i++)core.update(1/60);
assert.equal(core.snapshot().phase,'boarded');
assert.equal(core.leave({...WALKING_EXIT,x:30.5}),false);
assert.equal(core.leave(WALKING_EXIT),true);
assert.equal(core.snapshot().controls,'character');
assert.equal(validateRiverCourse([]),true);
assert.equal(validateRiverCourse([obstacle]),false,'preflight refuses persistent in-route obstruction');
console.log('Guided papyrus pilot: unavailable rig, boarding, lift, all river legs, obstacles, safe landing/exit passed.');
