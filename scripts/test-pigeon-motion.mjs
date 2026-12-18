import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {createDudeconPeregrineClips,PIGEON_MAP,PIGEON_POWER_PHASE_OFFSET} from '../src/carter-pigeon-motion.mjs';
const data=JSON.parse(readFileSync(new URL('../assets/animations/carter-peregrine-dudecon.json',import.meta.url)));
const root=new T.Group();
for(const joint of Object.keys(data.clips.Flapping.tracks)){
 const b=new T.Bone();b.name=joint;root.add(b);
}
const a=createDudeconPeregrineClips(T,root,data);
assert.equal(a.size,5);
for(const [id,val] of a){
 assert.equal(val.name,'dudecon · '+PIGEON_MAP[id]);assert.equal(val.tracks.length,7);
 for(const t of val.tracks){
  assert(t.name.endsWith('.quaternion'));assert(!t.name.startsWith('BirdBody'));
  assert(t.values.every(Number.isFinite));
  if(['fly','glide','idle'].includes(id))assert.deepEqual(t.values.slice(0,4),t.values.slice(-4));
 }
}
const sourceCycle=PIGEON_POWER_PHASE_OFFSET+.49;assert(sourceCycle>8/13&&sourceCycle<12/13);
assert.throws(()=>createDudeconPeregrineClips(T,new T.Group(),data));
assert.throws(()=>createDudeconPeregrineClips(T,root,{clips:{}}));
console.log('Five real source clips, required joints, exact loops, downstroke alignment, and no translation/torso channels verified.');
