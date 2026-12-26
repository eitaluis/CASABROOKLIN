import assert from 'node:assert/strict';
import { createResidentExhibition } from '../src/resident-exhibition.mjs';
import { createResidentCourtRoute } from '../src/resident-court-route.mjs';
import { createDuelRecovery } from '../src/duel-recovery.mjs';
import { INFIRMARY_RECOVERY as ward } from '../src/physical-house-additions.mjs';

const n=(name,x,z)=>({name,age:'adult',x,y:16.875,z,yaw:0,zone:'training'});
const actors=[n('Farid',-23.6,6.1),n('Zara',-25,-7.8)];
const player=n('Carter',-18.25,11.8);
const phases=[],loserZones=[],winnerZones=[],released=[];
let result;
const recovery=createDuelRecovery({
 prepareWard:()=>ward,
 putInBed:(c,w)=>c.loser.adapter.bed(w),
 rise:(c,w)=>c.loser.adapter.rise(w),
 tryReturn:(c,w,dt)=>c.loser.adapter.walk(w,dt),
 onRelease:(c,reason)=>{released.push(reason);c.loser.adapter.release(reason);},
 onPhase:s=>phases.push(s.phase)
});
const {plan}=createResidentCourtRoute();
const system=createResidentExhibition({staffReady:()=>true,plan,list:()=>actors,formalRounds:true,secondsBeforeInvite:1000,
 onDefeat:r=>{result=r;return recovery.request(r);}});
assert(system.start(player,actors.map(a=>a.name)));
for(let i=0;i<6000;i++){
 system.update(.05,{player,ready:true});
 recovery.update(.05);
 if(result){
   const a=system.occupants.get(result.loser.name),b=system.occupants.get(result.winner.name);
   if(a)loserZones.push(a.zone);
   if(b)winnerZones.push(b.zone);
   if(system.state().phase==='idle'&&recovery.snapshot().phase==='idle')break;
 }
}
assert(result?.reason==='ko');
assert.notEqual(result.winner.name,result.loser.name);
assert.deepEqual(phases,['waiting','waking','rising','returning','idle']);
assert(loserZones.includes('infirmary')&&loserZones.at(-1)==='training');
assert(winnerZones.length>0&&winnerZones.every(zone=>zone==='training'));
assert.deepEqual(released,['complete']);
assert.equal(system.occupants.size,0);
console.log('Genuine NPC duel decays to KO: loser wakes and walks out; winner never leaves court during recovery; both reservations release.');
