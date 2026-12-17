import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {AMAX_RANGE,AMAX_BURN,amaxFlight,amaxLane,createAmaxTimeline,makeFireSurfacePicker} from '../src/amax-fire.mjs';
import {createSpellProps} from '../src/spell-props.js';
import {createCircleDuel,DUEL_SPELLS} from '../src/walt-circle-duel.mjs';
const T=await import(pathToFileURL(resolve(process.argv[2])).href);
let zone='library',now=0,arrival=[],render=[],cleared=[];
const target={zone,key:'book',kind:'surface',alive:()=>true};
const shots=createAmaxTimeline({zoneOf:()=>zone,impact:x=>{arrival.push([now,x.target.key]);shots.ignite(x.target);},
  burn:(key,t,visible)=>render.push([key,visible]),endBurn:key=>cleared.push(key)});
function step(t){now+=t;shots.update(t);}
assert.equal(amaxFlight(0),.22);
assert(amaxFlight(AMAX_RANGE)>.65);
shots.launch({zone,target,duration:.5});step(.24);assert.deepEqual(arrival,[]);
step(.25);assert.deepEqual(arrival,[]);step(.01);assert.deepEqual(arrival,[[.5,'book']]);
assert.deepEqual(shots.status(),{inFlight:false,burning:['surface']});
zone='hall';step(.02);assert.deepEqual(render.at(-1),['book',false]);
shots.launch({zone,target:{...target,key:'miss'},duration:.3});zone='bedroom';step(.35);
assert.equal(arrival.length,1,'zone transition cancels projectile before impact');
step(AMAX_BURN);assert.deepEqual(cleared,['book']);
for(let i=0;i<12;i++)shots.ignite({...target,key:'book'+i});
assert.equal(shots.status().burning.length,8);
assert.equal(cleared.length,5);

const scene=new T.Scene(), room=new T.Group();scene.add(room);
const wall=new T.Mesh(new T.BoxGeometry(3,4,.2),new T.MeshBasicMaterial());wall.name='parede';
const prop=new T.Mesh(new T.BoxGeometry(.8,1,.8),new T.MeshBasicMaterial());prop.name='livro';
const sky=new T.Mesh(new T.BoxGeometry(3,3,.1),new T.MeshBasicMaterial()); sky.name='sky imposter';
wall.position.set(0,1,-4);prop.position.set(0,1,-6);sky.position.set(0,1,-2);
room.add(wall,prop,sky);scene.updateMatrixWorld(true);
const pick=makeFireSurfacePicker(T,room),origin=new T.Vector3(0,1,0),dir=new T.Vector3(0,0,-1);
assert.equal(pick(origin,dir).solid,true);
assert.equal(pick(origin,dir).key,'surface:'+wall.uuid);
wall.visible=false;
assert.equal(pick(origin,dir).key,'surface:'+prop.uuid);
assert.equal(pick(origin,dir).solid,false);
assert.equal(pick(origin,dir).point.z>-6,true);
assert.equal(pick(origin,new T.Vector3(1,0,0)),null);

const three=()=>new T.Vector3(5.1,0,1.8);
const roomRoots={library:new T.Group()};const collider=[],interactables=[];
const sample=new T.Mesh(new T.BoxGeometry(.75,.8,.75),new T.MeshBasicMaterial());sample.position.set(0,.1,0);
const player={zone:'library',position:new T.Vector3(6.9,0,1.8),forward:new T.Vector3(-1,0,0)};
const props=createSpellProps({THREE:T,roomRoots,zones:{library:{base:0}},colliders:collider,interactables,
  crateModels:[sample],readPlayer:()=>player,blocked:()=>false,lineClear:()=>true,
  spendEnergy:()=>true,canSpendEnergy:()=>true,onMessage:()=>{}});
props.ensure('library');
const fireTarget=props.fireTargets('library')[0]; assert(fireTarget);
fireTarget.onFire();assert.equal(props.status()[0].phase,'burning');assert(props.status()[0].solid);
props.update(3.1);assert.equal(props.status()[0].phase,'burning');
props.update(.11);assert.equal(props.status()[0].phase,'burn-fragments');assert(!props.status()[0].solid);
player.position.copy(three());props.update(5.1);assert(!props.status()[0].solid,'does not rematerialize into the player');
player.zone='hall';props.update(.1);assert.equal(props.status()[0].phase,'intact');assert(props.status()[0].solid);
assert.deepEqual(props.fireTargets('hall'),[]);

const left={x:0,y:0,z:0},right={x:6,y:0,z:0};
const ctx={zone:'training'},formation={carter:{position:left,forward:{x:1,y:0,z:0}},npc:{position:right,forward:{x:-1,y:0,z:0}}};
const duel=createCircleDuel({arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,
  lineOfSight:()=>true,sweepPush:(_to,_a,b)=>b,npcAI:false,
  spells:{...DUEL_SPELLS,'a-max':{...DUEL_SPELLS['ha-di'],id:'a-max',cost:21,impact:.86,recover:1.37,maxRange:11,push:.64}}});
assert(duel.invite('walt',{carter:{center:left,radius:1.1},npc:{center:right,radius:1.1}},ctx));
assert(duel.reply('walt',true,ctx));assert(duel.ready(ctx,formation));duel.drainEvents();
assert(duel.cast('carter','a-max'));assert(duel.cast('npc','protection'));
for(let i=0;i<56;i++)duel.update(1/60,ctx,formation);
assert(duel.drainEvents().some(e=>e.type==='blocked'&&e.spell==='a-max'),'duel ward blocks A’MAX');
for(let i=0;i<260;i++)duel.update(1/60,ctx,formation);
assert(duel.cast('carter','a-max'));
for(let i=0;i<56;i++)duel.update(1/60,ctx,formation);
assert(duel.drainEvents().some(e=>e.type==='push'&&e.spell==='a-max'),'unwarded rival receives the A’MAX hit');
console.log('A’MAX: flight, cleanup, aiming and wall occlusion, crates and safe respawn, competitive ward and unwarded hit verified.');

const p0=new T.Vector3(.22,1.42,-.45),forward=new T.Vector3(0,0,-1);
const centre=p0.clone().addScaledVector(forward,8);
assert(Math.abs(amaxLane(p0,forward,centre).along-8)<1e-9 && amaxLane(p0,forward,centre).error<1e-9);
assert(amaxLane(p0,forward,centre.clone().add(new T.Vector3(1.0,0,0))).error>.52);
assert(amaxLane(p0,forward,centre.clone().setY(.14)).error>1.1);
assert(amaxLane(p0,forward,p0.clone().add(new T.Vector3(0,0,1))).along<0);
