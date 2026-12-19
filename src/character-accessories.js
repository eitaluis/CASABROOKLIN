import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

function roundedRect(width, height, radius) {
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const r = Math.min(radius, halfW, halfH);
  const shape = new THREE.Shape();
  shape.moveTo(-halfW + r, -halfH);
  shape.lineTo(halfW - r, -halfH);
  shape.quadraticCurveTo(halfW, -halfH, halfW, -halfH + r);
  shape.lineTo(halfW, halfH - r);
  shape.quadraticCurveTo(halfW, halfH, halfW - r, halfH);
  shape.lineTo(-halfW + r, halfH);
  shape.quadraticCurveTo(-halfW, halfH, -halfW, halfH - r);
  shape.lineTo(-halfW, -halfH + r);
  shape.quadraticCurveTo(-halfW, -halfH, -halfW + r, -halfH);
  return shape;
}

function softSatchelShape(width, height) {
  const w = width * 0.5;
  const h = height * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-w * 0.37, -h);
  shape.lineTo(w * 0.37, -h);
  shape.quadraticCurveTo(w * 0.51, -h, w * 0.50, -h * 0.70);
  shape.lineTo(w * 0.45, h * 0.68);
  shape.quadraticCurveTo(w * 0.44, h, w * 0.26, h);
  shape.lineTo(-w * 0.28, h);
  shape.quadraticCurveTo(-w * 0.47, h, -w * 0.48, h * 0.68);
  shape.lineTo(-w * 0.50, -h * 0.70);
  shape.quadraticCurveTo(-w * 0.51, -h, -w * 0.37, -h);
  return shape;
}

function extrudeShape(shape, depth, bevel) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSegments: 4,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 16
  });
  geometry.computeVertexNormals();
  return geometry;
}

