import assert from 'node:assert/strict';
import { createResidentExhibitionCombat } from '../src/resident-exhibition-combat.mjs';
import { createResidentExhibition,eligibleExhibitionResident } from '../src/resident-exhibition.mjs';
import { WALT_RINGS } from '../src/walt-escort.mjs';
import { duelProjectileHits } from '../src/duel-projectile-dodge.mjs';
const ids=['carter','npc'],floor=WALT_RINGS.carter.center.y;
const start=[WALT_RINGS.carter.center,WALT_RINGS.npc.center];
const duel=createResidentExhibitionCombat(()=>true,{staffReady:()=>true});
assert(duel.start(start));
const mode=Object.fromEntries(ids.map(id=>[id,new Set()]));
const peak=Object.fromEntries(ids.map(id=>[id,0]));
const evades=Object.fromEntries(ids.map(id=>[id,0]));
const seen=new Set(),events=[],release={};
for(let i=0;i<3500;i++){
 const frame=duel.update(.05);
 assert.equal(frame.phase,'active'); // A real leap cannot cause an arena forfeit.
 for(const id of ids){
  const j=frame.look[id].jump,p=frame.actors[id].position;
  if(frame.look[id].jumpMotion){
   mode[id].add(frame.look[id].jumpMotion);
   assert(Math.abs(p.y-j.height)<1e-6);
   if(frame.look[id].jumpMotion==='jump-flip')assert.equal(j.stage,2);
   if(frame.look[id].jumpMotion==='jump-land')assert.equal(p.y,floor);
  }
  peak[id]=Math.max(peak[id],p.y-floor);
  assert(p.y>=floor-1e-7&&p.y<floor+2.4);
  if(frame.look[id].hit){
   mode[id].add(frame.look[id].hit);
   assert.equal(frame.look[id].hit,'hit-stomach');
   assert(frame.recent.some(e=>e.target===id&&e.type==='push'&&e.spell==='a-max'&&frame.now-e.at<.85));
  }
 }
 for(const e of frame.recent){
  const key=[e.at,e.type,e.actor,e.target,e.spell].join('/');if(seen.has(key))continue;seen.add(key);events.push(e);
  if(e.type==='projectile-release'&&e.spell==='a-max')release[e.actor]=e;
  if(e.type==='miss'&&e.spell==='a-max'&&e.reason==='evaded'){
   assert(release[e.actor]);assert.deepEqual(e.point,release[e.actor].point);
   assert(!duelProjectileHits(frame.actors[e.target].position,e.point));
   if(frame.look[e.target].jump.airborne)evades[e.target]++;
   assert(!frame.look[e.target].hit); // A miss cannot produce a false Hit Stomach reaction.
  }
 }
}
for(const id of ids){
 for(const m of ['jump-normal','jump-flip','jump-land','hit-stomach'])assert(mode[id].has(m),`${id} ${m}`);
 assert(peak[id]>1.45&&peak[id]<2.4,`${id} physical apex ${peak[id]}`);
 assert(evades[id]>0,`${id} no genuine airborne evasion`);
}
assert.equal(events.filter(e=>e.type==='circle-blocked').length,8);
assert(events.some(e=>e.type==='push'&&e.spell==='ha-di'&&e.knockdown));
assert(events.some(e=>e.type==='cast'&&e.spell==='protection'));
// All existing formal exhibition restrictions are retained. Simulate an actual
// named pair inside their existing court and verify the published rig cues.
const people=[{name:'Hana',age:'adult',zone:'training',...start[0],yaw:0},{name:'Rami',age:'teen',zone:'training',...start[1],yaw:0},{name:'Mina',age:'child',zone:'training',x:-25,y:floor,z:0}];
const host=createResidentExhibition({staffReady:()=>true,list:()=>people,plan:(p,i)=>[{x:p.x,y:p.y,z:p.z,zone:'training'},{...start[i],zone:'training'}],secondsBeforeInvite:500,cooldown:500,clear:()=>true});
assert.equal(people.filter(eligibleExhibitionResident).length,2);
assert.equal(host.start({zone:'training',x:-20,y:floor,z:10},['Hana','Mina']),false);
const visitor={zone:'training',x:-20,y:floor,z:10};assert(host.start(visitor,['Hana','Rami']));
const named={Hana:new Set(),Rami:new Set()};
let started=false;
for(let i=0;i<3500;i++){
 host.update(.05,{player:visitor});
 if(host.state().phase!=='exhibition'){if(started)break;continue;}
 started=true;
 for(const n of host.occupants.values()){
  named[n.name].add(n.bout.motion);
  if(n.bout.jumpMotion)assert.equal(n.activity,'spar','the real pose sampler must win over walking');
 }
}
for(const n of ['Hana','Rami'])for(const m of ['jump-normal','jump-flip','jump-land','hit-stomach'])assert(named[n].has(m),`${n} missing ${m} rig cue`);
assert(!host.occupants.has('Mina'));
console.log('NPC exhibition: named pair + both resolver actors completed normal jump, acrobatic double jump, physical landing, Hit Stomach, guard/knockdown and fixed-aim real airborne evasions; no children or spectators involved.',JSON.stringify({peak,evades}));
