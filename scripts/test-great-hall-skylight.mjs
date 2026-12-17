import assert from 'node:assert/strict';
import * as THREE from 'three';
import {GREAT_HALL_SKYLIGHT as s,roofRing,installGreatHallSkylight,restoreCedarRafters} from '../src/great-hall-skylight.mjs';
const room=new THREE.Scene(),roof=new THREE.Group(),soffit=new THREE.Group(),top=new THREE.Group();room.add(roof,soffit,top);
const cedar=new THREE.MeshStandardMaterial({color:0x9e7850}),steel=new THREE.MeshStandardMaterial({color:0x667479});
installGreatHallSkylight({THREE,roof,soffit,top,cedar,steel});
for(const z of [-8.4,-3.2,2,7.2]){
 const r=new THREE.Mesh(new THREE.BoxGeometry(28,.5,.5),cedar);
 r.name='viga de cedro do teto';r.position.set(0,28.12,z);soffit.add(r);
}
restoreCedarRafters({THREE,root:soffit});
assert.equal(roof.children.length,4);
const area=roofRing(33,24).reduce((sum,[,,width,depth])=>sum+width*depth,0);
assert(Math.abs(area-(33*24-s.w*s.d))<1e-8);
const panes=[...top.children].filter(o=>o.name==='Vidro da claraboia central');
assert.equal(panes.length,1);assert.equal(panes[0].material.side,THREE.DoubleSide);
assert.equal(panes[0].material.depthWrite,false);assert.equal(panes[0].material.transparent,true);
assert.equal(soffit.children.filter(x=>x.name==='Viga de cedro inteira até a claraboia').length,4);
room.updateMatrixWorld(true);
const drawables=[];room.traverseVisible(o=>{if(o.isMesh)drawables.push(o);});
function ray(x,y,z,dir=1){
 return new THREE.Raycaster(new THREE.Vector3(x,y,z),new THREE.Vector3(0,dir,0)).intersectObjects(drawables,false).map(i=>i.object.name);
}
assert.deepEqual(new Set(ray(.48,15,-.85)),new Set(['Vidro da claraboia central']));
assert.deepEqual(new Set(ray(.48,35,-.85,-1)),new Set(['Vidro da claraboia central']));
assert(ray(6,16,-.85).some(n=>n.startsWith('Forro de cedro')));
assert(ray(6,35,-.85,-1).some(n=>n.startsWith('Telhado de cedro')));
console.log('Clear skylight both directions; opaque cedar ring, split rafters, single glazed surface.');
