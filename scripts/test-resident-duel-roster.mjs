import assert from 'node:assert/strict';
import fs from 'node:fs';
const look=fs.readFileSync(new URL('../src/resident-duel-look.js',import.meta.url),'utf8');
const names=[...look.match(/RESIDENT_DUEL_NAMES=Object.freeze\(\[(.*?)\]\)/s)[1].matchAll(/'([^']+)'/g)].map(x=>x[1]);
const imported=fs.readFileSync(new URL('../src/imported-house-residents.js',import.meta.url),'utf8').split('const RIG =')[0];
assert.equal(new Set(names).size,20);assert(!names.includes('Walt Stone'));assert(!names.includes('Filipe'));
for(const name of names)assert(new RegExp('^  '+name+':\\{file:|^  '+name+':\\{room:','m').test(imported),name);
for(const name of ['Mina','Sami','Yasmin'])assert(names.includes(name));
console.log('All 20 imported humans plus dedicated Walt; source assets match all candidates; animals excluded.');
