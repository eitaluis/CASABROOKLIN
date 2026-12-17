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
const hits=[];
const training=buildTrainingRoom({THREE,scene,colliders,interactables,groundSurfaces:[],animated:[],
  zones:{hall:{bounds:[-15,21,-16,16]}},onPlayerHit:hit=>{hits.push(hit);return {blocked:false};},
  readRepairCaster:()=>player, repairLineOfSight:()=>clear,
  spendRepairEnergy:cost=>{if(player.energy<cost)return false;player.energy-=cost;spells++;return true;}
});
const board=interactables.find(x=>x.name.startsWith('Quadro da aula'));
const warriors=scene.children.filter(x=>/^guerreiro shabti \d+$/.test(x.name));

const {CARTER_STRIKE_SOURCE,SHABTI_STRIKE_SECONDS,shabtiCarterStrike,shabtiCarterRecover}=await import('../src/shabti-carter-strike.mjs');
assert(Math.abs((CARTER_STRIKE_SOURCE.end-CARTER_STRIKE_SOURCE.start)/SHABTI_STRIKE_SECONDS-.7)<1e-7);
const pre=shabtiCarterStrike(0),mid=shabtiCarterStrike(.5),after=shabtiCarterStrike(1);
assert(Math.abs(pre.shoulder[0]-mid.shoulder[0])>1.2);
assert.deepEqual(shabtiCarterRecover(0).shoulder,after.shoulder);
assert.deepEqual(shabtiCarterRecover(1).shoulder,[-.18,0,0]);
assert.match(board.onInteract(),/Aula iniciada/);
const dt=1/120;
const update=p=>{clock+=dt;training.update(clock,dt,p,forward);};
for(let i=0;i<240;i++)update(pos(-18,13));
const all=training.getLeopardTargets({position:player.position,zone:'training'}).map(t=>t.state);
assert.equal(all.length,4);
const picked=all[0];
for(const s of all.slice(1)){s.active=false;}
const at=()=>picked.group.position.clone().add(new THREE.Vector3(0,0,2));
const miss=()=>picked.group.position.clone().add(new THREE.Vector3(0,0,3.2));
picked.aiState='approach';picked.attackCooldown=0;hits.length=0;
update(at());assert.equal(picked.aiState,'windup');assert.equal(picked.windup,.72);
const started=clock;
while(picked.aiState==='windup')update(at());
assert(clock-started>=.72-1e-9&&clock-started<.72+dt);
assert.equal(hits.length,0);
const swingAt=clock;
const elapsed=()=>clock-swingAt;
while(elapsed()<.16)update(at());
assert.equal(hits.length,0);
while(hits.length===0&&elapsed()<.3)update(at());
assert.equal(hits.length,1);assert.equal(hits[0].damage,1);assert.equal(picked.health,2);
assert(elapsed()>=.17&&elapsed()<.17+dt);
const p=shabtiCarterStrike(1-picked.strike/.42);
assert(Math.abs(picked.swordArm.rotation.x-p.shoulder[0])<1e-8);
assert(Math.abs(picked.swordForearm.rotation.x-p.elbow[0])<1e-8);
while(picked.aiState==='strike')update(at());
assert.equal(picked.attackCooldown,1.15);assert.equal(hits.length,1);
for(let i=0;i<180;i++)update(miss());
picked.aiState='strike';picked.strike=.42;picked.strikeResolved=false;hits.length=0;
for(let i=0;i<27;i++)update(miss());
assert.equal(picked.strikeResolved,true);assert.equal(hits.length,0);
for(let i=0;i<30;i++)update(at());
assert.equal(hits.length,0,'a late entry never resolves the same strike twice');
console.log('Real training scene: licensed 0.70× visual sweep, existing .72s tell/.17s contact/1.15s recovery, one damage when near, none on miss.');
