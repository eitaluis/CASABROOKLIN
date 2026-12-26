import assert from 'node:assert/strict';
import {createCircleDuel,DUEL_SPELLS} from '../src/walt-circle-duel.mjs';
const P=(x,z)=>({x,y:0,z});
const ctx={zone:'training',alive:true};
const rings={carter:{center:P(0,2),radius:1.4},npc:{center:P(0,-2),radius:1.4}};
const actors={carter:{position:P(0,2),forward:P(0,-1)},npc:{position:P(0,-2),forward:P(0,1)}};
const skeletons={id:'walt-skeletons',kind:'summon',cost:32,recover:2.55,minRange:2.8,maxRange:12,minFacing:.28};
function setup(walt,loaded,hide=()=>false){
 const duel=createCircleDuel({spells:{...DUEL_SPELLS,skeletons},hidden:hide,uniqueWalt:()=>walt,npcSkeletonReady:()=>loaded,npcAI:false,
   sharedMage:true,circleShields:true,formalHealth:()=>true,arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,lineOfSight:()=>true});
 assert(duel.invite(walt?'Walt':'Zia',rings,ctx));assert(duel.reply(walt?'Walt':'Zia',true,ctx));assert(duel.ready(ctx,actors));
 return duel;
}
let d=setup(false,true);assert(!d.cast('npc','walt-skeletons'));
d=setup(true,false);assert(!d.cast('npc','walt-skeletons'));
let invisible=false;d=setup(true,true,id=>id==='carter'&&invisible);
assert(!d.cast('carter','walt-skeletons'));
assert(!d.skeletonStrike(P(0,0)));assert(d.cast('npc','walt-skeletons'));assert.equal(d.snapshot().actors.npc.energy,68);
assert(d.skeletonStrike(P(0,0)));
assert.equal(d.snapshot().actors.carter.circle.hits,3);
assert.equal(d.snapshot().actors.carter.health,100);
assert(!d.skeletonStrike(P(0,1)));
for(let i=0;i<3;i++)assert(d.skeletonStrike(P(0,0)));
assert.equal(d.snapshot().actors.carter.circle.hits,0);
invisible=true;assert(!d.skeletonStrike(P(0,1.2)));
invisible=false;assert(d.cast('carter','protection'));assert(d.skeletonStrike(P(0,1.2)));
assert.equal(d.snapshot().actors.carter.health,100);
for(let i=0;i<250;i++)d.update(1/60,ctx,actors);
assert(!d.cast('npc','walt-skeletons'));
assert(d.skeletonStrike(P(0,1.2)));
assert.equal(d.snapshot().actors.carter.health,93);
d.cancel();assert(!d.skeletonStrike(P(0,1.2)));
// Rebuilt allied skeleton uses the mirrored existing ring/ward/health rules.
d=setup(true,true);assert(d.cast('npc','walt-skeletons'));
for(let i=0;i<4;i++)assert(d.skeletonStrike(P(0,0),'carter'));
assert.equal(d.snapshot().actors.npc.circle.hits,0);
assert(d.skeletonStrike(P(0,-1.2),'carter'));assert.equal(d.snapshot().actors.npc.health,93);
assert.equal(d.snapshot().actors.carter.health,100);
assert(d.canUtility('carter',16));assert(d.spendUtility('carter',16,2.4,.55));assert.equal(d.snapshot().actors.carter.energy,84);
assert(!d.spendUtility('carter',16,2.4,.55),'utility cooldown prevents duplicate revive cost');
d.cancel();assert(!d.spendUtility('carter',16));assert(!d.skeletonStrike(P(0,-1.2),'carter'));
console.log('Walt only, lazy readiness, one cast, circles and frontal ward, invisibility, damage, and cleanup passed.');
