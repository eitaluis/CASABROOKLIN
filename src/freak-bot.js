import {FREAK_SIZE,FREAK_GROUND_RADIUS,FREAK_GROUND_TOP,FREAK_TOW_ANCHOR} from './freak-size.mjs?v=approved-20261227-01';
import {createFreakNativeView} from './freak-native-view.mjs?v=approved-20261227-01';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Freak — montagem asset-first com arquivos locais e licenciados CC BY 4.0.
// Corpo/locomoção: Lion, Vinish.dev.
// Cabeça, mandíbula, pescoço e penas das asas: partes extraídas por pesos de skin
// do Peregrine Falcon, Vinish.dev. O pássaro inteiro não é exibido.
const LION_URL = './assets/models/vinish-lion-freak.glb';
const FALCON_PARTS_URL = './assets/models/vinish-freak-head-and-dorsal-wings-native-bind.glb?v=freak-native-bind-20261211a';
const LION_CREDIT = '"Lion" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0.';
const FALCON_CREDIT = '"Peregrine Falcon" by vinish.dev (https://vinish.dev/free-3d-models/eagles-hawks-and-owls), CC BY 4.0. Head/neck and dorsal feather geometry extracted by vertex skin weights; adapted for CASABROOKLIN.';
const FALCON_PARTS_SCALE = 1.55;

