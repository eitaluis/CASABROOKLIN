import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {createFreakCarriage} from '../src/freak-carriage.js';
import {MOORING,WALKING_EXIT,FREAK_TOW_ALTITUDE,RIVER_BOUNDS,RIVER_ROUTE,validateRiverCourse,sweepRiverAssembly,riverReturnWaypoints,reachedWaypoint,atRiverDock} from '../src/freak-river-course.js';
import {manhattanFlightMapPoint,prepareManhattanFlightSector} from '../src/manhattan-flight-sector.mjs';

const THREE=await import(process.argv[2]?pathToFileURL(process.argv[2]).href:'three');
const districtCode=(await fs.readFile(new URL('../src/manhattan-approved-district.js',import.meta.url),'utf8'))
  .replace(/import \{GLTFLoader\}[^\n]+/,'class GLTFLoader {}');
const {MANHATTAN_CITY_SOLIDS}=await import('data:text/javascript;base64,'+Buffer.from(districtCode).toString('base64'));
assert.equal(MANHATTAN_CITY_SOLIDS.length,6);
const source=new URL('../src/waterfront-environment.js',import.meta.url);
const sky=new URL('../src/east-river-sky.js',import.meta.url).href;
const body=(await fs.readFile(source,'utf8'))
  .replace(/import \{ GLTFLoader \}[^\n]+/,'class GLTFLoader { load() {} }')
  .replace(/\.\/east-river-sky\.js\?v=[^']+/,sky)
  .replace(/\.\/static-scenery-batches\.mjs\?v=[^"']+/,new URL('../src/static-scenery-batches.mjs',import.meta.url).href)
  .replace(/import.meta.url/g,JSON.stringify(source.href));
const {buildWaterfrontEnvironment}=await import('data:text/javascript;base64,'+Buffer.from(body).toString('base64'));

for(const isTouchDevice of [false,true]) {
  const scene=new THREE.Scene();
  // Ground, seawall, buildings and their transforms come from production sources.
  // Isolate the same existing bridge in this headless geometry fixture.
  const bridgeGroup=new THREE.Group();
  const deck=new THREE.Mesh(new THREE.BoxGeometry(570,1.3,25));
  deck.position.set(306,40.55,28);
  bridgeGroup.position.z=112; bridgeGroup.add(deck); scene.add(bridgeGroup);
  const waterfront=buildWaterfrontEnvironment({THREE,scene,isTouchDevice});
  assert.equal(prepareManhattanFlightSector({THREE,waterfront}),null,'missing bridge fails closed');
  const sector=prepareManhattanFlightSector({THREE,waterfront,bridgeGroup});
  assert.ok(sector?.solids.length>=8);
  bridgeGroup.position.z=0;
  assert.equal(prepareManhattanFlightSector({THREE,waterfront,bridgeGroup}),null,'bridge in corridor fails closed');
  bridgeGroup.position.z=112;
  const {bounds}=sector,solids=[...sector.solids,...MANHATTAN_CITY_SOLIDS];
  assert(validateRiverCourse([],RIVER_BOUNDS),'original route must still work');
  assert(validateRiverCourse(solids,bounds),'new envelope permits dock-out-dock');
  function create(b) {
    const core=createFreakCarriage({isReady:()=>true,canBoard:()=>true,canDock:({hull,yaw})=>atRiverDock(hull,yaw),
      canExit:p=>p.y>=0,sweep:(a,p)=>sweepRiverAssembly(a,p,solids,b),freakAltitude:FREAK_TOW_ALTITUDE});
    assert(core.board({hull:MOORING,rider:WALKING_EXIT,grounded:true,bounds:b,yaw:MOORING.yaw,zone:'dock'}));
    assert(core.takeoff());
    for(let i=0;i<100&&core.snapshot().phase==='takeoff';i++)core.update(1/60);
    assert.equal(core.snapshot().phase,'flight');
    return core;
  }
  function leg(core,target){
    for(let i=0;i<8000;i++) {
      if(reachedWaypoint(core.snapshot().pose,target))return i;
      core.update(1/60,{waypoint:target});
    }
    assert.fail(JSON.stringify({target,status:core.snapshot()}));
  }
  const core=create(bounds);
  const stand={x:654,y:5.2,z:57,yaw:-Math.PI/2};
  const travel=[...RIVER_ROUTE.slice(0,3),{x:70,y:5.2,z:48,yaw:-Math.PI/2},stand];
  let approach=0;for(const point of travel)approach+=leg(core,point);
  const arrived=core.snapshot().pose;
  assert(arrived.hull.x>590,'the hull, not just Freak, overflies Manhattan');
  assert(arrived.hull.x>640&&arrived.freak.x<675);
  const low={hull:{x:610,y:.7,z:48},freak:{x:617.5,y:3.8,z:48},yaw:-Math.PI/2};
  const high={hull:{x:610,y:4.7,z:48},freak:{x:617.5,y:7.8,z:48},yaw:-Math.PI/2};
  assert(!sweepRiverAssembly(high,low,solids,bounds),'unsafe Manhattan descent prevented');
  const intoBrick={hull:{x:620,y:5.2,z:31},freak:{x:627.5,y:8.3,z:31},yaw:-Math.PI/2};
  assert(!sweepRiverAssembly(arrived,intoBrick,solids,bounds),'approved building volumes cannot be crossed');
  assert(!core.land(low.hull,low.yaw),'Manhattan is not a dismount point');
  assert(manhattanFlightMapPoint(arrived.hull).x>manhattanFlightMapPoint({x:620,z:57}).x);
  assert(manhattanFlightMapPoint({x:675,z:57}).x===257);
  assert(manhattanFlightMapPoint(MOORING).x<184);
  assert(manhattanFlightMapPoint({x:310,z:48}).x>184&&manhattanFlightMapPoint({x:310,z:48}).x<252);
  let returning=0;for(const point of riverReturnWaypoints(arrived))returning+=leg(core,point);
  assert(core.land(MOORING,MOORING.yaw));
  for(let i=0;i<300&&core.snapshot().phase==='landing';i++)core.update(1/60);
  assert.equal(core.snapshot().phase,'boarded');
  assert(core.leave(WALKING_EXIT));assert.equal(core.snapshot().phase,'idle');
  console.log(`${isTouchDevice?'touch':'desktop'} Manhattan x=${arrived.hull.x}; ${solids.length} actual static AABBs; seconds out ${(approach/60).toFixed(1)}, home ${(returning/60).toFixed(1)}; dry exit at original dock`);
}
