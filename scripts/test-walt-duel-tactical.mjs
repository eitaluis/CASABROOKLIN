import assert from 'node:assert/strict';
import {createCircleDuel,DUEL_SPELLS,DUEL_CIRCLE_LIFE,DUEL_CIRCLE_HITS} from '../src/walt-circle-duel.mjs';
import {shouldAttemptWaltGuard} from '../src/walt-duel-tactics.mjs';
const SPELLS={...DUEL_SPELLS,
 'a-max':{...DUEL_SPELLS['ha-di'],id:'a-max',cost:7,impact:.87,recover:1.05,minRange:1.2,maxRange:12,push:.6},
 'walt-pulse':{...DUEL_SPELLS['ha-di'],id:'walt-pulse',impact:1.14,recover:1.81,minRange:1.2},
 'walt-ember':{...DUEL_SPELLS['ha-di'],id:'walt-ember',impact:1.19,recover:1.85,cost:23,minRange:1.2},
 'walt-guard':{...DUEL_SPELLS.protection,id:'walt-guard',cost:20,duration:.94,cooldown:.65}};
const frame={carter:{position:{x:0,y:0,z:4},forward:{x:0,y:0,z:-1}},npc:{position:{x:0,y:0,z:-4},forward:{x:0,y:0,z:1}}};
const rings=Object.fromEntries(Object.entries(frame).map(([id,p])=>[id,{center:p.position,radius:1.4}]));
const ctx={zone:'training',alive:true};
function set(tactical=true,npcAI=true){
 let sight=true;
 const d=createCircleDuel({arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,
  lineOfSight:()=>sight,sweepPush:(_id,_start,dest)=>dest,insideArena:(p)=>Math.abs(p.z)<11,
  tactical,npcAI,circleShields:true,npcWard:'walt-guard',npcSpell:'walt-pulse',spells:SPELLS});
 assert(d.invite('Walt',rings,ctx));assert(d.reply('Walt',true,ctx));assert(d.ready(ctx,frame));d.drainEvents();
 return {...d,sight:f=>{sight=f;}};
}
function collect(d,s,frameOverride=frame){
 const output=[];
 for(let t=0;t<s;t+=.01){d.update(.01,ctx,frameOverride);output.push(...d.drainEvents().map(e=>({...e,elapsed:t})));}return output;
}
const shield=set(false,false);
assert.equal(shield.snapshot().actors.npc.circle.hits,DUEL_CIRCLE_HITS);
for(let h=4;h>0;h--){
 assert(shield.cast('carter','a-max'));
 const events=collect(shield,1.07),e=events.find(x=>x.type==='circle-blocked');
 assert.equal(e?.hits,h-1);assert(Math.abs(e.contact.z+2.6)<1e-6);
 assert(!events.some(e=>e.type==='push'));
 assert.equal(events.some(e=>e.type==='circle-broken'),h===1);
}
assert(shield.cast('carter','a-max'));assert(collect(shield,1.07).some(e=>e.type==='push'));
const roam=structuredClone(frame);roam.npc.position.x=6;collect(shield,.2,roam);assert.equal(shield.snapshot().phase,'active');
const expiry=set(false,false),expired=collect(expiry,DUEL_CIRCLE_LIFE+.04);
assert.equal(expired.filter(e=>e.type==='circle-broken'&&e.reason==='timeout').length,2);
const ai=set(true);
const defensive=collect(ai,DUEL_CIRCLE_LIFE+.05);
assert(defensive.some(e=>e.type==='cast'&&e.spell==='walt-pulse'));
assert(defensive.some(e=>e.type==='cast'&&e.spell==='walt-ember'));
const tactical=set(true);const all=[];
for(let i=0;i<4;i++){assert(tactical.cast('carter','a-max'));all.push(...collect(tactical,1.11));}
// For actual immediate reactive testing keep Walt from spending on other casts
// by continuous human attacks, then look for both fair window and punishable miss.
for(let i=0;i<6;i++){assert(tactical.cast('carter','a-max'));all.push(...collect(tactical,1.11));}
assert(all.some(e=>e.type==='ward-tell'&&e.incoming==='a-max'));
assert(all.some(e=>e.type==='blocked'&&e.target==='npc'));
assert(all.some(e=>e.type==='push'&&e.target==='npc'));
const reacts=all.filter(e=>e.type==='cast'&&e.spell==='walt-guard');
assert(reacts.every(e=>e.elapsed>=.54&&e.elapsed<.86));
assert(reacts.every(e=>e.duration===.94));
assert.equal(shouldAttemptWaltGuard({attackNumber:2,kind:'a-max',circleHits:0}),false);
assert.equal(shouldAttemptWaltGuard({attackNumber:3,kind:'a-max',circleHits:0}),true);
const noLook=set(true);
assert(noLook.cast('carter','a-max'));noLook.sight(false);
const noSignal=collect(noLook,1.12);
assert(noSignal.some(e=>e.type==='miss')&&!noSignal.some(e=>e.type==='ward-tell'));
console.log('Walt waits for visible cues, intentionally leaves openings, shields then alternates real retaliation; rings take exactly four hits or 34s.');
