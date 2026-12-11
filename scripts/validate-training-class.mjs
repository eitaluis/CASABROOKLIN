
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [threePath, prior, next, main, vitalsModule] = process.argv.slice(2);
assert(threePath && prior && next && main, 'Usage: node --experimental-default-type=module scripts/validate-training-class.mjs /path/to/three.mjs baseline-source local-source main-source');
const moduleURL = source => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
const sourceURL = input => input.startsWith('https://')
  ? moduleURL(execFileSync('curl',['-fsSL','--max-time','15',input],{encoding:'utf8'}))
  : pathToFileURL(resolve(input)).href;
const threeURL = pathToFileURL(resolve(threePath)).href;
const utilURL = sourceURL('https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/utils/BufferGeometryUtils.js');
const loaderURL = moduleURL('export class GLTFLoader{setMeshoptDecoder(){} loadAsync(url){return new Promise((resolve,reject)=>globalThis.__loads.push({url,resolve,reject}));}}');
const decoderURL = moduleURL('export const MeshoptDecoder={};');
registerHooks({resolve(specifier, context, nextResolve) {
  const url = {three:threeURL,'three/addons/utils/BufferGeometryUtils.js':utilURL,
    'three/addons/loaders/GLTFLoader.js':loaderURL,'three/addons/libs/meshopt_decoder.module.js':decoderURL}[specifier];
  return url ? {url,shortCircuit:true} : nextResolve(specifier,context);
}});
const THREE = await import(threeURL);
const buildOld = (await import(sourceURL(prior))).buildTrainingRoom;
const buildNext = (await import(sourceURL(next))).buildTrainingRoom;
const noop = () => {};
const gradient = {addColorStop:noop};
const ctx = new Proxy({}, {get(obj,key) {
  if (key in obj) return obj[key];
  if (/^create.+Gradient$/.test(key)) return () => gradient;
  if (key === 'measureText') return str => ({width:String(str).length * 12});
  return noop;
}});
globalThis.document = {
  createElement(){return {width:1,height:1,getContext:()=>ctx};},
  createElementNS(){return {addEventListener:noop,removeEventListener:noop};}
};
globalThis.sessionStorage = {getItem:()=>null,setItem:noop,removeItem:noop};
globalThis.__loads = [];
const layer = new THREE.Layers();
const forward = new THREE.Vector3(0,0,1);
function boot(build, museum = 'off', callbacks = {}) {
  globalThis.location = {search:'?museum=' + museum};
  globalThis.__loads = [];
  const scene = new THREE.Scene(), colliders = [], interactables = [];
  let hit = 0, clock = 0;
  const runtime = build({THREE,scene,groundSurfaces:[],colliders,interactables,animated:[],
    zones:{hall:{bounds:[-15,21,-16,16]}},onPlayerHit(damage){hit++;return callbacks.onPlayerHit?.(damage);},onChallengeStart:callbacks.onChallengeStart,getPlayerHealth:callbacks.getPlayerHealth});
  const board = interactables.find(o=>o.name.startsWith('Quadro da aula'));
  const targets = interactables.find(o=>o.name.startsWith('Quadro de prática'));
  assert(board && targets);
  const tick=(seconds,p=new THREE.Vector3(-24,16.875,5))=>{
    for(let i=0;i<seconds*60;i++){clock+=1/60;runtime.update(clock,1/60,p,forward);}
  };
  const warriors=scene.children.filter(o=>/^guerreiro shabti \d+$/.test(o.name));
  assert.equal(warriors.length,4);
  return {scene,colliders,runtime,tick,warriors,board,targets,get hit(){return hit;}};
}
function renderBudget(warriors) {
  let calls=0, triangles=0;
  for(const root of warriors) root.traverseVisible(mesh=>{
    if(!mesh.isMesh || !mesh.layers.test(layer))return;
    calls++;
    triangles+=(mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count)/3;
  });
  return {calls,triangles};
}
function start(game) {
  assert.match(game.board.onInteract(), /Aula iniciada/);
  assert.equal(game.runtime.getStatus().shabtiRemaining,4);
  game.tick(1.5);
  assert.equal(game.runtime.getLeopardTargets({position:game.warriors[0].position,zone:'training'}).length,4);
}
const baseline=boot(buildOld);
start(baseline);
const before=renderBudget(baseline.warriors);
const updated=boot(buildNext);
start(updated);
const after=renderBudget(updated.warriors);
console.log('Active shabti render submissions:',JSON.stringify({before,after}));
assert(after.calls <= 92 && after.calls <= before.calls,'keep the shared warrior draw budget');
if (before.calls > 92) assert(after.calls < before.calls * .7,'reduce duplicate warrior draw work');
assert.equal(after.triangles,before.triangles,'preserve all visible warrior geometry');
const p=updated.warriors[0].position.clone().add(new THREE.Vector3(0,0,1.8));
updated.tick(2.3,p);
assert(updated.hit>0,'shabti attacks must still reach Carter');
const startTargets=updated.runtime.getLeopardTargets({position:p,zone:'training'});
assert.equal(startTargets.length,4);
for(const target of startTargets) {
  assert.match(updated.runtime.hitLeopardTarget(target),/falta um golpe/);
  updated.tick(.95,new THREE.Vector3(-14,16.875,0));
  assert.match(updated.runtime.hitLeopardTarget(target),/golpe final/);
}
assert.equal(updated.runtime.getStatus().shabtiRemaining,0);
assert.equal(updated.runtime.getStatus().challengeActive,false);
updated.tick(.8);
assert(updated.scene.children.some(o=>o.name.startsWith('fragmento de faiança')),'combat break still spawns ceramic fragments');
updated.tick(17);
assert(!updated.scene.children.some(o=>o.name.startsWith('fragmento de faiança')),'combat fragments must expire');
assert.match(updated.targets.onInteract(),/Prática de alvos iniciada/);
assert.equal(updated.runtime.getStatus().targetPracticeActive,true);
assert.match(updated.runtime.onWeaponUse({weapon:'staff',position:p,forward,zone:'training'}),/Orbe lançado/);
assert(updated.scene.children.some(o=>o.name==='projétil mágico de treino'));
assert.match(updated.targets.onInteract(),/Prática de alvos encerrada/);
assert.equal(updated.runtime.getStatus().targetPracticeActive,false);
start(updated);
updated.scene.visible=false; // Same resident room instance the real app hides on exit.
assert.equal(updated.runtime.getLeopardTargets({position:p,zone:'hall'}).length,0);
updated.scene.visible=true;
assert.equal(updated.runtime.getLeopardTargets({position:p,zone:'training'}).length,4);

