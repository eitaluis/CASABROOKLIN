import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { createTrainingBridgeOcclusion, renderWithOccludedBridge } from '../src/training-view-culling.js';

const THREE = await import(process.argv[2] ? pathToFileURL(process.argv[2]).href : 'three');
const room = {minX:-35.55,maxX:-15.15,minZ:-16.65,maxZ:15.65};
const cull = createTrainingBridgeOcclusion(THREE, {
  room, westWallX:-35.30, eastWallX:-15.60, floorY:16.875, springY:20.375,
  openingStart:-2.75, openingEnd:1.75
});
const camera = new THREE.PerspectiveCamera(58, 844/390, 0.1, 1200);
camera.position.set(-25,18.7,-.5);
camera.lookAt(-30,18.7,-.5);
assert.equal(cull(camera),true,'camera looking into the interior can skip the exterior bridge');
camera.lookAt(-15.6,18.7,-.5);
assert.equal(cull(camera),false,'looking through the door may show exterior');
camera.position.set(-15.85,18.7,-.5);
camera.lookAt(-30,18.7,-.5);
assert.equal(cull(camera),false,'near the doorway do not cull, regardless of heading');
camera.position.set(-25,22,-.5);
camera.lookAt(-30,18.7,-.5);
assert.equal(cull(camera),false,'high or clipped camera cannot claim occlusion');
const bridge = {visible:true};
assert.equal(renderWithOccludedBridge(bridge,true,()=>bridge.visible),false);
assert.equal(bridge.visible,true,'render-only optimization does not affect simulation');
assert.throws(()=>renderWithOccludedBridge(bridge,true,()=>{ throw Error('render error'); }));
assert.equal(bridge.visible,true,'restore visibility on render error');
assert.equal(renderWithOccludedBridge(bridge,false,()=>bridge.visible),true);
console.log('Bridge culling tests passed: doorway, interior, camera seam, high camera, visibility restoration.');
