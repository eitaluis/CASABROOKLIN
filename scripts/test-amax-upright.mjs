import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createCarterSpellMotion,CARTER_SPELL_MOTIONS,AMAX_DONOR} from '../src/carter-spell-motion.mjs';
const T=await import(pathToFileURL(resolve(process.argv[2])).href);
const names=['Spine','Spine1','Spine2','RightArm','RightForeArm','RightHand','Hips','RightLeg'];
const bones=Object.fromEntries(names.map(n=>[n,new T.Bone()]));
const make=(angle)=>new T.AnimationClip('clip',1,names.map(name=>{
 const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),angle);
 return new T.QuaternionKeyframeTrack(name+'.quaternion',[0,1],[...q,...q]);
}));
const test=createCarterSpellMotion({THREE:T,findBone:n=>bones[n],findClip:id=>make(id.includes('spell_cast')?.82:.45)});
assert.equal(CARTER_SPELL_MOTIONS.ember.release,17/30);
assert.equal(AMAX_DONOR.side,'Left');
assert(test.start('ember'));
const origin=new T.Quaternion();
let contact=null;
for(let i=0;i<140;i++){
 test.restore();test.apply(.01);
 const status=test.status();
 if(status?.segment?.endsWith('spell_cast')&&Math.abs(status.sample-1/30)<1e-7){
  contact=status;
  assert(Math.abs(bones.RightArm.quaternion.angleTo(origin)-.82)<.01);
  assert(Math.abs(bones.Spine.quaternion.angleTo(origin)-.82)<.01,'original donor rotations, no separate pose');
 }
}
assert(contact&&contact.exact&&contact.releaseSide==='Left');
assert.deepEqual(contact.clips,['carter-falcon/spell_start','carter-incantations/spell_cast','carter-incantations/spell_end']);
test.stop();assert(bones.RightForeArm.quaternion.angleTo(origin)<1e-8);
assert(test.start('strike'));test.apply(.30);
assert(bones.Spine.quaternion.angleTo(origin)>.4,'HA-WI uses the same native donor body pose');
for(const mode of ['still','peace','repair','opening','bind','strike','fist','knot']){
 assert(test.start(mode));test.restore();test.apply(.32);
 assert(test.status()?.exact&&test.status()?.release===17/30&&test.status().releaseSide==='Left',mode);
}
assert(test.start('veil'));test.restore();test.apply(.28);assert(!test.status().exact,'L’MUN is independently maintained');
assert(test.start('avatar'));test.restore();test.apply(.28);assert(!test.status().exact,'Horus is not a numbered Grimoire spell');
// Input held through an arena spell must not cut its release pose, but may
// smoothly reclaim the gait after the authored casting phase.
test.stop(); assert(test.start('ember'));
let movingRelease=false;
for(let i=0;i<130;i++){
  test.restore();test.apply(.01,{recoverIntoMovement:true});
  const now=test.status();
  if(now?.segment?.endsWith('spell_cast')&&Math.abs(now.sample-1/30)<1e-7){
    movingRelease=true;
    assert(Math.abs(bones.RightArm.quaternion.angleTo(origin)-.82)<.01);
  }
}
assert(movingRelease);
const movingRecovery=bones.RightArm.quaternion.angleTo(origin);
test.stop(); assert(test.start('ember'));
for(let i=0;i<130;i++){test.restore();test.apply(.01);}
assert(movingRecovery<.12&&bones.RightArm.quaternion.angleTo(origin)>.4,'moving recovery fades into gait; standing retains donor');
test.stop();
const staffTest=createCarterSpellMotion({THREE:T,findBone:n=>bones[n],findClip:id=>make(.4),staffHeld:()=>true});
assert(staffTest.start('ember',{arena:true}));
assert(staffTest.status().staff&&staffTest.status().releaseSide==='Right');
assert(staffTest.start('strike',{arena:true,centerStrike:true}));
assert(staffTest.status().staff&&staffTest.status().releaseSide==='Right');
assert(staffTest.start('strike',{centerStrike:true}));
assert(!staffTest.status().staff,'world HA-DI preserves the original pose');
staffTest.stop();
const incomplete=createCarterSpellMotion({THREE:T,findBone:n=>bones[n],findClip:id=>id.endsWith('spell_cast')?null:make(.4)});
assert.equal(incomplete.start('ember'),false,'A’MAX must never substitute a fallback gesture');
console.log('A’MAX exact native KinemIQ Start/Cast/End: left release at Shoot frame 1, native other numbered casts, and independent veil/avatar.');
