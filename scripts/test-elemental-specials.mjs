import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {ELEMENTAL_SPELLS,elementalSpellsFor,createElementalSpecials} from '../src/elemental-specials.mjs';
import {createCircleDuel,DUEL_SPELLS} from '../src/walt-circle-duel.mjs';
const T=await import(pathToFileURL(process.argv[2]).href);const v=(x,y,z)=>new T.Vector3(x,y,z);
let actor='alyssa',pos=v(0,0,0),zone='training',enemy={id:'npc',zone,position:v(3,0,0),chest:v(3,.88,0),alive:true},energy=100;
let balance=[];let events=[],hits=[],groundHits=[],occupiedGround=null,release,wall=false;
const fx=createElementalSpecials({T,readCaster:()=>({profile:actor,id:'carter',position:pos,forward:v(1,0,0),zone,grounded:true,targetId:'npc'}),
 readTargets:()=>[enemy],readFloor:()=>0,isGroundOccupied:p=>occupiedGround&&p.distanceTo(occupiedGround)<.70,lineClear:(a,b)=>!wall||b.x<2,
 canSpend:n=>energy>=n,spend:n=>{energy-=n;return true;},beginMotion:(_s,cb)=>{release=cb;return true;},
 resolveContact:e=>{hits.push(e);return {kind:'impact',point:e.point};},onBalance:e=>balance.push(e),onGroundStrike:e=>groundHits.push(e),onEffect:(phase,e)=>{events.push({phase,...e});if(phase==='warning'&&e.strike==='env-0')occupiedGround=e.point.clone();}});
