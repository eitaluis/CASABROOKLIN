import assert from 'node:assert/strict';
import {createCarterFalconFlight} from '../src/carter-falcon-flight.mjs';
import {FALCON_BASE,FALCON_WATERFRONT,CARRIAGE_WATERFRONT,clearWaterfrontFalcon,waterfrontLanding} from '../src/williamsburg-flight-sector.mjs';
import {MANHATTAN_RIVER_BOUNDS} from '../src/manhattan-flight-sector.mjs';
import {createFreakCarriage} from '../src/freak-carriage.js';
import {MOORING,WALKING_EXIT,RIVER_BOUNDS,RIVER_ROUTE,FREAK_TOW_ALTITUDE,sweepRiverAssembly,atRiverDock,reachedWaypoint,riverReturnWaypoints} from '../src/freak-river-course.js';
import {GROUND_FOG,exteriorFlightFog} from '../src/exterior-flight-altitude.mjs';
const delta=1/60;
const east=-Math.PI/2;
const wait=(core,input,until,n=9000)=>{
 for(let i=0;i<n;i++){
  core.update(delta,input);
  const s=core.snapshot();if(until(s))return s;
 }
 assert.fail(JSON.stringify(core.snapshot()));
};
assert.equal(exteriorFlightFog(undefined),GROUND_FOG);
assert.equal(exteriorFlightFog(8),GROUND_FOG);
assert(exteriorFlightFog(50)<GROUND_FOG*.8);
const transmittance=(dist,density)=>Math.exp(-dist*dist*density*density);
assert(transmittance(600,exteriorFlightFog(54))>transmittance(600,GROUND_FOG));
assert.equal(exteriorFlightFog(6,.00048),.00048);

for(const v of [FALCON_BASE,FALCON_WATERFRONT]){
 const wall={minX:14,maxX:16,minY:0,maxY:9,minZ:37,maxZ:46};
 const sweep=(a,b)=>clearWaterfrontFalcon(a,b,[wall]);
 const land=(p,z)=>waterfrontLanding(p,z,[wall]);
 const f=createCarterFalconFlight({isReady:()=>true,sweptClear:sweep,safeLanding:land});
 assert(f.toggle({grounded:true,position:{x:0,y:0,z:41},zone:'dock',yaw:east,volume:v}));
 wait(f,{},s=>s.phase==='flight');
 const untilHeight=wait(f,{forward:1,cameraYaw:east,cameraPitch:.78},s=>s.position.y>=v.maxY-.12);
 assert(untilHeight.position.y>40&&untilHeight.position.y<=v.maxY);
 wait(f,{forward:1,cameraYaw:Math.PI/2,cameraPitch:0},s=>s.position.x<9);
 const low=wait(f,{forward:1,cameraYaw:Math.PI/2,cameraPitch:-.78},s=>s.position.y<1.8);
 for(let i=0;i<900;i++)f.update(delta,{forward:1,cameraYaw:east,cameraPitch:0});
 const blocked=f.snapshot().position;
 assert(blocked.x<14&&blocked.x>12,'swept obstacle stops low passage after high overflight');
 const safe=wait(f,{forward:1,cameraYaw:Math.PI/2,cameraPitch:0},s=>s.position.x<8);
 assert(f.toggle({landingPoint:{x:safe.position.x,y:0,z:safe.position.z}}));
 wait(f,{},s=>s.phase==='human');
 console.log('Falcon successfully took off, climbed, cleared obstacle at altitude, descended and landed:',v.maxY);
}
for(const b of [RIVER_BOUNDS,CARRIAGE_WATERFRONT,MANHATTAN_RIVER_BOUNDS]){
 const c=createFreakCarriage({isReady:()=>true,canBoard:()=>true,canExit:()=>true,canDock:({hull,yaw})=>atRiverDock(hull,yaw),
  freakAltitude:FREAK_TOW_ALTITUDE,sweep:(a,b2)=>sweepRiverAssembly(a,b2,[],b)});
 assert(c.board({hull:MOORING,rider:WALKING_EXIT,bounds:b,yaw:MOORING.yaw,zone:'dock',grounded:true}));
 assert(c.takeoff());wait(c,{},s=>s.phase==='flight');
 for(const waypoint of RIVER_ROUTE.slice(0,3))wait(c,{waypoint},s=>reachedWaypoint(s.pose,waypoint));
 const high=wait(c,{manual:true,cameraRelative:true,forward:1,cameraYaw:east,cameraPitch:.78},s=>s.pose.hull.y>=b.y[1]-.16);
 assert(high.pose.hull.y<=b.y[1]);
 assert(high.pose.freak.y>high.pose.hull.y+2.2);
 const low=wait(c,{manual:true,throttle:0,lift:-1},s=>s.pose.hull.y<=7.5);
 assert(low.pose.hull.y>=2.65);
 const highAgain=wait(c,{manual:true,throttle:0,lift:1},s=>s.pose.hull.y>=b.y[1]-.15);
 for(const waypoint of riverReturnWaypoints(highAgain.pose))wait(c,{waypoint},s=>reachedWaypoint(s.pose,waypoint),16000);
 assert(c.land(MOORING,MOORING.yaw));wait(c,{},s=>s.phase==='boarded');
 assert(c.leave(WALKING_EXIT));assert.equal(c.snapshot().phase,'idle');
 console.log('Carriage launched, reached envelope with both input modes, descended and returned to the original dock:',b.y[1]);
}
