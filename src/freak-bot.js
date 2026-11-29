import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Freak — NPC companheiro da Brooklyn House.
// Base anatómica: Lion, Vinish.dev, CC BY 4.0. A cabeça falconídea e as asas dorsais
// são complementos originais do projeto, guiados pela descrição de O Trono de Fogo.
// Link conferido no botão oficial "Download GLB" da página Wildlife de Vinish.dev.
const LION_URLS = [
  'https://models.vinish.dev/wildlife/lion.glb',
  'https://vinish-models.pages.dev/wildlife/lion.glb'
];
const LION_CREDIT = '"Lion" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0; recolored and adapted with an original falcon head and dorsal feather wings.';

export function createFreakCompanion({
  THREE,
  scene,
  colliders = [],
  interactables = [],
  onMessage = () => {},
  home = [28.55, 13.10, 11.0]
}) {
  const root = new THREE.Group();
  root.name = 'Freak — grifo egípcio companheiro';
  root.position.set(home[0], home[1], home[2]);
  root.rotation.y = -Math.PI / 2; // Freak olha para oeste, de frente para Carter ao sair da escada.
  root.userData.credit = LION_CREDIT;
  scene.add(root);

  const rustMaterials = {
    body: new THREE.MeshStandardMaterial({ color: 0xa94f30, roughness: 0.86 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x55291f, roughness: 0.91 }),
    red: new THREE.MeshStandardMaterial({ color: 0x843a28, roughness: 0.84 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xc58b4e, roughness: 0.73, metalness: 0.12 }),
    cream: new THREE.MeshStandardMaterial({ color: 0xd1a36d, roughness: 0.88 }),
    beak: new THREE.MeshStandardMaterial({ color: 0x24201c, roughness: 0.56, metalness: 0.04 }),
    eye: new THREE.MeshPhysicalMaterial({ color: 0xd18a36, roughness: 0.2, clearcoat: 0.8 }),
    pupil: new THREE.MeshBasicMaterial({ color: 0x100c0a })
  };

  let model = null;
  let mixer = null;
  let fallbackLegs = [];
  let fallbackMode = false;
  let actions = {};
  let activeAction = null;
  let headPivot = null;
  let lowerBeak = null;
  let leftWing = null;
  let rightWing = null;
  let loaded = false;
  let failed = false;
  let disposed = false;
  let following = false;
  let reactionTime = 0;
  let elapsed = 0;
  let messageSent = false;

  function addTube(parent, points, material, radius, segments = 24, radial = 7) {
    const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, radial, false), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addFeather(parent, start, end, width, material, name = 'pena dorsal') {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);
    const direction = new THREE.Vector3().subVectors(b, a);
    const length = direction.length();
    const feather = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), material);
    feather.name = name;
    feather.position.copy(a).add(b).multiplyScalar(0.5);
    feather.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction.normalize());
    feather.scale.set(width, Math.max(0.035, width * 0.38), length * 0.58);
    feather.castShadow = true;
    feather.receiveShadow = true;
    parent.add(feather);
    addTube(parent, [start, [
      (start[0] + end[0]) * 0.5,
      (start[1] + end[1]) * 0.5 + width * 0.18,
      (start[2] + end[2]) * 0.5
    ], end], rustMaterials.gold, 0.008, 10, 5);
    return feather;
  }

  function buildFalconHead(parent) {
    const head = new THREE.Group();
    head.name = 'Cabeça original de falcão de Freak';
    head.scale.setScalar(0.88);
    parent.add(head);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.27, 24, 18), rustMaterials.dark);
    cranium.name = 'crânio de falcão';
    cranium.scale.set(0.98, 1.02, 1.22);
    cranium.position.set(0, 0.035, 0.015);
    cranium.castShadow = true;
    head.add(cranium);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.205, 20, 14), rustMaterials.red);
    cheek.name = 'face de penas ferrugem';
    cheek.scale.set(1.0, 0.94, 0.82);
    cheek.position.set(0, -0.095, 0.12);
    cheek.castShadow = true;
    head.add(cheek);

    // Bico curvo e adunco, em vez do focinho felino do modelo-base.
    addTube(head, [
      [0, 0.005, 0.19], [0, -0.055, 0.32],
      [0, -0.14, 0.39], [0, -0.245, 0.365]
    ], rustMaterials.beak, 0.061, 22, 10);
    const beakTip = new THREE.Mesh(new THREE.ConeGeometry(0.047, 0.15, 12), rustMaterials.beak);
    beakTip.position.set(0, -0.255, 0.36);
    beakTip.rotation.x = -0.48;
    beakTip.castShadow = true;
    head.add(beakTip);

    lowerBeak = new THREE.Group();
    lowerBeak.name = 'mandíbula inferior móvel';
    lowerBeak.position.set(0, -0.125, 0.18);
    head.add(lowerBeak);
    const lowerMandible = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.19, 12), rustMaterials.beak);
    lowerMandible.rotation.x = Math.PI / 2 + 0.15;
    lowerMandible.position.set(0, -0.055, 0.095);
    lowerMandible.castShadow = true;
    lowerBeak.add(lowerMandible);

    // Olhos laterais, com anel dourado discreto e pupila vertical.
    for (const side of [-1, 1]) {
      const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), rustMaterials.gold);
      eyeSocket.position.set(side * 0.205, 0.07, 0.14);
      eyeSocket.scale.set(0.58, 1.0, 1.0);
      eyeSocket.castShadow = true;
      head.add(eyeSocket);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.049, 16, 12), rustMaterials.eye);
      iris.position.set(side * 0.228, 0.075, 0.15);
      iris.scale.set(0.55, 1.0, 1.0);
      head.add(iris);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), rustMaterials.pupil);
      pupil.position.set(side * 0.245, 0.076, 0.156);
      pupil.scale.set(0.5, 1.1, 1.0);
      head.add(pupil);
      addTube(head, [
        [side * 0.12, 0.17, 0.11],
        [side * 0.205, 0.19, 0.13],
        [side * 0.29, 0.145, 0.09]
      ], rustMaterials.dark, 0.025, 12, 6);
    }

    // Pequena crista de penas avermelhadas e ocres no alto do crânio.
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.075;
      addFeather(head,
        [x * 0.42, 0.22, -0.03],
        [x * 1.55, 0.36 + (2 - Math.abs(i - 2)) * 0.035, -0.32 - (i % 2) * 0.06],
        0.073,
        i % 2 ? rustMaterials.gold : rustMaterials.red,
        'pena da crista do falcão'
      );
    }
    // Pequenas penas que fecham a transição entre cabeça e juba.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        addFeather(head,
          [side * (0.18 + i * 0.02), -0.02 - i * 0.045, -0.08],
          [side * (0.31 + i * 0.035), -0.12 - i * 0.055, -0.27 - i * 0.05],
          0.07,
          i === 1 ? rustMaterials.gold : rustMaterials.red,
          'pena lateral da cabeça'
        );
      }
    }
    return head;
  }

  function addFalconHeadToLion(lion) {
    const headNode = lion.getObjectByName('Head');
    if (!headNode || !headNode.parent) {
      const fallback = buildFalconHead(lion);
      fallback.position.set(0, 1.0, 0.82);
      return { pivot: fallback, beak: lowerBeak };
    }

    const parent = headNode.parent;
    const wrapper = new THREE.Group();
    wrapper.name = 'pivô adicional de olhar de Freak';
    wrapper.position.copy(headNode.position);
    wrapper.quaternion.copy(headNode.quaternion);
    wrapper.scale.copy(headNode.scale);
    parent.add(wrapper);
    headNode.position.set(0, 0, 0);
    headNode.quaternion.identity();
    headNode.scale.set(1, 1, 1);
    wrapper.add(headNode);

    // Mantém o pivô Head e suas animações, mas oculta apenas a malha facial original.
    headNode.traverse(node => {
      if (!node.isMesh) return;
      const hide = material => {
        const clone = material.clone();
        clone.visible = false;
        return clone;
      };
      node.material = Array.isArray(node.material)
        ? node.material.map(hide)
        : hide(node.material);
    });
    const falcon = buildFalconHead(headNode);
    falcon.position.set(0, 0, 0);
    return { pivot: wrapper, beak: lowerBeak };
  }

  function buildDorsalWings(lion) {
    const assembly = new THREE.Group();
    assembly.name = 'par de asas dorsais recolhidas de Freak';
    assembly.position.set(0, 1.02, -0.13);
    lion.add(assembly);

    const wings = [];
    for (const side of [-1, 1]) {
      const wing = new THREE.Group();
      wing.name = side < 0 ? 'asa dorsal esquerda' : 'asa dorsal direita';
      wing.position.set(side * 0.2, 0.035, 0.0);
      assembly.add(wing);
      const rootFeather = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10), rustMaterials.dark);
      rootFeather.scale.set(0.9, 0.45, 1.65);
      rootFeather.position.set(side * 0.06, 0.015, -0.16);
      wing.add(rootFeather);

      for (let i = 0; i < 7; i++) {
        const spread = 0.28 + i * 0.105;
        const rear = 0.25 + i * 0.125;
        addFeather(wing,
          [side * (0.02 + i * 0.025), 0.035 + i * 0.006, 0.02 - i * 0.045],
          [side * spread, 0.065 + i * 0.012, -rear],
          0.105 - i * 0.004,
          i % 3 === 0 ? rustMaterials.gold : (i % 2 ? rustMaterials.dark : rustMaterials.red),
          'pena longa da asa dorsal'
        );
      }
      // Fileira de penas curtas cobre a raiz, deixando as asas assentadas sobre o dorso.
      for (let i = 0; i < 4; i++) {
        addFeather(wing,
          [side * (0.035 + i * 0.03), 0.09, 0.05 - i * 0.025],
          [side * (0.18 + i * 0.075), 0.16, -0.18 - i * 0.07],
          0.085,
          i % 2 ? rustMaterials.gold : rustMaterials.red,
          'pena de cobertura da asa'
        );
      }
      wings.push(wing);
    }
    return wings;
  }

  function recolorLion(lion) {
    const cloned = new Map();
    lion.traverse(node => {
      if (!node.isMesh || !node.material) return;
      const recolor = material => {
        if (!cloned.has(material)) {
          const next = material.clone();
          const name = String(material.name || '').toLowerCase();
          if (/mane|dark|shadow/.test(name)) next.color.setHex(0x54291f);
          else if (/skin|muzzle|belly/.test(name)) next.color.setHex(0xb87850);
          else if (/fur|lion/.test(name)) next.color.setHex(0xa95132);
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

  function findClip(clips, name) {
    const normalized = name.toLowerCase();
    return clips.find(clip => clip.name.toLowerCase() === normalized)
      || clips.find(clip => clip.name.toLowerCase().includes(normalized));
  }

  function play(name, fade = 0.24) {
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

  // Plano B local: se os dois hosts do GLB falharem, Freak continua visível
  // com corpo quadrúpede orgânico de geometria lisa, cabeça de falcão e asas dorsais.
  // É um fallback de disponibilidade, não substitui a inspeção do asset principal.
  function buildFallbackLion() {
    const body = new THREE.Group();
    body.name = 'Freak — corpo quadrúpede de contingência';
    const fur = new THREE.MeshStandardMaterial({ color: 0xa95132, roughness: 0.88 });
    const mane = new THREE.MeshStandardMaterial({ color: 0x54291f, roughness: 0.94 });
    const tawny = new THREE.MeshStandardMaterial({ color: 0xb9744b, roughness: 0.9 });
    const pawMat = new THREE.MeshStandardMaterial({ color: 0x6f3428, roughness: 0.92 });

    function ellipsoid(name, position, scale, material, parent = body) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), material);
      mesh.name = name;
      mesh.position.set(...position);
      mesh.scale.set(...scale);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    ellipsoid('tronco ferrugem', [0, 0.88, -0.08], [0.49, 0.48, 0.91], fur);
    ellipsoid('peito musculoso', [0, 0.89, 0.52], [0.47, 0.48, 0.53], tawny);
    ellipsoid('garupa poderosa', [0, 0.88, -0.62], [0.47, 0.48, 0.48], fur);
    ellipsoid('linha inferior do ventre', [0, 0.53, -0.03], [0.35, 0.19, 0.67], rustMaterials.cream);

    ellipsoid('base da juba escura', [0, 1.08, 0.58], [0.58, 0.61, 0.52], mane);
    for (let i = 0; i < 13; i++) {
      const angle = i / 13 * Math.PI * 2;
      const x = Math.cos(angle) * 0.43;
      const y = 1.03 + Math.sin(angle) * 0.43;
      const z = 0.56 + Math.sin(angle * 2) * 0.12;
      const tuft = ellipsoid('mecha arredondada da juba', [x, y, z], [0.16, 0.21, 0.17], i % 3 ? mane : rustMaterials.dark);
      tuft.rotation.z = Math.sin(angle) * 0.34;
    }
    for (let i = 0; i < 5; i++) {
      ellipsoid('tufo de peito', [(i - 2) * 0.13, 0.61, 0.83], [0.095, 0.16, 0.12], i % 2 ? tawny : mane);
    }

    const legs = [];
    for (const side of [-1, 1]) {
      for (const front of [true, false]) {
        const leg = new THREE.Group();
        leg.name = (front ? 'membro dianteiro ' : 'membro traseiro ') + (side < 0 ? 'esquerdo' : 'direito');
        leg.position.set(side * (front ? 0.32 : 0.31), 0.72, front ? 0.52 : -0.62);
        body.add(leg);

        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.145, 0.42, 16, 1), fur);
        upper.name = 'coxa do membro';
        upper.position.y = -0.18;
        upper.castShadow = true;
        upper.receiveShadow = true;
        leg.add(upper);

        ellipsoid('articulação muscular', [0, -0.38, 0.015], [0.115, 0.14, 0.13], tawny, leg);
        const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.105, 0.31, 14, 1), fur);
        lower.name = 'canela do membro';
        lower.position.set(0, -0.52, 0.045);
        lower.castShadow = true;
        lower.receiveShadow = true;
        leg.add(lower);

        ellipsoid('pata larga', [0, -0.665, 0.10], [0.15, 0.105, 0.19], pawMat, leg);
        for (let toe = -1; toe <= 1; toe++) {
          ellipsoid('dedo da pata', [toe * 0.075, -0.69, 0.225], [0.052, 0.062, 0.09], tawny, leg);
          const claw = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 8), rustMaterials.cream);
          claw.position.set(toe * 0.075, -0.70, 0.29);
          claw.rotation.x = Math.PI / 2;
          leg.add(claw);
        }
        legs.push({ leg, side, front });
      }
    }

    addTube(body, [
      [0, 1.0, -0.92], [0.04, 1.12, -1.25],
      [0.08, 1.18, -1.58], [0.02, 1.28, -1.86]
    ], fur, 0.075, 30, 9);
    ellipsoid('tufo da cauda', [0.02, 1.29, -1.91], [0.105, 0.13, 0.19], mane);

    const falcon = buildFalconHead(body);
    falcon.position.set(0, 1.20, 0.88);
    headPivot = falcon;
    [leftWing, rightWing] = buildDorsalWings(body);
    root.add(body);
    model = body;
    fallbackLegs = legs;
    fallbackMode = true;
    loaded = true;
    failed = false;
    root.userData.loaded = true;
    root.userData.fallback = true;
    root.userData.fallbackReason = 'O GLB remoto não respondeu em nenhum dos hosts.';
    return body;
  }

  function attachLion(gltf) {
    if (disposed) return;
    model = gltf.scene;
    model.name = 'corpo de leão de Freak — asset Vinish.dev adaptado';
    model.scale.setScalar(1.12);
    fallbackMode = false;
    fallbackLegs = [];
    recolorLion(model);
    root.add(model);
    const head = addFalconHeadToLion(model);
    headPivot = head.pivot;
    lowerBeak = head.beak;
    [leftWing, rightWing] = buildDorsalWings(model);

    mixer = new THREE.AnimationMixer(model);
    const idle = findClip(gltf.animations || [], 'idle');
    const walk = findClip(gltf.animations || [], 'walk');
    const run = findClip(gltf.animations || [], 'run');
    if (idle) actions.idle = mixer.clipAction(idle);
    if (walk) actions.walk = mixer.clipAction(walk);
    if (run) actions.run = mixer.clipAction(run);
    play('idle', 0);
    loaded = true;
    root.userData.loaded = true;
    root.userData.animationNames = (gltf.animations || []).map(clip => clip.name);
  }

  function loadFrom(urlIndex = 0) {
    if (disposed || urlIndex >= LION_URLS.length) {
      try {
        buildFallbackLion();
        console.warn('CASABROOKLIN: GLB remoto do Freak indisponível; ativando corpo local de contingência.');
        if (!messageSent) {
          messageSent = true;
          onMessage('Freak apareceu em modo de contingência. O modelo completo será carregado quando a conexão com o fornecedor responder.');
        }
      } catch (fallbackError) {
        failed = true;
        root.userData.loadError = true;
        console.error('CASABROOKLIN: o GLB e o fallback local de Freak falharam.', fallbackError);
        if (!messageSent) {
          messageSent = true;
          onMessage('Não foi possível montar Freak nesta sessão. Verifique a conexão e recarregue a página.');
        }
      }
      return;
    }
    const loader = new GLTFLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(LION_URLS[urlIndex], attachLion, undefined, error => {
      console.warn('CASABROOKLIN: falha no host do Freak:', LION_URLS[urlIndex], error);
      loadFrom(urlIndex + 1);
    });
  }
  loadFrom();

  const interactable = {
    kind: 'freak-companion',
    label: 'Freak',
    name: 'Freak, o grifo egípcio',
    description: 'Um grifo de corpo leonino e cabeça de falcão. A pelagem cor de ferrugem contrasta com as penas douradas e vermelhas recolhidas sobre o dorso.',
    prompt: 'E / INTERAGIR · chamar Freak',
    position: root.position,
    radius: 4.6,
    onInteract: () => {
      if (!loaded) return failed ? 'Freak não conseguiu carregar o corpo do grifo.' : 'Freak ainda está se formando. Aguarde o carregamento terminar.';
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
    const top = candidate.y + 1.38;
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
    if (!loaded || !model || !playerPosition) return;

    const dx = playerPosition.x - root.position.x;
    const dz = playerPosition.z - root.position.z;
    const dy = playerPosition.y - root.position.y;
    const distance = Math.hypot(dx, dz);
    const sameRoofLevel = Math.abs(dy) < 1.45;
    const followArea = zone === 'dock' || zone === 'hall';
    let moving = false;

    if (following && followArea && sameRoofLevel && distance > 2.65 && distance < 16.0) {
      const direction = new THREE.Vector3(dx, 0, dz).normalize();
      const step = Math.min(distance - 2.3, 1.35 * dt);
      const next = root.position.clone().addScaledVector(direction, step);
      // Freak permanece no patamar seguro; esta primeira fase não cria navegação aérea.
      next.x = THREE.MathUtils.clamp(next.x, 25.45, 30.0);
      next.z = THREE.MathUtils.clamp(next.z, 8.55, 13.35);
      if (!isBlocked(next) && step > 0.001) {
        root.position.copy(next);
        root.rotation.y = Math.atan2(direction.x, direction.z);
        moving = true;
      }
    }

    if (moving) play('walk');
    else play('idle');
    if (fallbackMode && fallbackLegs.length) {
      const gait = moving ? Math.sin(elapsed * 7.2) * 0.34 : Math.sin(elapsed * 1.4) * 0.012;
      for (const item of fallbackLegs) {
        const phase = item.front === (item.side < 0) ? 1 : -1;
        item.leg.rotation.x = gait * phase;
      }
    }

    if (distance < 9.0) {
      const desiredYaw = Math.atan2(dx, dz) - root.rotation.y;
      const normalizedYaw = Math.atan2(Math.sin(desiredYaw), Math.cos(desiredYaw));
      if (headPivot) {
        headPivot.rotation.y = THREE.MathUtils.damp(
          headPivot.rotation.y,
          THREE.MathUtils.clamp(normalizedYaw * 0.58, -0.62, 0.62),
          5.5,
          dt
        );
      }
    } else if (headPivot) {
      headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, 0, 2.2, dt);
    }

    const idlePulse = Math.sin(elapsed * 1.7) * 0.012;
    if (!moving) model.position.y = idlePulse;
    if (leftWing) leftWing.rotation.z = Math.sin(elapsed * 1.15) * 0.018;
    if (rightWing) rightWing.rotation.z = -Math.sin(elapsed * 1.15) * 0.018;
    if (lowerBeak) {
      const open = reactionTime > 0 ? Math.sin((2.7 - reactionTime) * 7.5) * 0.14 : 0;
      lowerBeak.rotation.x = THREE.MathUtils.damp(lowerBeak.rotation.x, open, 8, dt);
    }
  }

  function dispose() {
    disposed = true;
    mixer?.stopAllAction();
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