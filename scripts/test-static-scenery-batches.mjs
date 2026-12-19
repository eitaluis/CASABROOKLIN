import assert from 'node:assert/strict';
import {createStaticBoxBatches} from '../src/static-scenery-batches.mjs';
import {createAdaptiveResolution} from '../src/adaptive-resolution.js';
class Vector {fromArray(data){this.data=data;return this;}}
class Matrix {compose(p,_q,s){this.value=[...p.data,...s.data];}}
class Mesh {
  constructor(geometry,material,count){Object.assign(this,{geometry,material,count,userData:{},instanceMatrix:{},transforms:[]});}
  setMatrixAt(i,m){this.transforms[i]=m.value;}
  computeBoundingSphere(){this.hasSphere=true;}
  computeBoundingBox(){this.hasBox=true;}
}
const THREE={Matrix4:Matrix,Vector3:Vector,Quaternion:class{},BoxGeometry:class{},InstancedMesh:Mesh};
const meshes=[],root={add(mesh){meshes.push(mesh);}};
const renderer=createStaticBoxBatches(THREE,root);
const material={uuid:'brick',opacity:1};
assert.equal(renderer.enqueue('Tijolo',[1,2,3],[4,5,6],material,true),true);
assert.equal(renderer.enqueue('Tijolo',[2,3,4],[1,2,3],material,true),true);
assert.equal(renderer.enqueue('Janela',[1,2,3],[4,5,6],material,true),true);
assert.equal(renderer.enqueue('Tijolo',[80,2,3],[1,2,3],material,true),true);
assert.equal(renderer.enqueue('Chão',[0,0,0],[500,1,400],material,false),false);
assert.equal(renderer.enqueue('Vidro',[0,0,0],[1,2,3],{...material,transparent:true},false),false);
renderer.flush();
assert.deepEqual(meshes.map(m=>m.count),[2,1,1]);
assert.equal(meshes[1].userData.hallDistantFeature,true);
assert.equal(meshes[0].userData.hallDistantFeature,false);
assert.deepEqual(meshes[0].transforms,[[1,2,3,4,5,6],[2,3,4,1,2,3]]);
assert.ok(meshes.every(m=>m.geometry===meshes[0].geometry&&m.material===material&&m.castShadow&&m.hasSphere&&m.hasBox&&m.instanceMatrix.needsUpdate));
renderer.flush();assert.equal(meshes.length,3);
const mobile=createAdaptiveResolution({initialTier:'fallback'});
assert.equal(mobile.cap,.8);
for(let i=0;i<500;i++)mobile.sample(16);
assert.ok(mobile.cap>=1,'Stable device can recover the higher resolution.');
console.log('Mobile scenery: exact instances, separate hall mask and adaptive startup pass.');
