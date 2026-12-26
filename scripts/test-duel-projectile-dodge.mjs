import assert from 'node:assert/strict';
import {createCircleDuel} from '../src/walt-circle-duel.mjs';
import {MAGE_KIT} from '../src/shared-mage-kit.mjs';
import {AMAX_DONOR} from '../src/carter-spell-motion.mjs';
import {duelProjectileImpactAt,duelProjectileHits} from '../src/duel-projectile-dodge.mjs';
const context={zone:'training',alive:true};
const frame={carter:{position:{x:0,y:0,z:2.7},forward:{x:0,y:0,z:-1}},npc:{position:{x:0,y:0,z:-2.7},forward:{x:0,y:0,z:1}}};
const rings=Object.fromEntries(Object.entries(frame).map(([id,p])=>[id,{center:p.position,radius:1.2}]));
function game(expire=true,actualTravel=false){
 const d=createCircleDuel({arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,lineOfSight:()=>true,sweepPush:(_,a,b)=>b,spells:MAGE_KIT,projectileRelease:s=>s.id==='a-max'?AMAX_DONOR.release:null,projectileTravel:(s,gap)=>actualTravel&&s.id==='a-max'?Math.min(.70,Math.max(.48,gap/12)):null,circleShields:true,npcAI:false,insideArena:()=>true,formalHealth:()=>true,tactical:true,sharedMage:true});
 assert(d.invite('Walt',rings,context));assert(d.reply('Walt',true,context));assert(d.ready(context,frame));
 if(expire)for(let i=0;i<351;i++)d.update(.1,context,frame);d.drainEvents();return d;
}
function step(d,seconds,pose=frame){let events=[];for(let t=0;t<seconds;t+=.01){d.update(.01,context,pose);events.push(...d.drainEvents());}return events;}
const mark=duelProjectileImpactAt(frame.carter.position,'carter');
assert(duelProjectileHits(frame.carter.position,mark));
assert(!duelProjectileHits({...frame.carter.position,y:1.55},mark));
assert(duelProjectileHits({...frame.carter.position,y:.60},mark));
const stationary=game();assert(stationary.cast('npc','a-max'));let events=step(stationary,1);
assert(events.some(e=>e.type==='projectile-release'&&Math.abs(e.point.y-1.14)<.001));
assert(events.some(e=>e.type==='push'&&e.target==='carter'));assert.equal(stationary.snapshot().actors.carter.health,76);
const jump=game();assert(jump.cast('npc','a-max'));events=step(jump,.61);assert(events.some(e=>e.type==='projectile-release'));
const air=structuredClone(frame);air.carter.position.y=1.55;
events=step(jump,.32,air);assert(events.some(e=>e.type==='miss'&&e.reason==='evaded'));assert.equal(jump.snapshot().actors.carter.health,100);assert.equal(jump.snapshot().phase,'active');
const low=game();assert(low.cast('npc','a-max'));step(low,.61);air.carter.position.y=.55;events=step(low,.32,air);assert(events.some(e=>e.type==='push'));assert.equal(low.snapshot().actors.carter.health,76);
const early=game();assert(early.cast('npc','a-max'));air.carter.position.y=1.55;events=step(early,.62,air);assert(events.some(e=>e.type==='projectile-release'&&e.point.y>2.6));events=step(early,.32,air);assert(events.some(e=>e.type==='push'),'an early jump gives no invulnerability');
const ward=game(false);assert(ward.cast('npc','a-max'));step(ward,.61);events=step(ward,.32,air);assert(events.some(e=>e.type==='circle-blocked'));assert.equal(ward.snapshot().actors.carter.circle.hits,3);assert.equal(ward.snapshot().actors.carter.health,100);
const area=game();assert(area.cast('npc','ha-di'));step(area,.55);events=step(area,.4,air);assert(events.some(e=>e.type==='miss'));assert.equal(area.snapshot().actors.carter.health,100);
const practical=game(true,true);assert(practical.cast('npc','a-max'));
const release=step(practical,.58).find(e=>e.type==='projectile-release');assert(release&&release.seconds>=.46);
let height=0,velocity=4.6;const p=structuredClone(frame),physical=[];
for(let i=0;i<35;i++){
 if(i===12)velocity=4.05;
 velocity-=9.3/60;height+=velocity/60;p.carter.position.y=height;
 practical.update(1/60,context,p);physical.push(...practical.drainEvents());
}
assert(physical.some(e=>e.type==='miss'&&e.reason==='evaded'),'real current jump impulses and timing clear projectile');
assert.equal(practical.snapshot().actors.carter.health,100);
console.log('Grounded hit, low hop hit, timed double-jump evade, early jump tracked pre-release, circle block, HA-DI existing mark and stable duel phase pass.');
