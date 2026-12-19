// Run: node scripts/validate-roof-house-walkway.mjs /path/to/three.module.mjs
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {ROOF_HOUSE_PATH as points,installRoofHouseWalkway,roofHouseProximity} from '../src/roof-house-walkway.mjs';
import {DOCK_SPAWN,DOCK_WALK} from '../src/dock-arrival-dressing.mjs';
import {createThirdPersonController} from '../src/third-person.js';
const THREE=await import(pathToFileURL(resolve(process.argv[2])).href);
assert.deepEqual(roofHouseProximity('dock',{x:10,y:4,z:12}),{warmHall:false,showHall:false,showExterior:true});
assert.deepEqual(roofHouseProximity('dock',{x:1,y:13.16,z:12.1}),{warmHall:true,showHall:true,showExterior:true});
assert.deepEqual(roofHouseProximity('hall',{x:1,y:13.175,z:12.1}),{warmHall:false,showHall:false,showExterior:true});
function element(){
 const events={};
 return {style:{},addEventListener:(k,f)=>{(events[k]??=[]).push(f);},
 dispatch:(k,obj={})=>{for(const f of events[k]??[])f({preventDefault(){},...obj});},
 getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),querySelector:()=>null};
}
for(const touch of [false,true]){
 const win=element(),stick=element(),knob={...element(),getBoundingClientRect:()=>({width:36,height:36})};
 globalThis.window={...win,innerWidth:touch?760:1100,innerHeight:560,matchMedia:()=>({matches:touch})};
 globalThis.document={...element(),querySelectorAll:()=>[],getElementById:id=>id==='joystick'?stick:id==='joystickKnob'?knob:null};
 const root=new THREE.Group(), material=new THREE.MeshStandardMaterial(), groundSurfaces=[],colliders=[],stairRamps=[];
 const walkablePlatforms=[
   ...DOCK_WALK,
   {minX:-.2,maxX:21.95,minZ:10.7,maxZ:13.5,height:13.16},
   {minX:-14.4,maxX:14.4,minZ:-10.4,maxZ:9.7,height:13.175}
 ];
 installRoofHouseWalkway({THREE,root,steel:material,rail:material,stone:material,colliders,groundSurfaces,stairRamps,walkablePlatforms});
 assert.equal(stairRamps.length,3);
 assert(root.children.some(x=>x.isInstancedMesh&&x.count===72));
 assert(groundSurfaces.some(x=>x.name.includes('sob a porta')));
 root.updateMatrixWorld(true);
 // At every step, the shaft must physically clear Carter's full body.
 // The old y=13.10 landing over x=22.5..30.5, z=8.3..13.7 fails this check.
 for(const ramp of stairRamps){
   for(let i=0;i<60;i++){
     const t=(i+.3)/60,z=ramp.startZ+(ramp.endZ-ramp.startZ)*t,
       y=ramp.bottomY+(ramp.topY-ramp.bottomY)*t;
     for(const piece of groundSurfaces){
       const b=new THREE.Box3().setFromObject(piece);
       const horizontal=ramp.centerX>b.min.x&&ramp.centerX<b.max.x&&z>b.min.z&&z<b.max.z;
       if(horizontal && b.max.y>y+.14 && b.min.y<y+1.82){
         throw Error('Blocked stair headroom by '+piece.name+' near '+[ramp.centerX,y,z]);
       }
     }
   }
 }
 assert(!walkablePlatforms.some(p=>p.height>13&&p.minX<23.7&&p.maxX>23.5&&p.minZ<10&&p.maxZ>10),'shaft must stay open');

 const camera=new THREE.PerspectiveCamera(58,1.6), model=new THREE.Object3D(), changes=[];
 const character={model,height:1.78,updateFallback(){}};
 const zones={
   dock:{bounds:[-34,34,-14,58],pos:[...DOCK_SPAWN],yaw:0,base:0},
   hall:{bounds:[-21,21,-15,32],pos:[0,13.175,7],yaw:0,base:13.175}
 };
 const common={axis:'z',rangeMin:-2.15,rangeMax:2.15,minY:12.65,maxY:13.85,continuous:true,passable:()=>true};
 const zonePortals=[{...common,from:'dock',to:'hall',direction:'lt',threshold:11.8},{...common,from:'hall',to:'dock',direction:'gt',threshold:12.15}];
 const ctr=createThirdPersonController({THREE,camera,canvas:element(),character,zones,colliders,stairRamps,walkablePlatforms,zonePortals,
   onZoneChange:(name,_,transition)=>changes.push([name,transition?.continuous])});
 ctr.teleport('dock');
 let maxY=0,maxStep=0;
 function go(target){
   const [x,y,z]=target;
   for(const [axis,value] of [['x',x],['z',z]]){
     if(Math.abs(ctr.getPosition()[axis]-value)<.06)continue;
     const sign=Math.sign(value-ctr.getPosition()[axis]);
     const key=axis==='x'?sign>0?'KeyD':'KeyA':sign>0?'KeyS':'KeyW';
     if(touch)stick.dispatch('pointerdown',{pointerId:1,clientX:axis==='x'?50+sign*21:50,clientY:axis==='z'?50+sign*21:50});
     else win.dispatch('keydown',{code:key});
     let i=0;
     for(;i<3000;i++){
       const p=ctr.getPosition(), py=p.y;
       if(sign*(p[axis]-value)>=-.035)break;
       ctr.update(1/60);
       maxY=Math.max(maxY,p.y);
       maxStep=Math.max(maxStep,Math.abs(py-p.y));
     }
     if(touch)stick.dispatch('pointerup',{pointerId:1});else win.dispatch('keyup',{code:key});
     assert(i<3000,`blocked: ${axis} -> ${target} at ${ctr.getPosition().toArray()}`);
   }
   assert(Math.abs(ctr.getPosition().y-y)<.23, `wrong floor ${ctr.getPosition().toArray()} vs ${target}`);
 }
 for(let i=0;i<25;i++)ctr.update(1/60);
 assert(Math.abs(ctr.getPosition().y-.295)<.004,'the planks are a physical floor');
 go([23.63,.295,25.10]);go([23.63,.12,24.70]);go([23.63,0,23.70]);
 // Interleave short landings at each bend; no teleport or placing the actor again.
 for(const p of points)go(p);
 assert.equal(ctr.zone,'hall');
 for(const p of points.slice(0,-1).reverse())go(p);
 go([23.63,0,22.0]);
 assert.equal(ctr.zone,'dock');
 assert.equal(maxY,13.175);
 assert(maxStep<.18,'no snapping to another flight');
 // Deliberately walk into the edge from the roof in both directions.
 ctr.teleport('dock');
 go([23.63,.295,25.10]);go([23.63,.12,24.70]);go([23.63,0,23.70]);
 for(const p of points.slice(0,-2))go(p);
 go([21.46,13.10,12.36]);
 const before=ctr.getPosition().clone();
 if(touch)stick.dispatch('pointerdown',{pointerId:1,clientX:50,clientY:71});
 else win.dispatch('keydown',{code:'KeyS'});
 for(let i=0;i<90;i++)ctr.update(1/60);
 if(touch)stick.dispatch('pointerup',{pointerId:1});else win.dispatch('keyup',{code:'KeyS'});
 assert(ctr.getPosition().z<13.23&&ctr.getPosition().z>before.z+.3,'rail stops roof edge without turning');
 assert(Math.abs(ctr.getPosition().y-13.10)<.19,'guard prevents a cliff fall');
 assert.deepEqual(changes,[['dock',undefined],['hall',true],['dock',true],['dock',undefined]]);
 // A registered lower platform stays real, but cannot instant-drop the avatar.
 walkablePlatforms.push({minX:31,maxX:33,minZ:40,maxZ:42,height:8},
   {minX:31,maxX:33,minZ:40,maxZ:42,height:4});
 ctr.placeAt(new THREE.Vector3(31.9,8,41));
 assert(Math.abs(ctr.getPosition().y-8)<.001);
 walkablePlatforms.splice(walkablePlatforms.length-2,1);
 ctr.update(1/60);
 assert(ctr.getPosition().y>7.97 && ctr.getPosition().y<8,'gravity starts smoothly');
 for(let i=0;i<100;i++)ctr.update(1/60);
 assert(Math.abs(ctr.getPosition().y-4)<.001,'lower registered platform catches a deliberate drop');

 console.log(touch?'touch stick':'keyboard','dock -> visible stairs -> roof -> Great Hall -> dock; max vertical step',maxStep);
}
