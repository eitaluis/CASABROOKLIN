import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {createCarterFalconFlight} from '../src/carter-falcon-flight.mjs';
import {createFreakCarriage} from '../src/freak-carriage.js';
import {FREAK_ROOF_BERTH as roof,FREAK_ROOF_LAUNCH,roofReturnWaypoints,atRoofBerth} from '../src/freak-roof-berth.mjs';
import {MOORING,WALKING_EXIT,FREAK_TOW_ALTITUDE,sweepRiverAssembly,riverReturnWaypoints,reachedWaypoint,atRiverDock,RIVER_ROUTE} from '../src/freak-river-course.js';
import {prepareManhattanFlightSector,manhattanFlightMapPoint} from '../src/manhattan-flight-sector.mjs';
import {NYC_LIMITS,NYC_FALCON_LIMITS,NYC_COLLISIONS,createNYCFlyover,clearNYCFalcon,collectFalconWaterfrontSolids,clampNYCCamera} from '../src/nyc-flyover.mjs';
const THREE=await import(pathToFileURL(process.argv[2]).href);
const src=new URL('../src/waterfront-environment.js',import.meta.url);
const sky=new URL('../src/east-river-sky.js',import.meta.url).href;
const body=readFileSync(src,'utf8').replace(/import \{ GLTFLoader \}[^\n]+/,'class GLTFLoader { load() {} }')
 .replace(/\.\/east-river-sky\.js\?v=[^']+/,sky).replace(/\.\/static-scenery-batches\.mjs\?v=[^"']+/,new URL('../src/static-scenery-batches.mjs',import.meta.url).href).replace(/import.meta.url/g,JSON.stringify(src.href));
