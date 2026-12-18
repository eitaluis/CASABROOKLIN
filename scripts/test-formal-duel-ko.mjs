import assert from 'node:assert/strict';
import {createCircleDuel,DUEL_SPELLS} from '../src/walt-circle-duel.mjs';
const rings={carter:{center:{x:0,y:0,z:0},radius:1.4},npc:{center:{x:0,y:0,z:5},radius:1.4}};
const p={carter:{position:rings.carter.center,forward:{x:0,y:0,z:1}},npc:{position:rings.npc.center,forward:{x:0,y:0,z:-1}}};
const ctx={zone:'training'};
function match(formalHealth){
 const d=createCircleDuel({arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,lineOfSight:()=>true,sweepPush:(_,a,b)=>b,insideArena:()=>true,circleShields:true,npcAI:false,tactical:true,formalHealth:()=>formalHealth,
 spells:{...DUEL_SPELLS,'a-max':{id:'a-max',kind:'push',cost:1,impact:.15,recover:.25,minRange:1,maxRange:13,minFacing:.5,push:.2}}});
 assert(d.invite('Walt',rings,ctx));assert(d.reply('Walt',true,ctx));assert(d.ready(ctx,p));return d;
}
const step=(d,n)=>{for(let i=0;i<n;i++)d.update(.1,ctx,p);};
const d=match(true);
for(let i=0;i<4;i++){assert(d.cast('carter','a-max'));step(d,4);assert.equal(d.snapshot().actors.npc.health,100);}
assert(d.cast('npc','protection'));assert(d.cast('carter','a-max'));step(d,4);
assert.equal(d.snapshot().actors.npc.health,100);assert(d.drainEvents().some(e=>e.type==='blocked'));
step(d,36);
for(const hp of [76,52,28,4,0]){assert(d.cast('carter','a-max'));step(d,4);assert.equal(d.snapshot().actors.npc.health,hp);}
assert.deepEqual(d.snapshot().result,{reason:'ko',winner:'carter'});
assert(d.drainEvents().some(e=>e.type==='push'&&e.terminal));
const e=match(false);assert(!('health' in e.snapshot().actors.npc));
const cancel=match(true);cancel.cancel();assert.deepEqual(cancel.snapshot().result,{reason:'withdrawn',winner:null});
console.log('Four circle blocks and Q preserve HP, true zero-only KO, mana independent, NPC exhibition health unchanged, withdrawal is not KO.');
