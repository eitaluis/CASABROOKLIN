import assert from 'node:assert/strict';
import {PLAYER_PROFILES,isPlayableProfile,profileCanCast,profileItemAction} from '../src/player-profiles.mjs';
import {playableResidents,playableResidentImportSpec,PLAYABLE_RESIDENT_DUTIES} from '../src/playable-roster.mjs';
import {grimoireEntries} from '../src/grimoire-layout.mjs';
import {duelSpellCatalog,validDuelLoadout,assignDuelSlot} from '../src/duel-hud.mjs';
const {carter,sadie,alyssa,amos}=PLAYER_PROFILES;
assert.deepEqual(Object.keys(PLAYABLE_RESIDENT_DUTIES),['carter','sadie','alyssa','amos']);
assert.deepEqual(playableResidents('carter').map(n=>n.id),['sadie','alyssa','amos']);
assert.deepEqual(playableResidents('sadie').map(n=>n.id),['carter','alyssa','amos']);
assert(!isPlayableProfile(alyssa)&&!isPlayableProfile(amos));
assert(playableResidents('carter',PLAYER_PROFILES,{includePending:true}).find(n=>n.id==='alyssa').ready);assert(playableResidents('carter',PLAYER_PROFILES,{includePending:true}).find(n=>n.id==='amos').ready);
assert.equal(playableResidentImportSpec(playableResidents('sadie')[0]).createSource,true);
assert.equal(playableResidentImportSpec(playableResidents('carter')[0]).absoluteSource,sadie.source);
assert(!profileItemAction(alyssa,'staff')&&!profileItemAction(amos,'staff'));
for(const p of [alyssa,amos]){
 assert(!p.horusAvatar&&!p.horusFists&&!p.birdReady&&!p.staffSummonReady&&!p.staffEquipmentReady);
 assert(!profileCanCast(p,'horus-avatar')&&!profileCanCast(p,'khefa'));
}
const allReady=Object.fromEntries(Object.entries(PLAYER_PROFILES).map(([id,p])=>[id,{...p,appearanceReady:true,ready:true,source:p.source??'validated.glb',motionBank:p.motionBank??'validated.bin'}]));
for(const id of Object.keys(allReady)){
 const roster=playableResidents(id,allReady);
 assert.equal(roster.length,3);assert(!roster.some(n=>n.id===id));assert.equal(new Set(roster.map(n=>n.id)).size,3);
}
const words=['a-max','ha-di','hi-nehm','l-mun','hah-ri','ha-tep','ndah'].map(id=>({id,name:id,short:id}));
const special=['alyssa-earth','amos-lightning','amos-storm'].map(id=>({id,name:id,short:id}));
for(const p of [carter,sadie,alyssa,amos]){
 assert.deepEqual(special.filter(w=>profileCanCast(p,w.id)).map(w=>w.id),p.specialtySpells);
 const entries=grimoireEntries(words,p,special);
 assert(entries.filter(w=>special.some(s=>s.id===w.id)).every(w=>p.specialtySpells.includes(w.id)));
 const catalog=duelSpellCatalog(p,special);
 assert.deepEqual(catalog.filter(w=>special.some(s=>s.id===w.id)).map(w=>w.id),p.specialtySpells);
 assert(!validDuelLoadout(special.map(w=>w.id),catalog).some(id=>special.some(w=>w.id===id)&&!p.specialtySpells.includes(id)));
 if(p.specialtySpells.length)assert.equal(assignDuelSlot(validDuelLoadout([],catalog),0,p.specialtySpells[0],catalog)[0],p.specialtySpells[0]);
}
console.log('Roster: unique approved residents, active identity excluded for all four; named private appearances resident-only, legacy playable gates retained; own spell registry, no cross-character summon or Horus leakage.');