const drill=boot(buildNext,'on');
start(drill);
drill.tick(6,new THREE.Vector3(-14,16.875,0));
assert.equal(globalThis.__loads.length,0,'museum loads must not begin during active class');
const deferred=boot(buildNext,'on');
deferred.tick(5.3);
assert.equal(globalThis.__loads.length,1);
const scan=new THREE.Group();
scan.add(new THREE.Mesh(new THREE.BoxGeometry(1,2,1)));
start(deferred);
globalThis.__loads[0].resolve({scene:scan});
for(let i=0;i<4;i++)await Promise.resolve();
assert(deferred.warriors.every(w=>!w.getObjectByName('shabti-museum-scan').children.length),'in-flight museum attachment must wait out the class');
for(let i=0;i<5&&deferred.runtime.getStatus().challengeActive;i++){
 const spot=deferred.warriors[0].position.clone().add(new THREE.Vector3(0,0,1.8));
 deferred.tick(3,spot);
}
assert(!deferred.runtime.getStatus().challengeActive,'the active test must end on Carter defeat');
deferred.tick(5);
for(let i=0;i<4;i++)await Promise.resolve();
assert(deferred.warriors.every(w=>w.getObjectByName('shabti-museum-scan').children.length===1),'approved scans resume between classes');
start(deferred);
const activeTarget = deferred.runtime.getLeopardTargets({position:p,zone:'training'})[0];
const far = new THREE.Vector3(-14,16.875,0);
deferred.runtime.hitLeopardTarget(activeTarget);
deferred.tick(.95,far);
deferred.runtime.hitLeopardTarget(activeTarget);
deferred.tick(.8,far);
const battleFragments=deferred.scene.children.filter(o=>o.name.startsWith('fragmento de faiança'));
assert(battleFragments.length > 0);
assert(!battleFragments.some(o=>o.geometry===scan.children[0].geometry),'do not clone hidden exhibit geometry as debris');
// Exercise the production facade itself: the original object lacked both
// methods, even though the room implementation exposes them.
const mainText = main.startsWith('https://')
  ? execFileSync('curl',['-fsSL','--max-time','15',main],{encoding:'utf8'})
  : readFileSync(main,'utf8');
