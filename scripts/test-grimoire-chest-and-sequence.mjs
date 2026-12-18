import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {chooseAmaxChest} from '../src/amax-fire.mjs';
import {CARTER_SPELL_MOTIONS,createCarterSpellMotion,loadLmunAir} from '../src/carter-spell-motion.mjs';
const T=await import(pathToFileURL(resolve(process.argv[2])).href);
const v=(x,y,z)=>new T.Vector3(x,y,z);
const actor=(name,x,y,z,alive=true)=>({name,chest:()=>v(x,y,z),alive:()=>alive});
const origin=v(0,1,0),direction=v(0,0,1), near=actor('near',.30,1.4,2),far=actor('far',.57,1.3,7),rear=actor('rear',0,1.1,-.7),high=actor('upper storey',0,5.1,2);
const off=actor('side',2.5,1.2,1),dead=actor('dead',0,1.2,1,false);
const targets=[far,dead,rear,high,off,near];
const shot=(clear,existing=targets)=>chooseAmaxChest({origin,direction,range:11,targets:existing,clear});
assert.equal(shot(()=>true).target,near);
assert.equal(shot(t=>t!==near).target,far);
assert.equal(shot(()=>false),null);
assert.equal(shot(()=>true,[rear,dead,off,high]),null);
assert.equal(shot(()=>true,[actor('outside',0,1.0,11.3)]),null);
const pack=JSON.parse(readFileSync(new URL('../assets/animations/carter-incantations.ara-pack.json',import.meta.url)));
assert.equal(pack.license,'CC0-1.0');
assert.deepEqual(pack.animations.map(a=>[a.id,a.motion.bones.length,a.motion.loop]),[['spell_cast',50,false],['spell_end',50,false]]);
const ids=['still','peace','repair','veil','opening','bind','strike','fist','knot'];
const jointNames=['Spine','Spine1','Spine2','RightArm','RightForeArm','LeftHand','Hips','RightLeg'];
const bones=Object.fromEntries(jointNames.map(n=>[n,new T.Bone()]));
const clip=(id)=>{
 if(id==='lmun-air-bend')return null; // Simulate an unavailable optional asset to exercise recovery.
 const q=new T.Quaternion().setFromAxisAngle(v(1,0,0),id.endsWith('spell_cast')?.7:.35);
 return new T.AnimationClip(id,1,jointNames.map(n=>new T.QuaternionKeyframeTrack(n+'.quaternion',[0,1],[...q,...q])));
};
const pose=createCarterSpellMotion({THREE:T,findClip:clip,findBone:n=>bones[n]});
for(const id of ids){
 const p=CARTER_SPELL_MOTIONS[id];
 assert(pose.start(id));
 for(let t=0;t<p.duration;t+=.01){
   pose.restore();pose.apply(.01);
   const stage=pose.status();
   if(!stage)continue;
   if(p.exact){
     const q=bones.LeftHand.quaternion;
     assert(jointNames.every(n=>bones[n].quaternion.angleTo(q)<.001),id);
     if(t>.23&&t<p.duration-.23)assert(q.angleTo(new T.Quaternion())>.25,id);
   }else if(p.only){
     assert.deepEqual(stage.clips,[p.only]);
     assert(['Spine','Spine1','Spine2','Hips','RightLeg'].every(n=>bones[n].quaternion.angleTo(new T.Quaternion())<1e-8));
   }else{
     assert(['Spine','Spine1','Spine2','Hips','RightLeg'].every(n=>bones[n].quaternion.angleTo(new T.Quaternion())<1e-8));
     if(t>=p.release-.015&&t<p.release-.005)assert(bones.RightArm.quaternion.angleTo(new T.Quaternion())>.55);
   }
 }
 pose.stop();
}
const nativeVeil=loadLmunAir(T);
assert(nativeVeil?.name==='lmun-air-bend');
for(const [arena,release] of [[false,1.25],[true,.76]]){
 const actual=createCarterSpellMotion({THREE:T,findClip:id=>id===nativeVeil.name?nativeVeil:clip(id),findBone:n=>bones[n]});
 assert(actual.start('veil',{arena}));
 actual.apply(release);
 const state=actual.status();
 assert.deepEqual(state.clips,['lmun-air-bend']);
 assert.equal(state.nativeVeil,true);
 assert.equal(state.release,release);
 assert(Math.abs(state.sample-2.1)<1e-6);
 actual.stop();
}
console.log('Shared KinemIQ casts, native and fallback veil timing, and nearest clear A’MAX targets verified.');
