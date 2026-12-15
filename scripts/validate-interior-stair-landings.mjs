import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildLibraryApproach} from '../src/library-approach.js';

const scene=new THREE.Scene(),colliders=[],groundSurfaces=[],walkableCurves=[];
buildLibraryApproach({THREE,scene,limestone:null,colliders,groundSurfaces,walkableCurves});
assert.equal(groundSurfaces.length,1);
assert.equal(walkableCurves.length,1);
const path=walkableCurves[0].points;
const rises=path.slice(1).map((b,i)=>[path[i],b]).filter(([a,b])=>a.y!==b.y);
assert.equal(rises.length,3);
const batch=groundSurfaces[0],m=new THREE.Matrix4(),scaled=new THREE.Vector3();
const translations=[];
for(let i=0;i<batch.count;i++){
  batch.getMatrixAt(i,m);
  const p=new THREE.Vector3().setFromMatrixPosition(m);
  const scale=scaled.setFromMatrixScale(m).clone();
  translations.push({lo:p.clone().sub(scale.clone().multiplyScalar(.5)),hi:p.clone().add(scale.clone().multiplyScalar(.5)),scale});
}
const flatPads=translations.filter(o=>Math.abs(o.scale.x-2.72)<.002&&Math.abs(o.scale.z-2.72)<.002);
assert.equal(flatPads.length,7);
for(const [a,b] of rises){
  for(let i=1;i<99;i++) {
    const foot=a.clone().lerp(b,i/100);
    assert.equal(flatPads.some(({lo,hi})=>
      foot.x>lo.x+.001&&foot.x<hi.x-.001&&foot.z>lo.z+.001&&foot.z<hi.z-.001&&foot.y<hi.y-.01&&
      foot.y+1.74>lo.y),false,`landing projects over descending tread at ${foot.toArray()}`);
  }
}
console.log('PASS three library-approach flights meet physical pad edges; 294 sample points clear the pad soffits.');