const facadeMatch = mainText.match(/^trainingRoom = (\{[\s\S]*?^\});/m);
assert(facadeMatch,'could not locate the real training facade');
const makeFacade = new Function('trainingRoomImpl','return (' + facadeMatch[1] + ');');
const notEntered = makeFacade(null);
assert.equal(notEntered.findHaDiTarget({position:p,forward,zone:'hall'}),null);
assert.equal(notEntered.applyHaDi(null),false);
const magicDrill=boot(buildNext);
start(magicDrill);
const wrapper=makeFacade(magicDrill.runtime);
const aimAt = magicDrill.warriors[0].position.clone().add(new THREE.Vector3(0,0,-5));
const magicTarget=wrapper.findHaDiTarget({position:aimAt,forward,zone:'training'});
assert(magicTarget,'the spell targeting query used every class frame must be usable');
assert.equal(wrapper.applyHaDi(magicTarget),true);
console.log('PASS: class board, all four actors, incoming hits, victory, fragments, restart, target drill, deferred room assets, scan isolation, and HA-DI runtime facade');

if (vitalsModule) {
  const {createPlayerVitals} = await import(sourceURL(vitalsModule));
  const sharedVitals = createPlayerVitals();
  let blockNext = true;
  const testGame = boot(buildNext, 'off', {
    onPlayerHit({damage,maxHealth}) {
      if (blockNext) blockNext=false;
      else sharedVitals.takeDamage(damage*sharedVitals.maxHealth/maxHealth);
      return {blocked:testGame.hit===1, health:sharedVitals.health,maxHealth:sharedVitals.maxHealth};
    },
    onChallengeStart() { sharedVitals.retryAfterDefeat(); },
    getPlayerHealth() { return {health:sharedVitals.health,maxHealth:sharedVitals.maxHealth}; }
  });
  start(testGame);
  const nearby = () => testGame.warriors[0].position.clone().add(new THREE.Vector3(0,0,1.8));
  for(let i=0;i<120 && testGame.hit===0;i++) testGame.tick(1/60,nearby());
  assert.equal(testGame.hit,1);
  assert.equal(sharedVitals.health,100);
  assert.equal(testGame.runtime.getStatus().playerHealth,5,'blocking may not burn a hidden training hit');
  for(let i=0;i<240 && testGame.hit<2;i++) testGame.tick(1/60,nearby());
  assert.equal(sharedVitals.health,80);
  // Skip four damage-free seconds and replenish 15 health; next landed
  // Shabti hit must see 95 instead of using the stale 4/5 challenge count.
  sharedVitals.advance(9);
  assert.equal(sharedVitals.health,95);
  assert.equal(testGame.runtime.getStatus().playerHealth,4.75);
  for(let i=0;i<240 && testGame.hit<3;i++) testGame.tick(1/60,nearby());
  assert.equal(sharedVitals.health,75);
  assert.equal(testGame.runtime.getStatus().playerHealth,3.75);
  for(let i=0;i<1500 && testGame.runtime.getStatus().challengeActive;i++) testGame.tick(1/60,nearby());
  assert.equal(testGame.runtime.getStatus().challengeActive,false);
  assert.equal(sharedVitals.health,0);
  sharedVitals.advance(20);
  assert.equal(sharedVitals.health,0);
  assert.match(testGame.board.onInteract(), /Aula iniciada/);
  assert.equal(sharedVitals.health,100,'the existing explicit restart recovers health from a loss');
  console.log('PASS: training blocks, 20 health per landed hit, recovery synchronized, defeat, and manual retry');
}
