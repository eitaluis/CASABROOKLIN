import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const threeDir=process.argv[2];
assert(threeDir,'usage: node scripts/test-training-shabti-repair.mjs /path/to/three-package');
const lib=name=>pathToFileURL(resolve(threeDir,name)).href;
const stub=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
const resources={
  three:lib('build/three.module.js'),
  'three/addons/utils/BufferGeometryUtils.js':lib('examples/jsm/utils/BufferGeometryUtils.js'),
  'three/addons/loaders/GLTFLoader.js':stub('export class GLTFLoader{setMeshoptDecoder(){}loadAsync(){return Promise.reject(new Error("not needed in fixture"));}}'),
  'three/addons/libs/meshopt_decoder.module.js':stub('export const MeshoptDecoder={};')
};
registerHooks({resolve(specifier,context,next){return resources[specifier]?{url:resources[specifier],shortCircuit:true}:next(specifier,context);}});
const THREE=await import('three');
const {buildTrainingRoom}=await import('../src/training-room.js');
const noop=()=>{};
const ctx=new Proxy({}, {get(obj,key){
  if(key in obj)return obj[key];
  if(/^create.+Gradient$/.test(key))return ()=>({addColorStop:noop});
  if(key==='measureText')return str=>({width:String(str).length*12});
  return noop;
}});
globalThis.document={createElement:()=>({width:1,height:1,getContext:()=>ctx}),createElementNS:()=>({addEventListener:noop,removeEventListener:noop})};
globalThis.location={search:'?museum=off'};
globalThis.sessionStorage={getItem:()=>null,setItem:noop,removeItem:noop};
const scene=new THREE.Scene(), colliders=[], interactables=[], groundSurfaces=[];
const floor=16.875,pos=(x,z)=>new THREE.Vector3(x,floor,z);
const player={position:pos(-18,13),zone:'training',energy:100,health:100};
const forward=new THREE.Vector3(0,0,1);let clock=0, spells=0, clear=true;
let hp=100,lethal=false,hitCount=0;
const training=buildTrainingRoom({THREE,scene,colliders,interactables,groundSurfaces,animated:[],
  zones:{hall:{bounds:[-15,21,-16,16]}},getPlayerHealth:()=>({health:hp,maxHealth:100}),onChallengeStart:()=>{hp=100;},
  onPlayerHit:()=>{hitCount++;if(lethal){hp=0;return {blocked:false,health:0,maxHealth:100};}return {blocked:true};},
  readRepairCaster:()=>player, repairLineOfSight:()=>clear,
  spendRepairEnergy:cost=>{if(player.energy<cost)return false;player.energy-=cost;spells++;return true;}
});
// The chapter's long skylight must cut the painted shell, not just paint over it.
scene.updateMatrixWorld(true);
const vault=scene.getObjectByName('abóbada afrescada com cenas do Egito Antigo');
const glass=scene.getObjectByName('claraboia longitudinal • vidro fosco');
const frame=scene.getObjectByName('caixilho segmentado da claraboia de treinamento');
assert(vault && glass && frame);
const skyRay=(x,z,objects)=>new THREE.Raycaster(pos(x,z),new THREE.Vector3(0,1,0)).intersectObjects(objects,false);
for(const z of [-12,-7,0,7,12]) {
  assert.equal(skyRay(-25.35,z,[vault]).length,0,'painted vault blocks the skylight');
  assert(skyRay(-25.35,z,[glass]).length,'daylight surface missing');
  assert(skyRay(-22,z,[vault]).length,'painted side of the vault missing');
}
for(const z of [-15.5,14.5]) assert(skyRay(-25.35,z,[vault]).length,'solid vault ends missing');
assert(interactables.some(o=>o.name==='Rá — cesta norte') && interactables.some(o=>o.name==='Rá — cesta sul'));
const floorMesh=groundSurfaces.find(o=>o.name==='piso de madeira da sala de treinamento');
assert(Math.abs(floorMesh.geometry.parameters.width-20.4)<.001);
assert(Math.abs(floorMesh.geometry.parameters.depth-32.3)<.001);

const board=interactables.find(x=>x.name.startsWith('Quadro da aula'));
const warriors=scene.children.filter(x=>/^guerreiro shabti \d+$/.test(x.name));
const rubbles=interactables.filter(x=>x.kind==='training-shabti-rubble');
const tick=(dt,position=pos(-18,13))=>{
  for(let i=0;i<Math.ceil(dt*60);i++){clock+=1/60;training.update(clock,1/60,position,forward);}
};
const target=warrior=>training.getLeopardTargets({position:player.position,zone:'training'}).find(t=>t.state.group===warrior);
const debris=()=>scene.children.filter(x=>/^fragmento de faiança|^lasca de tronco/.test(x.name));