const step=(seconds)=>{for(let t=0;t<seconds-.00001;t+=.02)fx.update(.02);};
assert.deepEqual(elementalSpellsFor('amos').map(s=>s.id),['amos-lightning','amos-storm']);
assert.equal(fx.cast('amos-lightning').ok,false);
assert(fx.cast('alyssa-earth').ok);assert.equal(energy,100);assert.equal(release({position:v(.3,.34,0)}),false);assert.equal(energy,100);
assert(fx.cast('alyssa-earth').ok);assert(release({position:v(.35,.045,0)}));assert.equal(energy,76);assert.equal(hits.length,0);
step(.12);assert.equal(hits.length,0);step(.35);assert.equal(hits.length,1);step(2.0);assert.equal(hits.length,1);assert.equal(fx.status().live.length,0);
energy=100;hits=[];events=[];enemy.position=v(2.5,0,0);enemy.chest=v(2.5,.88,0);
assert(fx.cast('alyssa-quake').ok);assert(release({position:v(.25,.045,0)}));step(.60);assert.equal(hits.length,0);assert(balance.some(e=>e.active));assert(!events.some(e=>e.phase==='impact'&&e.knockdown));step(4.0);assert.equal(hits.length,0);step(.4);assert.equal(hits.length,0);step(.3);assert.equal(hits.length,1);assert(events.some(e=>e.phase==='quake-travel'));assert(events.some(e=>e.phase==='quake-arrive'&&Math.abs(e.point.x-2.5)<.01));assert(events.some(e=>e.phase==='impact'&&e.knockdown));assert(balance.some(e=>!e.active));assert.equal(fx.status().live.length,0);
hits=[];events=[];enemy.position.y=.55;enemy.chest.y=1.43;
assert(fx.cast('alyssa-quake').ok);assert(release({position:v(.25,.045,0)}));step(5.9);assert.equal(hits.length,0);assert(events.some(e=>e.phase==='miss'&&!e.knockdown));
enemy.position=v(3,0,0);enemy.chest=v(3,.88,0);
energy=100;hits=[];balance=[];enemy.classId='elemental';enemy.elementId='earth';
assert(fx.cast('alyssa-quake').ok);assert(release({position:v(.25,.045,0)}));step(5.9);assert.equal(hits.length,0);assert.equal(balance.length,0);
enemy.classId='elemental';enemy.elementId='air';energy=100;hits=[];balance=[];
assert(fx.cast('alyssa-quake').ok);assert(release({position:v(.25,.045,0)}));step(.65);assert(balance.some(e=>e.active));enemy.position.y=.6;enemy.chest.y=1.48;step(.3);assert(balance.some(e=>!e.active&&e.reason==='escape'));step(5.1);assert.equal(hits.length,0);
delete enemy.classId;delete enemy.elementId;enemy.position=v(3,0,0);enemy.chest=v(3,.88,0);
console.log('PASS quake: single grounded contact and knockdown flag; jumping target escapes.');
actor='amos';energy=100;hits=[];events=[];assert(fx.cast('amos-lightning').ok);assert(release({position:v(.25,1.2,0)}));enemy.position=v(3,0,2);enemy.chest=v(3,.88,2);step(.5);assert.equal(hits.length,0);
enemy.position=v(3,0,0);enemy.chest=v(3,.88,0);assert(fx.cast('amos-storm').ok);assert(release({position:v(.25,1.2,0)}));assert.equal(energy,29);step(.20);assert(events.some(e=>e.phase==='warning'));enemy.position=v(8,0,2);enemy.chest=v(8,.88,2);step(.5);assert.equal(hits.length,0);enemy.position=v(3,0,0);enemy.chest=v(3,.88,0);step(8.7);assert.equal(hits.length,2);assert.deepEqual(hits.map(h=>h.strike),[1,2]);assert.equal(fx.status().live.length,0);assert(groundHits.length>=5&&groundHits.length<=6);assert(!groundHits.some(g=>g.strike==='env-0'));assert(events.some(e=>e.phase==='ground-skip'&&e.strike==='env-0'));assert(groundHits.every(g=>g.kind==='ground'&&g.groundContact&&g.point.y===0));assert(groundHits.some(g=>g.strike==='miss-0'));assert(groundHits.filter(g=>String(g.strike).startsWith('env-')).every(g=>g.point.distanceTo(enemy.position)>1.05));
assert(fx.cast('amos-lightning').ok);zone='hall';step(.1);assert.equal(release({position:v(.4,1.5,0)}),false);
console.log('PASS extended storm: 9.2s, no extra damage, dispersed missed-ground/ambient fractures.');
console.log('PASS elemental controller: per-character permissions, real palm contact, release cost, wave progression, sidestep, 3 telegraphed strikes, zone cancellation.');
// Actual circle-duel authority, both actor slots and exclusive summoned targets.
const q=(x,y,z)=>({x,y,z});let alt={id:'bone-0',position:q(1.7,0,0),chest:q(1.7,.88,0)},altHits=0;
const duel=createCircleDuel({arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,lineOfSight:()=>true,sweepPush:(_id,_p,end)=>end,npcAI:false,formalHealth:()=>true,circleShields:true,sharedMage:true,insideArena:()=>true,elementalActorAllowed:(id,profile)=>id==='carter'?profile==='alyssa':profile==='amos',elementalAlternate:(_id,target)=>target===alt?.id?alt:null,elementalAlternateHit:(_id,live)=>{assert.equal(live.id,'bone-0');altHits++;return true;}});
const context={zone:'training',alive:true},rings={carter:{center:q(0,0,0),radius:1},npc:{center:q(4,0,0),radius:1}},poses={carter:{position:q(0,0,0),forward:q(1,0,0)},npc:{position:q(4,0,0),forward:q(-1,0,0)}};
assert(duel.invite('Amos',rings,context));assert(duel.reply('Amos',true,context));assert(duel.ready(context,poses));
assert.equal(duel.beginElemental('carter','amos-lightning'),null);
let ticket=duel.beginElemental('carter','alyssa-earth');assert(ticket);assert.equal(duel.snapshot().actors.carter.energy,76);
let req={ticket,actor:'carter',spell:'alyssa-earth',origin:q(.35,.03,0),point:q(4,.88,0),target:'npc'};
let hit=duel.elementalContact(req);assert.equal(hit.kind,'blocked');assert.equal(duel.snapshot().actors.npc.circle.hits,3);assert.equal(duel.snapshot().actors.npc.health,100);assert.equal(duel.elementalContact(req).kind,'miss');
const storm=duel.beginElemental('npc','amos-storm');assert(storm);
assert.equal(duel.snapshot().actors.npc.energy,48);
assert.equal(duel.canUtility('npc',1),false);
for(let i=0;i<66;i++)duel.update(.02,context,poses);
assert(duel.canUtility('npc',1));assert.equal(duel.canElemental('npc','amos-storm'),false);
assert(duel.canElemental('npc','amos-lightning'));
for(let i=0;i<3;i++){if(i>0)for(let j=0;j<159;j++)duel.update(.02,context,poses);assert.equal(duel.elementalContact({ticket:storm,actor:'npc',spell:'amos-storm',origin:q(0,3,0),point:q(0,.88,0),target:'carter',strike:i}).kind,'blocked');}
assert.equal(duel.snapshot().actors.carter.circle.hits,1);assert.equal(duel.snapshot().actors.carter.health,100);
for(let i=0;i<140;i++)duel.update(.02,context,poses);
ticket=duel.beginElemental('carter','alyssa-earth');assert(ticket);assert.equal(duel.elementalContact({...req,ticket,target:'bone-0',point:q(1.7,.88,0)}).kind,'impact');assert.equal(altHits,1);assert.equal(duel.snapshot().actors.npc.health,100);
console.log('PASS circle authority: actor profile, single/three unique strikes, real 4-hit wards, alternate exclusive, exact arena energy.');
// Actual humanoid hit/recovery. No protective circle is active in this case.
const quakeDuel=createCircleDuel({arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,lineOfSight:()=>true,sweepPush:(_id,_p,end)=>end,npcAI:false,formalHealth:()=>true,circleShields:false,sharedMage:true,insideArena:()=>true,elementalActorAllowed:(id,profile)=>id==='carter'?profile==='alyssa':profile==='amos'});
const wideRings={carter:{center:q(0,0,0),radius:1},npc:{center:q(4.6,0,0),radius:1}},widePoses={carter:{position:q(0,0,0),forward:q(1,0,0)},npc:{position:q(4.6,0,0),forward:q(-1,0,0)}};
assert(quakeDuel.invite('Amos',wideRings,context));assert(quakeDuel.reply('Amos',true,context));assert(quakeDuel.ready(context,widePoses));
const quakeTicket=quakeDuel.beginElemental('carter','alyssa-quake');assert(quakeTicket);assert.equal(quakeDuel.snapshot().actors.carter.energy,56);
assert(quakeDuel.canUtility('npc',1));for(let i=0;i<270;i++)quakeDuel.update(.02,context,widePoses);const quakeHit=quakeDuel.elementalContact({ticket:quakeTicket,actor:'carter',spell:'alyssa-quake',target:'npc',origin:q(.25,.02,0),fieldCenter:q(4.6,0,0),point:q(4.6,.88,0)});
assert.equal(quakeHit.kind,'impact');assert.equal(quakeDuel.snapshot().actors.npc.health,94);
assert(quakeDuel.drainEvents().some(e=>e.type==='push'&&e.knockdown&&e.target==='npc'));
assert.equal(quakeDuel.canUtility('npc',1),false);
for(let i=0;i<125;i++)quakeDuel.update(.02,context,widePoses);
assert.equal(quakeDuel.canUtility('npc',1),false);
for(let i=0;i<20;i++)quakeDuel.update(.02,context,widePoses);
assert(quakeDuel.canUtility('npc',1));assert(quakeDuel.canUtility('carter',1));assert(quakeDuel.canElemental('carter','alyssa-quake'));for(let i=0;i<180;i++)quakeDuel.update(.02,context,widePoses);assert(quakeDuel.canUtility('carter',1));assert(quakeDuel.canElemental('carter','alyssa-quake'));
console.log('PASS real arena quake: 4.6m caster-centered hit, HP 100→94, knockdown, no utility attack until recovery.');

