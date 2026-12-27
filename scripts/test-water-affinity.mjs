import assert from 'node:assert/strict';
import * as T from 'three';
import {createElementalSpecials,ELEMENTAL_SPELLS} from '../src/elemental-specials.mjs';
import {createWaterSpecialVfx,WATER_SPELL_IDS} from '../src/water-special-vfx.mjs';
import {createCircleDuel,DUEL_SPELLS} from '../src/walt-circle-duel.mjs';
import {profileCanCast} from '../src/player-profiles.mjs';
import {profileFromCustomSave} from '../src/custom-player-save.mjs';
const v=(x,y,z)=>new T.Vector3(x,y,z);
const [wave,ice]=WATER_SPELL_IDS;
const profile=(elementId,classId='elemental')=>profileFromCustomSave({id:'mage-test-'+classId+'-'+(elementId??'none'),classId,elementId,name:'QA',appearance:{}});
const water=profile('water');
assert.deepEqual(water.specialtySpells,[wave,ice]);for(const id of [wave,ice]){
 assert(profileCanCast(water,id));for(const e of ['fire','earth','air'])assert(!profileCanCast(profile(e),id));assert(!profileCanCast(profile(null,'combat'),id));
}
assert(!profileCanCast(water,'elemental-water-prison'));assert(!profileCanCast(water,'elemental-water-whip'));
const ctx={zone:'training',alive:true},rings={carter:{center:v(0,0,0),radius:1},npc:{center:v(4,0,0),radius:1}};
const poses={carter:{position:v(0,0,0),forward:v(1,0,0)},npc:{position:v(4,0,0),forward:v(-1,0,0)}};
const setup=shield=>{const d=createCircleDuel({arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,lineOfSight:()=>true,sweepPush:(_id,_p,end)=>end,npcAI:false,formalHealth:()=>true,circleShields:shield,sharedMage:true,insideArena:()=>true,elementalActorAllowed:(id,actor)=>id==='carter'&&actor==='water',spells:DUEL_SPELLS});assert(d.invite('Walt',rings,ctx));assert(d.reply('Walt',true,ctx));assert(d.ready(ctx,poses));return d;};
const step=(d,seconds,frame=poses)=>{for(let t=0;t<seconds-.001;t+=.02)d.update(.02,ctx,frame);};
let d=setup(true),ticket=d.beginElemental('carter',ice),req={ticket,actor:'carter',spell:ice,target:'npc',origin:v(.25,0,0),point:v(4,.88,0)};
assert(ticket);assert.equal(d.snapshot().actors.carter.energy,65);assert.equal(d.elementalContact(req).kind,'blocked');assert.equal(d.snapshot().actors.npc.circle.hits,3);assert.equal(d.snapshot().actors.npc.health,100);assert(!d.snapshot().actors.npc.frozen);assert.equal(d.elementalContact(req).kind,'miss');
d=setup(false);ticket=d.beginElemental('carter',ice);assert(ticket);const hit=d.elementalContact({...req,ticket});assert.equal(hit.kind,'impact');assert.equal(hit.freezeDuration,1.75);assert.equal(d.snapshot().actors.npc.health,88);assert(d.snapshot().actors.npc.frozen);assert.equal(d.snapshot().actors.npc.position.x,4);assert(!d.canUtility('npc',1));assert(!d.canCast('npc','ha-di'));assert.equal(d.elementalContact({...req,ticket}).kind,'miss');step(d,1.65);assert(d.snapshot().actors.npc.frozen);step(d,.19);assert(!d.snapshot().actors.npc.frozen);assert(d.canUtility('npc',1));assert(!d.canElemental('carter',ice));step(d,5.3);assert(d.canElemental('carter',ice));
d=setup(false);assert(d.cast('npc','protection'));ticket=d.beginElemental('carter',ice);assert.equal(d.elementalContact({...req,ticket}).kind,'blocked');assert(!d.snapshot().actors.npc.frozen);
d=setup(false);ticket=d.beginElemental('carter',ice);let airborne={...poses,npc:{...poses.npc,position:v(4,1,0)}};step(d,.10,airborne);assert.equal(d.elementalContact({...req,ticket,point:v(4,1.88,0)}).kind,'miss');assert(!d.snapshot().actors.npc.frozen);
d=setup(false);ticket=d.beginElemental('carter',wave);assert.equal(d.elementalContact({...req,ticket,spell:wave}).kind,'impact');assert.equal(d.snapshot().actors.npc.health,83);assert.equal(d.snapshot().actors.npc.position.x,4.76);
let enemy={id:'npc',zone:'training',position:v(4,0,0),chest:v(4,.88,0),alive:true},hits=[],events=[],releaser,energy=100,zone='training',wall=false;
for(const mobile of [false,true]){
 const scene=new T.Scene(),vis=createWaterSpecialVfx({T,scene,mobile});const c=createElementalSpecials({T,readCaster:()=>({profile:water,id:'carter',zone,position:v(0,0,0),forward:v(1,0,0)}),readTargets:()=>[enemy],readFloor:()=>0,lineClear:(_a,b)=>!wall||b.x<1.6,canSpend:n=>energy>=n,spend:n=>{energy-=n;return true;},beginMotion:(_s,cb)=>{releaser=cb;return true;},resolveContact:e=>{hits.push(e);return {kind:'impact',point:e.point,targetPoint:enemy.position,freezeDuration:e.spell===ice?1.75:0};},onEffect:(phase,e)=>{events.push({phase,...e});vis.event(phase,e);}});
 const advance=seconds=>{for(let t=0;t<seconds-.001;t+=.02){c.update(.02);vis.update(.02,zone);}};
 energy=100;hits=[];events=[];assert(c.cast(wave).ok);assert(releaser({position:v(.4,1.2,0)}));advance(.30);assert(vis.status()[0].waveVisible);assert.equal(hits.length,0);advance(.6);assert.equal(hits.length,1);advance(1.5);assert.equal(hits.length,1);assert.equal(vis.status().length,0);
 energy=100;hits=[];assert(c.cast(ice).ok);assert(!releaser({position:v(.4,.4,0)}));assert.equal(energy,100);assert(c.cast(ice).ok);assert(releaser({position:v(.4,.04,0)}));advance(.24);assert(vis.status()[0].crystals>0);assert.equal(hits.length,0);advance(.5);assert.equal(hits.length,1);assert.equal(vis.status()[0].freezeSeconds,1.75);assert(vis.status()[0].crystals>0);advance(2.2);assert.equal(hits.length,1);assert.equal(vis.status().length,0);
 energy=100;hits=[];wall=true;assert(c.cast(ice).ok);assert(releaser({position:v(.4,.03,0)}));advance(2.5);assert.equal(hits.length,0);wall=false;
 energy=100;assert(c.cast(wave).ok);assert(releaser({position:v(.4,1.2,0)}));zone='hall';advance(.2);assert.equal(c.status().live.length,0);assert.equal(vis.status().length,0);zone='training';vis.dispose();assert.equal(scene.children.length,0);
 console.log('PASS water 3D',mobile?'mobile':'desktop','cast contact, progress, freeze, no repeat, wall and zone cleanup');
}
console.log('PASS water affinity only, wave swept .76m push and HP 83, ice HP 88 and frozen 1.75s, no guard/circle/airborne hits, energy/cooldown and one ticket.');
