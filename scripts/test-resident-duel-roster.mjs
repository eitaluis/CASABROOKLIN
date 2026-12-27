import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PLAYER_PROFILES,hasResidentAppearance} from '../src/player-profiles.mjs';
const look=fs.readFileSync(new URL('../src/resident-duel-look.js',import.meta.url),'utf8');
const names=[...look.match(/RESIDENT_DUEL_NAMES=Object.freeze\(\[(.*?)\]\)/s)[1].matchAll(/'([^']+)'/g)].map(x=>x[1]);
const imported=fs.readFileSync(new URL('../src/imported-house-residents.js',import.meta.url),'utf8').split('const RIG =')[0];
assert.equal(new Set(names).size,24);assert(!names.includes('Walt Stone'));assert(!names.includes('Filipe'));
const named=['Carter Kane','Sadie Kane','Alyssa','Amos Kane'];for(const name of names.filter(n=>!named.includes(n)))assert(new RegExp('^  '+name+':\\{file:|^  '+name+':\\{room:','m').test(imported),name);
for(const name of ['Mina','Sami','Yasmin'])assert(names.includes(name));
for(const name of named){const p=Object.values(PLAYER_PROFILES).find(p=>p.name===name);assert(hasResidentAppearance(p),name);assert(names.includes(name));}
console.log('20 existing imported humans + 4 named resident-only identity slots + dedicated Walt; source identities verified, animals excluded.');
