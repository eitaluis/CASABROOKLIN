import assert from 'node:assert/strict';
import {createHawiCombo,HAWI_SPELL,HAWI_ACTION,HAWI_STRIKES} from '../src/hawi-combo.mjs';
import {createCircleDuel,DUEL_SPELLS} from '../src/walt-circle-duel.mjs';
import {duelStaffReady} from '../src/duel-staff-rules.mjs';
const ctx={zone:'training',alive:true};
const pose={carter:{position:{x:0,y:0,z:4},forward:{x:0,y:0,z:-1}},npc:{position:{x:0,y:0,z:-4},forward:{x:0,y:0,z:1}}};
const rings=Object.fromEntries(Object.entries(pose).map(([n,p])=>[n,{center:p.position,radius:1.4}]));
function setup(guard=true){
 const d=createCircleDuel({arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,insideArena:()=>true,lineOfSight:()=>true,sweepPush:(_,a,b)=>b,spell:undefined,spells:{...DUEL_SPELLS,[HAWI_SPELL.id]:HAWI_SPELL},circleShields:true,npcAI:false,formalHealth:()=>true});
 assert(d.invite('Walt',rings,ctx));assert(d.reply('Walt',true,ctx));assert(d.ready(ctx,pose));
 if(!guard)for(let i=0;i<351;i++)d.update(.1,ctx,pose);d.drainEvents();return d;
}
function step(d,s,p=pose){let ev=[];for(let i=0;i<Math.ceil(s*60);i++){d.update(1/60,ctx,p);ev.push(...d.drainEvents());}return ev;}
const origin={x:.2,y:1.28,z:3.65};
let d=setup(),starts=0,dispatched=[];
const combo=createHawiCombo(i=>{dispatched.push(i);assert(d.fireHawi(origin,i));});
assert(combo.start(()=>{starts++;return true}));assert(!combo.start(()=>{starts++;return true}));assert.equal(starts,1);
let events=[];
for(let i=0;i<261;i++){combo.tick(HAWI_ACTION,i/60,true);events.push(...d.drainEvents(),...step(d,1/60));}
assert.deepEqual(dispatched,[1,2,3,4]);assert.equal(events.filter(e=>e.type==='projectile-release').length,4);
assert.equal(new Set(events.filter(e=>e.type==='projectile-release').map(e=>e.id)).size,4);
assert.equal(events.filter(e=>e.type==='circle-blocked').length,4);
assert.equal(d.snapshot().actors.npc.health,100);assert.equal(d.snapshot().actors.npc.circle.hits,0);
assert(events.filter(e=>e.type==='circle-blocked').every(e=>typeof e.id==='number'&&e.point));
combo.tick(null,4.4);assert(combo.start(()=>true));combo.cancel();
d=setup(false);assert(d.fireHawi(origin,1));assert(d.fireHawi(origin,2));assert.equal(d.snapshot().actors.carter.energy,92);
events=[...d.drainEvents(),...step(d,1)];assert.equal(events.filter(e=>e.type==='push').length,2);assert.equal(d.snapshot().actors.npc.health,88);assert(events.filter(e=>e.type==='push').every(e=>e.id&&e.point));
d=setup(false);assert(d.fireHawi(origin,1));d.drainEvents();const air=structuredClone(pose);air.npc.position.y=1.8;
events=step(d,1,air);assert(events.some(e=>e.type==='miss'&&e.reason==='evaded'&&e.id));assert.equal(d.snapshot().actors.npc.health,100);
d=setup(false);assert(d.cast('npc','protection'));assert(d.fireHawi(origin,1));events=step(d,1);assert(events.some(e=>e.type==='blocked'&&e.spell==='ha-wi'&&e.id));assert.equal(d.snapshot().actors.npc.health,100);
d=setup(false);const cancel=createHawiCombo(()=>assert.fail('interrupted swing released'));assert(cancel.start(()=>true));cancel.tick(HAWI_ACTION,.1,true);cancel.tick(null,.31);cancel.tick(HAWI_ACTION,.8,true);assert(!cancel.active());
assert(!duelStaffReady('ha-wi',null));assert(duelStaffReady('ha-wi',{usesStaffChannel:m=>m==='hawi'}));
console.log('HA-WI exact four release markers, no restart/spam, unique overlapping flight IDs, four circle hits/no HP, body damage 6 each, airborne miss, personal ward intercept, canceled windup and staff requirement PASS.');
