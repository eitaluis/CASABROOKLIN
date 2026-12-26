import * as T from 'three';
import assert from 'node:assert/strict';
import {FREAK_STREAMLINE_TARGETS,createFreakFlightStreamline} from '../src/freak-flight-streamline.mjs';
const root=new T.Group();root.rotation.set(.1,1.2,-.2);root.position.set(1,2,3);
const joints=new Map();const parentNames={Neck2:'Neck1',Head:'Neck2',Shin_FL:'Leg_FL',Front_Paw_L:'Shin_FL',Shin_FR:'Leg_FR',Front_Paw_R:'Shin_FR',Hind_Lower_L:'Hind_Upper_L',Hind_Pastern_L:'Hind_Lower_L',Hind_Paw_L:'Hind_Pastern_L',Hind_Lower_R:'Hind_Upper_R',Hind_Pastern_R:'Hind_Lower_R',Hind_Paw_R:'Hind_Pastern_R'};
for(const {name} of FREAK_STREAMLINE_TARGETS){
 const bone=new T.Bone();bone.name=name;bone.position.set(.01,.1,.002);bone.rotation.set(.8,.1,.05);(joints.get(parentNames[name])??root).add(bone);joints.set(name,bone);
}
const baseline=new Map([...joints].map(([name,b])=>[name,{position:b.position.clone(),quaternion:b.quaternion.clone()}]));
let view=createFreakFlightStreamline(T,root);
for(let i=0;i<160;i++){view.restore();view.update(1/60,{active:true});}
assert(view.snapshot().weight>.9999);const inv=root.getWorldQuaternion(new T.Quaternion()).invert();
const forwardPitch=bone=>{let axis=new T.Vector3(0,1,0).applyQuaternion(bone.getWorldQuaternion(new T.Quaternion())).applyQuaternion(inv);return Math.atan2(axis.y,axis.z);};
for(const {name,degrees} of FREAK_STREAMLINE_TARGETS){
 const b=joints.get(name),delta=forwardPitch(b)-degrees*Math.PI/180;
 assert(Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))<.002,name);
 const ratio=b.position.length()/baseline.get(name).position.length();
 assert(Math.abs(ratio-(['Neck2','Head'].includes(name)?1.13:1))<.001,name);
}
for(let i=0;i<120;i++){view.restore();view.update(1/60,{landing:true});}
assert(view.snapshot().weight<.001);
view.restore();view.update(.016,{active:false});
for(const [name,b] of joints){const a=baseline.get(name);assert(b.position.equals(a.position),name);assert(b.quaternion.angleTo(a.quaternion)<1e-6,name);}
assert.deepEqual(root.position.toArray(),[1,2,3]);
console.log('Freak streamlined pose: 17 joint directions, bounded neck extension, flight-only restore and unchanged root passed.');