const mini=(w)=>Math.abs(w.scale.x-.085*1.16)<1e-10&&Math.abs(w.scale.y-.085)<1e-10&&Math.abs(w.scale.z-.085)<1e-10;
const clean=()=>{
 assert(warriors.every(w=>w.visible&&mini(w)));
 assert.equal(debris().length,0);assert(!rubbles.some(r=>r.isAvailable()));
 assert(!warriors.some(w=>target(w)));
 assert.equal(training.getStatus().challengeActive,false);
 assert.equal(training.getStatus().shabtiRemaining,0);
};
assert.match(board.onInteract(),/Aula iniciada/);tick(1.6);
const opened=warriors.map(w=>target(w).state);
for(const w of warriors){
 assert.match(training.hitLeopardTarget(target(w)),/falta um golpe/);
 tick(.95);
 assert.match(training.hitLeopardTarget(target(w)),/golpe final/);
 tick(.64);
}
assert.equal(training.getStatus().challengeActive,false);
assert.equal(training.getStatus().shabtiRemaining,0);
assert(debris().length>0,'visual breakup must still be visible before it folds');
tick(1.3);clean();assert(opened.every(s=>!s.collider));
assert.match(board.onInteract(),/Aula iniciada/);tick(1.65);
const actors=warriors.map(w=>target(w).state);
assert(training.applyHaDi(target(warriors[0])),'exercise an actor in pre-existing rubble');
assert.match(training.hitLeopardTarget(target(warriors[1])),/falta um golpe/);tick(.95);
assert.match(training.hitLeopardTarget(target(warriors[1])),/golpe final/);
hp=0;tick(.1);
assert.equal(training.getStatus().challengeActive,false);
assert.equal(training.getStatus().playerHealth,0);
assert(actors.every(s=>!s.active&&!s.collider));
assert(warriors[3].scale.x<.82&&warriors[3].scale.x>.085,'living actor visibly shrinks, not instant hide');
tick(1.8);clean();tick(15);clean();
assert.match(board.onInteract(),/Aula iniciada/);tick(1.65);
const attacker=target(warriors[0]).state;
attacker.aiState='strike';attacker.strike=.251;attacker.strikeResolved=false;
const victim=attacker.group.position.clone().add(new THREE.Vector3(0,0,1.6));
lethal=true;const before=hitCount;
tick(.04,victim);assert.equal(hitCount,before+1);
assert.equal(training.getStatus().challengeActive,false);
tick(1.55,victim);clean();
assert.equal(hitCount,before+1);
assert.match(board.onInteract(),/Aula iniciada/);tick(1.6);
assert.equal(training.getStatus().shabtiRemaining,4);assert.equal(debris().length,0);
console.log('Victory, external zero HP, lethal Shabti strike, visible shrink and rubble cleanup, no after-end hits/respawn, clean restart.');

assert(training.endTraining({immediate:true}));clean();
const precision=interactables.find(x=>x.name==='Quadro de prática de alvos');
assert.match(precision.onInteract(),/iniciada/);
assert.equal(training.hawiTargets({zone:'training'}).length,3);
assert.match(board.onInteract(),/Termine/);
const aimed=training.hawiTargets({zone:'training'})[0],score=training.getStatus().targetHits;
assert.equal(training.hawiContact({target:aimed.id,zone:'training',origin:aimed.chest.clone().addScalar(1),point:aimed.chest}).kind,'impact');
assert.equal(training.getStatus().targetHits,score+1);
assert(training.endTraining({immediate:true}));
assert.match(board.onInteract(),/Aula iniciada/);tick(1.65);
assert.match(precision.onInteract(),/Termine/);assert(!training.getStatus().targetPracticeActive);
for(const w of warriors)assert(training.applyHaDi(target(w)));
assert.equal(training.getStatus().shabtiRemaining,0);assert(!training.getStatus().challengeActive);
tick(1.8);clean();tick(15);clean();
assert.match(board.onInteract(),/Aula iniciada/);tick(1.65);
const prisoner=target(warriors[0]).state,center=prisoner.group.position.clone(),beforeHealth=prisoner.health,prisonId='training-shabti-'+prisoner.index;
const chest=center.clone().add(new THREE.Vector3(0,.96*prisoner.fullScale,0));
assert.equal(training.firePrisonContact({target:prisonId,point:chest,spell:'fire-prison'}).kind,'impact');
assert(training.setFirePrison(prisonId,true,{id:'test-ring',center,radius:1.6,height:2.7,ground:center.y,duration:6}));
tick(2.2,center.clone().add(new THREE.Vector3(0,0,8)));
assert(prisoner.group.position.distanceTo(center)<1.65);assert(prisoner.active&&prisoner.health===beforeHealth);
assert(training.setFirePrison(prisonId,false,{id:'test-ring'}));assert(!prisoner.firePrison);
assert(training.endTraining({immediate:true}));clean();
assert.match(board.onInteract(),/Aula iniciada/);tick(1.65);
const selected=training.elementalTargets({zone:'training'})[0];
const actor=target(warriors[0]).state,other=target(warriors[1]).state,otherHp=other.health;
assert.equal(training.summonContact({target:selected.id,origin:selected.position.clone().add(new THREE.Vector3(2,0,0))}),false);
assert(training.summonContact({target:selected.id,origin:selected.position.clone().add(new THREE.Vector3(1,0,0))}));
assert.equal(actor.health,1);assert.equal(other.health,otherHp);
assert.equal(training.summonContact({target:selected.id,origin:selected.position}),false);
assert(training.endTraining({immediate:true}));clean();
console.log('PASS HA-WI precision, HA-DI completion, fire prison, exact summon contact and cleanup.');
