import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

// Leopard asset by vinish.dev, CC BY 4.0.
// The source publishes GLB in metres, +Y up, facing +Z, paws at y=0.
const LEOPARD_URLS = [
  './assets/models/leopard-vinish.glb?v=casabrooklin-leopard-20261128a'
];
const LEOPARD_CREDIT = '"Leopard" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0';

export function createStaffLeopard({
  THREE,
  scene,
  colliders = [],
  addInteractable = () => {},
  removeInteractable = () => {},
  getTargets = () => [],
  attackTarget = () => null,
  onPickup = () => false,
  onMessage = () => {}
}) {
  const loader = new GLTFLoader();
  const up = new THREE.Vector3(0, 1, 0);
  let sourceScene = null;
  let sourceClips = [];
  let loadState = 'loading';
  let loadError = null;
  let state = 'idle';
  let stateTime = 0;
  let staff = null;
  let staffInteractable = null;
  let flight = null;
  let leopard = null;
  let mixer = null;
  let actions = {};
  let activeAction = null;
  let target = null;
  let attackTime = 0;
  let attackResolved = false;
  let attackCooldown = 0;
  let floorY = 0;
  let lastDirection = new THREE.Vector3(0, 0, 1);
  let summonZone = null;
  let summonBounds = null;
  let loadAttemptIndex = 0;
  let disposed = false;
  const reveal = { value: 1 };
  let spellVfx = null;
  let revealRoarPlayed = false;

  // Original Three.js adaptation of the approved emissive-dissolve direction.
  // The alpha threshold changes the silhouette without moving skeletal joints.
  function addEmissiveDissolve(material) {
    if (!material.isMeshStandardMaterial || material.userData.staffDissolve) return;
    material.userData.staffDissolve = true;
    const baseCompile = material.onBeforeCompile;
    const baseKey = material.customProgramCacheKey();
    material.onBeforeCompile = function(shader, renderer) {
      baseCompile.call(this, shader, renderer);
      shader.uniforms.staffReveal = reveal;
      shader.vertexShader = 'varying vec3 vStaffRevealPos;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nvStaffRevealPos = position;'
      );
      shader.fragmentShader = `
        uniform float staffReveal;
        varying vec3 vStaffRevealPos;
        float staffGlyphNoise(vec3 p) {
          p = fract(p * vec3(0.1031, 0.1030, 0.0973));
          p += dot(p, p.yxz + 33.33);
          return fract((p.x + p.y) * p.z);
        }
        ` + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
          #include <emissivemap_fragment>
          if (staffReveal < 0.999) {
            if (staffReveal <= 0.001) discard;
            vec3 p = vStaffRevealPos;
            float field = staffGlyphNoise(floor(p * 125.0)) * 0.36
                          + staffGlyphNoise(floor(p * 19.0)) * 0.37
                          + clamp(p.y / 0.85, 0.0, 1.0) * 0.27;
            float cut = (1.0 - staffReveal) * 1.14 - 0.06;
            if (field < cut) discard;
            float rim = 1.0 - smoothstep(0.0, 0.082, field - cut);
            totalEmissiveRadiance += rim * vec3(2.85, 1.43, 0.31);
          }
        `);
    };
    material.customProgramCacheKey = () => baseKey + ':staff-emissive-dissolve-v1';
    material.needsUpdate = true;
  }

  function ensureSpellVfx() {
    if (spellVfx) return;
    const count = 28;
    const positions = new Float32Array(count * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    const sparksMaterial = new THREE.PointsMaterial({
      color: 0xffcf70, size: 0.093, opacity: 0, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false
    });
    const smokeMaterial = new THREE.SpriteMaterial({color:0xbd854e,opacity:0,transparent:true,depthWrite:false});
    const sparks = new THREE.Points(geo, sparksMaterial);
    sparks.name = 'Faíscas do cajado';
    sparks.frustumCulled = false;
    const smoke = new THREE.Sprite(smokeMaterial);
    smoke.name = 'Poeira do cajado';
    smoke.position.y = 0.2;
    const group = new THREE.Group();
    group.name='Transição cajado-leopardo';
    group.visible=false;
    group.add(sparks, smoke);
    scene.add(group);
    spellVfx = {group, sparks, smoke, positions, count};
    const textureLoader = new THREE.TextureLoader();
    for (const [file, material] of [['kenney-spark-07.png.b64',sparksMaterial],['kenney-smoke-03.png.b64',smokeMaterial]]) {
      // These CC0 sprites were already vendored for HA-DI. No new external fetch.
      fetch(new URL('../assets/vfx/' + file, import.meta.url))
        .then(response => response.ok ? response.text() : null)
        .then(base64 => {
          if (!base64 || disposed) return;
          textureLoader.load('data:image/png;base64,' + base64.trim(), texture => {
            if (disposed) { texture.dispose(); return; }
            texture.colorSpace = THREE.SRGBColorSpace;
            material.map = texture;
            material.needsUpdate = true;
          }, undefined, () => {});
        }).catch(() => {});
    }
    return spellVfx;
  }

  function showSpellVfx(position, progress, phase) {
    if (!spellVfx) return;
    const {group,sparks,smoke,positions,count} = spellVfx;
    const flightTrail = phase === 'flight';
    const reverse = phase === 'return';
    const pulse = flightTrail ? 0.52 : Math.sin(Math.PI * progress);
    group.visible = pulse > 0.02;
    if (!group.visible) return;
    group.position.copy(position);
    const age = reverse ? 1 - progress : progress;
    const radius = flightTrail ? 0.13 : 0.20 + 0.75 * age;
    for (let j = 0; j < count; j++) {
      const theta = j * 2.399963 + age * 4.1;
      const spread = radius * (0.35 + 0.65 * ((j * 13) % count) / count);
      const shift = flightTrail ? -((j % 8) / 8) * 0.63 : 0;
      positions[3*j] = Math.cos(theta) * spread + lastDirection.x * shift;
      positions[3*j+1] = flightTrail ? Math.sin(theta) * 0.09 : 0.08 + age * (0.12 + (j % 9) * 0.082);
      positions[3*j+2] = Math.sin(theta) * spread + lastDirection.z * shift;
    }
    sparks.geometry.attributes.position.needsUpdate = true;
    sparks.material.opacity = sparks.material.map ? pulse * 0.86 : 0;
    smoke.material.opacity = !flightTrail && smoke.material.map ? pulse * 0.22 : 0;
    smoke.scale.setScalar(0.55 + age * 1.2);
  }

  function hideSpellVfx() {
    if (spellVfx) spellVfx.group.visible = false;
  }

  function leopardCastsShadow(enabled) {
    leopard?.traverse(node => { if (node.isMesh) node.castShadow = enabled; });
  }

  let loadAttemptId = 0;
  function loadLeopardAsset() {
    const url = LEOPARD_URLS[loadAttemptIndex];
    const attemptId = ++loadAttemptId;
    let settled = false;
    loadState = 'loading';
    loadError = null;
    const failAttempt = (error) => {
      if (settled || disposed || attemptId !== loadAttemptId) return;
      settled = true;
      clearTimeout(timeoutId);
      loadError = error;
      if (loadAttemptIndex < LEOPARD_URLS.length - 1) {
        loadAttemptIndex += 1;
        if (state !== 'idle') onMessage('O primeiro endereço do leopardo falhou; tentando o endereço alternativo do mesmo modelo.');
        loadLeopardAsset();
        return;
      }
      loadState = 'error';
      console.warn('CASABROOKLIN: os endereços do leopardo Vinish.dev falharam.', error);
      const message = 'Não foi possível carregar o arquivo local do leopardo. O cajado ficará no chão para recolher.';
      if (state === 'awaiting-model') makeStaffPickable(message);
      else if (state !== 'idle') onMessage(message);
    };
    const timeoutId = setTimeout(() => failAttempt(new Error('Tempo limite de 15 segundos no GLB do leopardo.')), 15000);
    loader.load(
      url,
      (gltf) => {
        if (settled || disposed || attemptId !== loadAttemptId) {
          gltf.scene.traverse((node) => {
            if (node.geometry) node.geometry.dispose();
            if (node.material) {
              const materials = Array.isArray(node.material) ? node.material : [node.material];
              materials.forEach((material) => {
                for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
                material.dispose();
              });
            }
          });
          return;
        }
        settled = true;
        clearTimeout(timeoutId);
        sourceScene = gltf.scene;
        sourceClips = gltf.animations || [];
        loadState = 'loaded';
        sourceScene.traverse((node) => {
          if (!node.isMesh) return;
          node.castShadow = true;
          node.receiveShadow = true;
          if (node.material) {
            const mats = Array.isArray(node.material) ? node.material : [node.material];
            for (const mat of mats) {
              if ('roughness' in mat && mat.roughness < 0.42) mat.roughness = 0.42;
              addEmissiveDissolve(mat);
            }
          }
        });
        // O GLB pode terminar de carregar após o pouso do cajado.
        if (state === 'awaiting-model' || (state === 'staff-dropped' && staff)) beginTransformation();
      },
      undefined,
      failAttempt
    );
  }

  // Pré-carrega o modelo aprovado e tenta a URL alternativa do mesmo asset se necessário.
  loadLeopardAsset();

  function play(name, fade = 0.22) {
    const action = actions[name];
    if (!action) return false;
    if (activeAction === action && action.isRunning()) return true;
    action.reset();
    action.enabled = true;
    action.setEffectiveTimeScale(1);
    action.setEffectiveWeight(1);
    action.play();
    if (activeAction) activeAction.crossFadeTo(action, fade, false);
    activeAction = action;
    return true;
  }

  function findClip(name) {
    const wanted = name.toLowerCase();
    return sourceClips.find((clip) => clip.name.toLowerCase() === wanted)
      || sourceClips.find((clip) => clip.name.toLowerCase().includes(wanted));
  }

  function attachLeopard(position, direction) {
    if (!sourceScene) return false;
    if (leopard) {
      scene.remove(leopard);
      mixer?.stopAllAction();
      leopard = null;
    }
    // The outer group owns world position, heading and transformation scale.
    // GLB animation tracks can only animate the cloned model below it.
    const model = cloneSkeleton(sourceScene);
    leopard = new THREE.Group();
    leopard.add(model);
    leopard.name = 'Leopardo invocado do cajado de Carter';
    leopard.position.copy(position);
    leopard.position.y = floorY;
    leopard.rotation.y = Math.atan2(direction.x, direction.z);
    leopard.scale.setScalar(1);
    leopard.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.receiveShadow = true;
    });
    scene.add(leopard);
    mixer = new THREE.AnimationMixer(model);
    actions = {};
    activeAction = null;
    for (const key of ['idle', 'walk', 'trot', 'run', 'sit', 'roar']) {
      const clip = findClip(key);
      if (clip) actions[key] = mixer.clipAction(clip);
    }
    play('idle');
    return true;
  }

  function setDirection(direction) {
    const flat = direction.clone().setY(0);
    if (flat.lengthSq() < 0.0001) return;
    flat.normalize();
    lastDirection.copy(flat);
    if (leopard) leopard.rotation.y = Math.atan2(flat.x, flat.z);
  }

  function isBlocked(position) {
    if (summonBounds) {
      const [minX, maxX, minZ, maxZ] = summonBounds;
      if (position.x < minX + 0.18 || position.x > maxX - 0.18 ||
          position.z < minZ + 0.18 || position.z > maxZ - 0.18) return true;
    }
    return colliders.some((collider) =>
      position.x > collider.minX - 0.22 && position.x < collider.maxX + 0.22 &&
      position.z > collider.minZ - 0.22 && position.z < collider.maxZ + 0.22 &&
      position.y + 0.55 > collider.minY && position.y < collider.maxY
    );
  }

  function nearestTarget(position, zone) {
    const candidates = getTargets({ position: position.clone(), zone }) || [];
    let nearest = null;
    let best = zone === 'training' ? 45 : 24;
    for (const candidate of candidates) {
      const point = candidate.position || candidate.state?.group?.position;
      if (!point) continue;
      const distance = Math.hypot(point.x - position.x, point.z - position.z);
      if (distance < best) {
        best = distance;
        nearest = { ...candidate, position: point, distance };
      }
    }
    return nearest;
  }

  function removeStaffInteractable() {
    if (!staffInteractable) return;
    removeInteractable(staffInteractable);
    staffInteractable = null;
  }

  function makeStaffPickable(message = 'O leopardo voltou a ser o cajado. Aproxime-se para recolhê-lo.') {
    if (!staff) return;
    hideSpellVfx();
    state = 'staff-dropped';
    stateTime = 0;
    if (leopard) {
      scene.remove(leopard);
      mixer?.stopAllAction();
      leopard = null;
      mixer = null;
      actions = {};
      activeAction = null;
    }
    staff.visible = true;
    staff.position.y = floorY + 0.055;
    staff.quaternion.setFromUnitVectors(up, lastDirection);
    staff.updateMatrixWorld(true);
    if (!staffInteractable) {
      staffInteractable = {
        name: 'Cajado de Carter no chão',
        label: 'Cajado mágico',
        description: 'O cajado voltou à forma de bastão e está no chão. Aproxime-se para recolhê-lo.',
        prompt: 'E / INTERAGIR · recolher cajado',
        position: staff.position,
        radius: 1.85,
        onInteract: () => {
          if (state !== 'staff-dropped' || !staff) return null;
          const pickedUp = onPickup();
          if (!pickedUp) return 'Não foi possível recolher o cajado agora.';
          removeStaffInteractable();
          staff = null;
          state = 'idle';
          stateTime = 0;
          summonZone = null;
          summonBounds = null;
          onMessage('Cajado recolhido. Ele voltou para a mão de Carter.');
          return 'Cajado recolhido.';
        }
      };
      addInteractable(staffInteractable);
    }
    onMessage(message);
  }

  function beginTransformation() {
    if (!staff || !sourceScene) return;
    removeStaffInteractable();
    const position = staff.position.clone();
    staff.visible = false;
    if (!attachLeopard(position, lastDirection)) {
      makeStaffPickable();
      return;
    }
    reveal.value = 0;
    leopardCastsShadow(false);
    revealRoarPlayed = false;
    state = 'transforming';
    stateTime = 0;
    onMessage('O cajado se transforma em um leopardo.');
  }

  function summon({ staff: staffObject, position, forward, zone, floor, bounds }) {
    if (state !== 'idle' || !staffObject || !zone) return false;
    if (loadState === 'error') {
      loadAttemptIndex = 0;
      onMessage('O modelo do leopardo falhou antes. Tentando carregar novamente.');
      loadLeopardAsset();
    }
    staff = staffObject;
    ensureSpellVfx();
    reveal.value = 1;
    summonZone = zone;
    floorY = Number.isFinite(floor) ? floor : position.y;
    summonBounds = bounds || null;
    setDirection(forward);
    const start = staff.position.clone();
    const direction = lastDirection.clone();
    const lastSafe = position.clone();
    lastSafe.y = floorY;
    flight = {
      position: start,
      lastSafe,
      velocity: direction.multiplyScalar(zone === 'dock' ? 7.4 : 5.2).add(new THREE.Vector3(0, 2.15, 0)),
      elapsed: 0,
      zone
    };
    state = 'staff-flight';
    stateTime = 0;
    removeStaffInteractable();
    onMessage('Carter arremessa o cajado. A magia começa a transformá-lo.');
    return true;
  }

  function beginHunt(nextTarget) {
    target = nextTarget;
    state = 'hunting';
    stateTime = 0;
    play('run');
  }

  function beginSniffing() {
    target = null;
    state = 'sniffing';
    stateTime = 0;
    play('idle');
  }

  function beginResting() {
    state = 'lying';
    stateTime = 0;
    // Keep the approved rig in its native idle pose. The old additive
    // per-frame bone rotations could fold unkeyed bones and spin the body.
    play('idle');
  }

  function beginPounce(nextTarget) {
    target = nextTarget;
    state = 'pouncing';
    stateTime = 0;
    attackTime = 0;
    attackResolved = false;
    setDirection(target.position.clone().sub(leopard.position));
    play('roar', 0.12);
  }

  function update(dt, playerPosition, forward, zone) {
    if (disposed || state === 'idle') return;
    stateTime += dt;
    attackCooldown = Math.max(0, attackCooldown - dt);
    // Do not advance the skeletal pose while shrinking back into the staff.
    if (state !== 'transforming-back') mixer?.update(dt);

    if (state === 'staff-flight' && flight && staff) {
      flight.elapsed += dt;
      flight.velocity.y -= 9.81 * dt;
      const previous = flight.position.clone();
      flight.position.addScaledVector(flight.velocity, dt);
      // Check the horizontal path at paw height, not just the airborne staff:
      // the leopard must never materialize inside a wall or furniture.
      const steps = Math.max(1, Math.ceil(Math.hypot(flight.position.x - previous.x, flight.position.z - previous.z) / 0.12));
      let blocked = false;
      for (let i = 1; i <= steps; i++) {
        const point = previous.clone().lerp(flight.position, i / steps);
        point.y = floorY;
        if (isBlocked(point)) { blocked = true; break; }
        flight.lastSafe.copy(point);
      }
      staff.position.copy(flight.position);
      staff.rotation.z += dt * 7.5;
      showSpellVfx(staff.position, flight.elapsed, 'flight');
      if (blocked || flight.position.y <= floorY + 0.055 || flight.elapsed > 1.05) {
        flight.position.copy(flight.lastSafe);
        flight.position.y = floorY + 0.055;
        staff.position.copy(flight.position);
        staff.quaternion.setFromUnitVectors(up, lastDirection);
        flight = null;
        hideSpellVfx();
        state = loadState === 'loaded' ? 'transforming' : 'awaiting-model';
        stateTime = 0;
        if (loadState === 'loaded') beginTransformation();
        else if (loadState === 'error') makeStaffPickable('Não foi possível carregar o arquivo local do leopardo. O cajado ficou no chão para recolher.');
      }
      return;
    }

    if (state === 'awaiting-model') {
      if (loadState === 'loaded') beginTransformation();
      else if (loadState === 'error') makeStaffPickable('Não foi possível carregar o arquivo local do leopardo. O cajado ficou no chão para recolher.');
      else if (stateTime > 12) makeStaffPickable('O carregamento do leopardo demorou mais de 12 segundos. O cajado ficou no chão para recolher.');
      return;
    }

    if (state === 'transforming') {
      if (!leopard && sourceScene) attachLeopard(staff.position, lastDirection);
      if (leopard) {
        const phase = THREE.MathUtils.clamp(stateTime / 0.82, 0, 1);
        reveal.value = THREE.MathUtils.smoothstep(phase, 0.06, 0.94);
        showSpellVfx(leopard.position, phase, 'enter');
        if (!revealRoarPlayed && phase >= 0.48) {
          revealRoarPlayed = true;
          play('roar', 0.14);
        }
      }
      if (stateTime >= 0.82) {
        reveal.value = 1;
        leopardCastsShadow(true);
        hideSpellVfx();
        state = 'hunting';
        stateTime = 0;
      }
      return;
    }

    if (state === 'hunting' || state === 'sniffing' || state === 'lying') {
      const nextTarget = nearestTarget(leopard?.position || playerPosition, summonZone || zone);
      if (nextTarget) {
        if (state !== 'hunting' && state !== 'pouncing') beginHunt(nextTarget);
        target = nextTarget;
      } else if (state === 'hunting') {
        beginSniffing();
      }
    }

    if (state === 'hunting' && leopard && target) {
      const destination = target.position.clone();
      destination.y = floorY;
      const toTarget = destination.sub(leopard.position);
      const distance = Math.hypot(toTarget.x, toTarget.z);
      if (distance <= 1.45 && attackCooldown <= 0) {
        beginPounce(target);
        return;
      }
      if (distance > 0.08) {
        const direction = toTarget.setY(0).normalize();
        setDirection(direction);
        const step = Math.min(distance - 1.15, 4.2 * dt);
        if (step > 0) {
          const candidate = leopard.position.clone().addScaledVector(direction, step);
          if (!isBlocked(candidate)) {
            leopard.position.copy(candidate);
          } else {
            const side = new THREE.Vector3(-direction.z, 0, direction.x);
            const alternatives = [side, side.clone().negate()]
              .map(offset => leopard.position.clone().addScaledVector(direction, step * 0.35).addScaledVector(offset, step * 0.94))
              .filter(point => !isBlocked(point))
              .sort((a, b) => a.distanceToSquared(target.position) - b.distanceToSquared(target.position));
            if (alternatives.length) leopard.position.copy(alternatives[0]);
          }
        }
        play('run');
      }
      return;
    }

    if (state === 'pouncing' && leopard && target) {
      attackTime += dt;
      const phase = THREE.MathUtils.clamp(attackTime / 0.46, 0, 1);
      const direction = target.position.clone().sub(leopard.position).setY(0);
      if (direction.lengthSq() > 0.001) setDirection(direction);
      const lunge = Math.sin(phase * Math.PI);
      const lungePosition = leopard.position.clone().addScaledVector(lastDirection, dt * (phase < 0.55 ? 2.8 : -1.4));
      lungePosition.y = floorY;
      if (!isBlocked(lungePosition)) leopard.position.copy(lungePosition);
      leopard.position.y = floorY + lunge * 0.28;
      if (!attackResolved && attackTime >= 0.22) {
        attackResolved = true;
        const livePosition = target.state?.group?.position || target.position;
        const inReach = Math.hypot(livePosition.x - leopard.position.x, livePosition.z - leopard.position.z) <= 1.85;
        if (inReach) {
          const message = attackTarget(target.state || target, lastDirection.clone());
          if (message) onMessage(message);
        }
        attackCooldown = 0.9;
      }
      if (attackTime >= 0.46) {
        leopard.position.y = floorY;
        state = 'hunting';
        stateTime = 0;
        play('run');
      }
      return;
    }

    if (state === 'sniffing' && leopard) {
      play('idle');
      if (stateTime >= 3.2) beginResting();
      return;
    }

    if (state === 'lying' && leopard) {
      play('idle');
      if (stateTime >= 6.5) {
        leopardCastsShadow(false);
        state = 'transforming-back';
        stateTime = 0;
      }
      return;
    }

    if (state === 'transforming-back' && leopard && staff) {
      const phase = THREE.MathUtils.clamp(stateTime / 0.72, 0, 1);
      reveal.value = 1 - THREE.MathUtils.smoothstep(phase, 0.06, 0.94);
      showSpellVfx(leopard.position, phase, 'return');
      if (stateTime >= 0.72) {
        const dropPosition = leopard.position.clone();
        // Preserve the last movement heading; animation cannot rotate the staff.
        lastDirection.set(Math.sin(leopard.rotation.y), 0, Math.cos(leopard.rotation.y));
        scene.remove(leopard);
        mixer?.stopAllAction();
        leopard = null;
        mixer = null;
        actions = {};
        activeAction = null;
        staff.position.copy(dropPosition);
        staff.quaternion.setFromUnitVectors(up, lastDirection);
        makeStaffPickable();
      }
      return;
    }

  }

  return {
    summon,
    update,
    get pickupInteractable() {
      return state === 'staff-dropped' ? staffInteractable : null;
    },
    get status() {
      return { state, loadState, loadError, modelUrl: LEOPARD_URLS[loadAttemptIndex], credit: LEOPARD_CREDIT };
    },
    get active() {
      return state !== 'idle' && state !== 'staff-dropped';
    }
  };
}
