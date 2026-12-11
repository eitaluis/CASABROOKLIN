// Only the training room's east doorway can expose the distant exterior from
// the interior camera volume. Fall through near walls, the portal and above
// the wall spring, including the third-person camera swinging outside.
export function createTrainingBridgeOcclusion(THREE, { room, westWallX, eastWallX, floorY, springY, openingStart, openingEnd }) {
  const volume = new THREE.Box3(
    new THREE.Vector3(westWallX + .55, floorY + .2, room.minZ + .65),
    new THREE.Vector3(eastWallX - .55, springY - .15, room.maxZ - .65)
  );
  const doorway = new THREE.Box3(
    new THREE.Vector3(eastWallX - .6, floorY - .2, openingStart - .25),
    new THREE.Vector3(eastWallX + .65, floorY + 4, openingEnd + .25)
  );
  const frustum = new THREE.Frustum();
  const viewProjection = new THREE.Matrix4();
  const eye = new THREE.Vector3();
  return camera => {
    camera.updateWorldMatrix(true, false);
    eye.setFromMatrixPosition(camera.matrixWorld);
    if (!volume.containsPoint(eye)) return false;
    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(viewProjection);
    return !frustum.intersectsBox(doorway);
  };
}

export function renderWithOccludedBridge(bridge, cull, render) {
  if (!bridge?.visible || !cull) return render();
  bridge.visible = false;
  try { return render(); }
  finally { bridge.visible = true; }
}
