// Camera-driven static scenery streaming. No actors, collision volumes,
 // interactive objects, rooms or gameplay state are owned by this module.
export function createVisibilityStreaming({ THREE, camera, root, cellSize = 64 }) {
  const cells = new Map();
  const ownedGeometry = new Map();
  // All procedural meshes are created synchronously before this module starts.
  // Imported landmark groups are intentionally left to native frustum culling.
  const pending = root.children.filter(child => child.isMesh && child.geometry);
  let cursor = 0;
  for (const child of pending) {
    ownedGeometry.set(child.geometry, (ownedGeometry.get(child.geometry) || 0) + 1);
  }
  const frustum = new THREE.Frustum();
  const projection = new THREE.Matrix4();
  const box = new THREE.Box3();
  const center = new THREE.Vector3();
  const extent = new THREE.Vector3();
  const cameraPosition = new THREE.Vector3();
  let lastEviction = -Infinity;
  let evictions = 0;
  let visibleCount = 0;

  // All direct children of this particular root are fixed urban scenery.
  // Leave lights, sky/clouds, broad land/water meshes and imported hierarchies
  // to the normal Three.js frustum culler; never evict shared resources.
  function indexChildren() {
    // Bound CPU work per frame; never rescan thousands of completed objects.
    const end = Math.min(pending.length, cursor + 80);
    for (; cursor < end; cursor++) {
      const child = pending[cursor];
      if (!child.isMesh || !child.geometry || !child.visible ||
          /abóbada atmosférica|nuvem|cloud/i.test(child.name)) continue;
      box.setFromObject(child);
      if (box.isEmpty()) continue;
      box.getSize(extent);
      if (Math.max(extent.x, extent.z) > cellSize * 1.6 || extent.y > 230) continue;
      box.getCenter(center);
      const key = Math.floor(center.x / cellSize) + ':' + Math.floor(center.z / cellSize);
      let cell = cells.get(key);
      if (!cell) {
        const group = new THREE.Group();
        group.name = 'WaterfrontVisibilityCell:' + key;
        root.add(group);
        cell = { group, bounds: new THREE.Box3(), padded: new THREE.Box3(),
          lastVisible: -Infinity, everVisible: false, evicted: false, hasEvictions: false, meshes: [] };
        cells.set(key, cell);
      }
      // The cell transform is identity relative to the original root, so
      // reparenting preserves the child's exact local and world transforms.
      cell.group.add(child);
      cell.bounds.union(box);
      cell.padded.copy(cell.bounds).expandByScalar(12);
      cell.meshes.push(child);
      cell.evicted = false;
    }
  }

  function update(time, {distanceLimit=Infinity} = {}) {
    if (!root || !camera) return;
    if (cursor < pending.length) indexChildren();
    camera.updateMatrixWorld(true);
    camera.getWorldPosition(cameraPosition);
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projection);
    visibleCount = 0;
    for (const cell of cells.values()) {
      const distance = cell.bounds.distanceToPoint(cameraPosition);
      // Near cells stay ready in every direction, and the padded bounds avoid
      // popping at the edges of the screen during rapid turns.
      const visible = distance <= distanceLimit && (distance < 80 || frustum.intersectsBox(cell.padded));
      cell.group.visible = visible;
      if (visible) {
        cell.lastVisible = time;
        cell.everVisible = true;
        if (cell.hasEvictions) {
          for (const mesh of cell.meshes) delete mesh.userData.visibilityGpuEvicted;
          cell.hasEvictions = false;
        }
        cell.evicted = false;
        visibleCount++;
      }
    }
    // Free only the GPU buffers of unique, simple static geometries after a
    // sustained absence. CPU data survives and Three reuploads on next draw.
    // Never dispose materials, textures, instance buffers, GLB or actors here.
    if (time - lastEviction < 1) return;
    lastEviction = time;
    let budget = 12;
    for (const cell of cells.values()) {
      if (budget <= 0) break;
      if (cell.group.visible || !cell.everVisible || cell.evicted ||
          time - cell.lastVisible < 15 || cell.bounds.distanceToPoint(cameraPosition) < 160) continue;
      for (const mesh of cell.meshes) {
        if (budget <= 0) break;
        if (mesh.isInstancedMesh || mesh.isSkinnedMesh ||
            ownedGeometry.get(mesh.geometry) !== 1 || mesh.userData.visibilityGpuEvicted) continue;
        // Only primitive geometries created for this static scenery root.
        if (!['BoxGeometry','CylinderGeometry','TubeGeometry','PlaneGeometry'].includes(mesh.geometry.type)) continue;
        mesh.geometry.dispose();
        mesh.userData.visibilityGpuEvicted = true;
        cell.hasEvictions = true;
        evictions++;
        budget--;
      }
      cell.evicted = cell.meshes.every(mesh => mesh.userData.visibilityGpuEvicted ||
        mesh.isInstancedMesh || mesh.isSkinnedMesh ||
        ownedGeometry.get(mesh.geometry) !== 1 ||
        !['BoxGeometry','CylinderGeometry','TubeGeometry','PlaneGeometry'].includes(mesh.geometry.type));
    }

  }

  return {
    update,
    get indexed(){return cursor>=pending.length;},
    getStatus: () => ({
      spatialCells: cells.size, pendingMeshes: pending.length - cursor, visibleCells: visibleCount,
      hiddenCells: cells.size - visibleCount, gpuGeometryEvictions: evictions
    })
  };
}
