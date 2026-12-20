import assert from 'node:assert/strict';
import * as THREE from 'three';
import {addTerrace} from '../src/grand-salon.js';
import {FILIPE_POOL as P} from '../src/filipe-terrace.mjs';
import {HALL_TERRACE_GLAZING as H,installHallTerraceGlazing} from '../src/hall-terrace-glazing.mjs';
import {createThirdPersonController} from '../src/third-person.js';
function element(){
 const listeners={};const rect={left:0,top:0,width:100,height:100};
 return {listeners,style:{},addEventListener:(key,fn)=>{(listeners[key]??=[]).push(fn);},
 dispatch:(key,o={})=>{for(const fn of listeners[key]??[])fn({preventDefault(){},...o});},
 getBoundingClientRect:()=>rect,querySelector:()=>null};
}
for(const touch of [false,true]){
 const wnd=element(),stick=element(),knob={...element(),getBoundingClientRect:()=>({width:36,height:36})};
 globalThis.window={...wnd,innerWidth:touch?760:1100,innerHeight:560,matchMedia:()=>({matches:touch})};
 globalThis.document={...element(),createElementNS:()=>element(),querySelectorAll:()=>[],getElementById:id=>id==='joystick'?stick:id==='joystickKnob'?knob:null};
 const scene=new THREE.Group(),stone=new THREE.MeshStandardMaterial(),ground=[],interactables=[],colliders=[];
 const walking=[{minX:-14.4,maxX:14.4,minZ:-13.7,maxZ:9.7,height:H.floor}];
 walking.push(...addTerrace(scene,stone,stone,stone,colliders,interactables,ground,[]));
 const glass=installHallTerraceGlazing({THREE,scene,stone,colliders,interactables,groundSurfaces:ground,walkablePlatforms:walking});
 glass.door.onInteract(new THREE.Vector3(H.doorCentre,H.floor,H.z-.8));glass.update(.85);
 assert(glass.status().passable);
 assert(P.maxX-P.minX>8,'waterfront pool must be a principal spatial element');
 const character={model:new THREE.Object3D(),height:1.78,updateFallback(){}};
 const c=createThirdPersonController({THREE,camera:new THREE.PerspectiveCamera(58,1.5),canvas:element(),character,zones:{hall:{base:H.floor,bounds:[-21,21,-18.2,32],pos:[H.doorCentre,H.floor,8.68]}},colliders,walkablePlatforms:walking,stairRamps:[],zonePortals:[]});
 function drive(axis,direction,target) {
   const key={x:{'-1':'KeyA','1':'KeyD'},z:{'-1':'KeyW','1':'KeyS'}}[axis][direction];
   const start=()=>touch?stick.dispatch('pointerdown',{pointerId:1,clientX:50+(axis==='x'?30*direction:0),clientY:50+(axis==='z'?30*direction:0)}):wnd.dispatch('keydown',{code:key});
   const stop=()=>touch?stick.dispatch('pointerup',{pointerId:1}):wnd.dispatch('keyup',{code:key});
   start();let prev=c.getPosition().clone();
   for(let i=0;i<1500;i++){
     const p=c.update(1/60).position;assert(p.distanceTo(prev)<.11,'position reset or sudden drop at '+JSON.stringify(p));
     assert(walking.some(q=>p.x>=q.minX-.001&&p.x<=q.maxX+.001&&p.z>=q.minZ-.001&&p.z<=q.maxZ+.001),"no dead floor "+JSON.stringify(p));
     prev=p.clone();if(direction*p[axis]>=direction*target)break;
   }
   stop();assert(direction*c.getPosition()[axis]>=direction*target,'route blocked: '+JSON.stringify(c.getPosition()));
 }
 c.teleport('hall');c.placeAt(new THREE.Vector3(H.doorCentre,H.floor,8.68));
 drive('z',1,22.0);assert(Math.abs(c.getPosition().y-H.floor)<.05,'no drop approaching left pool side');
 drive('z',1,28.80);drive('x',1,19.30);
 assert(Math.abs(c.getPosition().y-H.floor)<.05,'waterfront apron and far pool edge are walkable');
 drive('z',-1,17.75);drive('x',-1,H.doorCentre);drive('z',-1,8.80);
 assert(Math.abs(c.getPosition().y-H.floor)<.05,'continuous return to Hall');
 console.log(touch?'touch':'keyboard','Hall – terrace – both pool edges – Hall');
}
