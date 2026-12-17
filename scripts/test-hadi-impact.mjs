import assert from 'node:assert/strict';
import {HA_DI,makeHaDiMark,haDiTargetInMark} from '../src/hadi-impact.mjs';
import {createCircleDuel,DUEL_SPELLS} from '../src/walt-circle-duel.mjs';
const at=x=>({x,y:0,z:0}),ctx={zone:'training',alive:true};
assert.equal(makeHaDiMark(at(0),at(6)),null);
assert.deepEqual(makeHaDiMark(at(0),at(3)),at(2.6));
assert(haDiTargetInMark(at(3),at(2.6)));assert(!haDiTargetInMark(at(4),at(2.6)));
const layout={carter:{center:at(0),radius:1},npc:{center:at(3),radius:1}};
const state={carter:{position:at(0),forward:at(1)},npc:{position:at(3),forward:at(-1)}};
const spell={...DUEL_SPELLS['ha-di'],...HA_DI,fixedImpact:true};
function ready(circleShields=false){
 const d=createCircleDuel({arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,lineOfSight:()=>true,insideArena:()=>true,sweepPush:(_id,_from,to)=>to,npcAI:false,circleShields,tactical:true,spells:{...DUEL_SPELLS,'ha-di':spell,'walt-hadi':{...spell,id:'walt-hadi'}}});
 assert(d.invite('Walt',layout,ctx));assert(d.reply('Walt',true,ctx));assert(d.ready(ctx,state));d.drainEvents();return d;
}
function step(d,t,p=state){const e=[];for(let i=0;i<t*60;i++){d.update(1/60,ctx,p);e.push(...d.drainEvents());}return e;}
let d=ready(true);assert(d.cast('carter','ha-di'));let events=step(d,.86);
assert(events.some(e=>e.type==='hadi-mark'&&e.mark.x===2.6));assert(events.some(e=>e.type==='circle-blocked'&&e.hits===3));assert(!events.some(e=>e.type==='push'));
d=ready();assert(d.cast('npc','walt-hadi'));assert(d.cast('carter','protection'));events=step(d,.86);
assert(events.some(e=>e.type==='blocked'&&e.spell==='walt-hadi'));assert(!events.some(e=>e.type==='push'));
d=ready();assert(d.cast('npc','walt-hadi'));events=step(d,.86);
assert(events.some(e=>e.type==='push'&&e.knockdown&&e.to.x<0));assert(!d.canCast('carter','ha-di'));
d=ready();assert(d.cast('carter','ha-di'));step(d,.55);
const moved=structuredClone(state);moved.npc.position.x=3.77;moved.npc.position.z=.56;events=step(d,.38,moved);
assert(events.some(e=>e.type==='miss'));assert(!events.some(e=>e.type==='push'));
console.log('HA-DI 5.6m, stationary mark on release, sidestep dodge, reciprocal collision-safe knockback, Q and ring defense.');