export function createFreakCompanion({
  THREE,
  scene,
  colliders = [],
  interactables = [],
  onMessage = () => {},
  home = [28.55, 13.10, 11.0], nativePreview=false, parkAtBerth=false
}) {
  const root = new THREE.Group();
  root.name = 'Freak — grifo egípcio montado com GLBs Vinish.dev';
  root.position.set(home[0], home[1], home[2]);
  root.rotation.y = parkAtBerth?Math.PI/2:-Math.PI/2;
  root.visible = false;
  root.scale.setScalar(FREAK_SIZE); // scale rig, paws, wings and local towing sockets together
  root.userData.credits = [LION_CREDIT, FALCON_CREDIT];
  root.userData.parts = {
    body: 'assets/models/vinish-lion-freak.glb',
    falconHeadAndDorsalWings: FALCON_PARTS_URL
  };
  scene.add(root);
  const native=createFreakNativeView({THREE,root,loader:new GLTFLoader(),enabled:nativePreview});
  let nativeChosen=false;
  let nativeRunning=false;
  const syncModelVisibility=showNative=>{
    if(model)model.visible=!showNative;
    if(falconModel)falconModel.visible=!showNative;
    if(!showNative)native.hide();
  };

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
  let headAssemblySocket = null;
  let wingMounts = [];
  let carriagePose = null;
  let carriageFlightInset = 0;
  let wingPhase=0, wingAccent=0;
  const towPoint = new THREE.Vector3();
  const wingTarget = new THREE.Vector3();
  const wingPoint = new THREE.Vector3();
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
    if(!native.ready)root.visible = false;
    root.userData.loadError = true;
    if (error) console.error('CASABROOKLIN: falha ao montar Freak com os GLBs locais.', error);
    root.userData.loadMessage = message;
    console.warn('[Freak] ' + message);
  }

  function preserveLionManeOnly() {
    if (!lionHeadNode) return;
    let keptManeMaterials = 0;
    let keptManeMeshes = 0;
    lionHeadNode.traverse(node => {
      if (!node.isMesh || !node.material) return;
      const sourceMaterials = Array.isArray(node.material) ? node.material : [node.material];
      let meshHasMane = false;
      const materials = sourceMaterials.map(material => {
        const clone = material.clone();
        const isMane = /mane/i.test(String(material.name || ''));
        clone.visible = isMane;
        if (isMane) {
          meshHasMane = true;
          keptManeMaterials += 1;
        }
        return clone;
      });
      node.material = Array.isArray(node.material) ? materials : materials[0];
      node.visible = meshHasMane;
      if (meshHasMane) keptManeMeshes += 1;
    });
    if (!keptManeMaterials) {
      lionHeadNode.traverse(node => { if (node.isMesh) node.visible = false; });
    }
    root.userData.manePreserved = keptManeMaterials > 0;
    root.userData.maneMaterialCount = keptManeMaterials;
    root.userData.maneMeshCount = keptManeMeshes;
  }

  function syncFalconHeadToLion() {
    if (!headAssemblySocket || !headPivot || !lionHeadNode) return;
    root.updateMatrixWorld(true);
    const targetWorld = lionHeadNode.getWorldPosition(new THREE.Vector3());
    targetWorld.add(new THREE.Vector3(0, 0.07, 0.235).applyQuaternion(root.quaternion));
    const socketParent = headAssemblySocket.parent;
    socketParent.updateWorldMatrix(true, false);
    const targetLocal = socketParent.worldToLocal(targetWorld);
    const scaledHeadPivotOffset = headPivot.position.clone().multiplyScalar(headAssemblySocket.scale.x);
    headAssemblySocket.position.copy(targetLocal.sub(scaledHeadPivotOffset));
    for (const { bone, socket, torso, torsoAnchor } of wingMounts) {
      // Track the lion's animated shoulder, not the original bird's global
      // flight motion. Native wing rotations/weights and all clip data stay intact.
      torso.localToWorld(wingTarget.copy(torsoAnchor));
      socket.parent.worldToLocal(wingTarget);
      socket.position.copy(wingTarget.sub(bone.position));
    }
    falconModel?.updateMatrixWorld(true);
    for (const { socket, torso, seam } of wingMounts) {
      if (!seam) continue;
      // Pin a real weighted vertex at the feather root; the skinned mesh's
      // seam is offset from the publisher bird's mathematical pivot.
      seam.mesh.getVertexPosition(seam.index, wingPoint).applyMatrix4(seam.mesh.matrixWorld);
      wingTarget.copy(seam.anchor);
      wingTarget.y -= carriageFlightInset;
      wingTarget.x -= Math.sign(wingTarget.x) * carriageFlightInset * 0.22;
      torso.localToWorld(wingTarget);
      socket.parent.worldToLocal(wingTarget);
      socket.parent.worldToLocal(wingPoint);
      socket.position.add(wingTarget.sub(wingPoint));
    }
    falconModel?.updateMatrixWorld(true);
  }

  function chooseWingSeam(bone, torso, meshes, sign) {
    const boneWorld = bone.getWorldPosition(new THREE.Vector3());
    const inverseRoot = root.matrixWorld.clone().invert();
    const boneRoot = boneWorld.applyMatrix4(inverseRoot);
    let best = null, bestScore = Infinity;
    const meshPoint = new THREE.Vector3();
    const local = new THREE.Vector3();
    for (const mesh of meshes) {
      const { skinIndex, skinWeight } = mesh.geometry.attributes;
      if (!skinIndex || !skinWeight) continue;
      const directions = new Set();
      bone.traverse(node => { const i = mesh.skeleton.bones.indexOf(node); if (i >= 0) directions.add(i); });
      const seen = new Set(), index = mesh.geometry.index;
      for (let k = 0, count = index?.count ?? skinIndex.count; k < count; k++) {
        const i = index?.getX(k) ?? k;
        if (seen.has(i)) continue;
        seen.add(i);
        let support=0;
        for (let c=0;c<4;c++) if (directions.has(skinIndex.getComponent(i,c))) support += skinWeight.getComponent(i,c);
        if (support < .92) continue;
        mesh.getVertexPosition(i, meshPoint).applyMatrix4(mesh.matrixWorld);
        local.copy(meshPoint).applyMatrix4(inverseRoot);
        if (local.x * sign < .08) continue;
        const score = local.distanceToSquared(boneRoot);
        if (score < bestScore) {
          bestScore = score;
          best = { mesh, index:i, anchor:torso.worldToLocal(meshPoint.clone()) };
        }
      }
    }
    return best;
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

    // glTF has one named node per logical part, but Three splits each material
    // primitive into its own SkinnedMesh under that node. Validate parts rather
    // than rejecting multi-material skins (head has five; wings have two).
    const collectSkinnedParts = partName => {
      const parts = [];
      falconModel.traverse(node => {
        if (node.name !== partName) return;
        const meshes = [];
        node.traverse(child => {
          if (child.isSkinnedMesh && child.skeleton?.bones?.length
            && child.geometry?.getAttribute('skinIndex') && child.geometry?.getAttribute('skinWeight')) {
            meshes.push(child);
          }
        });
        parts.push(meshes);
      });
      return parts;
    };
    const dorsalWingParts = collectSkinnedParts('FreakDorsalWings');
    const falconHeadParts = collectSkinnedParts('FreakFalconHead');
    if (dorsalWingParts.length !== 1 || falconHeadParts.length !== 1
      || !dorsalWingParts[0].length || !falconHeadParts[0].length) {
      failLoad('O GLB extraído não contém os dois nós skinned esperados para cabeça e asas dorsais.', {
        headPrimitives: falconHeadParts.map(meshes => meshes.length),
        dorsalWingPrimitives: dorsalWingParts.map(meshes => meshes.length)
      });
      return;
    }
    root.userData.partPrimitives = {head: falconHeadParts[0].length, wings: dorsalWingParts[0].length};
    root.add(falconModel);

    // Align the falcon skull to the animated Lion head pivot.
    root.updateMatrixWorld(true);
    const targetWorld = lionHeadNode.getWorldPosition(new THREE.Vector3());
    targetWorld.add(new THREE.Vector3(0, 0.07, 0.235).applyQuaternion(root.quaternion));
    const sourceWorld = head.getWorldPosition(new THREE.Vector3());
    const targetLocal = root.worldToLocal(targetWorld.clone());
    const sourceLocal = root.worldToLocal(sourceWorld.clone());
    falconModel.position.add(targetLocal.sub(sourceLocal));
    root.updateMatrixWorld(true);

    function insertBoneSocket(bone, name, offset, uniformScale = 1) {
      const parent = bone.parent;
      if (!parent) throw new Error(`Falcon bone ${bone.name} has no parent socket.`);
      const socket = new THREE.Group();
      socket.name = name;
      socket.position.set(offset[0], offset[1], offset[2]);
      socket.scale.setScalar(uniformScale);
      parent.add(socket);
      socket.add(bone);
      return socket;
    }

    // This derivative keeps the native bind + clip data, with no baked wing
    // translation. Seed a symmetrical shoulder fit, then pin the true wing roots.
    const wingSocketOffset = [0.12, 0.01, -0.55];
    headAssemblySocket = insertBoneSocket(
      head, 'Freak Falcon Head Assembly Socket', [0, 0, 0], 1.25
    );
    const leftWingSocket = insertBoneSocket(
      wingArmLeft, 'Freak Left Dorsal Wing Socket', wingSocketOffset
    );
    const rightWingSocket = insertBoneSocket(
      wingArmRight, 'Freak Right Dorsal Wing Socket', [-wingSocketOffset[0], wingSocketOffset[1], wingSocketOffset[2]]
    );
    root.updateMatrixWorld(true);
    headPivot = head;
    jawPivot = jaw;
    falconBasePosition = falconModel.position.clone();
    root.userData.assemblySockets = {
      head: headAssemblySocket.name,
      leftWing: leftWingSocket.name,
      rightWing: rightWingSocket.name,
      nativeBindPreserved: true,
      pinnedToAnimatedLionShoulders: true
    };
    root.userData.falconSourceMeshes = skinnedMeshes.map(mesh => mesh.name);
    syncFalconHeadToLion();

    // Animações nativas do Peregrine controlam cabeça, pescoço, mandíbula e
    // penas individuais. Os wrappers dos ossos mantêm os pesos e os tracks originais,
    // enquanto corrigem o encaixe da cabeça e das raízes das asas no corpo leonino.
    // Fly/Glide can only be driven by an opt-in verified carriage adapter.
    falconMixer = new THREE.AnimationMixer(falconModel);
    const idle = findClip(gltf.animations || [], 'idle');
    const walk = findClip(gltf.animations || [], 'walk');
    const call = findClip(gltf.animations || [], 'call');
    if (idle) falconActions.idle = falconMixer.clipAction(idle);
    if (walk) falconActions.walk = falconMixer.clipAction(walk);
    if (call) falconActions.call = falconMixer.clipAction(call);
    for (const id of ['fly','glide']) {
      const clip = findClip(gltf.animations || [], id);
      if (clip) falconActions[id] = falconMixer.clipAction(clip);
    }
    playFalcon('idle', 0);
    falconMixer.update(0);
    syncFalconHeadToLion();
    const torso = model.getObjectByName('Lion') || model;
    wingMounts = [[wingArmLeft, leftWingSocket, 1], [wingArmRight, rightWingSocket, -1]].map(([bone, socket, sign]) => ({
      bone, socket, torso, sign, torsoAnchor: torso.worldToLocal(bone.getWorldPosition(new THREE.Vector3())),
      seam: chooseWingSeam(bone, torso, dorsalWingParts[0], sign)
    }));
    root.userData.weightedSeams = wingMounts.map(mount => mount.seam?.index ?? null);
    syncFalconHeadToLion();

    preserveLionManeOnly();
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
  let requested = false;
  function requestAssets(options) {
    native.prepare(options);
    if (nativePreview || requested || disposed) return;
    requested = true;
    loadLocalAssets();
  }

  const interactable = {
    kind: 'freak-companion',
    label: 'Freak',
    name: 'Freak, o grifo egípcio',
    description: 'Um grifo de corpo leonino e cabeça de falcão. As partes reais do falcão mantêm seu esqueleto e materiais originais, com plumagem ferrugem e ocre adaptada ao visual egípcio.',
    prompt: 'E / INTERAGIR · chamar Freak',
    position: root.position,
    radius: 4.6,
    onInteract: () => {
      if (carriagePose) return 'Freak está ligado ao barco.';
      requestAssets();
      if (!loaded&&!native.ready) return (failed||native.snapshot().error) ? 'Freak não conseguiu carregar o modelo selecionado.' : 'Freak ainda está se formando.';
      if(parkAtBerth)return 'Freak espera junto à proa no ninho. Embarque pelo lado da canoa.';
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
    const radius = FREAK_GROUND_RADIUS;
    const bottom = candidate.y + 0.08;
    const top = candidate.y + FREAK_GROUND_TOP;
    return colliders.some(collider =>
      top > collider.minY && bottom < collider.maxY &&
      candidate.x + radius > collider.minX && candidate.x - radius < collider.maxX &&
      candidate.z + radius > collider.minZ && candidate.z - radius < collider.maxZ
    );
  }


  function towRigReady() {
    return !disposed&&(nativeChosen&&native.ready||loaded&&Boolean(falconActions.fly&&falconActions.glide)
      &&wingMounts.length===2&&wingMounts.every(mount=>mount.seam));
  }

  function canTow(owner) {
    return towRigReady() && (!carriagePose || carriagePose.owner === owner);
  }

  function prepareTow(options) {
    if (disposed) return false;
    requestAssets(options);
    if((failed||native.snapshot().error)&&!native.ready)return false;
    return true;
  }

  function beginTow(owner) {
    if (owner == null || carriagePose || !canTow(owner)) return false;
    const previous = { position:root.position.clone(), rotation:root.rotation.clone(), following };
    carriagePose = { owner, previous, wingMotion:null,phase:'boarded' };
    return true;
  }

  function setTowPose(owner,{position, yaw, wingMotion = null, phase='flight',phaseProgress=null, roofTakeoff=false, pitch=0, bank=0, effort=.5} = {}) {
    if (!carriagePose || carriagePose.owner !== owner || !towRigReady() || !position
      || ![position.x, position.y, position.z, yaw, pitch, bank, effort].every(Number.isFinite)
      || ![null, 'flap', 'glide'].includes(wingMotion)) return false;
    carriagePose.wingMotion = wingMotion;carriagePose.phase=phase;carriagePose.phaseProgress=phaseProgress;carriagePose.roofTakeoff=roofTakeoff;
    carriagePose.effort=THREE.MathUtils.clamp(effort,0,1);
    root.position.set(position.x,position.y,position.z);
    // Game motion yaw 0 => -Z, while the approved asset faces +Z at zero.
    root.rotation.set(-pitch,yaw+Math.PI,bank,'YXZ');
    return true;
  }

  function endTow(owner) {
    if (!carriagePose || carriagePose.owner !== owner) return false;
    const previous = carriagePose.previous;
    root.position.copy(previous.position);
    root.rotation.copy(previous.rotation);
    following = previous.following;
    carriagePose = null;
    native.play('ground',null,0,0,nativeChosen&&native.ready);
    carriageFlightInset = wingAccent = wingPhase = 0;
    for(const {socket} of wingMounts)socket.rotation.set(0,0,0);
    if(!nativeChosen){
      playFalcon('idle', 0.12);
      playLion('idle', 0.12);
      syncFalconHeadToLion();
    }
    return true;
  }

  function getCarriageTowPoint() {
    if (!carriagePose || !towRigReady()) return null;
    // Existing lion neck/torso junction, on the rear of the mane and clear
    // of legs or wing sweep. The dock host applies its two current tow eyes.
    return root.localToWorld(towPoint.set(FREAK_TOW_ANCHOR.x,FREAK_TOW_ANCHOR.y,FREAK_TOW_ANCHOR.z)).clone();
  }

  function update(dt, playerPosition, zone) {
    if(native.ready&&(!carriagePose||['preview','boarded'].includes(carriagePose.phase)))nativeChosen=true;
    if (disposed) return;
    if (carriagePose) {
      root.visible = towRigReady() && zone === 'dock';
      if (!root.visible) {native.hide();return;}
      syncModelVisibility(nativeChosen);
      if(nativeChosen&&native.play(carriagePose.phase,carriagePose.wingMotion,carriagePose.effort,dt,true,carriagePose.phaseProgress,carriagePose.roofTakeoff))return;
      const id = carriagePose.phase==='flight'||carriagePose.wingMotion==='flap' ? 'fly' : carriagePose.wingMotion==='glide' ? 'glide' : 'idle';
      carriageFlightInset = THREE.MathUtils.lerp(carriageFlightInset, id === 'idle' ? 0 : 0.16, 1-Math.exp(-10*dt));
      playFalcon(id, .27);
      const effort=carriagePose.effort??.5;
      // Refined B accent: feather-root sweep plus phase-offset twist over
      // the approved native clip. Use only a fraction on this shorter dorsal rig.
      const fly=falconActions.fly;
      if(fly)fly.setEffectiveTimeScale(.87+.63*effort);
      wingAccent=THREE.MathUtils.lerp(wingAccent,id==='fly'?(.65+.35*effort):0,1-Math.exp(-7*dt));
      wingPhase=(wingPhase+dt*2*Math.PI*(4.8+2.4*effort))%(2*Math.PI);
      for(const {socket,sign} of wingMounts){
        const sweep=(.575*Math.sin(wingPhase)+.087*Math.sin(2*wingPhase))*.32*wingAccent;
        const twist=.559*Math.cos(wingPhase-.65)*.29*wingAccent;
        socket.rotation.set(twist,sign*sweep,0,'YXZ');
      }
      playLion('idle', 0.16);
      mixer?.update(dt);
      falconMixer?.update(dt);
      syncFalconHeadToLion();
      return;
    }
    const nearRoof = playerPosition && (zone === 'dock' || zone === 'hall') && playerPosition.distanceTo(root.position) < 20;
    if (nearRoof) requestAssets();
    root.visible = (loaded||nativeChosen) && (zone === 'dock' || zone === 'hall');
    if (!root.visible) {native.hide();return;}
    elapsed += dt;
    reactionTime = Math.max(0, reactionTime - dt);
    if(!nativeChosen){
      mixer?.update(dt);falconMixer?.update(dt);
      if(!loaded||!model)return;
      syncFalconHeadToLion();
    }
    if (!playerPosition) {if(nativeChosen){syncModelVisibility(true);native.play('ground',null,0,dt);}return;}

    const dx = playerPosition.x - root.position.x;
    const dz = playerPosition.z - root.position.z;
    const dy = playerPosition.y - root.position.y;
    const distance = Math.hypot(dx, dz);
    const sameRoofLevel = Math.abs(dy) < 1.45;
    const followArea = zone === 'dock' || zone === 'hall';
    let moving = false;

    if (following && followArea && sameRoofLevel && distance > 3.55 && distance < 16.0 && reactionTime <= 0) {
      const direction = new THREE.Vector3(dx, 0, dz).normalize();
      if(nativeChosen)nativeRunning=nativeRunning?distance>5.5:distance>7;
      const step = Math.min(distance - 3.20, (nativeRunning?2.65:1.35) * dt);
      const next = root.position.clone().addScaledVector(direction, step);
      next.x = THREE.MathUtils.clamp(next.x, 25.45, 30.0);
      next.z = THREE.MathUtils.clamp(next.z, 8.55, 13.35);
      if (!isBlocked(next) && step > 0.001 && root.position.distanceToSquared(next)>1e-6) {
        root.position.copy(next);
        root.rotation.y = Math.atan2(direction.x, direction.z);
        moving = true;
      }
    }

    if(nativeChosen){
      syncModelVisibility(true);
      if(!moving)nativeRunning=false;
      native.play('ground',moving?(nativeRunning?'run':'walk'):null,0,dt);
      return;
    }
    syncModelVisibility(false);
    syncFalconHeadToLion();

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
    native.dispose();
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
    nativeStatus:()=>({...native.snapshot(),selected:nativeChosen}),
    get loaded() { return loaded||nativeChosen; },
    get failed() { return failed; },
    get following() { return following; },
    canTow,
    prefetchAssets:()=>native.prefetchAssets(),
    prepareTow,
    beginTow,
    setTowPose,
    endTow,
    getCarriageTowPoint
  };
}
