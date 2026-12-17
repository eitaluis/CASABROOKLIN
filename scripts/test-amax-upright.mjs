import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createCarterSpellMotion,CARTER_SPELL_MOTIONS} from '../src/carter-spell-motion.mjs';
const T=await import(pathToFileURL(resolve(process.argv[2])).href);
const names=['Spine','Spine1','Spine2','RightArm','RightForeArm','RightHand','Hips','RightLeg'];
const bones=Object.fromEntries(names.map(n=>[n,new T.Bone()]));
const make=(angle)=>new T.AnimationClip('clip',1,names.map(name=>{
 const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),angle);
 return new T.QuaternionKeyframeTrack(name+'.quaternion',[0,1],[...q,...q]);
}));
const test=createCarterSpellMotion({THREE:T,findBone:n=>bones[n],findClip:id=>make(id.includes('spell_cast')?.82:.45)});
assert.equal(CARTER_SPELL_MOTIONS.ember.release,.23);
assert(test.start('ember'));
const origin=new T.Quaternion();
for(let i=0;i<90;i++){
 test.restore();test.apply(.01);
 for(const name of ['Spine','Spine1','Spine2','Hips','RightLeg'])assert(bones[name].quaternion.angleTo(origin)<1e-8,name);
 if(i===22){
  assert(bones.RightArm.quaternion.angleTo(origin)>.75);
  assert.deepEqual(test.status().clips,['carter-falcon/spell_start','carter-incantations/spell_cast','carter-incantations/spell_end']);
 }
}
test.stop();assert(bones.RightForeArm.quaternion.angleTo(origin)<1e-8);
assert(test.start('strike'));test.apply(.30);
assert(bones.Spine.quaternion.angleTo(origin)<1e-8,'Other grimoire spells also stay upright');
console.log('A’MAX retains both approved arm clips and .23 release; torso/legs untouched. Other grimoire spells upright too.');
