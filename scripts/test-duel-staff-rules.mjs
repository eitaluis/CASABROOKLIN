import assert from 'node:assert/strict';
import {requiresDuelStaff,duelStaffReady,duelStaffHint} from '../src/duel-staff-rules.mjs';
for(const id of ['a-max','ha-di']){
 assert(requiresDuelStaff(id));
 assert(!duelStaffReady(id,null));
 assert(!duelStaffReady(id,{equipped:'staff',usesStaffChannel:()=>false}));
 assert(duelStaffReady(id,{usesStaffChannel:m=>m===(id==='a-max'?'ember':'strike')}));
 assert.match(duelStaffHint(id),/cajado/);
}
for(const id of ['l-mun','protection','heqat','wax-guardian','hi-nehm','horus-avatar']){
 assert(!requiresDuelStaff(id));
 assert(duelStaffReady(id,null));
}
console.log('Projected duel spells require ready staff; ward, invisibility, summoning and ritual do not.');
