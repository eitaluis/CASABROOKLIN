import assert from 'node:assert/strict';
import {createCircleDuel} from '../src/walt-circle-duel.mjs';
import {MAGE_KIT} from '../src/shared-mage-kit.mjs';
const P=(x,z)=>({x,y:0,z});
const ctx={zone:'training',alive:true};
const rings={carter:{center:P(0,2),radius:1.4},npc:{center:P(0,-2),radius:1.4}};
const actors={carter:{position:P(0,2),forward:P(0,1)},npc:{position:P(0,-2),forward:P(0,1)}};
const alternate={id:0,position:P(0,5)};
let resolved=[];
const d=createCircleDuel({spells:MAGE_KIT,npcAI:false,circleShields:true,sharedMage:true,formalHealth:()=>true,
 arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,lineOfSight:()=>true,sweepPush:(_a,_b,c)=>c,
 alternateTarget:(actor)=>actor==='carter'?alternate:null,
 alternateImpact:(actor,spec,_poses,action)=>{if(actor!=='carter'||!action.alternate)return false;resolved.push([spec.id,action.alternate.id,action.mark]);return true;}});
assert(d.invite('Walt',rings,ctx));assert(d.reply('Walt',true,ctx));assert(d.ready(ctx,actors));
assert(d.cast('carter','a-max'),'can hit a skeleton even with rival behind Carter');
for(let i=0;i<132;i++)d.update(1/60,ctx,actors);
assert.deepEqual(resolved,[['a-max',0,null]]);
assert.equal(d.snapshot().actors.npc.health,100);
assert.equal(d.snapshot().actors.npc.circle.hits,4);
assert(d.cast('carter','ha-di'));
for(let i=0;i<132;i++)d.update(1/60,ctx,actors);
assert.equal(resolved[1][0],'ha-di');
assert.equal(resolved[1][2].z,4.6,'ground mark is in front of the intended skeleton');
assert.equal(d.snapshot().actors.npc.health,100);
console.log('Alternate A’MAX/HA-DI targets preserve Walt’s HP and active circle.');
