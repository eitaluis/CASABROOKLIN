import {HALL_HQ as plan} from '../src/hall-hq-plan.mjs';
const door=plan.library;
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildLibraryApproach} from '../src/library-approach.js';
import {createThirdPersonController} from '../src/third-person.js';
function el(){
 const e={};
 return {style:{},addEventListener(n,f){(e[n]??=[]).push(f);},dispatch(n,code){for(const f of e[n]??[])f({code,preventDefault(){}});},
  getBoundingClientRect(){return {left:0,top:0,width:100,height:100}},querySelector(){return null;}};
}
const keyboard=el();
globalThis.window={...keyboard,innerWidth:1130,innerHeight:560,matchMedia:()=>({matches:false})};
globalThis.document={...el(),querySelectorAll:()=>[],getElementById(){return null;}};
const root=new T.Group(),walkableCurves=[],colliders=[],groundSurfaces=[],walkablePlatforms=[
 {minX:-1.40,maxX:1.40,minZ:-16.45,maxZ:-12.55,height:13.175}
];
const chamber=buildLibraryApproach({THREE:T,scene:root,colliders,groundSurfaces,walkableCurves,walkablePlatforms});
// Real warehouse shell occupies the same coordinates in another room.
colliders.push({minX:3.50,maxX:3.62,minY:8,maxY:13.2,minZ:-15.4,maxZ:-13.5});
const gallery = root.getObjectByName('Alvenaria da câmara circular');
const lid=gallery.getObjectByName('Forro opaco da câmara redonda');
const interiorWall=gallery.getObjectByName('Alvenaria posterior do patamar superior');
const seam=root.getObjectByName('Soleira contínua do Grande Salão à Biblioteca');
const hallFloor=new T.MeshStandardMaterial({color:0xc3b495});
chamber.setHallFinish(hallFloor);
assert.equal(seam.material,hallFloor);
const atDoor=new T.Vector3(door.x,13.175,door.doorZ+.60);
chamber.update(atDoor,'hall',null,false);assert.equal(gallery.visible,false);
chamber.update(atDoor,'hall',null,true);assert.equal(gallery.visible,true);assert.equal(lid.visible,false);assert.equal(interiorWall.visible,false);
chamber.update(atDoor,'archive',null,true);assert.equal(gallery.visible,true);assert.equal(lid.visible,true);assert.equal(interiorWall.visible,true);
root.updateMatrixWorld(true);
const ray=new T.Raycaster(new T.Vector3(0,14.4,-16.35),new T.Vector3(0,0,-1));
const outward=ray.intersectObject(interiorWall);
assert(outward.length,'Looking outward from the landing must see back stone, not the sky');
assert(outward[0].distance>1.0,'The upper enclosure must stand beyond the landing and player, not intersect them');
const path=walkableCurves[0].points;
const camera=new T.PerspectiveCamera(58,1.5),character={model:new T.Object3D(),height:1.78,updateFallback(){},resumeLocomotion(){}};
const zones={
 hall:{bounds:[-21,21,-18.2,32],pos:[door.x,13.175,door.doorZ+.70],base:13.175},
 archive:{bounds:[-17.4,17.4,-17.9,16.9],pos:[door.x,13.175,door.landZ],base:-17.4,walkingCollisionClass:'archive'},
 library:{bounds:[-15.15,15.15,-15.65,14.65],pos:[0,-17.4,2.5],base:-17.4}
};
const zonePortals=[
 {from:'hall',to:'archive',axis:'z',direction:'lt',threshold:door.enterZ,rangeMin:door.minimumX,rangeMax:door.maximumX,minY:12.75,maxY:13.65,continuous:true},
 {from:'archive',to:'hall',axis:'z',direction:'gt',threshold:door.leaveZ,rangeMin:door.minimumX,rangeMax:door.maximumX,minY:12.75,maxY:13.65,continuous:true},
 {from:'archive',to:'library',axis:'z',direction:'lt',threshold:-.58,rangeMin:9.10,rangeMax:11.74,minY:-7.48,maxY:-6.68,continuous:true},
 {from:'library',to:'archive',axis:'z',direction:'gt',threshold:-.34,rangeMin:9.10,rangeMax:11.74,minY:-7.48,maxY:-6.68,continuous:true}
];
const transitions=[];
const controller=createThirdPersonController({THREE:T,camera,canvas:el(),character,zones,colliders,walkableCurves,walkablePlatforms,zonePortals,
 onZoneChange:(name,zone,details)=>transitions.push({name,details})});
controller.teleport('hall');
let largest=0;
function march(targets){
 for(const q of targets){
  const flat=()=>Math.hypot(controller.getPosition().x-q.x,controller.getPosition().z-q.z);
  for(let leg=0;leg<4&&flat()>.14;leg++){
   const start=controller.getPosition().clone();
   controller.placeAt(start,q);
   keyboard.dispatch('keydown','KeyW');
   for(let i=0;i<135&&flat()>.14;i++){
    const before=controller.getPosition().clone();
    controller.update(1/60);largest=Math.max(largest,Math.abs(before.y-controller.getPosition().y));
   }
   keyboard.dispatch('keyup','KeyW');
  }
  const p=controller.getPosition();
  assert(flat()<.27&&Math.abs(p.y-q.y)<.55,JSON.stringify({p:p.toArray(),q:q.toArray(),zone:controller.zone}));
 }
}
const V=(x,y,z)=>new T.Vector3(x,y,z);
march([V(door.x,13.175,-14.5),...path.filter((_,i)=>i%3===1),path.at(-1),V(10.35,-7,-.86)]);
assert.equal(controller.zone,'library');
chamber.update(controller.getPosition(),'archive');
assert(root.getObjectByName('Alvenaria da câmara circular').visible);
assert(root.getObjectByName('Forro opaco da câmara redonda').visible);
chamber.update(controller.getPosition(),'hall');
assert(!root.getObjectByName('Alvenaria da câmara circular').visible);
march([...path.slice().reverse().filter((_,i)=>i%3===0),V(door.x,13.175,-14.22),V(door.x,13.175,door.doorZ+.55)]);
assert.equal(controller.zone,'hall');assert(largest<.33);
assert.deepEqual(transitions.map(t=>t.name),['hall','archive','library','archive','hall']);
assert(transitions.slice(1).every(e=>e.details.continuous));
console.log('Physical Library spiral and both thresholds pass in both directions; max vertical step',largest.toFixed(3));
