import * as T from 'three';
import assert from 'node:assert/strict';
import {freakWavePose,createFreakFlightWave} from '../src/freak-flight-wave.mjs';
const model=new T.Group();model.rotation.set(.2,.7,.05);
const links=[['Hips',model],['Spine','Hips'],['Chest','Spine'],['Neck1','Chest'],['Neck2','Neck1'],['Head','Neck2'],['Tail','Hips'],['Tail2','Tail'],['Tail3','Tail2'],['Tail4','Tail3']];
const bones={};
for(const [name,parent] of links){const b=bones[name]=new T.Bone();b.name=name;b.rotation.set(.11,-.14,.05);b.position.y=.1;(typeof parent==='string'?bones[parent]:parent).add(b);}
const axis=new T.Vector3(1,0,0).applyQuaternion(model.quaternion);
const baseline=Object.fromEntries(links.map(([name])=>[name,bones[name].getWorldQuaternion(new T.Quaternion())]));
const baseLocal=Object.fromEntries(links.map(([name])=>[name,bones[name].quaternion.clone()]));
const wave=createFreakFlightWave(T,model);
for(let i=0;i<120;i++){wave.restore();wave.update(1/60,{active:true,effort:.5});}
const snapshot=wave.snapshot(),desired=freakWavePose(snapshot.phase,snapshot.weight);
assert(snapshot.weight>.99);assert.equal(snapshot.segments,10);
for(const [name] of links){const expected=new T.Quaternion().setFromAxisAngle(axis,desired[name]).multiply(baseline[name]);assert(bones[name].getWorldQuaternion(new T.Quaternion()).angleTo(expected)<1e-5,name);}
wave.restore();wave.update(1/60,{active:false});
for(const [name] of links){assert(bones[name].quaternion.angleTo(baseLocal[name])<1e-6,name);}
assert.equal(wave.snapshot().weight,0);
let peak={};for(const name of ['Head','Neck2','Neck1','Chest','Spine','Hips','Tail','Tail2','Tail3','Tail4']){
 let max=-Infinity;for(let i=0;i<=2000;i++){const phase=i/1000;if(phase<.15||phase>1.2)continue;let a=freakWavePose(phase)[name];if(a>max+1e-9){max=a;peak[name]=phase;}}
}
// For the later segments, compare the known first peak after their delay, not a wrapped peak.
const delays=[0,.085,.17,.29,.40,.51,.61,.71,.81,.91];
for(const [i,name] of Object.keys(peak).entries()){
 let best=-Infinity,t0=0;for(let j=0;j<201;j++){const t=delays[i]+.001*j+.15,v=freakWavePose(t)[name];if(v>best){best=v;t0=t;}}peak[name]=t0;
}
assert(Object.values(peak).every((v,i,a)=>i===0||v>a[i-1]),JSON.stringify(peak));
for(let i=0;i<120;i++){wave.restore();wave.update(1/60,{active:true,glide:true});}
assert(Math.abs(wave.snapshot().weight-.78)<.01);
console.log('Freak wave: ordered head-to-tail peaks, bounded parent compensation, exact restoration and glide amplitude pass.',peak);
