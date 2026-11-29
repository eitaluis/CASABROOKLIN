import * as THREE from 'three';

// Escudo inspirado na função defensiva da varinha descrita por Rick Riordan.
// A cúpula segmentada e o bloqueio omnidirecional são interpretações de gameplay.
export function createProtectionSystem({
  THREE: Three = THREE, scene, character, controller,
  canSpendEnergy = () => true, spendEnergy = () => true,
  energyCost = 18, duration = 3.4
}) {
  const heightScale = (character.height || 1.75) / 1.75;
  const radiusXZ = 1.08 * heightScale;
  const radiusY = 1.92 * heightScale;

  const root = new Three.Group();
  root.name = 'CarterSegmentedProtectiveDomeE3';
  root.visible = false;
  scene.add(root);

  // V2: meia presa achatada, curva e gravada. Relevo original inspirado
  // em varinhas apotropaicas; não reproduz nem declara hieróglifos canônicos.
  const wand = new Three.Group();
  wand.name = 'CarterApotropaicIvoryWandV2';
  wand.visible = false;
  scene.add(wand);
  const wandModel = new Three.Group();
  wandModel.position.y = 0.16 * heightScale;
  wand.add(wandModel);

  const ivory = new Three.MeshStandardMaterial({ color: 0xd9cdae, roughness: 0.82, metalness: 0 });
  const ivoryEdge = new Three.MeshStandardMaterial({ color: 0xb7a985, roughness: 0.9, metalness: 0 });
  const engraved = new Three.MeshStandardMaterial({ color: 0x928467, roughness: 0.92, metalness: 0 });

  const tuskShape = new Three.Shape();
  tuskShape.moveTo(-0.038, -0.16);
  tuskShape.quadraticCurveTo(-0.082, -0.035, -0.035, 0.095);
  tuskShape.quadraticCurveTo(0.015, 0.205, 0.145, 0.205);
  tuskShape.quadraticCurveTo(0.094, 0.12, 0.075, 0.035);
  tuskShape.quadraticCurveTo(0.052, -0.075, 0.035, -0.16);
  tuskShape.quadraticCurveTo(-0.002, -0.183, -0.038, -0.16);
  const tuskGeometry = new Three.ExtrudeGeometry(tuskShape, {
    depth: 0.022, bevelEnabled: true, bevelSegments: 3,
    bevelSize: 0.006, bevelThickness: 0.005, curveSegments: 20
  });
  const tuskMesh = new Three.Mesh(tuskGeometry, [ivory, ivoryEdge]);
  tuskMesh.name = 'FlattenedCurvedHippoIvoryHalfTusk';
  tuskMesh.position.z = -0.011;
  tuskMesh.castShadow = true;
  wandModel.add(tuskMesh);

  const wandEngravingGeometries = [];
  function addEngraving(points, radius = 0.0015) {
    const curve = new Three.CatmullRomCurve3(points.map(([x, y]) => new Three.Vector3(x, y, 0.013)));
    const geometry = new Three.TubeGeometry(curve, 22, radius, 5, false);
    const mesh = new Three.Mesh(geometry, engraved);
    mesh.name = 'IncisedProtectiveMotif';
    wandModel.add(mesh);
    wandEngravingGeometries.push(geometry);
  }
  addEngraving([[-0.022, -0.105], [-0.004, -0.065], [0.025, -0.035], [0.045, 0.005]]);
  addEngraving([[0.045, 0.005], [0.063, 0.048], [0.092, 0.078], [0.119, 0.105]]);
  addEngraving([[-0.015, 0.045], [0.014, 0.07], [0.045, 0.083], [0.074, 0.105]]);
  addEngraving([[0.019, -0.105], [0.032, -0.072], [0.047, -0.047], [0.062, -0.018]], 0.0011);

  // E3: cúpula elipsoidal de placas curvas independentes.
  const panels = [];
  const basePanelColor = new Three.Color(0x638eae);
  const hotPanelColor = new Three.Color(0xc7e7f5);
  const baseEdgeColor = new Three.Color(0x9ec4d8);
  function ellipsoidPoint(direction) {
    return new Three.Vector3(direction.x * radiusXZ, direction.y * radiusY, direction.z * radiusXZ);
  }
  function createPanel(theta, phi, angularRadius, index) {
    const center = new Three.Vector3(
      Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi)
    ).normalize();
    const tangentAzimuth = new Three.Vector3(-Math.sin(phi), 0, Math.cos(phi)).normalize();
    const tangentPolar = new Three.Vector3(
      Math.cos(theta) * Math.cos(phi), -Math.sin(theta), Math.cos(theta) * Math.sin(phi)
    ).normalize();
    const boundary = [];
    const positions = [...ellipsoidPoint(center).toArray()];
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i + Math.PI / 6;
      const direction = center.clone()
        .addScaledVector(tangentAzimuth, Math.cos(angle) * angularRadius)
        .addScaledVector(tangentPolar, Math.sin(angle) * angularRadius)
        .normalize();
      const point = ellipsoidPoint(direction);
      boundary.push(point);
      positions.push(...point.toArray());
    }
    const geometry = new Three.BufferGeometry();
    geometry.setAttribute('position', new Three.Float32BufferAttribute(positions, 3));
    const indices = [];
    for (let i = 0; i < 6; i++) indices.push(0, i + 1, ((i + 1) % 6) + 1);
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const material = new Three.MeshBasicMaterial({
      color: basePanelColor, transparent: true, opacity: 0,
      side: Three.DoubleSide, depthWrite: false
    });
    const mesh = new Three.Mesh(geometry, material);
    mesh.name = 'CarterDomePanel' + index;
    mesh.frustumCulled = false;
    root.add(mesh);
    const edgeGeometry = new Three.BufferGeometry().setFromPoints(boundary);
    const edgeMaterial = new Three.LineBasicMaterial({
      color: baseEdgeColor, transparent: true, opacity: 0, depthWrite: false
    });
    const outline = new Three.LineLoop(edgeGeometry, edgeMaterial);
    outline.name = 'CarterDomePanelEdge' + index;
    outline.frustumCulled = false;
    root.add(outline);
    panels.push({ mesh, outline, direction: center, theta, baseColor: basePanelColor.clone(), pulse: 0, baseOpacity: 0.105 });
  }

  const panelRings = [
    { theta: 0.20, count: 6, radius: 0.19 },
    { theta: 0.54, count: 10, radius: 0.17 },
    { theta: 0.88, count: 15, radius: 0.16 },
    { theta: 1.22, count: 18, radius: 0.16 },
    { theta: 1.48, count: 20, radius: 0.15 }
  ];
  let panelIndex = 0;
  for (const ring of panelRings) {
    for (let i = 0; i < ring.count; i++) {
      const phi = (Math.PI * 2 * i) / ring.count + (panelIndex % 2) * 0.035;
      createPanel(ring.theta, phi, ring.radius, panelIndex++);
    }
  }

  // Fecho superior da cúpula.
  const capPoints = [];
  const capCenter = new Three.Vector3(0, radiusY, 0);
  for (let i = 0; i < 6; i++) {
    const phi = (Math.PI * 2 * i) / 6;
    capPoints.push(ellipsoidPoint(new Three.Vector3(
      Math.sin(0.20) * Math.cos(phi), Math.cos(0.20), Math.sin(0.20) * Math.sin(phi)
    )));
  }
  const capPositions = [...capCenter.toArray()];
  for (const point of capPoints) capPositions.push(...point.toArray());
  const capGeometry = new Three.BufferGeometry();
  capGeometry.setAttribute('position', new Three.Float32BufferAttribute(capPositions, 3));
  capGeometry.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 1]);
  capGeometry.computeVertexNormals();
  const capMaterial = new Three.MeshBasicMaterial({
    color: 0x759fbd, transparent: true, opacity: 0, side: Three.DoubleSide, depthWrite: false
  });
  const cap = new Three.Mesh(capGeometry, capMaterial);
  cap.name = 'CarterDomeCrown';
  root.add(cap);

  const membraneGeometry = new Three.SphereGeometry(1, 30, 18, 0, Math.PI * 2, 0, Math.PI / 2);
  const membraneMaterial = new Three.MeshBasicMaterial({
    color: 0x426d8d, transparent: true, opacity: 0, side: Three.DoubleSide, depthWrite: false
  });
  const membrane = new Three.Mesh(membraneGeometry, membraneMaterial);
  membrane.name = 'CarterDomeInnerMembrane';
  membrane.scale.set(radiusXZ, radiusY, radiusXZ);
  membrane.renderOrder = -1;
  root.add(membrane);

  const baseRingGeometry = new Three.TorusGeometry(radiusXZ, 0.012 * heightScale, 8, 96);
  const baseRingMaterial = new Three.MeshBasicMaterial({
    color: 0xb0d2e4, transparent: true, opacity: 0, depthWrite: false
  });
  const baseRing = new Three.Mesh(baseRingGeometry, baseRingMaterial);
  baseRing.name = 'CarterDomeGroundRing';
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.018 * heightScale;
  baseRing.renderOrder = 10;
  root.add(baseRing);

  const impactGeometry = new Three.TorusGeometry(0.105 * heightScale, 0.009 * heightScale, 7, 42);
  const impacts = [];
  let active = false;
  let elapsed = 0;
  let cooldown = 0;

  function activate() {
    if (active || cooldown > 0) return { success: false, message: 'A proteção ainda está se dissipando.' };
    if (!canSpendEnergy(energyCost)) return { success: false, message: 'Energia insuficiente para erguer a proteção.' };
    if (!character.setProtectionPose?.(true)) {
      return { success: false, message: 'A postura defensiva de Carter ainda não está disponível.' };
    }
    if (!spendEnergy(energyCost)) {
      character.setProtectionPose?.(false);
      return { success: false, message: 'Não foi possível consumir a energia da proteção.' };
    }
    active = true;
    elapsed = 0;
    root.visible = true;
    wand.visible = true;
    capMaterial.opacity = 0;
    membraneMaterial.opacity = 0;
    baseRingMaterial.opacity = 0;
    for (const panel of panels) {
      panel.mesh.material.opacity = 0;
      panel.outline.material.opacity = 0;
      panel.pulse = 0;
    }
    return { success: true, message: 'Cúpula protetora ativada.' };
  }

  function addImpact(hit) {
    const player = controller.getPosition();
    const attacker = hit?.attacker?.clone?.();
    let direction = attacker
      ? attacker.sub(player).setY(0.12).normalize()
      : controller.getForward().clone().negate().setY(0.1).normalize();
    if (direction.lengthSq() < 0.001) direction.set(0, 0, 1);
    let nearest = panels[0];
    let nearestDot = -Infinity;
    for (const panel of panels) {
      const dot = panel.direction.dot(direction);
      if (dot > nearestDot) {
        nearestDot = dot;
        nearest = panel;
      }
    }
    if (nearest) nearest.pulse = 1;
    const point = ellipsoidPoint(direction);
    const normal = new Three.Vector3(
      point.x / (radiusXZ * radiusXZ),
      point.y / (radiusY * radiusY),
      point.z / (radiusXZ * radiusXZ)
    ).normalize();
    const ringMaterial = new Three.MeshBasicMaterial({
      color: 0xd3eefb, transparent: true, opacity: 0.95,
      blending: Three.AdditiveBlending, depthWrite: false
    });
    const ring = new Three.Mesh(impactGeometry, ringMaterial);
    ring.position.copy(point);
    ring.quaternion.setFromUnitVectors(new Three.Vector3(0, 0, 1), normal);
    ring.renderOrder = 12;
    root.add(ring);
    impacts.push({ ring, material: ringMaterial, elapsed: 0, duration: 0.48 });
  }

  function tryBlockHit(hit) {
    if (!active) return false;
    addImpact(hit);
    return true;
  }

  function update(dt) {
    cooldown = Math.max(0, cooldown - dt);
    if (active) {
      elapsed += dt;
      const playerPosition = controller.getPosition();
      root.position.set(playerPosition.x, playerPosition.y + 0.012, playerPosition.z);
      const handPosition = character.getHandWorldPosition?.('Right', new Three.Vector3())
        || playerPosition.clone().add(new Three.Vector3(0.28, 1.18, -0.2));
      const handQuaternion = character.getHandWorldQuaternion?.('Right', new Three.Quaternion())
        || new Three.Quaternion();
      wand.position.copy(handPosition);
      wand.quaternion.copy(handQuaternion);
      wand.rotateX(-0.16);
      wand.rotateY(Math.PI / 2);
      wand.scale.setScalar(heightScale);

      const buildDuration = 0.48;
      const fadeDuration = 0.34;
      const fade = Three.MathUtils.clamp((duration - elapsed) / fadeDuration, 0, 1);
      for (const panel of panels) {
        const delay = (1 - panel.theta / (Math.PI / 2)) * buildDuration;
        const reveal = Three.MathUtils.smoothstep(elapsed - delay, 0, 0.19);
        const targetOpacity = panel.baseOpacity * reveal * fade;
        panel.pulse = Math.max(0, panel.pulse - dt * 2.3);
        panel.mesh.material.opacity = targetOpacity + panel.pulse * 0.25;
        panel.mesh.material.color.copy(panel.baseColor).lerp(hotPanelColor, panel.pulse);
        panel.outline.material.opacity = 0.46 * reveal * fade + panel.pulse * 0.42;
      }
      const fullReveal = Three.MathUtils.smoothstep(elapsed, 0, buildDuration);
      capMaterial.opacity = 0.12 * fullReveal * fade;
      membraneMaterial.opacity = 0.026 * fullReveal * fade;
      baseRingMaterial.opacity = 0.58 * fullReveal * fade;
      baseRing.rotation.z += dt * 0.08;
    }

    for (let i = impacts.length - 1; i >= 0; i--) {
      const item = impacts[i];
      item.elapsed += dt;
      const progress = Three.MathUtils.clamp(item.elapsed / item.duration, 0, 1);
      item.ring.scale.setScalar(0.7 + progress * 1.85);
      item.material.opacity = (1 - progress) * 0.92;
      if (progress >= 1) {
        root.remove(item.ring);
        item.material.dispose();
        impacts.splice(i, 1);
      }
    }

    if (active && elapsed >= duration) {
      active = false;
      root.visible = false;
      wand.visible = false;
      cooldown = 0.48;
      character.setProtectionPose?.(false);
    }
  }

  return {
    activate,
    tryBlockHit,
    update,
    get isActive() { return active; },
    get energyCost() { return energyCost; },
    dispose() {
      root.removeFromParent();
      wand.removeFromParent();
      tuskGeometry.dispose();
      ivory.dispose();
      ivoryEdge.dispose();
      engraved.dispose();
      for (const geometry of wandEngravingGeometries) geometry.dispose();
      for (const panel of panels) {
        panel.mesh.geometry.dispose();
        panel.mesh.material.dispose();
        panel.outline.geometry.dispose();
        panel.outline.material.dispose();
      }
      capGeometry.dispose();
      capMaterial.dispose();
      membraneGeometry.dispose();
      membraneMaterial.dispose();
      baseRingGeometry.dispose();
      baseRingMaterial.dispose();
      impactGeometry.dispose();
      for (const item of impacts) item.material.dispose();
    }
  };
}
