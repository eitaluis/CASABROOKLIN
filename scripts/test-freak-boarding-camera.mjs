import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createFreakRiverPilot} from '../src/freak-river-pilot.js';
import {FREAK_ROOF_BERTH as berth} from '../src/freak-roof-berth.mjs';
const camera=new THREE.PerspectiveCamera();
camera.position.set(36,16.4,17); camera.lookAt(38,14,11);
const originalPos=camera.position.clone(), originalAngle=camera.quaternion.clone();
const position=new THREE.Vector3(berth.exit.x,berth.exit.y,berth.exit.z);
const model={position,rotation:new THREE.Euler()};
let clock=0,finish=null,action=null,startCount=0;
const character={model,freakBoardStepDuration:.667,
  startFreakBoardStep(fn){startCount++; action='step';finish=fn;clock=0;return true;},
  updateFallback(dt){if(finish&&(clock+=dt)>=this.freakBoardStepDuration){const end=finish;finish=null;action=null;end();}},
  sitDown(){action='sit_down';return true;},
  get activeActionId(){return action;},
  stopAction(){finish=null;action=null;}
};
const controller={zone:'dock',isAirborne:false,getPosition:()=>position,setLocked(){},placeAt:p=>position.copy(p)};
const boat={boat:{},towAnchors:[{},{}],applyRidePose(){},resetRidePose(){},setTowEndpoint(){}};
const freak={canTow:()=>true,beginTow:()=>true,setTowPose(){},endTow(){},getCarriageTowPoint:()=>null};
const pilot=createFreakRiverPilot({THREE,character,controller,camera,boat,freak,colliders:[],toast(){},roofBerth:true});
assert.equal(pilot.actionLabel(),'EMBARCAR');
assert.match(pilot.interact(),/embarcando/);
assert.equal(pilot.actionLabel(),'EMBARCANDO');
assert.match(pilot.interact(),/ainda está/);
assert.equal(position.distanceTo(new THREE.Vector3(berth.exit.x,berth.exit.y,berth.exit.z)),0);
assert.equal(camera.position.distanceTo(originalPos),0);
assert.ok(camera.quaternion.angleTo(originalAngle)<1e-7);
const phases=new Set();
let progress=false;
for(let i=0;i<110;i++){
  pilot.update(1/60);
  const s=pilot.boardingStatus();
  phases.add(s.part); if(s.blend>0&&s.blend<1)progress=true;
}
assert.deepEqual([...phases],['walk','step',null]);
assert.equal(startCount,1);
assert.ok(progress&&camera.position.distanceTo(originalPos)>1);
assert.equal(action,'sit_down'); assert.equal(pilot.actionLabel(),'ACOMODANDO');
action='sit_idle';
assert.equal(pilot.actionLabel(),'DECOLAR');
console.log('Boarding: first frame kept its camera and position; walked, stepped, sat then allowed launch.');
