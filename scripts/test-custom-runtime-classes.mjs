import assert from 'node:assert/strict';
import {createPlayerSave,storeCustomPlayer,readCustomPlayer,listCustomPlayers,profileFromCustomSave,classAllowsSpell,classAllowsEquipment} from '../src/custom-player-save.mjs';
import {profileCanCast,isPlayableProfile,PLAYER_PROFILES} from '../src/player-profiles.mjs';
import {duelSpellCatalog,validDuelLoadout} from '../src/duel-hud.mjs';
import {createCircleDuel,DUEL_SPELLS} from '../src/walt-circle-duel.mjs';
const raw=new Map([['brooklyn.duel.loadout.v2','["a-max","ha-di","ndah","l-mun"]'],['brooklyn.duel.loadout.v2.sadie','legacy']]);
const storage={getItem:k=>raw.get(k)??null,setItem:(k,v)=>raw.set(k,v)};
const profiles={};
for(const [classId,elementId] of [['combat',null],['divine-words',null],['elemental','fire'],['elemental','earth'],['elemental','water'],['elemental','air'],['necromancy',null]]){
 const id='mage-'+classId+'-'+(elementId??'default');
 const p=createPlayerSave({classId,elementId,name:classId,appearance:{bodyType:'female',heightId:'tall'}},{id});
 assert(p);assert(storeCustomPlayer(p,storage));assert.deepEqual(readCustomPlayer(id,storage),p);
 const profile=profileFromCustomSave(p);profiles[elementId??classId]=profile;assert(isPlayableProfile(profile));
 assert.equal(profile.maxJumps,classId==='combat'?2:1);assert.equal(profile.waxGuardian,true);assert(profileCanCast(profile,'wax-guardian'));if(elementId==='air')assert.deepEqual(profile.specialtySpells,['amos-lightning','amos-storm']);
 assert.equal(classAllowsEquipment(profile,'khopesh'),classId==='combat');assert(classAllowsEquipment(profile,'staff'));
 for(const id of ['ha-wi','ndah','protection','l-mun','basic-heal','ha-di'])assert(profileCanCast(profile,id),classId+': '+id);
 assert.equal(profileCanCast(profile,'horus-avatar'),classId==='combat');assert.equal(profileCanCast(profile,'khefa'),classId==='combat');
 for(const id of ['hi-nehm','hah-ri','ha-tep','tas','tyet','shabti'])assert.equal(profileCanCast(profile,id),classId==='divine-words',id);
 assert.equal(profileCanCast(profile,'a-max'),elementId==='fire');assert.equal(profileCanCast(profile,'fire-prison'),elementId==='fire');assert.equal(profileCanCast(profile,'elemental-water-wave'),elementId==='water');assert.equal(profileCanCast(profile,'elemental-ice-trail'),elementId==='water');assert.equal(profileCanCast(profile,'fire-comet'),false);
 assert.equal(profileCanCast(profile,'alyssa-earth'),elementId==='earth');assert.equal(profileCanCast(profile,'alyssa-quake'),elementId==='earth');
 assert.equal(profileCanCast(profile,'amos-lightning'),elementId==='air');assert.equal(profileCanCast(profile,'amos-storm'),elementId==='air');
 assert.equal(profileCanCast(profile,'necromancy-skeletons'),classId==='necromancy');
 const c=duelSpellCatalog(profile,[{id:'basic-heal',name:'Cura',short:'Curar'},{id:'necromancy-skeletons',name:'Necro',short:'Invocar'}]);
 const slots=validDuelLoadout(['a-max','hi-nehm','ndah','necromancy-skeletons'],c);assert.equal(slots.length,4);assert.equal(slots.filter(Boolean).length,new Set(slots.filter(Boolean)).size);for(const id of slots.filter(Boolean))assert(profileCanCast(profile,id));
}
assert.equal(listCustomPlayers(storage).length,7);
assert.equal(raw.get('brooklyn.duel.loadout.v2.sadie'),'legacy');assert.equal(raw.get('brooklyn.duel.loadout.v2'),'["a-max","ha-di","ndah","l-mun"]');
assert(PLAYER_PROFILES.carter.ready&&PLAYER_PROFILES.sadie.ready);assert.equal(createPlayerSave({classId:'elemental',elementId:'invalid',name:'Test'},{id:'mage-invalid-val'}),null);
const P=(x,z)=>({x,y:0,z});const ctx={zone:'training',alive:true};const rings={carter:{center:P(0,2),radius:1.4},npc:{center:P(0,-2),radius:1.4}};const poses={carter:{position:P(0,2),forward:P(0,-1)},npc:{position:P(0,-2),forward:P(0,1)}};
const necro={id:'necromancy-skeletons',kind:'summon',cost:32,recover:2.55,minRange:0,maxRange:12,minFacing:-1};
const ordinary={id:'walt-skeletons',kind:'summon',cost:32,recover:2.55,minRange:2.8,maxRange:12,minFacing:.28};
function match(profile,ready=true){
 const d=createCircleDuel({spells:{...DUEL_SPELLS,necro,ordinary},playerSkeletonReady:()=>ready,npcSkeletonReady:()=>true,uniqueWalt:()=>false,actorCanCast:(side,id)=>side!=='carter'||profileCanCast(profile,id),npcAI:false,formalHealth:()=>true,sharedMage:true,circleShields:true,arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,lineOfSight:()=>true});
 assert(d.invite('Zia',rings,ctx));assert(d.reply('Zia',true,ctx));assert(d.ready(ctx,poses));return d;
}
assert(!match(profiles.combat).cast('carter','necromancy-skeletons'));
assert(!match(profiles.necromancy,false).cast('carter','necromancy-skeletons'));
let d=match(profiles.necromancy);assert(d.cast('carter','necromancy-skeletons'));assert.equal(d.snapshot().actors.carter.energy,68);assert(!d.cast('carter','necromancy-skeletons'));assert(!d.cast('npc','necromancy-skeletons'));assert(d.drainEvents().some(e=>e.type==='cast'&&e.actor==='carter'&&e.spell==='necromancy-skeletons'));d.cancel();assert(!d.cast('carter','necromancy-skeletons'));
console.log('7 custom class/affinity profiles and saved legacy isolation PASS; class loadouts and Necromancy only + arena mana/ready/once guard PASS.');
