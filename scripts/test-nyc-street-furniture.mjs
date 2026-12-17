import assert from 'node:assert/strict';
import * as THREE from 'three';
import {installNYCStreetFurniture,streetPlacements} from '../src/nyc-street-furniture.mjs';
import {FURNITURE_MESHES} from '../src/nyc-street-furniture-meshes.mjs';
const props=streetPlacements();
for(const kind of ['signal','street','stop','lamp','hydrant','walk']) assert(props.some(i=>i.kind===kind),kind);
for(const [xMin,xMax] of [[-450,350],[680,1200]]) assert(props.filter(p=>p.x>xMin&&p.x<xMax&&p.kind==='hydrant').length>20);
assert(FURNITURE_MESHES.hydrant[0][1].length/9<480);
let desktop;
for(const touch of [false,true]){
  const root=new THREE.Group(), system=installNYCStreetFurniture({THREE,parent:root,isTouchDevice:touch});
  system.update(new THREE.Vector3(830,3,64),true);
  const s=system.stats();
  assert.ok(s.visibleBatches>0&&s.visibleBatches<=45,JSON.stringify(s));
  if(!touch)desktop=s;
  else assert(s.placements<desktop.placements&&s.visibleBatches<desktop.visibleBatches);
  system.update(new THREE.Vector3(830,102,64));
  assert.equal(system.stats().visibleBatches,0);
  system.update(new THREE.Vector3(830,3,64),false);
  assert.equal(system.stats().visibleBatches,0);
  console.log(touch?'touch':'desktop',s);
}