function findBone(root, candidates) {
  const wanted = candidates.map(name => String(name).toLowerCase().replace(/[^a-z0-9]/g, ''));
  const found = new Map();
  root.traverse((node) => {
    if (!node.isBone) return;
    const name = String(node.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (wanted.includes(name) && !found.has(name)) found.set(name, node);
  });
  for (const candidate of wanted) {
    if (found.has(candidate)) return found.get(candidate);
  }
  return null;
}

function createSurfaceProjector(characterRoot) {
  const surfaces = [];
  characterRoot.traverse((node) => {
    if (node.isSkinnedMesh && node.geometry?.attributes?.position) surfaces.push(node);
  });

  // The approved Ara actor splits its garment, arms and face into submeshes.
  // For the strap and hip, use the actual clothing, never the moving bare arm.
  const clothing = surfaces.filter((mesh) => /shirt|trouser|epaulette/i.test(mesh.material?.name || ''));
  const strapSurfaces = clothing.length ? clothing : surfaces;
  const torsoSkin = surfaces.filter((mesh) => /^skin$/i.test(mesh.material?.name || ''));
  const torsoBoneIndices = new WeakMap();
  for (const mesh of torsoSkin) {
    torsoBoneIndices.set(mesh, new Set(mesh.skeleton.bones.flatMap((bone, i) =>
      /^(?:mixamorig)?(?:hips|spine\d*|neck|leftshoulder|rightshoulder)$/i.test(bone.name) ? [i] : []
    )));
  }

  function isTorsoSkinHit(hit) {
    if (!hit.face) return false;
    const allowed = torsoBoneIndices.get(hit.object);
    if (!allowed?.size) return false;
    const { skinIndex, skinWeight } = hit.object.geometry.attributes;
    if (!skinIndex || !skinWeight) return false;
    let supported = 0;
    for (const vertex of [hit.face.a, hit.face.b, hit.face.c]) {
      for (let slot = 0; slot < 4; ++slot) {
        if (allowed.has(skinIndex.getComponent(vertex, slot))) supported += skinWeight.getComponent(vertex, slot);
      }
    }
    return supported >= 2.05;
  }
  const raycaster = new THREE.Raycaster();
  const normalMatrix = new THREE.Matrix3();
  const inverseRoot = new THREE.Matrix4();

  function prepare() {
    characterRoot.updateMatrixWorld(true);
    for (const surface of surfaces) surface.skeleton?.update();
  }

  function project(point, outward, offset = 0.006, strap = false, prepared = false) {
    const fallbackNormal = outward.clone().normalize();
    if (!surfaces.length) {
      return {
        point: point.clone().addScaledVector(fallbackNormal, offset),
        normal: fallbackNormal,
        hit: false
      };
    }

    if (!prepared) prepare();

    const originLocal = point.clone().addScaledVector(fallbackNormal, 0.45);
    const originWorld = characterRoot.localToWorld(originLocal.clone());
    const directionWorld = fallbackNormal.clone()
      .transformDirection(characterRoot.matrixWorld)
      .negate()
      .normalize();

    raycaster.set(originWorld, directionWorld);
    raycaster.near = 0;
    raycaster.far = 0.95;
    const intersections = raycaster.intersectObjects(strap ? strapSurfaces : surfaces, false);
    let hit = intersections.find(item => item.face && item.distance <= 0.95);
    // The approved blue shirt and trousers leave a narrow waist seam. Skin
    // under that seam is eligible only when its weights belong to the torso,
    // never to the arms or hands that can enter the same ray.
    if (!hit && strap) hit = raycaster.intersectObjects(torsoSkin, false).find(isTorsoSkinHit);

    if (!hit) {
      return {
        point: point.clone().addScaledVector(fallbackNormal, offset),
        normal: fallbackNormal,
        hit: false
      };
    }

    let worldNormal;
    let binding = null;
    if (typeof hit.object.getVertexPosition === 'function') {
      const a = hit.object.getVertexPosition(hit.face.a, new THREE.Vector3()).applyMatrix4(hit.object.matrixWorld);
      const b = hit.object.getVertexPosition(hit.face.b, new THREE.Vector3()).applyMatrix4(hit.object.matrixWorld);
      const c = hit.object.getVertexPosition(hit.face.c, new THREE.Vector3()).applyMatrix4(hit.object.matrixWorld);
      worldNormal = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
      if (strap) {
        const bary = THREE.Triangle.getBarycoord(hit.point, a, b, c, new THREE.Vector3());
        if (bary) {
          binding = {
            mesh: hit.object,
            indices: [hit.face.a, hit.face.b, hit.face.c],
            bary,
            normalSign: worldNormal.dot(directionWorld) < 0 ? 1 : -1,
            offset
          };
        }
      }
    } else {
      worldNormal = hit.face.normal.clone()
        .applyMatrix3(normalMatrix.getNormalMatrix(hit.object.matrixWorld))
        .normalize();
    }

    inverseRoot.copy(characterRoot.matrixWorld).invert();
    const localNormal = worldNormal.clone().transformDirection(inverseRoot).normalize();
    if (localNormal.dot(fallbackNormal) < 0) localNormal.negate();

    const localPoint = characterRoot.worldToLocal(hit.point.clone());
    localPoint.addScaledVector(localNormal, offset);

    return { point: localPoint, normal: localNormal, hit: true, binding };
  }

  return { project, prepare, surfaceCount: surfaces.length };
}

function makeFitStrip(count) {
  const position = new THREE.BufferAttribute(new Float32Array(count * 6), 3);
  position.setUsage(THREE.DynamicDrawUsage);
  const indices = [];
  for (let i = 0; i < count - 1; ++i) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', position);
  geometry.setIndex(indices);
  return geometry;
}

export function createCarterAccessories({ characterRoot, height = 1.75, lowMemory = false }) {
  const unit = height / 1.75;

  // Innerscene's approved body dimensions at the agreed 0.88 scale:
  // 230 x 86 x 180 mm -> approximately 202 x 76 x 158 mm.
  const bagWidth = 0.202 * unit;
  const bagHeight = 0.158 * unit;
  const bagDepth = 0.076 * unit;
  const strapWidth = 0.022 * unit;

  const geometries = new Set();
  const materials = new Set();

  const leather = new THREE.MeshStandardMaterial({
    color: 0x80502f,
    roughness: 0.88,
    metalness: 0.01
  });
  const leatherDark = new THREE.MeshStandardMaterial({
    color: 0x593820,
    roughness: 0.9,
    metalness: 0.01
  });
  const leatherLight = new THREE.MeshStandardMaterial({
    color: 0x98643c,
    roughness: 0.86,
    metalness: 0.01
  });
  const stitching = new THREE.MeshStandardMaterial({
    color: 0xc9a477,
    roughness: 0.8
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb68a42,
    roughness: 0.38,
    metalness: 0.62
  });
  const brassHighlight = new THREE.MeshStandardMaterial({
    color: 0xd7b56e,
    roughness: 0.34,
    metalness: 0.68
  });
  const strapMaterial = new THREE.MeshStandardMaterial({
    color: 0x70472a,
    roughness: 0.88,
    metalness: 0.01,
    side: THREE.DoubleSide
  });

  [leather, leatherDark, leatherLight, stitching, brass, brassHighlight, strapMaterial]
    .forEach(material => materials.add(material));

  const bagRoot = new THREE.Group();
  bagRoot.name = 'CarterBagRigAnchor';
  const strapRoot = new THREE.Group();
  strapRoot.name = 'CarterSurfaceBoundStrap';
  const necklaceRoot = new THREE.Group();
  necklaceRoot.name = 'CarterNecklaceRigAnchor';

  // Build every accessory in Carter's model-local coordinate system first.
  // Reparenting to bones happens only after the geometry is complete, so
  // Object3D.attach() preserves the designed rest-pose position.
  characterRoot.add(bagRoot, strapRoot, necklaceRoot);
  characterRoot.updateMatrixWorld(true);

  const hipsBone = findBone(characterRoot, ['Hips', 'mixamorigHips', 'Hip']);
  const chestBone = findBone(characterRoot, ['Spine2', 'mixamorigSpine2', 'Spine1', 'mixamorigSpine1', 'Chest', 'Spine']);
  const surface = createSurfaceProjector(characterRoot);

  function addMesh(geometry, material, parent, name) {
    geometries.add(geometry);
    if (Array.isArray(material)) material.forEach(item => materials.add(item));
    else materials.add(material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addTube(curve, radius, material, parent, name, tubularSegments = 40) {
    return addMesh(
      new THREE.TubeGeometry(curve, tubularSegments, radius, 8, false),
      material,
      parent,
      name
    );
  }

  // The satchel is seated on the right posterior hip. The side-facing body
  // starts at the fitted body surface and extrudes outward, not into the pelvis.
  const hipOutward = new THREE.Vector3(-0.95, 0, -0.31).normalize();
  const bagAnchorFit = surface.project(
    new THREE.Vector3(-0.205 * unit, 0.449 * height, -0.086 * unit),
    hipOutward,
    0.013 * unit,
    true
  );

  const bagPivot = new THREE.Group();
  bagPivot.name = 'CarterRightHipSatchelPivot';
  const bagProcedural = new THREE.Group();
  bagProcedural.name = 'CarterSatchelProceduralFallback';
  bagPivot.add(bagProcedural);
  bagPivot.position.copy(bagAnchorFit.point);
  const bagFacingYaw = Math.atan2(hipOutward.x, hipOutward.z);
  bagPivot.rotation.set(0, bagFacingYaw, -0.055);
  bagRoot.add(bagPivot);

  const bodyGeometry = extrudeShape(softSatchelShape(bagWidth, bagHeight), bagDepth, 0.011 * unit);
  addMesh(bodyGeometry, leather, bagProcedural, 'CarterSoftSatchelBody');

  const gusset = addMesh(
    new THREE.BoxGeometry(0.012 * unit, bagHeight * 0.78, bagDepth * 0.88),
    leatherDark,
    bagProcedural,
    'CarterSatchelSoftGusset'
  );
  gusset.position.set(-bagWidth * 0.475, 0, bagDepth * 0.49);

  const flapWidth = bagWidth * 0.96;
  const flapHeight = bagHeight * 0.43;
  const flap = addMesh(
    extrudeShape(roundedRect(flapWidth, flapHeight, 0.028 * unit), bagDepth * 0.17, 0.004 * unit),
    leatherDark,
    bagProcedural,
    'CarterSatchelSoftFlap'
  );
  flap.position.set(0, bagHeight * 0.275, bagDepth * 0.91);

  const pocketWidth = bagWidth * 0.52;
  const pocketHeight = bagHeight * 0.25;
  const frontPocket = addMesh(
    extrudeShape(roundedRect(pocketWidth, pocketHeight, 0.022 * unit), 0.007 * unit, 0.003 * unit),
    leatherLight,
    bagProcedural,
    'CarterSatchelRoundedPocket'
  );
  frontPocket.position.set(0, -bagHeight * 0.24, bagDepth * 0.94);

  const pocketSeam = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-pocketWidth * 0.38, -bagHeight * 0.24, bagDepth * 1.10),
    new THREE.Vector3(0, -bagHeight * 0.24, bagDepth * 1.10),
    new THREE.Vector3(pocketWidth * 0.38, -bagHeight * 0.24, bagDepth * 1.10)
  ]);
  addTube(pocketSeam, 0.0011 * unit, stitching, bagProcedural, 'CarterSatchelPocketStitch', 24);

  for (const [index, x] of [-0.052, 0.052].entries()) {
    const snap = addMesh(
      new THREE.SphereGeometry(0.0048 * unit, 12, 8),
      brassHighlight,
      bagProcedural,
      'CarterSatchelBrassSnap' + index
    );
    snap.scale.set(1, 1, 0.45);
    snap.position.set(x * unit, bagHeight * 0.105, bagDepth * 1.08);
  }

  const bagRings = [-1, 1].map((side) => {
    const marker = new THREE.Object3D();
    marker.name = side > 0 ? 'CarterSatchelFrontRingAnchor' : 'CarterSatchelRearRingAnchor';
    marker.position.set(side * bagWidth * 0.413, bagHeight * 0.42, bagDepth * 0.47);
    bagPivot.add(marker);
    const ring = addMesh(
      new THREE.TorusGeometry(0.009 * unit, 0.0018 * unit, 7, 18),
      brass,
      bagProcedural,
      'CarterSatchelAttachmentRing'
    );
    ring.rotation.y = Math.PI / 2;
    ring.position.copy(marker.position);
    return marker;
  });
  bagPivot.userData.assetState = 'loading';
  let disposed = false;
  const assetTextures = new Set();
  function trackSourceAssets(source) {
    source.traverse((node) => {
      if (!node.isMesh) return;
      geometries.add(node.geometry);
      for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
        if (!material) continue;
        materials.add(material);
        for (const item of Object.values(material)) if (item?.isTexture) assetTextures.add(item);
      }
    });
  }

  // A bolsa aprovada da Innerscene entra como malha PBR real; sua alça original
  // é desligada porque a fita do Carter é refeita em duas partes, projetada no
  // tórax e na lateral do quadril, e presa aos ossos correspondentes.
  const approvedBagUrl = new URL(lowMemory ? '../assets/models/carter/innerscene-crossbody-bag-mobile.glb?v=1024-01' : '../assets/models/carter/innerscene-crossbody-bag.glb', import.meta.url).href;
  const bagLoader = new GLTFLoader();
  bagLoader.load(
    approvedBagUrl,
    (gltf) => {
      const sourceBag = gltf.scene;
      // The exported GLB is already Y-up, with the broad flap in +Z.
      // Blender source axes must not be applied again to these exported vertices.
      if (disposed) {
        trackSourceAssets(sourceBag);
        geometries.forEach(geometry => geometry.dispose());
        materials.forEach(material => material.dispose());
        assetTextures.forEach(texture => texture.dispose());
        geometries.clear();
        materials.clear();
        assetTextures.clear();
        return;
      }
      sourceBag.name = 'InnersceneCrossbodyBagBody';
      sourceBag.scale.setScalar(0.88 * unit);
      trackSourceAssets(sourceBag);
      let removedSourceStrap = false;
      sourceBag.traverse((node) => {
        const name = String(node.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (name === 'shoulderstrap' || name.includes('shoulderstrap')) {
          node.visible = false;
          removedSourceStrap = true;
        }
      });
      sourceBag.updateMatrixWorld(true);
      // Box3.setFromObject() also includes hidden meshes. The discarded long
      // source strap must not change the hip clearance or shift the leather body.
      const sourceBounds = new THREE.Box3();
      const meshBounds = new THREE.Box3();
      sourceBag.traverseVisible((node) => {
        if (!node.isMesh || !node.geometry) return;
        if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
        sourceBounds.union(meshBounds.copy(node.geometry.boundingBox).applyMatrix4(node.matrixWorld));
      });
      const sourceCenter = sourceBounds.getCenter(new THREE.Vector3());
      // The body is centered laterally and vertically; its rear face starts at
      // the fitted skin anchor, so the leather volume sits outside the pelvis.
      sourceBag.position.sub(sourceCenter);
      sourceBag.position.z = -sourceBounds.min.z;
      sourceBag.traverse((node) => {
        if (!node.isMesh) return;
        node.castShadow = true;
        node.receiveShadow = true;
        if (node.material) {
          const map = node.material.map;
          if (map) map.anisotropy = Math.max(map.anisotropy || 1, lowMemory?2:8);
        }
      });
      bagPivot.add(sourceBag);
      // Ring centroids inspected in the brass primitive of the approved GLB.
      // In source coordinates they are at x ±.0949, y .168, z 0.
      bagRings.forEach((marker, i) => {
        marker.position.set((i ? 1 : -1) * 0.0949, 0.168239, 0);
        marker.position.multiplyScalar(0.88 * unit).add(sourceBag.position);
      });
      bagProcedural.visible = false;
      bagPivot.userData.assetState = 'loaded';
      bagPivot.userData.assetSource = approvedBagUrl;
      bagPivot.userData.sourceStrapRemoved = removedSourceStrap;
    },
    undefined,
    (error) => {
      if (disposed) return;
      bagPivot.userData.assetState = 'fallback';
      console.warn('CASABROOKLIN: a bolsa CC0 da Innerscene não carregou; mantendo o modelo procedural com alça ajustada.', error);
    }
  );

  // One uninterrupted front-and-back strap. Initial raycasts bind the strip
  // to clothing triangles; each frame deforms the cached barycentric samples
  // using the same skin matrices as Carter, without per-frame raycasting.
  const strapPath = [
    // x (character units), y (height fractions), z, preferred outward normal
    [-0.181, 0.484, 0.063, -0.76, 0, 0.65],
    [-0.148, 0.520, 0.103, -0.46, 0, 0.89],
    [-0.102, 0.572, 0.167, -0.15, 0, 0.99],
    [-0.028, 0.638, 0.167, 0, 0, 1],
    [ 0.066, 0.729, 0.170, 0, 0, 1],
    [ 0.127, 0.792, 0.156, 0, 0.17, 0.98],
    [ 0.144, 0.830, 0.100, 0, 0.46, 0.89],
    [ 0.147, 0.852, 0.046, 0, 1, 0],
    [ 0.146, 0.843,-0.017, 0, 0.86,-0.51],
    [ 0.135, 0.807,-0.098, 0, 0.38,-0.92],
    [ 0.090, 0.748,-0.142, 0, 0.05,-1],
    [ 0.019, 0.670,-0.155, 0, 0,-1],
    [-0.078, 0.569,-0.169,-0.11, 0,-0.99],
    [-0.135, 0.522,-0.129,-0.46, 0,-0.89],
    [-0.181, 0.479,-0.126,-0.74, 0,-0.67]
  ];
  const strapPositions = strapPath.map(([x, y, z]) => new THREE.Vector3(x * unit, y * height, z * unit));
  const strapDirections = strapPath.map(([, , , x, y, z]) => new THREE.Vector3(x, y, z).normalize());
  const strapGuide = new THREE.CatmullRomCurve3(strapPositions, false, 'centripetal');
  const strapBindingCount = 43;
  const samples = [];
  const proximal = chestBone || characterRoot;
  const distal = hipsBone || characterRoot;
  surface.prepare();
  for (let i = 0; i < strapBindingCount; ++i) {
    const t = i / (strapBindingCount - 1);
    const index = t * (strapDirections.length - 1);
    const a = Math.floor(index);
    const outward = strapDirections[a].clone().lerp(strapDirections[Math.min(a + 1, strapDirections.length - 1)], index - a).normalize();
    const guess = strapGuide.getPoint(t);
    const fit = surface.project(guess, outward, 0.011 * unit, true, true);
    const bone = guess.y >= height * 0.58 ? proximal : distal;
    const invBone = new THREE.Matrix4().copy(bone.matrixWorld).invert();
    samples.push({
      binding: fit.binding,
      bone,
      before: -1,
      after: -1,
      fallbackPoint: characterRoot.localToWorld(fit.point.clone()).applyMatrix4(invBone),
      fallbackNormal: fit.normal.clone().transformDirection(characterRoot.matrixWorld).transformDirection(invBone)
    });
  }

  // Bridge any small seam not covered by either material using the nearest
  // bound samples. Avoid projecting an unmatched point into a floating kink.
  samples.forEach((sample, i) => {
    if (sample.binding) return;
    let before = i - 1;
    let after = i + 1;
    while (before >= 0 && !samples[before].binding) --before;
    while (after < samples.length && !samples[after].binding) ++after;
    if (before >= 0 && after < samples.length) {
      sample.before = before;
      sample.after = after;
    }
  });

  const stripCount = strapBindingCount + 4;
  const strapMesh = addMesh(makeFitStrip(stripCount), strapMaterial, strapRoot, 'CarterBagStrap');
  const strapThread = stitching.clone();
  strapThread.side = THREE.DoubleSide;
  const leftStitch = addMesh(makeFitStrip(stripCount), strapThread, strapRoot, 'CarterBagStrapStitchLeft');
  const rightStitch = addMesh(makeFitStrip(stripCount), strapThread, strapRoot, 'CarterBagStrapStitchRight');
  for (const mesh of [strapMesh, leftStitch, rightStitch]) mesh.frustumCulled = false;
  strapMesh.userData.fit = {
    samples: strapBindingCount,
    clothingBindings: samples.filter(sample => sample.binding).length
  };

  const adjuster = addMesh(
    new THREE.BoxGeometry(0.032 * unit, 0.010 * unit, 0.003 * unit),
    brass,
    strapRoot,
    'CarterBagStrapAdjuster'
  );
  const positions = Array.from({ length: stripCount }, () => new THREE.Vector3());
  const normals = positions.map(() => new THREE.Vector3());
  const inverse = new THREE.Matrix4();
  const normalMatrix = new THREE.Matrix3();
  const relative = new THREE.Matrix4();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const tangent = new THREE.Vector3(), side = new THREE.Vector3(), lastSide = new THREE.Vector3();
  const raised = new THREE.Vector3(), vertex = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const adjusterIndex = Math.round(stripCount * 0.38);

  function writePair(attribute, index, center, centerOffset, halfWidth) {
    vertex.copy(center).addScaledVector(side, centerOffset - halfWidth);
    attribute.setXYZ(index * 2, vertex.x, vertex.y, vertex.z);
    vertex.copy(center).addScaledVector(side, centerOffset + halfWidth);
    attribute.setXYZ(index * 2 + 1, vertex.x, vertex.y, vertex.z);
  }

  function updateStrap() {
    // Update the ancestor movement transform, then run SkinnedMesh's
    // updateMatrixWorld override so attached bind inverses are current too.
    characterRoot.updateWorldMatrix(true, false);
    characterRoot.updateMatrixWorld(true);
    inverse.copy(characterRoot.matrixWorld).invert();

    samples.forEach((sample, i) => {
      const position = positions[i + 2];
      const normal = normals[i + 2];
      if (sample.binding) {
        const { mesh, indices, bary, normalSign, offset } = sample.binding;
        relative.multiplyMatrices(inverse, mesh.matrixWorld);
        mesh.getVertexPosition(indices[0], a).applyMatrix4(relative);
        mesh.getVertexPosition(indices[1], b).applyMatrix4(relative);
        mesh.getVertexPosition(indices[2], c).applyMatrix4(relative);
        position.copy(a).multiplyScalar(bary.x).addScaledVector(b, bary.y).addScaledVector(c, bary.z);
        normal.subVectors(b, a).cross(c.sub(a)).normalize().multiplyScalar(normalSign);
        position.addScaledVector(normal, offset);
      } else {
        relative.multiplyMatrices(inverse, sample.bone.matrixWorld);
        position.copy(sample.fallbackPoint).applyMatrix4(relative);
        normalMatrix.getNormalMatrix(relative);
        normal.copy(sample.fallbackNormal).applyMatrix3(normalMatrix).normalize();
      }
    });

    samples.forEach(({ before, after }, i) => {
      if (before < 0 || after < 0) return;
      const fraction = (i - before) / (after - before);
      normals[i + 2].copy(normals[before + 2]).lerp(normals[after + 2], fraction).normalize();
      positions[i + 2].copy(positions[before + 2]).lerp(positions[after + 2], fraction)
        .addScaledVector(normals[i + 2], 0.007 * unit);
    });

    // The shortest unsupported portions are the local bridges to the real
    // rings. They track bag sway as well, so the strap never breaks at the hip.
    positions[0].setFromMatrixPosition(bagRings[1].matrixWorld).applyMatrix4(inverse);
    positions[stripCount - 1].setFromMatrixPosition(bagRings[0].matrixWorld).applyMatrix4(inverse);
    normals[0].copy(normals[2]);
    normals[1].copy(normals[2]);
    normals[stripCount - 2].copy(normals[stripCount - 3]);
    normals[stripCount - 1].copy(normals[stripCount - 3]);
    positions[1].copy(positions[0]).lerp(positions[2], 0.55).addScaledVector(normals[1], 0.006 * unit);
    positions[stripCount - 2].copy(positions[stripCount - 1]).lerp(positions[stripCount - 3], 0.55)
      .addScaledVector(normals[stripCount - 2], 0.006 * unit);

    lastSide.set(0, 0, 0);
    const leatherPosition = strapMesh.geometry.attributes.position;
    const leftPosition = leftStitch.geometry.attributes.position;
    const rightPosition = rightStitch.geometry.attributes.position;
    for (let i = 0; i < stripCount; ++i) {
      const point = positions[i];
      const normal = normals[i];
      tangent.subVectors(positions[Math.min(i + 1, stripCount - 1)], positions[Math.max(0, i - 1)]).normalize();
      side.crossVectors(tangent, normal).normalize();
      if (side.lengthSq() < 0.1) side.copy(lastSide.lengthSq() ? lastSide : a.set(1, 0, 0));
      if (side.dot(lastSide) < 0) side.negate();
      lastSide.copy(side);
      writePair(leatherPosition, i, point, 0, strapWidth * 0.5);
      raised.copy(point).addScaledVector(normal, 0.0013 * unit);
      writePair(leftPosition, i, raised, -strapWidth * 0.34, 0.00085 * unit);
      writePair(rightPosition, i, raised, strapWidth * 0.34, 0.00085 * unit);
      if (i === adjusterIndex) {
        adjuster.position.copy(raised);
        // The orthogonal third axis avoids changing the box's scale as the
        // tangent departs slightly from the interpolated clothing normal.
        adjuster.quaternion.setFromRotationMatrix(basis.makeBasis(side, tangent, a.crossVectors(side, tangent).normalize()));
      }
    }
    for (const mesh of [strapMesh, leftStitch, rightStitch]) {
      mesh.geometry.attributes.position.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    }
  }

  // The pendant design is preserved. The chain is projected onto the real
  // shirt surface, while its root follows the upper torso rather than a guessed offset.
  const rawNecklacePoints = [
    new THREE.Vector3(-0.105 * unit, 0.86 * height, 0.125 * unit),
    new THREE.Vector3(-0.092 * unit, 0.795 * height, 0.155 * unit),
    new THREE.Vector3(-0.045 * unit, 0.735 * height, 0.17 * unit),
    new THREE.Vector3(0, 0.695 * height, 0.175 * unit),
    new THREE.Vector3(0.045 * unit, 0.735 * height, 0.17 * unit),
    new THREE.Vector3(0.092 * unit, 0.795 * height, 0.155 * unit),
    new THREE.Vector3(0.105 * unit, 0.86 * height, 0.125 * unit)
  ];
  const necklaceOutwardDirections = [
    new THREE.Vector3(-0.45, 0.18, 0.88).normalize(),
    new THREE.Vector3(-0.34, 0.08, 0.94).normalize(),
    new THREE.Vector3(-0.16, 0.02, 0.99).normalize(),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(0.16, 0.02, 0.99).normalize(),
    new THREE.Vector3(0.34, 0.08, 0.94).normalize(),
    new THREE.Vector3(0.45, 0.18, 0.88).normalize()
  ];
  const necklaceFit = rawNecklacePoints.map((point, index) =>
    surface.project(point, necklaceOutwardDirections[index], 0.005 * unit)
  );
  const necklaceCurve = new THREE.CatmullRomCurve3(
    necklaceFit.map(item => item.point),
    false,
    'centripetal'
  );
  addTube(necklaceCurve, 0.0027 * unit, brassHighlight, necklaceRoot, 'CarterMedallionChain', 56);

  const pendantPivot = new THREE.Group();
  pendantPivot.name = 'CarterGoldMedallionPivot';
  pendantPivot.position.copy(necklaceFit[3].point);
  pendantPivot.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 0, 1),
    necklaceFit[3].normal.clone().normalize()
  );
  necklaceRoot.add(pendantPivot);

  const medallion = addMesh(
    new THREE.CylinderGeometry(0.032 * unit, 0.032 * unit, 0.008 * unit, 32),
    brass,
    pendantPivot,
    'CarterGoldMedallion'
  );
  medallion.rotation.x = Math.PI / 2;

  const medallionOuter = addMesh(
    new THREE.TorusGeometry(0.030 * unit, 0.0025 * unit, 8, 32),
    brassHighlight,
    pendantPivot,
    'CarterGoldMedallionRim'
  );
  medallionOuter.position.z = 0.005 * unit;

  const medallionInner = addMesh(
    new THREE.TorusGeometry(0.020 * unit, 0.0012 * unit, 6, 28),
    brassHighlight,
    pendantPivot,
    'CarterGoldMedallionInnerRim'
  );
  medallionInner.position.z = 0.006 * unit;

  const ankhLoop = addMesh(
    new THREE.TorusGeometry(0.006 * unit, 0.0015 * unit, 6, 14),
    brassHighlight,
    pendantPivot,
    'CarterMedallionAnkhLoop'
  );
  ankhLoop.position.set(0, 0.006 * unit, 0.009 * unit);

  const ankhStem = addMesh(
    new THREE.BoxGeometry(0.003 * unit, 0.014 * unit, 0.002 * unit),
    brassHighlight,
    pendantPivot,
    'CarterMedallionAnkhStem'
  );
  ankhStem.position.set(0, -0.003 * unit, 0.009 * unit);

  const ankhBar = addMesh(
    new THREE.BoxGeometry(0.010 * unit, 0.003 * unit, 0.002 * unit),
    brassHighlight,
    pendantPivot,
    'CarterMedallionAnkhBar'
  );
  ankhBar.position.set(0, 0.001 * unit, 0.009 * unit);

  // Rigid parts follow their anatomical pivots. The ribbon follows the
  // skin-deformed triangles directly in model-local space.
  characterRoot.updateMatrixWorld(true);
  if (hipsBone) {
    hipsBone.attach(bagRoot);
  }
  if (chestBone) {
    chestBone.attach(necklaceRoot);
  }

  updateStrap();

  let elapsed = 0;
  function update(delta, speed = 0) {
    elapsed += delta;
    const gait = THREE.MathUtils.clamp(speed / 4.2, 0, 1);
    bagPivot.rotation.x = Math.sin(elapsed * (3.4 + gait * 3.0)) * gait * 0.012;
    bagPivot.rotation.z = -0.055 + Math.cos(elapsed * (3.8 + gait * 3.3)) * (0.002 + gait * 0.018);
    updateStrap();
  }

  function dispose() {
    bagRoot.removeFromParent();
    disposed = true;
    strapRoot.removeFromParent();
    necklaceRoot.removeFromParent();
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    geometries.clear();
    materials.clear();
    assetTextures.forEach(texture => texture.dispose());
    assetTextures.clear();
  }

  return {
    root: bagRoot,
    update,
    dispose,
    attachment: 'bag-' + (hipsBone ? 'hips:' + hipsBone.name : 'model-root')
      + '; strap-clothing-' + strapMesh.userData.fit.clothingBindings + '/' + strapBindingCount
      + '; necklace-' + (chestBone ? chestBone.name : 'model-root')
      + '; surface-fit-' + surface.surfaceCount + '-skinned-meshes'
  };
}
