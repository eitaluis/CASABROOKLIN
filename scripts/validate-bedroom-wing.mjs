import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {BEDROOM_WING as w,bedroomWingLabel,bedroomWingProximity,buildBedroomWing} from '../src/bedroom-wing.mjs';
const T=await import(pathToFileURL(resolve(process.argv[2])).href);
const m=new T.MeshStandardMaterial(),root=new T.Group(),colliders=[],groundSurfaces=[],walkablePlatforms=[],labels=[];
buildBedroomWing({THREE:T,root,stone:m,wood:m,brass:m,plaster:m,colliders,groundSurfaces,walkablePlatforms,plaque:(name,p)=>labels.push([name,p])});
assert.equal(labels.length,7);
assert.equal(groundSurfaces.length,7);
for(const mobile of [true,false]){
 assert.equal(bedroomWingProximity('hall',{x:12.55,y:w.y,z:0},mobile,null).secondary,'bedroom');
 assert.equal(bedroomWingProximity('hall',{x:12.55,y:16.875,z:0},mobile,null),null);
}
const joins=[
 [[14.49,0],[17.13,0]],[[17.13,0],[17.13,8.25]],[[17.13,8.25],[24.5,8.25]],
 [[17.13,0],[17.13,-9.43]],[[17.13,-9.43],[21.4,-9.43]],
 [[17.13,-9.43],[17.13,-14.52]],[[17.13,-14.52],[14.25,-14.52]],
];
for(const [[x0,z0],[x1,z1]] of joins){
 const d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d/.02);
 for(let j=0;j<=n;j++){
   const t=j/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;
   assert(walkablePlatforms.some(b=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ&&b.height===w.y),`No floor at ${x},${z}`);
   assert(!colliders.some(c=>x+.34>c.minX&&x-.34<c.maxX&&z+.34>c.minZ&&z-.34<c.maxZ&&w.y+1.85>c.minY&&w.y+.08<c.maxY),`Clear centerline blocked at ${x},${z}`);
 }
}
assert.equal(bedroomWingLabel({x:22,z:8.25}),'QUARTO DE SADIE');
assert.equal(bedroomWingLabel({x:22,z:-9.43}),'QUARTO DE HÓSPEDES 01');
assert.equal(bedroomWingLabel({x:14,z:-14.52}),'QUARTO DE HÓSPEDES 02');
assert.equal(bedroomWingLabel({x:24,z:0}),'QUARTO DE CARTER');
assert(root.children.some(o=>o.isInstancedMesh));
assert(!root.children.some(o=>o.isLight));
console.log('Physical bedroom wing: seven walking axes, furnished rooms, flush floors, no additional dynamic lights');
