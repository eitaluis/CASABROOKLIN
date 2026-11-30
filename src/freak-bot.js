import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Freak — montagem asset-first com arquivos locais e licenciados CC BY 4.0.
// Corpo/locomoção: Lion, Vinish.dev.
// Cabeça, mandíbula, pescoço e penas das asas: partes extraídas por pesos de skin
// do Peregrine Falcon, Vinish.dev. O pássaro inteiro não é exibido.
const LION_URL = './assets/models/vinish-lion-freak.glb';
const FALCON_PARTS_URL = './assets/models/vinish-peregrine-head-and-dorsal-wings.glb?v=freak-native-fold-wings-offset-20261129a';
const LION_CREDIT = '"Lion" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0.';
const FALCON_CREDIT = '"Peregrine Falcon" by vinish.dev (https://vinish.dev/free-3d-models/eagles-hawks-and-owls), CC BY 4.0. Head/neck and dorsal feather geometry extracted by vertex skin weights; adapted for CASABROOKLIN.';
const FALCON_PARTS_SCALE = 1.55;

export function createFreakCompanion({
  THREE,
  scene,
  colliders = [],
  interactables = [],
  onMessage = () => {},
  home = [28.55, 13.10, 11.0]
}) {
  const root = new THREE.Group();
  root.name = 'Freak — grifo egípcio montado com GLBs Vinish.dev';
  root.position.set(home[0], home[1], home[2]);
  root.rotation.y = -Math.PI / 2;
  root.visible = false;
  root.userData.credits = [LION_CREDIT, FALCON_CREDIT];
  root.userData.parts = {
    body: 'assets/models/vinish-lion-freak.glb',
    falconHeadAndDorsalWings: FALCON_PARTS_URL
  };
  scene.add(root);

  let model = null;
  let falconModel = null;
  let mixer = null;
  let falconMixer = null;
  let actions = {};
  let falconActions = {};
  let activeAction = null;
  let activeFalconAction = null;
  let lionHeadNode = null;
  let headPivot = null;
  let jawPivot = null;
  let falconBasePosition = null;
  let loaded = false;
  let failed = false;
  let disposed = false;
  let following = false;
  let reactionTime = 0;
  let elapsed = 0;
  let messageSent = false;

  function notify(message) {
    if (messageSent) return;
    messageSent = true;
    onMessage(message);
  }

  function findClip(clips, name) {
    const normalized = name.toLowerCase();
    return clips.find(clip => clip.name.toLowerCase() === normalized)
      || clips.find(clip => clip.name.toLowerCase().includes(normalized));
  }

  function recolorLion(lion) {
    const cloned = new Map();
    lion.traverse(node => {
      if (!node.isMesh || !node.material) return;
      const recolor = material => {
        if (!cloned.has(material)) {
          const next = material.clone();
          const name = String(material.name || '').toLowerCase();
          if (name.includes('mane')) {
            next.color.setHex(name.includes('light') ? 0xb9784f : 0x643327);
          } else if (name.includes('lionlight')) {
            next.color.setHex(0xb86e4b);
          } else if (name.includes('fur')) {
            next.color.setHex(0x9e4d34);
          }
          cloned.set(material, next);
        }
        return cloned.get(material);
      };
      node.material = Array.isArray(node.material)
        ? node.material.map(recolor)
        : recolor(node.material);
      node.castShadow = true;
      node.receiveShadow = true;
    });
  }

  function recolorFalconParts(falcon) {
    const cloned = new Map();
    falcon.traverse(node => {
      if (!node.isMesh || !node.material) return;
      const tint = material => {
        if (!cloned.has(material)) {
          const next = material.clone();
          const name = String(material.name || '').toLowerCase();
          // Preserva os mapas PBR/texturas do autor e usa a cor apenas como tint.
          if (name === 'plumage') next.color.setHex(0xa94f32);
          else if (name === 'feather') next.color.setHex(0xc18a55);
          else if (name === 'beak') next.color.setHex(0x30231d);
          else if (name === 'eyelid') next.color.setHex(0xb87942);
          cloned.set(material, next);
        }
        return cloned.get(material);
      };
      node.material = Array.isArray(node.material)
        ? node.material.map(tint)
        : tint(node.material);
      node.castShadow = true;
      node.receiveShadow = true;
    });
  }

  function playLion(name, fade = 0.24) {
    const action = actions[name];
    if (!action) return;
    if (activeAction === action && action.isRunning()) return;
    action.reset();
    action.enabled = true;
    action.setEffectiveTimeScale(1);
    action.setEffectiveWeight(1);
    action.play();
    if (activeAction) activeAction.crossFadeTo(action, fade, false);
    activeAction = action;
  }

  function playFalcon(name, fade = 0.24) {
    const action = falconActions[name];
    if (!action) return;
    if (activeFalconAction === action && action.isRunning()) return;
    action.reset();
    action.enabled = true;
    action.setEffectiveTimeScale(1);
    action.setEffectiveWeight(1);
    action.play();
    if (activeFalconAction) activeFalconAction.crossFadeTo(action, fade, false);
    activeFalconAction = action;
  }

  function failLoad(message, error) {
    failed = true;
    loaded = false;
    root.visible = false;
    root.userData.loadError = true;
    if (error) console.error('CASABROOKLIN: falha ao montar Freak com os GLBs locais.', error);
    notify(message);
  }

  function hideOriginalLionHead() {
    if (!lionHeadNode) return;
    // Mantém o nó Head e suas animações de locomoção, ocultando apenas a malha felina.
    lionHeadNode.traverse(node => {
      if (node.isMesh) node.visible = false;
    });
  }

  function attachFalconParts(gltf) {
    if (disposed) return;
    falconModel = gltf.scene;
    falconModel.name = 'Freak — cabeça e asas dorsais extraídas do Peregrine Falcon';

    const skinnedMeshes = [];
    falconModel.traverse(node => {
      if (node.isSkinnedMesh) skinnedMeshes.push(node);
    });
    const head = falconModel.getObjectByName('Head');
    const neck1 = falconModel.getObjectByName('Neck1');
    const neck2 = falconModel.getObjectByName('Neck2');
    const jaw = falconModel.getObjectByName('Jaw');
    const wingArmLeft = falconModel.getObjectByName('Wing_Arm_L');
    const wingArmRight = falconModel.getObjectByName('Wing_Arm_R');

    if (skinnedMeshes.length < 2 || !head || !neck1 || !neck2 || !jaw || !wingArmLeft || !wingArmRight) {
      failLoad('As partes extraídas de Freak não trouxeram o esqueleto de cabeça e asas esperado.', {
        skinnedMeshes: skinnedMeshes.length,
        expectedSkinnedMeshes: 2,
        hasHead: Boolean(head),
        hasNeck1: Boolean(neck1),
        hasNeck2: Boolean(neck2),
        hasJaw: Boolean(jaw),
        hasLeftWing: Boolean(wingArmLeft),
        hasRightWing: Boolean(wingArmRight)
      });
      return;
    }

    recolorFalconParts(falconModel);
    falconModel.scale.setScalar(FALCON_PARTS_SCALE);

    // Move the isolated skinned wing mesh toward the Lion mid-back as a rigid
    // object transform. Its native feather weights and Wing_* bones stay intact,
    // so Idle/Walk/Call can still fold the individual feathers over the spine.
    const dorsalWingMeshes = skinnedMeshes.filter(node => /DorsalWings/i.test(node.name));
    if (!dorsalWingMeshes.length) {
      failLoad('O GLB extraído não contém a malha skinned das penas dorsais.');
      return;
    }
    for (const wingMesh of dorsalWingMeshes) {
      wingMesh.position.y += 0.08;
      wingMesh.position.z -= 0.50;
    }
    root.add(falconModel);

    // Alinha o pivô ósseo Head do falcão ao antigo encaixe Head do leão.
    // A geometria e os pesos de skin continuam intactos; somente o root do conjunto
    // extraído recebe a translação de montagem.
    root.updateMatrixWorld(true);
    // The Lion's original Head socket sits partly inside its mane. Move the
    // falcon skull slightly forward/up so the hooked beak and eye clear the ruff.
    const targetWorld = lionHeadNode.getWorldPosition(new THREE.Vector3());
    targetWorld.add(new THREE.Vector3(0, 0.12, 0.42).applyQuaternion(root.quaternion));
    const sourceWorld = head.getWorldPosition(new THREE.Vector3());
    const targetLocal = root.worldToLocal(targetWorld.clone());
    const sourceLocal = root.worldToLocal(sourceWorld.clone());
    falconModel.position.add(targetLocal.sub(sourceLocal));
    root.updateMatrixWorld(true);

    headPivot = head;
    jawPivot = jaw;
    falconBasePosition = falconModel.position.clone();

    // Animações nativas do Peregrine controlam cabeça, pescoço, mandíbula e
    // penas individuais. O rig do fornecedor já recolhe as asas ao longo das costas
    // em Idle/Walk/Call; os roots foram deslocados para o meio do dorso do Lion.
    // Fly/Glide continuam fora do escopo atual.
    falconMixer = new THREE.AnimationMixer(falconModel);
    const idle = findClip(gltf.animations || [], 'idle');
    const walk = findClip(gltf.animations || [], 'walk');
    const call = findClip(gltf.animations || [], 'call');
    if (idle) falconActions.idle = falconMixer.clipAction(idle);
    if (walk) falconActions.walk = falconMixer.clipAction(walk);
    if (call) falconActions.call = falconMixer.clipAction(call);
    playFalcon('idle', 0);

    hideOriginalLionHead();
    loaded = true;
    failed = false;
    root.visible = true;
    root.userData.loaded = true;
    root.userData.fallback = false;
    root.userData.modelStatus = 'local-lion-plus-extracted-peregrine-parts';
    root.userData.falconAnimations = (gltf.animations || []).map(clip => clip.name);
  }

  function attachLion(gltf) {
    if (disposed) return;
    model = gltf.scene;
    model.name = 'Freak — corpo leonino Vinish.dev';
    model.scale.setScalar(1.12);
    recolorLion(model);
    root.add(model);

    lionHeadNode = model.getObjectByName('Head');
    if (!lionHeadNode) {
      failLoad('O GLB local do Lion não contém o pivô Head esperado para montar Freak.');
      return;
    }

    mixer = new THREE.AnimationMixer(model);
    const idle = findClip(gltf.animations || [], 'idle');
    const walk = findClip(gltf.animations || [], 'walk');
    const run = findClip(gltf.animations || [], 'run');
    if (idle) actions.idle = mixer.clipAction(idle);
    if (walk) actions.walk = mixer.clipAction(walk);
    if (run) actions.run = mixer.clipAction(run);
    playLion('idle', 0);

    const loader = new GLTFLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(FALCON_PARTS_URL, attachFalconParts, undefined, error => {
      failLoad('Não foi possível carregar as partes locais de cabeça e asas de Freak.', error);
    });
  }

  function loadLocalAssets() {
    const loader = new GLTFLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(LION_URL, attachLion, undefined, error => {
      failLoad('Não foi possível carregar o corpo local de leão de Freak.', error);
    });
  }
  loadLocalAssets();

  const interactable = {
    kind: 'freak-companion',
    label: 'Freak',
    name: 'Freak, o grifo egípcio',
    description: 'Um grifo de corpo leonino e cabeça de falcão. As partes reais do falcão mantêm seu esqueleto e materiais originais, com plumagem ferrugem e ocre adaptada ao visual egípcio.',
    prompt: 'E / INTERAGIR · chamar Freak',
    position: root.position,
    radius: 4.6,
    onInteract: () => {
      if (!loaded) return failed ? 'Freak não conseguiu carregar os modelos locais.' : 'Freak ainda está se formando. Aguarde o carregamento terminar.';
      reactionTime = 2.7;
      if (!following) {
        following = true;
        return 'Freak ergue a cabeça e solta um grito agudo. Ele reconhece o chamado de Carter e passa a acompanhá-lo pelo patamar do telhado.';
      }
      following = false;
      return 'Freak inclina a cabeça e permanece em seu poleiro no alto da escada.';
    }
  };
  interactables.push(interactable);

  function isBlocked(candidate) {
    const radius = 0.48;
    const bottom = candidate.y + 0.08;
    const top = candidate.y + 1.45;
    return colliders.some(collider =>
      top > collider.minY && bottom < collider.maxY &&
      candidate.x + radius > collider.minX && candidate.x - radius < collider.maxX &&
      candidate.z + radius > collider.minZ && candidate.z - radius < collider.maxZ
    );
  }

  function update(dt, playerPosition, zone) {
    if (disposed) return;
    elapsed += dt;
    reactionTime = Math.max(0, reactionTime - dt);
    mixer?.update(dt);
    falconMixer?.update(dt);
    if (!loaded || !model || !playerPosition) return;

    const dx = playerPosition.x - root.position.x;
    const dz = playerPosition.z - root.position.z;
    const dy = playerPosition.y - root.position.y;
    const distance = Math.hypot(dx, dz);
    const sameRoofLevel = Math.abs(dy) < 1.45;
    const followArea = zone === 'dock' || zone === 'hall';
    let moving = false;

    if (following && followArea && sameRoofLevel && distance > 2.65 && distance < 16.0 && reactionTime <= 0) {
      const direction = new THREE.Vector3(dx, 0, dz).normalize();
      const step = Math.min(distance - 2.3, 1.35 * dt);
      const next = root.position.clone().addScaledVector(direction, step);
      next.x = THREE.MathUtils.clamp(next.x, 25.45, 30.0);
      next.z = THREE.MathUtils.clamp(next.z, 8.55, 13.35);
      if (!isBlocked(next) && step > 0.001) {
        root.position.copy(next);
        root.rotation.y = Math.atan2(direction.x, direction.z);
        moving = true;
      }
    }

    if (reactionTime > 0) {
      playLion('idle');
      playFalcon('call');
    } else if (moving) {
      playLion('walk');
      playFalcon('walk'); // anima cabeça, pescoço, mandíbula e penas recolhidas
    } else {
      playLion('idle');
      playFalcon('idle');
    }

    if (distance < 9.0 && headPivot) {
      const desiredYaw = Math.atan2(dx, dz) - root.rotation.y;
      const normalizedYaw = Math.atan2(Math.sin(desiredYaw), Math.cos(desiredYaw));
      headPivot.rotation.y = THREE.MathUtils.damp(
        headPivot.rotation.y,
        THREE.MathUtils.clamp(normalizedYaw * 0.42, -0.48, 0.48),
        4.8,
        dt
      );
    } else if (headPivot) {
      headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, 0, 2.0, dt);
    }

    const idlePulse = Math.sin(elapsed * 1.7) * 0.008;
    if (!moving) {
      model.position.y = idlePulse;
      if (falconModel && falconBasePosition) {
        falconModel.position.set(
          falconBasePosition.x,
          falconBasePosition.y + idlePulse,
          falconBasePosition.z
        );
      }
    }
  }

  function dispose() {
    disposed = true;
    mixer?.stopAllAction();
    falconMixer?.stopAllAction();
    scene.remove(root);
    const index = interactables.indexOf(interactable);
    if (index >= 0) interactables.splice(index, 1);
  }

  return {
    root,
    interactable,
    update,
    dispose,
    get loaded() { return loaded; },
    get failed() { return failed; },
    get following() { return following; }
  };
}
