import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const f=readFileSync(new URL('../assets/models/sadie/sadie-motion-bank.bin',import.meta.url));
const header=f.readUInt32LE(0);
const meta=JSON.parse(f.subarray(4,4+header).toString());
const floats=(f.length-4-header)/4;
assert.equal(header%4,0);assert.equal(floats%1,0);
assert(meta.height>1.5&&meta.height<1.8);
assert.equal(Object.keys(meta.clips).length,46);
const model=readFileSync(new URL('../assets/models/sadie/sadie-kane-compact.glb',import.meta.url));
const gltf=JSON.parse(model.subarray(20,20+model.readUInt32LE(12)).toString());
const nodes=new Set(gltf.nodes.map(n=>n.name));let tracks=0;
for(const [id,[name,duration,ts]] of Object.entries(meta.clips)){
 assert(name&&duration>0&&ts.length>60,id);
 for(const [target,type,ti,nt,vi] of ts){
  const size={'quaternion':4,'vector':3,'number':1}[type];
  assert(size&&nt>0&&ti>=0&&vi>=0&&ti+nt<=floats&&vi+nt*size<=floats,id+target);
  assert(nodes.has(target.slice(0,target.lastIndexOf('.')))||/^\.araFace\[\d+\]$/.test(target),target);
  const at=i=>f.readFloatLE(4+header+4*i);
  let time=-1;for(let i=0;i<nt;i++){const t=at(ti+i);assert(Number.isFinite(t)&&t>=time&&t<=duration+.01,id);time=t;}
  for(let i=0;i<nt*size;i++)assert(Number.isFinite(at(vi+i)),target);
  if(type==='quaternion')for(let i=0;i<nt;i++){let n=0;for(let j=0;j<4;j++)n+=at(vi+i*4+j)**2;assert(Math.abs(n-1)<.025,target);}
  tracks++;
 }
}
for(const id of ['idle','walk','run','carter-airflip/jump_start_normal','carter-airflip/jogtoflip_airborne','carter-falcon/spell_start','carter-falcon/jump_takeoff','carter-moves/overhandthrow','carter-moves/melee_combo','carter-native-kinemiq-blade/sword_idle','carter-kaykit-stab/one_hand_stab'])assert(meta.clips[id],id);
console.log('Native Sadie bank: 46 clips, '+tracks+' validated tracks, '+f.length+' bytes; actual GLB targets, finite samples, unit quaternions and monotonic timing.');
