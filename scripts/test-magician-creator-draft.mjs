import assert from 'node:assert/strict';
import {CLASSES,ELEMENTS,createDraft,selectClass,selectElement,updateAppearance,updateName,canContinue,reviewDraft,stageAfterClass} from '../menu/creator-draft.mjs';
import {OPTIONS,validConfig,DEFAULT_CONFIG,referenceId} from '../menu/creator-customization.mjs';
assert.equal(CLASSES.length,4);assert.equal(ELEMENTS.length,4);
let d=createDraft();assert(canContinue(d,'welcome'));assert(canContinue(d,'appearance'));assert(!canContinue(d,'class'));assert(!reviewDraft(d));
assert(validConfig(d.appearance));assert.deepEqual(d.appearance,DEFAULT_CONFIG);
const choice={bodyType:'female',skinToneId:'deep',hairStyleId:'box-braids',hairColorId:'redhead',buildId:'full',heightId:'tall',glasses:true};
for(const [key,value] of Object.entries(choice))d=updateAppearance(d,key,value);
assert.deepEqual(d.appearance,choice);
assert.deepEqual(updateAppearance(d,'hairStyleId','bad').appearance,choice);
assert.notEqual(referenceId(d.appearance),referenceId(DEFAULT_CONFIG));
assert.equal(selectElement(d,'earth'),d);
d=selectClass(d,'elemental');assert.equal(stageAfterClass(d),'element');assert(!canContinue(d,'element'));assert.equal(selectElement(d,'nonexistent'),d);
assert.equal(selectElement(d,'lightning'),d);
d=selectElement(d,'earth');assert(canContinue(d,'element'));
d=updateName(d,'  Luísa  ');assert(canContinue(d,'identity'));
assert.deepEqual(reviewDraft(d),{classId:'elemental',elementId:'earth',appearanceId:null,appearance:choice,name:'Luísa',preview:true});
for(const id of ['combat','divine-words','necromancy']){
 d=selectClass(selectElement(selectClass(d,'elemental'),'fire'),id);
 assert.equal(d.elementId,null);assert.equal(stageAfterClass(d),'identity');assert(canContinue(d,'identity'));assert.equal(selectElement(d,'earth'),d);
 assert.deepEqual(d.appearance,choice);
}
assert.equal(updateName(d,'A'.repeat(30)).name.length,24);assert(!canContinue(updateName(d,' '),'identity'));
assert.equal(Object.keys(OPTIONS).length,6);
console.log('4 classes; independent body/skin/hair/build/height/glasses, element required only for elemental, no save or actor handoff.');
