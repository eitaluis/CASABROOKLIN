import assert from 'node:assert/strict';
import {MAGE_KIT,mageFrontalWard} from '../src/shared-mage-kit.mjs';
import {createCircleDuel} from '../src/walt-circle-duel.mjs';
import {RESIDENT_DUEL_NAMES} from '../src/resident-duel-look.js';
const names=['Walt',...RESIDENT_DUEL_NAMES];
assert.equal(new Set(names).size,25);
const rings={carter:{center:{x:0,y:0,z:0},radius:1.4},npc:{center:{x:0,y:0,z:4},radius:1.4}};
const ctx={zone:'training'};
function fixture(shields=false,name='Walt'){
 const d=createCircleDuel({spells:MAGE_KIT,sharedMage:true,npcAI:false,formalHealth:()=>true,circleShields:shields,
  arenaAvailable:()=>true,npcEligible:id=>id===name,ringLayoutClear:()=>true,lineOfSight:()=>true,sweepPush:(_,a,b)=>b,insideArena:()=>true});
 const poses={carter:{position:rings.carter.center,forward:{x:0,y:0,z:1}},npc:{position:rings.npc.center,forward:{x:0,y:0,z:-1}}};
 assert(d.invite(name,rings,ctx));assert(d.reply(name,true,ctx));assert(d.ready(ctx,poses));return [d,poses];
}
const step=(d,p,n)=>{for(let i=0;i<n;i++)d.update(.05,ctx,p);};
for(const name of names){
 const [d,p]=fixture(false,name);
 assert(Object.keys(MAGE_KIT).every(s=>d.canCast('carter',s)&&d.canCast('npc',s)),name);
 assert(d.cast('npc','l-mun'));assert(d.canCast('carter','a-max'));step(d,p,25);
 assert(d.snapshot().actors.npc.hidden);assert(!d.canCast('carter','a-max'));assert(!d.canCast('carter','ha-di'));
 step(d,p,3);assert(d.cast('npc','ha-di'));assert(!d.snapshot().actors.npc.hidden);
 assert(d.drainEvents().some(e=>e.type==='veil-change'&&!e.hidden&&e.reason==='attack'));
}
for(const actor of ['carter','npc']){
 const target=actor==='npc'?'carter':'npc';
 for(const front of [true,false]){
  const [d,p]=fixture();
  if(!front)p[target].forward.z*=-1;
  d.update(0,ctx,p);assert(d.cast(actor,'ha-di'));step(d,p,9);assert(d.cast(target,'protection'));step(d,p,10);
  assert.equal(d.snapshot().actors[target].health,front?100:72);
 }
 const [d,p]=fixture();assert(d.cast(actor,'l-mun'));step(d,p,25);
 assert(d.snapshot().actors[actor].hidden);assert(!d.canCast(target,'a-max'));step(d,p,205);
 assert(!d.snapshot().actors[actor].hidden);
}
assert(mageFrontalWard(rings.carter.center,{x:0,z:1},rings.npc.center));
assert(!mageFrontalWard(rings.carter.center,{x:0,z:-1},rings.npc.center));
console.log('25 roster slots: generic low-level duel kit remains available; class-specific runtime restrictions tested separately; arm-up delay, target lost both ways, reveal on offense, front Q blocks and rear HA-DI damages both sides.');
