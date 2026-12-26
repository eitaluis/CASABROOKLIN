import assert from 'node:assert/strict';
import {showExplorationHud,vitalPercent,equippedPresentation,availableJumps} from '../src/exploration-hud.mjs';
const state={touch:true,ready:true,mode:'exploration',flight:false,cinematic:false,duel:false};
assert(showExplorationHud(state));
for(const change of [{touch:false},{ready:false},{mode:'duel'},{mode:'boarding'},{mode:'flight'},{flight:true},{cinematic:true},{duel:true}])
 assert.equal(showExplorationHud({...state,...change}),false,JSON.stringify(change));
assert.equal(vitalPercent(70,100),70);assert.equal(vitalPercent(175,150),100);assert.equal(vitalPercent(-3,100),0);
assert.equal(vitalPercent(undefined,100),null);assert.equal(vitalPercent(5,0),null);
assert.deepEqual(equippedPresentation('wax_lump'),{kind:'wax',label:'Cera equipada'});
assert.deepEqual(equippedPresentation('staff'),{kind:'staff',label:'Cajado equipado'});
assert.deepEqual(equippedPresentation('khopesh'),{kind:'khopesh',label:'Khopesh equipada'});
assert.equal(equippedPresentation('papyrus'),null);assert.equal(equippedPresentation(null),null);
assert.equal(availableJumps({remaining:2}),2);assert.equal(availableJumps({remaining:1}),1);
assert.equal(availableJumps({remaining:0}),0);assert.equal(availableJumps({remaining:7}),2);assert.equal(availableJumps(null),null);
console.log('PASS exploration-only HUD gate, authentic clamped vitals, equipment labels, jump availability.');
