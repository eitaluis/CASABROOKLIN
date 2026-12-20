import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createFreakRiverPilot} from '../src/freak-river-pilot.js';
import {WALKING_EXIT} from '../src/freak-river-course.js';

const THREE=await import(process.argv[2]?pathToFileURL(process.argv[2]).href:'three');
const makeVector=p=>new THREE.Vector3(p.x,p.y,p.z);
const player=makeVector(WALKING_EXIT), boatPosition=new THREE.Vector3();
let lock=false, towed, sitting=false, prepare=0, ready=false, seatAvailable=true, outlet=true, wingPose, clearance=[];
const character={
  model:{position:player},sitDown(){if(!seatAvailable)return false;sitting=true;return true;},
  standFromSeat(fn){if(!sitting)return false;sitting=false;fn?.();return true;},
  get isSitting(){return sitting;}
};
const controller={getPosition:()=>player,setLocked:v=>{lock=v;},placeAt:p=>player.copy(p),zone:'dock',isAirborne:false};
const boat={boat:{},towAnchors:[{},{}],applyRidePose:p=>boatPosition.copy(makeVector(p)),
  resetRidePose:()=>{},setTowEndpoint:()=>{}};
const freak={prepareTow(){prepare++;},canTow(owner){return ready&&(!towed||towed===owner);},
  beginTow(owner){if(!this.canTow(owner))return false;towed=owner;return true;},
  setTowPose(owner,pose){assert.equal(owner,towed);wingPose=pose.wingMotion;return true;},
  endTow(owner){assert.equal(owner,towed);towed=null;return true;},
  getCarriageTowPoint(){return new THREE.Vector3(0,1,0);}};
const pilot=createFreakRiverPilot({THREE,character,controller,camera:new THREE.PerspectiveCamera(),
 boat,freak,colliders:clearance,toast:()=>{},canBoardCarter:()=>outlet});
assert.match(pilot.interact(),/ainda não está pronto/);
assert.equal(prepare,1);
assert.equal(lock,false);
ready=true;outlet=false;
assert.match(pilot.interact(),/seguro/);assert.equal(lock,false);assert.equal(towed,undefined);
outlet=true;seatAvailable=false;
assert.match(pilot.interact(),/seguro/);assert.equal(lock,false);assert.equal(towed,null);
seatAvailable=true;
player.set(29.05,0,34.8);
assert.match(pilot.prompt(),/margem seca/);
assert.equal(pilot.actionLabel(),null,'do not advertise boarding from the wooden pier');
assert.match(pilot.interact(),/margem seca/);
player.set(30.05,0,41.1);
assert.equal(pilot.isBoardingAvailable(),false,'do not board from the water beyond the safe bank');
player.set(29.45,0,41.1);
controller.isAirborne=true;
assert.equal(pilot.actionLabel(),null,'no boarding while airborne');
controller.isAirborne=false;
const obstruction={minX:29.4,maxX:29.58,minY:.2,maxY:1.3,minZ:40.8,maxZ:41.24};
clearance.push(obstruction);
assert.equal(pilot.actionLabel(),null,'collider at bank disallows boarding through it');
clearance.pop();
assert.equal(pilot.actionLabel(),'EMBARCAR','dry edge next to tie rope is a safe boarding position');
pilot.preview();assert.ok(towed,'dock preview claims rig without walking lock');assert.equal(lock,false);
assert.match(pilot.interact(),/acomoda/);assert.equal(lock,true);assert.ok(towed);assert.equal(pilot.actionLabel(),'DECOLAR');
assert.equal(pilot.cancelAtDock(),true);assert.equal(lock,false);assert.equal(towed,null);
assert.match(pilot.interact(),/acomoda/);
assert.match(pilot.interact(),/deixa a água/);
assert.equal(pilot.cancelAtDock(),false);
const phases=new Set();
for(let i=0;i<70&&pilot.snapshot().phase==='takeoff';i++)phases.add(pilot.update(1/30).phase);
assert.equal(pilot.isManual(),true);
const initial=pilot.snapshot().pose;
for(let i=0;i<56;i++)pilot.update(1/30,{throttle:0,steer:-1,lift:1});
assert.ok(pilot.snapshot().pose.hull.y>initial.hull.y+.4,'lift responds before any route');
assert.notEqual(pilot.snapshot().pose.yaw,initial.yaw,'steer changes heading');
for(let i=0;i<80;i++)pilot.update(1/30,{throttle:1,steer:0,lift:0});
assert.ok(Math.abs(pilot.snapshot().pose.hull.x-initial.hull.x)>3,'forward thrust controls travel');
assert.match(pilot.interact(),/retorno assistido/);
assert.equal(pilot.isManual(),false);
for(let i=0;i<3000;i++){
 const s=pilot.update(1/30);phases.add(s.phase);
 if(phases.has('flight')&&s.phase==='boarded')break;
}
assert.deepEqual([...phases],['takeoff','flight','landing','boarded']);
assert.equal(lock,true);assert.ok(towed);assert.equal(wingPose,'flap');
assert.equal(pilot.actionLabel(),'SAIR');
assert.match(pilot.interact(),/desembarcou/);
assert.deepEqual(player.toArray(),makeVector(WALKING_EXIT).toArray());
assert.equal(lock,false);assert.equal(towed,null);
console.log('Papyri live-host API tests passed with exact Three: rig gate, ownership, rollback, dock cancel, sequence and safe dismount.');

// The roof shortcut and the mobile action must agree before the high-detail
// rig is ready, and the first tap must board, never start flight by itself.
const {FREAK_ROOF_BERTH:berth}=await import('../src/freak-roof-berth.mjs');
player.copy(makeVector(berth.exit));
ready=false;
let nativeError=null,retryRequested=false;
freak.nativeStatus=()=>({error:nativeError});
freak.prepareTow=({retry=false}={})=>{retryRequested=retry;};
const roofPilot=createFreakRiverPilot({THREE,character,controller,camera:new THREE.PerspectiveCamera(),
 boat,freak,colliders:[],toast:()=>{},canBoardCarter:()=>true,roofBerth:true});
assert.equal(roofPilot.actionLabel(),'CARREGANDO FREAK');
assert.equal(roofPilot.isBoardingAvailable(),false);
nativeError='network';
assert.equal(roofPilot.actionLabel(),'TENTAR DE NOVO');
assert.match(roofPilot.interact(),/de novo/);
assert.equal(retryRequested,true);
nativeError=null;
ready=true;
assert.equal(roofPilot.actionLabel(),'EMBARCAR');
assert.match(roofPilot.interact(),/acomoda/);
assert.equal(roofPilot.snapshot().phase,'boarded');
assert.equal(roofPilot.actionLabel(),'DECOLAR');
assert.match(roofPilot.interact(),/Freak salta/);
assert.equal(roofPilot.snapshot().phase,'takeoff');
console.log('Roof shortcut and mobile tap phases verified, including load failure retry and separate takeoff.');
