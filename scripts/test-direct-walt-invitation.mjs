import assert from 'node:assert/strict';
import {createWaltEscort,canAcceptDirectWalt,WALT_DIRECT_INVITE_RADIUS} from '../src/walt-escort.mjs';
import {createFormalDuel} from '../src/formal-duel.mjs';
const escort=createWaltEscort(),home=escort.state().point;
const pos=d=>({...home,x:home.x+d});
assert.equal(WALT_DIRECT_INVITE_RADIUS,4.8);
assert.equal(escort.request('hall',pos(3.4)),false);
assert.equal(canAcceptDirectWalt('hall',pos(3.4),escort.state()),true);
assert.equal(canAcceptDirectWalt('hall',pos(4.79),escort.state()),true);
assert.equal(canAcceptDirectWalt('hall',pos(4.81),escort.state()),false);
assert.equal(canAcceptDirectWalt('training',pos(1),escort.state()),false);
assert.equal(escort.state().phase,'crafting'); // no legacy walk reserved
let actor=pos(3.4),launches=0,locked=false;
const duel=createFormalDuel({eligible:()=>true,launch:()=>{launches++;return canAcceptDirectWalt('hall',actor,escort.state())},onReserve:on=>locked=on});
assert(duel.offer('Walt'));assert(duel.accept());assert(locked&&duel.snapshot().phase==='travel');
assert(duel.arrive());for(let i=0;i<30;i++)duel.tick(.1);assert.equal(duel.snapshot().phase,'active');
assert(duel.cancel());assert.equal(locked,false);assert.equal(launches,1);
assert(escort.request('hall',pos(2.0)));assert.equal(canAcceptDirectWalt('hall',pos(2.0),escort.state()),false);
console.log('Direct accept at incoming offer radius, legacy escort close range, room/phase guard, cancel/unlock PASS');
