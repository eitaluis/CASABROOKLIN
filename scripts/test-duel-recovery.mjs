import assert from 'node:assert/strict';
import {createDuelRecovery} from '../src/duel-recovery.mjs';
const log=[];let ready=false;
const ward={zone:'infirmary',bed:[-21.3,16.875,-22.5],stand:[-20.05,16.875,-22.5]};
const coordinator=createDuelRecovery({
 prepareWard:()=>ready?ward:null,
 putInBed(c,w){assert.equal(w.zone,'infirmary');log.push(['bed',c.loser.id]);return true;},
 rise(c,w){assert.equal(w.stand[0],-20.05);log.push(['rise',c.loser.id]);},
 tryReturn(c,w){log.push(['return',c.loser.id]);return true;},
 onRelease(c,reason){log.push([reason,c.loser.id]);}
});
let round={round:'player-1',loser:{id:'carter'},winner:{id:'walt'},mode:'player'};
for(const reason of ['time','ring-out','draw','double-ko','withdrawn'])assert(!coordinator.request({...round,reason}));
assert(coordinator.request({...round,reason:'ko'}));assert(!coordinator.request({...round,reason:'ko'}));
assert(coordinator.request({round:'residents-1',loser:{id:'zara'},winner:{id:'farid'},mode:'exhibition',reason:'ko'}));
const tick=n=>{for(let i=0;i<n;i++)coordinator.update(.05);};
tick(10);assert.equal(coordinator.snapshot().phase,'waiting');assert(!log.length);
ready=true;tick(12);assert.equal(coordinator.snapshot().phase,'waking');
tick(200);
assert.equal(coordinator.snapshot().phase,'idle');
assert.deepEqual(log,[['bed','carter'],['rise','carter'],['return','carter'],['complete','carter'],
 ['bed','zara'],['rise','zara'],['return','zara'],['complete','zara']]);
const noWard=[];const blocked=createDuelRecovery({onRelease:(_,status)=>noWard.push(status)});
assert(blocked.request({...round,reason:'ko'}));
for(let i=0;i<510;i++)blocked.update(.05);
assert.deepEqual(noWard,['ward-unavailable']);
console.log('KO-only recovery; one request per round; player and NPC wake/rise/return; fallback cleans up missing ward.');
