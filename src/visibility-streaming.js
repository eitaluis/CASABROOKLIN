// Camera-driven static scenery streaming. No actors, collision volumes,
 // interactive objects, rooms or gameplay state are owned by this module.
export function createVisibilityStreaming({ THREE, camera, root, cellSize = 64 }) {
  const cells = new Map();
  const managed = new WeakSet();
  const ownedGeometry = new Map();
  const frustum = new THREE.Frustum();
  const projection = new THREE.Matrix4();
  const box = new THREE.Box3();
  const center = new THREE.Vector3();
  const extent = new THREE.Vector3();
  const cameraPosition = new THREE.Vector3();
  let lastScan = -Infinity;
  let lastEviction = -Infinity;
  let evictions = 0;
  let visibleCount = 0;

  // All direct children of this particular root are fixed urban scenery.
  // Leave lights, sky/clouds, broad land/water meshes and imported hierarchies
  // to the normal Three.js frustum culler; never evict shared resources.
  function indexChildren() {
    root.updateWorldMatrix(true, true);
    for (const child of [...root.children]) {
      if (managed.has(child)) continue;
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
        managed.add(group);
        root.add(group);
        cell = { group, bounds: new THREE.Box3(), padded: new THREE.Box3(),
          lastVisible: -Infinity, everVisible: false, evicted: false, meshes: [] };
        cells.set(key, cell);
      }
      managed.add(child);
      // Root and cell transforms are identity; attach also preserves world transforms.
      cell.group.attach(child);
      cell.bounds.union(box);
      cell.padded.copy(cell.bounds).expandByScalar(12);
      cell.meshes.push(child);
      const g = child.geometry;
      ownedGeometry.set(g, (ownedGeometry.get(g) || 0) + 1);
      cell.evicted = false;
    }
  }

  function update(time) {
    if (!root || !camera) return;
    if (time - lastScan > 3) {
      indexChildren();
      lastScan = time;
    }
    camera.updateMatrixWorld(true);
    camera.getWorldPosition(cameraPosition);
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projection);
    visibleCount = 0;
    for (const cell of cells.values()) {
      const distance = cell.bounds.distanceToPoint(cameraPosition);
      // Near cells stay ready in every direction, and the padded bounds avoid
      // popping at the edges of the screen during rapid turns.
      const visible = distance < 80 || frustum.intersectsBox(cell.padded);
      cell.group.visible = visible;
      if (visible) {
        cell.lastVisible = time;
        cell.everVisible = true;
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
        evictions++;
        budget--;
      }
      cell.evicted = cell.meshes.every(mesh => mesh.userData.visibilityGpuEvicted ||
        mesh.isInstancedMesh || mesh.isSkinnedMesh ||
        ownedGeometry.get(mesh.geometry) !== 1 ||
        !['BoxGeometry','CylinderGeometry','TubeGeometry','PlaneGeometry'].includes(mesh.geometry.type));
    }
    // Clear eviction markers only on cells that actually become relevant again.
    for (const cell of cells.values()) {
      if (cell.group.visible && !cell.evicted) {
        for (const mesh of cell.meshes) {
          if (mesh.userData.visibilityGpuEvicted) delete mesh.userData.visibilityGpuEvicted;
        }
      }
    }
  }

  return {
    update,
    getStatus: () => ({
      spatialCells: cells.size, visibleCells: visibleCount,
      hiddenCells: cells.size - visibleCount, gpuGeometryEvictions: evictions
    })
  };
}
