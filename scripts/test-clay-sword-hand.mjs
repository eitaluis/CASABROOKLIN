import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {addClaySwordSculpt} from '../src/clay-sword-hand.mjs';

const data=fs.readFileSync(new URL('../assets/models/training-shabti-terracotta.glb',import.meta.url));
const jsonBytes=data.readUInt32LE(12),model=JSON.parse(data.toString('utf8',20,20+jsonBytes));
const skin=model.skins[0],geo=new THREE.BufferGeometry();
const component={5121:[Uint8Array,'getUint8'],5123:[Uint16Array,'getUint16'],5125:[Uint32Array,'getUint32'],5126:[Float32Array,'getFloat32']};
const typeSize={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
function attribute(id){
  const a=model.accessors[id],v=model.bufferViews[a.bufferView],length=typeSize[a.type],[T,read]=component[a.componentType];
  const bytes=T.BYTES_PER_ELEMENT, stride=v.byteStride??length*bytes;
  const out=new T(a.count*length), view=new DataView(data.buffer,data.byteOffset,data.byteLength);
  const start=jsonBytes+28+(v.byteOffset??0)+(a.byteOffset??0);
  for(let i=0;i<a.count;i++)for(let j=0;j<length;j++)out[i*length+j]=view[read](start+i*stride+j*bytes,true);
  return new THREE.BufferAttribute(out,length,!!a.normalized);
}
const part=model.meshes[0].primitives[0];
for(const [from,to] of Object.entries({POSITION:'position',NORMAL:'normal',JOINTS_0:'skinIndex',WEIGHTS_0:'skinWeight'}))
  geo.setAttribute(to,attribute(part.attributes[from]));
geo.setIndex(attribute(part.indices));

const inverses=attribute(skin.inverseBindMatrices), bones=skin.joints.map(i=>Object.assign(new THREE.Bone(),{name:model.nodes[i].name}));
const skel=new THREE.Skeleton(bones,bones.map((_,i)=>new THREE.Matrix4().fromArray(inverses.array,i*16)));
const palm=skel.bones.findIndex(b=>b.name==='hand_r');
const sample=(geometry)=>Object.assign(new THREE.SkinnedMesh(geometry,new THREE.MeshStandardMaterial()),{skeleton:skel});
const one=sample(geo),two=sample(geo),root=new THREE.Group().add(one,two);
const close=addClaySwordSculpt(THREE,root);
assert.notEqual(one.geometry,geo);
assert.equal(one.geometry,two.geometry,'the eight cloned actors should share the small sculpt payload');
assert.deepEqual(one.geometry.getAttribute('position').array,geo.getAttribute('position').array);
assert.deepEqual(one.geometry.getAttribute('skinWeight').array,geo.getAttribute('skinWeight').array);
assert.deepEqual(one.geometry.getIndex().array,geo.getIndex().array);

const delta=one.geometry.morphAttributes.position[0], base=geo.getAttribute('position'), indices=geo.getAttribute('skinIndex'), weights=geo.getAttribute('skinWeight');
const vec=new THREE.Vector3(), src=new THREE.Vector3();
let changed=0, displacement=0;
for(let i=0;i<delta.count;i++){
  vec.fromBufferAttribute(delta,i);
  if(vec.lengthSq()<1e-9)continue;
  assert(src.fromBufferAttribute(base,i).applyMatrix4(skel.boneInverses[palm]).y>.057);
  let weight=0;
  for(let j=0;j<4;j++)if(indices.getComponent(i,j)===palm)weight+=weights.getComponent(i,j);
  assert(weight>=.55,'only hand-dominated vertices can move');
  changed++;displacement=Math.max(displacement,vec.length());
}
assert(changed>70&&changed<1000,changed);
assert(displacement>.04&&displacement<.12,displacement);
close(true);assert.deepEqual(one.morphTargetInfluences,[1]);assert.deepEqual(two.morphTargetInfluences,[1]);
close(false);assert.deepEqual(one.morphTargetInfluences,[0]);assert.deepEqual(two.morphTargetInfluences,[0]);
console.log({vertices:delta.count,handVerticesMoved:changed,maximumMovementModelUnits:displacement,rigJoints:bones.length,closedOnlyWhileEquipped:true});
