import {createPracticeMage} from '../src/practice-mage.mjs';
import assert from 'node:assert/strict';
const pair={student:{name:'Tariq',x:-30.1,y:16.875,z:-6.7},target:{name:'Terracotta',x:-30.1,y:16.875,z:-5.1}};
const rehearsal=createPracticeMage(pair);
const events=new Map();let hidden=false;
for(let i=0;i<60*45;i++){
 const a=rehearsal.update(1/60,true,{x:-26,y:16.875,z:-8});
 if(a){for(const e of a.events)events.set(e.serial,e);hidden||=a.mage.hidden;}
}
const show=[...events.values()].map(e=>[e.type,e.spell]);
console.log(show,hidden);
for(const spell of ['a-max','ha-di','l-mun','protection'])assert(show.some(([t,s])=>t==='cast'&&s===spell),spell);
assert(show.some(([t,s])=>t==='push'&&s==='a-max'));
assert(show.some(([t,s])=>t==='push'&&s==='ha-di'));
assert(show.some(([t,s])=>t==='melee-block'));
assert(hidden);
assert.equal(rehearsal.update(1/60,false,{x:-26,y:16.875,z:-8}),null);
assert.equal(createPracticeMage(pair,()=>false).update(1/60,true,{x:-26,y:16.875,z:-8}),null);
