import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {installPhysicalHouseAdditions, INFIRMARY_RECOVERY as recovery, TRAINING_NEW_OPENINGS, FREAK_SHELTER, ARSENAL_STAFF} from '../src/physical-house-additions.mjs';
import {installRoofHouseWalkway} from '../src/roof-house-walkway.mjs';
import {createThirdPersonController} from '../src/third-person.js';
const THREE=await import(pathToFileURL(resolve(process.argv[2])).href);
const y=recovery.entry[1], x=recovery.entry[0], metal=new THREE.MeshStandardMaterial();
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
 const roof=new THREE.Group(),rooms={},materials={stone:metal,wood:metal,cedar:metal,metal,brass:metal},
 colliders=[],groundSurfaces=[],stairRamps=[],walkablePlatforms=[{minX:-35.55,maxX:-15.15,minZ:-16.65,maxZ:15.65,height:y}],portals=[],interactables=[];
 const zones={training:{base:y,bounds:[-35.65,-13,-16.75,15.75],pos:[x,y,0]},dock:{base:0,bounds:[-34,34,-14,58],pos:[0,0,31]}};
 installRoofHouseWalkway({THREE,root:roof,steel:metal,rail:metal,stone:metal,colliders,groundSurfaces,walkablePlatforms,stairRamps,sideLanding:true});
 const doses=[];
 const features=installPhysicalHouseAdditions({THREE,rooms,roof,materials,zones,portals,colliders,groundSurfaces,walkablePlatforms,interactables,plaque(){},onJazPotion:()=>{doses.push('prepared');return 'Poção preparada.';}});
 assert.equal(features.retrieve.kind,'arsenal-staff');
 const stage=(x,z)=>walkablePlatforms.some(q=>q.height===y&&x>=q.minX&&x<=q.maxX&&z>=q.minZ&&z<=q.maxZ);
 const walls=(x,z,r=.24)=>colliders.some(q=>x>q.minX-r&&x<q.maxX+r&&z>q.minZ-r&&z<q.maxZ+r&&y+.16<q.maxY&&y+1.6>q.minY);
 const routeClear=(waypoints)=>{
   for(let k=1;k<waypoints.length;k++){
     const [sx,sz]=waypoints[k-1],[tx,tz]=waypoints[k];
     for(let j=0;j<=36;j++){
       const t=j/36,px=sx+(tx-sx)*t,pz=sz+(tz-sz)*t;
       assert(stage(px,pz)&&!walls(px,pz),'usable clear route '+[px,pz]);
     }
   }
 };
 routeClear([[x,-16.31],[x,-17.36],[-21.10,-17.36]]);
 routeClear([[x,-19.05],[-23.73,-19.05],[-23.73,-20.44]]);
 routeClear([[x,16.32],[x,18.9],[x,21.55],[x,22.15],[ARSENAL_STAFF.retrieve[0],ARSENAL_STAFF.retrieve[2]]]);
 assert(!stage(-23.8,-17.2),'vestibule must stop at outer wall, not open onto a false floor');
 const secret=features.arsenal.children.filter(n=>n.name==='Pilastra estrutural do arsenal');
 assert.equal(secret.length,4,'equipment rooms require real structural frames');
 assert.equal(features.ward.children.filter(n=>n.name.startsWith('Dispensário de cedro')).length,4);
 assert.equal(features.ward.children.filter(n=>n.name==='Janela alta para Nova York').length,2);

 const wardFloor=features.ward.getObjectByName('Enfermaria • piso de calcário');
 const toolFloor=features.arsenal.getObjectByName('Arsenal • piso de calcário');
 assert.equal(wardFloor.material.userData.asset,'linenStone');
 assert.equal(toolFloor.material.userData.asset,'linenStone');
 assert.equal(wardFloor.material.map,null,'ward texture must not preload while entering the dock');
 assert.equal(toolFloor.material.map,null,'arsenal texture must not preload while entering the dock');
 assert(wardFloor.geometry.attributes.color.count<=1500&&toolFloor.geometry.attributes.color.count<=1500);
 assert.notDeepEqual(wardFloor.geometry.attributes.color.array,toolFloor.geometry.attributes.color.array);
 assert.notEqual(wardFloor.material.color.getHex(),toolFloor.material.color.getHex());
 assert.equal(features.ward.getObjectByName('Enfermaria • forro de cedro').material.userData.asset,'cedarGrain');
 const content=features.arsenal.getObjectByName('Arsenal · oficina e tesouraria de calcário');
 const propNames=content.children.flatMap(n=>n.userData.props??[n.name]);
 assert.equal(propNames.filter(n=>n==='Papiro armazenado no berço').length,8);
 assert.equal(propNames.filter(n=>n==='Cera separada para shabti · porção pronta').length,3);
 assert.equal(features.ward.getObjectByName('Contornos dobrados das bandejas médicas').userData.trays,4);
 const bedCover=features.ward.getObjectByName('Manta de algodão com dobra caída');
 assert.equal(bedCover.material.vertexColors,true);
 assert(bedCover.geometry.attributes.position.count>300);
 assert.equal(features.ward.getObjectByName('Frasco de tintura · vidro moldado').geometry.type,'LatheGeometry');
 const names=features.ward.children.map(x=>x.name);
 for(const name of ['Cortina lateral de linho • recolhida','Manta de algodão com dobra caída','Bandeja de instrumentos · aço escovado','Cabeceira de cedro']){
   assert.equal(names.filter(x=>x===name).length,4,name);
 }
 for(const [x,y,z] of [recovery.stand,recovery.jaz,...recovery.courtRoute]){
   assert(!colliders.some(q=>x>q.minX-.24&&x<q.maxX+.24&&z>q.minZ-.24&&z<q.maxZ+.24&&y+.16<q.maxY&&y+1.6>q.minY),
     'recovery path and pose anchors must remain clear at '+[x,y,z]);
 }
 const potionDesk=interactables.find(x=>x.kind==='jaz-potion-desk');
 assert(potionDesk.isAvailable());assert.equal(potionDesk.zone,'infirmary');
 assert.equal(potionDesk.onInteract(),'Poção preparada.');assert.deepEqual(doses,['prepared']);
 // The same cut dimensions used to split the rendered and collision walls in the arena.
 for(const [z,opening] of [[-16.43,TRAINING_NEW_OPENINGS.north],[15.43,TRAINING_NEW_OPENINGS.south]]){
   const half=opening.width/2;
   for(const [l,r] of [[-35.55,opening.x-half],[opening.x+half,-15.15]])colliders.push({minX:l,maxX:r,minY:y,maxY:y+4,minZ:z-.25,maxZ:z+.25});
 }
 const transitions=[],character={model:new THREE.Object3D(),height:1.78,updateFallback(){}};
 const c=createThirdPersonController({THREE,camera:new THREE.PerspectiveCamera(58,1.5),canvas:element(),character,
   zones,colliders,stairRamps,walkablePlatforms,zonePortals:portals,onZoneChange:(name,z,d)=>transitions.push([name,d])});
 function drive(axis,direction,target) {
   const key={x:{'-1':'KeyA','1':'KeyD'},z:{'-1':'KeyW','1':'KeyS'}}[axis][direction];
   const start=()=>touch?stick.dispatch('pointerdown',{pointerId:1,clientX:50+(axis==='x'?30*direction:0),clientY:50+(axis==='z'?30*direction:0)}):wnd.dispatch('keydown',{code:key});
   const stop=()=>touch?stick.dispatch('pointerup',{pointerId:1}):wnd.dispatch('keyup',{code:key});
   start();let prev=c.getPosition().clone();
   for(let i=0;i<500;i++){
     const p=c.update(1/60).position;assert(p.distanceTo(prev)<.11,'position reset or sudden drop at '+JSON.stringify(p));
     prev=p.clone();if(direction*p[axis]>=direction*target)break;
   }
   stop();assert(direction*c.getPosition()[axis]>=direction*target,'route blocked: '+JSON.stringify(c.getPosition()));
 }
 c.teleport('training');c.placeAt(new THREE.Vector3(x,y,-13.3));drive('z',-1,-20.05);
 assert.equal(c.zone,'infirmary');assert.equal(c.getPosition().y,y);
 drive('z',1,-13.6);assert.equal(c.zone,'training');
 c.placeAt(new THREE.Vector3(x,y,13.5));drive('z',1,19.64);
 assert.equal(c.zone,'arsenal');assert.equal(c.getPosition().y,y);
 drive('z',-1,13.5);assert.equal(c.zone,'training');
 assert.deepEqual(transitions.slice(1),[
   ['infirmary',{continuous:true,from:'training'}],['training',{continuous:true,from:'infirmary'}],
   ['arsenal',{continuous:true,from:'training'}],['training',{continuous:true,from:'arsenal'}]
 ]);
 c.teleport('dock');c.placeAt(new THREE.Vector3(25.12,13.10,4.90));drive('x',1,27.38);
 drive('z',1,10.71);assert(c.getPosition().distanceTo(new THREE.Vector3(...FREAK_SHELTER.home))<1.75);
 drive('z',-1,7.39);drive('x',1,30.65);
 assert.equal(c.zone,'dock');assert.equal(c.getPosition().y,13.10);
 console.log(touch?'touch joystick':'keyboard','infirmary and arsenal round trips, roof access to Freak and Sphinx, no teleport');
}
