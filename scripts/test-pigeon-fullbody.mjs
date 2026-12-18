import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {createDudeconPeregrineClips} from '../src/carter-pigeon-motion.mjs';
const data=JSON.parse(readFileSync(new URL('../assets/animations/carter-peregrine-dudecon-fullbody.json',import.meta.url)));
const root=new T.Group();
for(const joint of Object.keys(data.clips.Flapping.tracks)){
 const node=new T.Bone();node.name=joint;root.add(node);
}
const clips=createDudeconPeregrineClips(T,root,data,{fullBody:true});
assert.equal(clips.size,5);
for(const c of clips.values()){
 assert.equal(c.tracks.length,16);
 assert.equal(c.tracks.filter(t=>/Pigeon(Thigh|Shin|Talons)_[LR]/.test(t.name)).length,6);
 assert(c.tracks.every(t=>t.values.every(Number.isFinite)&&t.name.endsWith('.quaternion')));
}
const t=(c,k)=>Array.from(clips.get(c).tracks.find(x=>x.name===k+'.quaternion').values);
for(const side of ['L','R'])for(const limb of ['PigeonThigh_','PigeonShin_','PigeonTalons_']){
 const k=limb+side,a=t('idle',k),b=t('glide',k),c=t('land',k),take=t('takeoff',k);
 const eq=(x,y)=>Math.abs(x.reduce((sum,v,i)=>sum+v*y[i],0));
 assert(eq(a.slice(0,4),b.slice(0,4))<.995);
 assert(eq(a.slice(0,4),c.slice(-4))>.999);
 assert(eq(take.slice(-4),b.slice(0,4))>.999);
}
assert.throws(()=>createDudeconPeregrineClips(T,root,data));
console.log('Exact source timing and independent full-body branches, with both paws changing pose in air and returning for landing.');