const {buildWaterfrontEnvironment}=await import('data:text/javascript;base64,'+Buffer.from(body).toString('base64'));
assert(NYC_COLLISIONS.boxes.length>=100);
const height=66,maxRoof=Math.max(...NYC_COLLISIONS.boxes.filter(b=>b.minZ<86&&b.maxZ>13).map(b=>b.maxY));
assert(maxRoof<height-1.2,'both hull and tow clear measured roofs in corridor');
for(const isTouchDevice of [false,true]){
 const scene=new THREE.Scene();
 const bridgeGroup=new THREE.Group(),deck=new THREE.Mesh(new THREE.BoxGeometry(570,1.3,25));
 deck.position.set(306,40.55,28);deck.name='tabuleiro contínuo da Williamsburg Bridge';bridgeGroup.position.z=112;bridgeGroup.add(deck);scene.add(bridgeGroup);
 const waterfront=buildWaterfrontEnvironment({THREE,scene,isTouchDevice,realNYC:true});
 const sector=prepareManhattanFlightSector({THREE,waterfront,bridgeGroup,flightBounds:NYC_LIMITS});
 assert(sector,'same built-in shore/bridge geometry must support the selected tile');
 const airSolids=collectFalconWaterfrontSolids({THREE,waterfront,bridgeGroup});
 assert(airSolids.length>20);
 const taxi=(a,b)=>clearNYCFalcon(a,b,airSolids);
 const p=(x,y,z)=>({x,y,z});
 assert(taxi(p(220,1,-92),p(252,1,-92)),'real water may be skimmed outside canal');
 assert(!taxi(p(300,40.55,118),p(300,40.55,160)),'solid Williamsburg Bridge deck');
 assert(taxi(p(300,27,118),p(300,27,160)),'there is air below that deck between supports');
 assert(taxi(p(300,110,118),p(300,110,160)),'there is air above that deck');
 assert(!taxi(p(34,1,102),p(28,1,102)),'the visible seawall, not an entire river plane');
 assert(taxi(p(34,5,102),p(28,5,102)));
 assert(taxi(p(4,110,30),p(-320,110,30)),'western Brooklyn reaches built geometry');
 assert(taxi(p(665,195,-128),p(910,195,-128)),'falcon has air north and above the old ceiling');
 assert(taxi(p(680,205,193),p(900,205,230)),'falcon has air in the south of the city');
 assert(!taxi(p(665,224,-128),p(665,228,-128)),'remain within the rendered sky safety limit');
 assert(!taxi(p(-421,90,0),p(-435,90,0)),'do not leave the built map');
 const city=createNYCFlyover({THREE,waterfront,isTouchDevice});
 city.update({x:28,y:1,z:42});
 const distant=city.stats();
 assert(distant.visibleFar>0&&distant.visibleNear===0);
 city.update({x:760,y:52,z:51});
 assert(city.stats().visibleNear>0&&city.stats().visibleNear+city.stats().visibleFar===city.stats().tiles);
 city.update({x:760,y:52,z:51},false);
 assert.equal(city.root.visible,false);
 const wall=NYC_COLLISIONS.boxes.find(b=>b.id==='1083401'),zc=(wall.minZ+wall.maxZ)/2;
 const collisionA={x:wall.minX-3,y:12,z:zc},collisionB={x:wall.maxX+3,y:12,z:zc};
 assert(NYC_COLLISIONS.query({...wall}).includes(wall));
 assert(!clearNYCFalcon(collisionA,collisionB,sector.solids),'no crossing real building even when render group hidden');
 assert(clearNYCFalcon({...collisionA,y:height},{...collisionB,y:height},sector.solids));
 const camera=new THREE.PerspectiveCamera();camera.position.set(collisionA.x,12,zc);
 assert(clampNYCCamera(camera,{x:collisionB.x,y:10,z:zc}));
 assert(camera.position.x>wall.maxX);
 assert.equal(clampNYCCamera(camera,{x:collisionB.x,y:10,z:zc}),false);

 const c=createFreakCarriage({isReady:()=>true,canBoard:()=>true,canExit:()=>true,
  canDock:({hull,yaw})=>atRiverDock(hull,yaw),freakAltitude:FREAK_TOW_ALTITUDE,
  sweep:(a,b)=>sweepRiverAssembly(a,b,sector.solids,NYC_LIMITS,NYC_COLLISIONS.query)});
 assert(c.board({hull:MOORING,rider:WALKING_EXIT,yaw:MOORING.yaw,grounded:true,zone:'dock',bounds:NYC_LIMITS}));
 assert(c.takeoff());
 function stepUntil(input,done,max=20000,core=c){
  for(let i=0;i<max;i++){core.update(1/60,input);if(done(core.snapshot()))return core.snapshot();}
  assert.fail(JSON.stringify({input,s:core.snapshot()}));
 }
 stepUntil({},s=>s.phase==='flight');
 for(const waypoint of RIVER_ROUTE.slice(0,3))stepUntil({waypoint},s=>reachedWaypoint(s.pose,waypoint));
 let waypoint={x:300,y:height,z:50,yaw:-Math.PI/2};
 stepUntil({waypoint},s=>reachedWaypoint(s.pose,waypoint));
 const view=stepUntil({manual:true,cameraRelative:true,forward:1,cameraYaw:-Math.PI/2,cameraPitch:0},s=>s.pose.hull.x>945);
 assert(manhattanFlightMapPoint(view.pose.hull,NYC_LIMITS).x>253);
 assert(!c.land({x:950,y:0,z:50}));
 for(const waypoint of riverReturnWaypoints(view.pose,NYC_LIMITS))stepUntil({waypoint},s=>reachedWaypoint(s.pose,waypoint));
 assert(c.land(MOORING,MOORING.yaw));stepUntil({},s=>s.phase==='boarded');assert(c.leave(WALKING_EXIT));
 // Cover the wider area with the full rendered tow assembly, not just a point.
 const expanded=[...sector.solids,...airSolids];
 const roofRig=createFreakCarriage({isReady:()=>true,canBoard:()=>true,canExit:()=>true,roofDeparture:FREAK_ROOF_LAUNCH,
  canDock:({hull,yaw})=>atRoofBerth(hull,yaw),freakAltitude:FREAK_TOW_ALTITUDE,
  sweep:(a,b)=>sweepRiverAssembly(a,b,expanded,NYC_LIMITS,NYC_COLLISIONS.query)});
 assert(roofRig.board({hull:roof,rider:roof.exit,yaw:roof.yaw,grounded:true,zone:'dock',bounds:NYC_LIMITS}));
 assert(roofRig.takeoff());stepUntil({},s=>s.phase==='flight',300,roofRig);
 const legs=[{x:80,y:108,z:31},{x:-260,y:108,z:-103},{x:325,y:108,z:197},{x:870,y:186,z:219},{x:960,y:186,z:-104}];
 for(const leg of legs)stepUntil({waypoint:leg},s=>reachedWaypoint(s.pose,leg),24000,roofRig);
 const beyond=roofRig.snapshot().pose;
 assert(beyond.hull.y>180&&beyond.hull.z<-90,'carriage flies beyond old height and channel');
 for(const leg of roofReturnWaypoints(beyond,NYC_LIMITS))stepUntil({waypoint:leg},s=>reachedWaypoint(s.pose,leg),24000,roofRig);
 assert(roofRig.land(roof,roof.yaw));stepUntil({},s=>s.phase==='boarded',1000,roofRig);
 assert(atRoofBerth(roofRig.snapshot().pose.hull,roofRig.snapshot().pose.yaw));
 console.log(isTouchDevice?'Touch wide airspace':'Desktop wide airspace','Brooklyn west, north and south of the old corridor, altitude 186 m, return to roof.');

 console.log(isTouchDevice?'Touch geometry':'Desktop geometry', city.stats().buildings,city.stats().tiles,
   'building LOS, real carriage play path to x>945 and safe original dry landing passed');

 const f=createCarterFalconFlight({isReady:()=>true,sweptClear:(a,b)=>clearNYCFalcon(a,b,sector.solids),
  safeLanding:(p,z)=>z==='dock'&&p.x<28&&p.x>=-26&&p.y===0&&p.z>=20&&p.z<=55});
 assert(f.toggle({grounded:true,position:{x:0,y:0,z:42},zone:'dock',yaw:-Math.PI/2,volume:NYC_FALCON_LIMITS}));
 stepUntil({},s=>s.phase==='flight',200,f);
 const fwd={forward:1,boost:true,cameraYaw:Math.PI/2,cameraPitch:-.78};
 stepUntil({vertical:1,cameraPitch:-.78},s=>s.position.y>=height+.2,8000,f);
 stepUntil(fwd,s=>s.position.x>950,20000,f);
 assert(!f.toggle({landingPoint:{x:950,y:0,z:42}}));
 // Mapped streets and open river share the same airspace at either bank.
 const a={x:930,y:102,z:42}, b={x:930,y:102,z:-44};
 assert(clearNYCFalcon(a,b,sector.solids));
 assert(clearNYCFalcon(b,{...b,x:394},airSolids));
 // A controlled return stays in the East River path: back up without
 // using the mouse to change direction, retaining the original air lane.
 const returning=createCarterFalconFlight({isReady:()=>true,sweptClear:(s,t)=>clearNYCFalcon(s,t,sector.solids),
  safeLanding:(q,z)=>z==='dock'&&q.x<28&&q.x>=-26&&q.y===0&&q.z>=20&&q.z<=55});
 assert(returning.toggle({grounded:true,position:{x:0,y:0,z:42},zone:'dock',yaw:-Math.PI/2,volume:NYC_FALCON_LIMITS}));
 stepUntil({},s=>s.phase==='flight',200,returning);
 stepUntil({vertical:1},s=>s.position.y>=103,1000,returning);
 stepUntil(fwd,s=>s.position.x>700,4000,returning);
 const back={forward:-1,cameraYaw:-Math.PI/2};
 stepUntil(back,s=>s.position.x<22,14000,returning);
 const down=stepUntil({vertical:-1,cameraPitch:.78},s=>s.position.y<2,4000,returning).position;
 assert(returning.toggle({landingPoint:{x:Math.max(-26,down.x),y:0,z:down.z}}));
 stepUntil({},s=>s.phase==='human',1000,returning);
 console.log('Falcon: takeoff, manual NYC crossing and return, dry quay landing passed');
 const free=createCarterFalconFlight({isReady:()=>true,sweptClear:taxi,safeLanding:(p,z)=>z==='dock'&&p.y===0&&Math.abs(p.x)<26&&p.z>=20&&p.z<=55});
 assert(free.toggle({grounded:true,position:p(0,0,42),zone:'dock',yaw:-Math.PI/2,volume:NYC_FALCON_LIMITS}));
 stepUntil({},s=>s.phase==='flight',200,free);
 stepUntil({vertical:1},s=>s.position.y>=106,1300,free);
 function steer(yaw){
   const diff=s=>Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw));
   const dir=-Math.sign(diff(free.snapshot()));
   stepUntil({right:dir},s=>Math.abs(diff(s))<.026,120,free);
 }
 stepUntil({forward:1,boost:true},s=>s.position.x>280,5000,free);
 steer(0);
 stepUntil({forward:1,boost:true},s=>s.position.z< -95,5000,free);
 steer(Math.PI);
 stepUntil({forward:1,boost:true},s=>s.position.z>203,9000,free);
 steer(0);
 stepUntil({forward:1,boost:true},s=>s.position.z<43,7000,free);
 steer(Math.PI/2);
 stepUntil({forward:1,boost:true},s=>s.position.x< -145,14000,free);
 steer(-Math.PI/2);
 stepUntil({forward:1,boost:true},s=>s.position.x>=12,7000,free);
 const down2=stepUntil({vertical:-1},s=>s.position.y<2,4500,free).position;
 assert(free.toggle({landingPoint:{...down2,y:0}}));
 stepUntil({},s=>s.phase==='human',1000,free);
 console.log('Full falcon controls: river north→bridge south→western Brooklyn→dock, and solid deck at its real height.');
}
