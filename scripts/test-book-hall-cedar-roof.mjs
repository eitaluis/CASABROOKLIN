import assert from 'node:assert/strict';
import * as THREE from 'three';
import {installGreatHallCedarRoof} from '../src/great-hall-skylight.mjs';
const scene=new THREE.Scene(), roof=new THREE.Group(), soffit=new THREE.Group();
scene.add(roof,soffit);
installGreatHallCedarRoof({THREE,roof,soffit,cedar:new THREE.MeshStandardMaterial()});
scene.updateMatrixWorld(true);
for(const [x,z] of [[0,-.5],[-8,-4],[10,3]]){
  const up=new THREE.Raycaster(new THREE.Vector3(x,15,z),new THREE.Vector3(0,1,0));
  const hits=up.intersectObjects([roof,soffit],true);
  assert.equal(hits[0].object,soffit.children[0]);assert.equal(hits[0].object.material.transparent,false);
  assert.ok(hits.some(({object})=>object===roof.children[0]));
}
console.log('Closed opaque cedar spans Great Hall; roof deck remains across former lightwell.');