// A customized player is classified by actual class/element affinity, not its display name.
let customProfile={id:'custom-123',classId:'elemental',elementId:'earth'},customReleased,customEnergy=100,customGrounded=true;
const custom=createElementalSpecials({T,readCaster:()=>({id:'carter',profile:customProfile,zone:'training',position:v(0,0,0),forward:v(1,0,0),grounded:customGrounded}),readTargets:()=>[],
 canUseSpell:(c,s)=>c.profile.classId==='elemental'&&((c.profile.elementId==='earth'&&s.id.startsWith('alyssa-'))||(c.profile.elementId==='air'&&s.id.startsWith('amos-'))),
 readFloor:()=>0,lineClear:()=>true,canSpend:n=>customEnergy>=n,spend:n=>{customEnergy-=n;return true;},beginMotion:(_s,cb)=>{customReleased=cb;return true;}});
assert.equal(custom.cast('amos-storm').ok,false);
assert(custom.cast('alyssa-quake').ok);assert(customReleased({position:v(.3,.045,0)}));assert.equal(customEnergy,56);
customGrounded=false;custom.update(.12);assert.equal(custom.status().live[0].spell,'alyssa-quake'); // field stays after movement/jump
customProfile={...customProfile,elementId:'air'};custom.update(.12);assert.equal(custom.status().live.length,0);
console.log('PASS custom affinity object gate, persistent field after caster leaves grounded pose, cancellation only when affinity changes.');

// Distant construct and an actual wall: ground trace ignores only the target collider.
{
 const collider={id:'shabti'},wall={id:'wall'},target={id:'training-shabti-0',zone:'training',position:v(10,0,0),chest:v(10,.8,0),alive:true,obstacle:collider};let wallOn=false,release,hit=0,dist=0;
 const mock=createElementalSpecials({T,readCaster:()=>({id:'carter',profile:'alyssa',zone:'training',position:v(0,0,0),forward:v(1,0,0),grounded:true}),readTargets:()=>[target],readFloor:()=>0,canSpend:()=>true,spend:()=>true,beginMotion:(_,cb)=>(release=cb,true),lineClear:(a,b,zone,t)=>!(wallOn&&b.x>=4)&&(!(b.x>=9.6)||t?.obstacle===collider||t?.ignoreObstacles?.includes(collider)),resolveContact:req=>(hit++,{kind:'impact',point:req.point}),onEffect:(phase,d)=>{if(phase==='release')dist=d.length;}});
 assert(mock.cast('alyssa-earth').ok);release({position:v(0,0,0)});assert(Math.abs(dist-11.2)<.01);
 for(let i=0;i<180;i++)mock.update(.02);assert.equal(hit,1);
 wallOn=true;assert(mock.cast('alyssa-earth').ok);release({position:v(0,0,0)});assert(dist<4.1);for(let i=0;i<180;i++)mock.update(.02);assert.equal(hit,1);
 console.log('PASS extended earth real target collider and wall stop.');
}
