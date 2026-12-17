import assert from 'node:assert/strict';
import {createCircleDuel,DUEL_SPELLS} from '../src/walt-circle-duel.mjs';
const p=(x,z)=>({x,y:0,z});
const f={carter:{position:p(0,4),forward:p(0,-1)},npc:{position:p(0,-4),forward:p(0,1)}};
const r={carter:{center:p(0,4),radius:1.4},npc:{center:p(0,-4),radius:1.4}};
const c={zone:'training',alive:true};
let hiddenActor=null;
const s={'carter-leopard':{id:'carter-leopard',kind:'summon',cost:29,recover:1.15,minRange:0,maxRange:12,minFacing:-1},
 'walt-veil':{id:'walt-veil',kind:'summon',cost:22,recover:.58,minRange:0,maxRange:12,minFacing:-1},
 'walt-pulse':{...DUEL_SPELLS['ha-di'],id:'walt-pulse',cost:18,impact:1.03,recover:1.2},
 'walt-ember':{...DUEL_SPELLS['ha-di'],id:'walt-ember',cost:20,impact:1.12,recover:1.32},
 'walt-guard':{...DUEL_SPELLS.protection,id:'walt-guard',duration:.94}};
function ready(npcAI=false){
 const d=createCircleDuel({arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,insideArena:()=>true,lineOfSight:()=>true,sweepPush:(_i,_a,b)=>b,npcAI,tactical:true,circleShields:true,hidden:id=>hiddenActor===id,npcWard:'walt-guard',npcSpell:'walt-pulse',spells:{...DUEL_SPELLS,...s}});
 assert(d.invite('Walt',r,c));assert(d.reply('Walt',true,c));assert(d.ready(c,f));d.drainEvents();return d;
}
function ticks(d,t){for(let i=0;i<t*60;i++)d.update(1/60,c,f);}
const d=ready();
hiddenActor='npc';assert(!d.canCast('carter','ha-di'));assert(d.canCast('carter','carter-leopard'));hiddenActor=null;
assert(d.cast('carter','carter-leopard'));assert.equal(d.snapshot().actors.carter.energy,71);
assert(!d.cast('carter','carter-leopard'));
assert.equal(d.animalContact('carter',p(1,0),p(1,-.2)),null);
const hit=d.animalContact('carter',p(0,-1.8),p(0,-2.4));
assert(hit&&Math.abs(hit.z+2.28)<1e-7);assert.equal(d.snapshot().actors.npc.circle.hits,3);
assert.equal(d.animalContact('carter',p(0,-2.4),p(0,-2.6)),null);
ticks(d,34.05);
assert.equal(d.snapshot().actors.npc.circle.hits,0);
assert(d.leopardHit(p(0,-2.5)));assert(d.drainEvents().some(e=>e.spell==='carter-leopard'&&e.type==='push'));
const ai=ready(true);ticks(ai,60);
assert(ai.drainEvents().some(e=>e.spell==='walt-veil'&&e.type==='cast'));
console.log('F at 29 energy, 1 real boundary charge, visible targeting, Walt chooses L’MUN after circle breaks.');
