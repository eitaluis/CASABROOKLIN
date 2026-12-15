// Run: node scripts/validate-hall-training-walkway.mjs /path/to/three.module.mjs
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {HALL_TRAINING_WALKWAY as w,hallTrainingProximity,installHallTrainingWalkway,isHallTrainingPair,otherHouseProximity} from '../src/hall-training-walkway.mjs';
const THREE=await import(pathToFileURL(resolve(process.argv[2])).href);
const {createThirdPersonController}=await import('../src/third-person.js');
const y=w.floorY;

assert(isHallTrainingPair('hall','training')&&isHallTrainingPair('training','hall'));
assert(!isHallTrainingPair('library','training'));
assert.deepEqual(hallTrainingProximity('hall',{x:-12.5,y,z:1}),{prepare:'training',secondary:'training'});
assert.deepEqual(hallTrainingProximity('hall',{x:-12.5,y,z:1},true),{prepare:'training',secondary:'training'});
for(const touch of [true,false]){
 assert.equal(hallTrainingProximity('hall',{x:-8.95,y,z:0},touch).secondary,'training');
 const boundary=touch?-8.4:-7.4;
 assert.equal(hallTrainingProximity('hall',{x:boundary,y,z:0},touch).secondary,null);
 assert.equal(hallTrainingProximity('hall',{x:boundary,y,z:0},touch,'training').secondary,'training');
 assert.equal(hallTrainingProximity('hall',{x:boundary,y,z:4.7},touch,'training').secondary,null);
 assert.equal(otherHouseProximity('hall',{x:14,y:20.625,z:0},touch).secondary,'bedroom');
 assert.equal(otherHouseProximity('hall',{x:14,y:16.875,z:0},touch).secondary,null);
 assert.equal(otherHouseProximity('archive',{x:12.9,y:-7,z:-.5},touch).secondary,'library');
}

assert.deepEqual(hallTrainingProximity('training',{x:-16,y,z:0},true),{prepare:'hall',secondary:'hall'});
assert.deepEqual(hallTrainingProximity('hall',{x:-15,y:13.175,z:0}),{prepare:null,secondary:null});
assert.deepEqual(hallTrainingProximity('hall',{x:-15,y,z:7}),{prepare:null,secondary:null});
assert.deepEqual(hallTrainingProximity('dock',{x:-15,y,z:0}),{prepare:null,secondary:null});
function element(){
 const listeners={};
 return {listeners,style:{},addEventListener:(k,f)=>{(listeners[k]??=[]).push(f);},
 dispatch:(k,obj={})=>{for(const f of listeners[k]??[])f({preventDefault(){},...obj});},
 getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),querySelector:()=>null};
}
function simulate(touch){
 const targetWin=element();
 globalThis.window={...targetWin,innerWidth:touch?760:1100,innerHeight:560,matchMedia:()=>({matches:touch})};
 const stick=element(),knob={...element(),getBoundingClientRect:()=>({width:36,height:36})};
 globalThis.document={...element(),querySelectorAll:()=>[],getElementById:id=>id==='joystick'?stick:id==='joystickKnob'?knob:null};
 const root=new THREE.Group();
 const meshMat=new THREE.MeshStandardMaterial();
 const colliders=[],groundSurfaces=[],walkablePlatforms=[];
 installHallTrainingWalkway({THREE,root,stone:meshMat,wood:meshMat,bronze:meshMat,colliders,groundSurfaces,walkablePlatforms});
 assert(groundSurfaces[0].parent===root);
 assert(root.children.filter(n=>n.name==='Folha de nogueira aberta').length===2);
 assert(root.children.filter(n=>n.name==='Alvenaria maciça do corredor').length===2);
 const transitions=[];
 let resumed=0;
 const character={model:new THREE.Object3D(),height:1.78,updateFallback(){},resumeLocomotion(){resumed++;}};
 const zones={
   dock:{bounds:[-100,100,-100,100],pos:[0,0,0]},
   hall:{bounds:[-21,21,-15,32],pos:[-12.5,y,0],base:13.175},
   training:{bounds:[-35.65,-13,-16.75,15.75],pos:[-22,y,0],base:y}
 };
 walkablePlatforms.push({minX:-35.55,maxX:-15.15,minZ:-16.65,maxZ:15.65,height:y},
    {minX:-14.5,maxX:-11,minZ:-1.1,maxZ:1.1,height:y});
 const camera=new THREE.PerspectiveCamera(58,1.5);
 const zonePortals=[
   {from:'hall',to:'training',axis:'x',direction:'lt',threshold:w.toTrainingX,rangeMin:-w.halfOpening,rangeMax:w.halfOpening,minY:16.55,maxY:17.38,continuous:true},
   {from:'training',to:'hall',axis:'x',direction:'gt',threshold:w.toHallX,rangeMin:-w.halfOpening,rangeMax:w.halfOpening,minY:16.55,maxY:17.38,continuous:true}
 ];
 const controller=createThirdPersonController({THREE,camera,canvas:element(),character,zones,colliders,walkablePlatforms,zonePortals,
   onZoneChange:(name,zone,details)=>transitions.push({name,details})});
 assert(controller.teleport('hall'));const resumedAtSpawn=resumed;
 function press(sign){
   if(touch)stick.dispatch('pointerdown',{pointerId:1,clientX:50+29*sign,clientY:50});
   else targetWin.dispatch('keydown',{code:sign<0?'KeyA':'KeyD'});
 }
 function release(sign){
   if(touch)stick.dispatch('pointerup',{pointerId:1});
   else targetWin.dispatch('keyup',{code:sign<0?'KeyA':'KeyD'});
 }
 function drive(sign,goal){
   press(sign);
   let prior=controller.getPosition().clone();
   let foundOverlap=false,previousSpeed=0;
   for(let i=0;i<350;i++){
      const result=controller.update(1/60),pos=result.position;
      assert(Math.abs(pos.y-y)<1e-9);
      assert(pos.distanceTo(prior)<.035,'no position reset or stairs snap');
      assert(Math.abs(pos.z)<1e-9,'stay on corridor centerline');
      if(i>22)assert(result.speed>=previousSpeed-.005,'keep locomotion speed through doorway');
      previousSpeed=result.speed;
      if(hallTrainingProximity(controller.zone,pos,touch).secondary)foundOverlap=true;
      prior=pos.clone();
      if(sign*pos.x>=sign*goal)break;
   }
   release(sign);
   assert(sign*controller.getPosition().x>=sign*goal,'walk beyond doorway');
   assert(foundOverlap,'see next room along real traversal');
 }
 drive(-1,-18.1);
 assert.equal(controller.zone,'training');
 drive(1,-12.65);
 assert.equal(controller.zone,'hall');
 assert.equal(resumed,resumedAtSpawn,'walk-through does not rebind locomotion');
 assert.deepEqual(transitions.slice(1),[
    {name:'training',details:{from:'hall',continuous:true}},
    {name:'hall',details:{from:'training',continuous:true}}
 ]);
 const blocked=new THREE.Vector3(-12.6,y,.77);
 controller.placeAt(blocked);
 press(-1);
 for(let i=0;i<175;i++)controller.update(1/60);
 release(-1);
 assert.equal(controller.zone,'hall');
 assert(controller.getPosition().x>-14.4,'stone jambs physically stop edge shortcuts');
 console.log(touch?'touch joystick':'desktop keyboard','round trip on same floor, preserved walk, open door, solid shoulders');
}
simulate(false);
simulate(true);
