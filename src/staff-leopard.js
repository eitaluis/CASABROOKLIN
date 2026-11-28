import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

// Leopard asset by vinish.dev, CC BY 4.0.
// The source publishes GLB in metres, +Y up, facing +Z, paws at y=0.
const LEOPARD_URLS = [
  'https://vinish-models.pages.dev/big-cats/leopard.glb',
  'https://models.vinish.dev/big-cats/leopard.glb'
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
  let bones = {};
  let target = null;
  let attackTime = 0;
  let attackResolved = false;
  let attackCooldown = 0;
  let floorY = 0;
  let lastDirection = new THREE.Vector3(0, 0, 1);
  let summonZone = null;
  let loadAttemptIndex = 0;
  let disposed = false;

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
      const message = 'Não foi possível carregar o modelo do leopardo (rede ou CORS). O cajado ficará no chão para recolher.';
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

  function normalizeName(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  }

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
    leopard = cloneSkeleton(sourceScene);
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
    mixer = new THREE.AnimationMixer(leopard);
    actions = {};
    activeAction = null;
    for (const key of ['idle', 'walk', 'trot', 'run', 'sit', 'roar']) {
      const clip = findClip(key);
      if (clip) actions[key] = mixer.clipAction(clip);
    }
    bones = {};
    leopard.traverse((node) => {
      if (!node.isBone) return;
      const name = normalizeName(node.name);
      if (!bones.head && /(head|skull)/.test(name)) bones.head = node;
      if (!bones.neck && /neck/.test(name)) bones.neck = node;
      if (!bones.spine && /(spine|chest|torso)/.test(name)) bones.spine = node;
      if (!bones.frontLeft && /(front|fore).*(left|l)(upper|shoulder|leg|limb)/.test(name)) bones.frontLeft = node;
      if (!bones.frontRight && /(front|fore).*(right|r)(upper|shoulder|leg|limb)/.test(name)) bones.frontRight = node;
      if (!bones.hindLeft && /(hind|back).*(left|l)(upper|hip|leg|limb)/.test(name)) bones.hindLeft = node;
      if (!bones.hindRight && /(hind|back).*(right|r)(upper|hip|leg|limb)/.test(name)) bones.hindRight = node;
    });
    bones.base = new Map(Object.values(bones).filter((bone) => bone?.isBone).map((bone) => [bone, bone.rotation.clone()]));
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
    return colliders.some((collider) =>
      position.x > collider.minX - 0.22 && position.x < collider.maxX + 0.22 &&
      position.z > collider.minZ - 0.22 && position.z < collider.maxZ + 0.22 &&
      position.y + 0.55 > collider.minY && position.y < collider.maxY
    );
  }

  function nearestTarget(position, zone) {
    const candidates = getTargets({ position: position.clone(), zone }) || [];
    let nearest = null;
    let best = 24;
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
    state = 'transforming';
    stateTime = 0;
    onMessage('O cajado se transforma em um leopardo.');
  }

  function summon({ staff: staffObject, position, forward, zone }) {
    if (state !== 'idle' || !staffObject) return false;
    if (zone !== 'dock') {
      onMessage('O cajado só invoca o leopardo do lado de fora da Brooklyn House.');
      return false;
    }
    if (loadState === 'error') {
      loadAttemptIndex = 0;
      onMessage('O modelo do leopardo falhou antes. Tentando carregar novamente.');
      loadLeopardAsset();
    }
    staff = staffObject;
    summonZone = zone;
    floorY = position.y;
    setDirection(forward);
    const start = staff.position.clone();
    const direction = lastDirection.clone();
    flight = {
      position: start,
      velocity: direction.multiplyScalar(7.4).add(new THREE.Vector3(0, 2.15, 0)),
      elapsed: 0,
      zone
    };
    state = 'staff-flight';
    stateTime = 0;
    removeStaffInteractable();
    onMessage('Carter arremessa o cajado. A magia começa a transformá-lo.');
    return true;
  }

  function resetProceduralPose() {
    for (const [bone, base] of (bones.base || new Map())) bone.rotation.copy(base);
  }

  function beginHunt(nextTarget) {
    resetProceduralPose();
    target = nextTarget;
    state = 'hunting';
    stateTime = 0;
    play('run');
  }

  function beginSniffing() {
    resetProceduralPose();
    target = null;
    state = 'sniffing';
    stateTime = 0;
    play('idle');
  }

  function beginResting() {
    resetProceduralPose();
    state = 'lying';
    stateTime = 0;
    // Vinish supplies Sit, not a lying clip. The runtime adds a low resting pose
    // over the rig; this remains subject to visual review against the actual skeleton.
    play('sit');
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

  function updateProceduralPose(time) {
    if (!leopard) return;
    if (state === 'sniffing') {
      if (bones.head) bones.head.rotation.x += 0.22 + Math.sin(time * 5.5) * 0.045;
      if (bones.neck) bones.neck.rotation.x += 0.08;
    }
    if (state === 'lying') {
      leopard.position.y = floorY - 0.10;
      if (bones.spine) bones.spine.rotation.x -= 0.18;
      if (bones.head) bones.head.rotation.x += 0.12;
      if (bones.frontLeft) bones.frontLeft.rotation.x -= 0.62;
      if (bones.frontRight) bones.frontRight.rotation.x -= 0.62;
      if (bones.hindLeft) bones.hindLeft.rotation.x += 0.42;
      if (bones.hindRight) bones.hindRight.rotation.x += 0.42;
    } else if (state !== 'transforming') {
      leopard.position.y = floorY;
    }
  }

  function update(dt, playerPosition, forward, zone) {
    if (disposed || state === 'idle') return;
    stateTime += dt;
    attackCooldown = Math.max(0, attackCooldown - dt);
    // A altura fica fixa no local do arremesso: entrar na casa não move o leopardo.
    mixer?.update(dt);
    updateProceduralPose(stateTime);

    if (state === 'staff-flight' && flight && staff) {
      flight.elapsed += dt;
      flight.velocity.y -= 9.81 * dt;
      flight.position.addScaledVector(flight.velocity, dt);
      staff.position.copy(flight.position);
      staff.rotation.z += dt * 7.5;
      if (flight.position.y <= floorY + 0.055 || flight.elapsed > 1.05) {
        flight.position.y = floorY + 0.055;
        staff.position.copy(flight.position);
        staff.quaternion.setFromUnitVectors(up, lastDirection);
        flight = null;
        state = loadState === 'loaded' ? 'transforming' : 'awaiting-model';
        stateTime = 0;
        if (loadState === 'loaded') beginTransformation();
        else if (loadState === 'error') makeStaffPickable('Não foi possível baixar o modelo do leopardo. O cajado ficou no chão para recolher.');
      }
      return;
    }

    if (state === 'awaiting-model') {
      if (loadState === 'loaded') beginTransformation();
      else if (loadState === 'error') makeStaffPickable('Não foi possível baixar o modelo do leopardo. O cajado ficou no chão para recolher.');
      else if (stateTime > 12) makeStaffPickable('O carregamento do leopardo demorou mais de 12 segundos. O cajado ficou no chão para recolher.');
      return;
    }

    if (state === 'transforming') {
      if (!leopard && sourceScene) attachLeopard(staff.position, lastDirection);
      if (leopard) {
        const scale = THREE.MathUtils.smoothstep(stateTime, 0, 0.72);
        leopard.scale.setScalar(scale);
      }
      if (stateTime >= 0.72) {
        state = 'hunting';
        stateTime = 0;
        if (leopard) leopard.scale.setScalar(1);
        play('idle');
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
      leopard.position.addScaledVector(lastDirection, dt * (phase < 0.55 ? 2.8 : -1.4));
      leopard.position.y = floorY + lunge * 0.28;
      if (!attackResolved && attackTime >= 0.22) {
        attackResolved = true;
        const message = attackTarget(target.state || target, lastDirection.clone());
        if (message) onMessage(message);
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
      play('sit');
      if (stateTime >= 6.5) {
        resetProceduralPose();
        state = 'transforming-back';
        stateTime = 0;
      }
      return;
    }

    if (state === 'transforming-back' && leopard && staff) {
      const fade = 1 - THREE.MathUtils.smoothstep(stateTime, 0, 0.72);
      leopard.scale.setScalar(Math.max(0.001, fade));
      if (stateTime >= 0.72) {
        const dropPosition = leopard.position.clone();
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
