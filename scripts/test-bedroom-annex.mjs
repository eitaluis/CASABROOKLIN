import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {BEDROOM_WING,bedroomWingLabel,buildBedroomWing} from '../src/bedroom-wing.mjs';
const THREE=await import(pathToFileURL(resolve(process.argv[2])).href);
const root=new THREE.Group(),material=new THREE.MeshStandardMaterial();
const colliders=[],groundSurfaces=[],walkablePlatforms=[],interactables=[],plaques=[];
buildBedroomWing({
 THREE,root,stone:material,wood:material,brass:material,plaster:material,
 colliders,groundSurfaces,walkablePlatforms,interactables,plaque:(name,p)=>plaques.push([name,p])
});
const y=BEDROOM_WING.y;
const solid=(x,z)=>colliders.some(c=>x+.25>c.minX&&x-.25<c.maxX&&z+.25>c.minZ&&z-.25<c.maxZ&&y+.08<c.maxY&&y+1.72>c.minY);
const floor=(x,z,h)=>walkablePlatforms.some(c=>x>=c.minX&&x<=c.maxX&&z>=c.minZ&&z<=c.maxZ&&c.height===h);
for(let x=14.43;x<18.39;x+=.025){
 assert(floor(x,0,y),'gap along continuous main annex floor at x='+x);
 assert(!solid(x,0),'main annex route blocked at x='+x);
}
for(let z=-15.6;z<10.9;z+=.025){
 assert(floor(17.20,z,y),'missing annex floor at z='+z);
 assert(!solid(17.20,z),'courtyard corridor unexpectedly blocked at z='+z);
}
assert.deepEqual(interactables.map(d=>d.name),['QUARTO DE SADIE','HÓSPEDES 01','HÓSPEDES 02']);
for (const [i,[x,z]] of [[18.4,8.25],[18.4,-9.43],[16.15,-14.52]].entries()){
  const d=interactables[i];
  assert(solid(x,z),'closed door not physically blocked');
  assert.match(d.onInteract(),/A porta abre/);
  assert(!solid(x,z),'open door obstructs route');
  assert.equal(d.acousticState(),true);
  assert.match(d.onInteract(new THREE.Vector3(x,y,z)),/soleira/);
  assert(!solid(x,z),'door closes on Carter after guarding');
  assert.match(d.onInteract(),/está fechada/);
  assert(solid(x,z),'closed door lost collision');
  d.onInteract(); // Leave it open for further access, without another collider.
}
assert(plaques.some(([n])=>n==='QUARTO DE CARTER'));
assert.equal(bedroomWingLabel({x:19,z:0}),'QUARTO DE CARTER');
assert.equal(bedroomWingLabel({x:17,z:8.25}),'ALA DOS QUARTOS');
assert(!solid(18.4,-.4),'Carter’s open entry obstructed');
assert(!interactables.some(d=>d.name==='QUARTO DE CARTER'));

console.log('Annex centerline has continuous same-height physical floor, Carter open, marked Sadie and guest rooms open/close safely and preserve collision.');
