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
const scene=new THREE.Scene(), colliders=[], interactables=[];
const floor=16.875,pos=(x,z)=>new THREE.Vector3(x,floor,z);
const player={position:pos(-18,13),zone:'training',energy:100,health:100};
const forward=new THREE.Vector3(0,0,1);let clock=0, spells=0, clear=true;
const training=buildTrainingRoom({THREE,scene,colliders,interactables,groundSurfaces:[],animated:[],
  zones:{hall:{bounds:[-15,21,-16,16]}},onPlayerHit:()=>({blocked:true}),
  readRepairCaster:()=>player, repairLineOfSight:()=>clear,
  spendRepairEnergy:cost=>{if(player.energy<cost)return false;player.energy-=cost;spells++;return true;}
});
const board=interactables.find(x=>x.name.startsWith('Quadro da aula'));
const warriors=scene.children.filter(x=>/^guerreiro shabti \d+$/.test(x.name));
const rubbles=interactables.filter(x=>x.kind==='training-shabti-rubble');
const tick=(dt,position=pos(-18,13))=>{
  for(let i=0;i<Math.ceil(dt*60);i++){clock+=1/60;training.update(clock,1/60,position,forward);}
};
const target=warrior=>training.getLeopardTargets({position:player.position,zone:'training'}).find(t=>t.state.group===warrior);
const debris=()=>scene.children.filter(x=>/^fragmento de faiança|^lasca de tronco/.test(x.name));
assert.equal(rubbles.length,4);
assert(!rubbles.some(x=>x.isAvailable()));
assert.match(board.onInteract(),/Aula iniciada/);tick(1.6);
assert.equal(training.getStatus().shabtiRemaining,4);
const [a,b,c,d]=warriors;
const [r1,r2,r3,r4]=rubbles;
assert(training.applyHaDi(target(a)));tick(4);
assert(r1.isAvailable()&&!a.visible&&debris().length>0);
assert(!r2.isAvailable());
assert.match(r1.onInteract(),/Aproxime/); // distant cast
player.position.copy(r1.position).z+=1.8; player.zone='hall';
assert.match(r1.onInteract(),/Aproxime/);
player.zone='training';clear=false;
assert.match(r1.onInteract(),/Aproxime/);clear=true;
player.energy=15;
assert.match(r1.onInteract(),/16 pontos/);assert.equal(spells,0);
player.energy=100;
const part=debris()[0], initial=part.position.clone();
assert.match(r1.onInteract(),/fragmentos.+unir/);
assert.deepEqual([spells,player.energy,r1.isAvailable()],[1,84,false]);
assert.match(r1.onInteract(),/Já não há/);
tick(.4);
assert(part.position.distanceTo(initial)>.06,'visible debris must move during reconstruction');
assert(!a.visible&&debris().includes(part),'do not draw a restored duplicate over debris early');
tick(.9);
assert(a.visible&&a.position.distanceTo(r1.position)<.5&&target(a));
assert.equal(target(a).state.health,2);
assert.equal(training.getStatus().shabtiRemaining,4,'Explicit HI-NEHM returns one neutralized fighter to the active class');
assert.equal(debris().length,0);
assert.equal(colliders.filter(x=>x===target(a).state.collider).length,1);
assert.match(training.hitLeopardTarget(target(a)),/falta um golpe/);
tick(.95);
assert.match(training.hitLeopardTarget(target(a)),/golpe final/);
tick(.8);
assert(r1.isAvailable()&&!a.visible);
assert.equal(training.getStatus().shabtiRemaining,3);
player.position.copy(r1.position).z+=1.5;
assert.match(r1.onInteract(),/fragmentos.+unir/);tick(1.3);
assert.equal(spells,2);assert.equal(player.energy,68);
assert.equal(training.getStatus().shabtiRemaining,4);
assert.equal(training.getLeopardTargets({position:player.position,zone:'training'}).length,4);
assert.equal(debris().length,0);
assert(training.applyHaDi(target(a)));
tick(11);
assert(!a.visible);
tick(4);
assert(!target(a)&&!r1.isAvailable()&&!debris().length);
assert.equal(training.getStatus().shabtiRemaining,3);tick(2);
for(const w of [b,c,d]){
  assert.match(training.hitLeopardTarget(target(w)),/falta um golpe/);
  tick(.95);
  assert.match(training.hitLeopardTarget(target(w)),/golpe final/);
  tick(.66);
}
assert.equal(training.getStatus().challengeActive,false);
assert.equal(training.getStatus().shabtiRemaining,0);
assert(r4.isAvailable());
player.position.copy(r4.position).z+=1.5;
assert.match(r4.onInteract(),/fragmentos.+unir/);tick(1.3);
assert(d.visible&&!target(d),'repaired fighter must be a miniature when class has ended');
assert.equal(training.getStatus().shabtiRemaining,0);
assert.match(board.onInteract(),/Aula iniciada/);tick(1.6);
assert.equal(training.getStatus().shabtiRemaining,4);
assert.equal(debris().length,0,'restarting clears stale rubble without duplication');
console.log('PASS: HA-DI and leopard rubble, animation, spend once, bounds/LOS/zone, active counter/collider, expiry, completed trial, restart');
