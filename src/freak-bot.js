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
    const feather = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), material);
    feather.name = name;
    feather.position.copy(a).add(b).multiplyScalar(0.5);
    feather.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction.normalize());
    feather.scale.set(width, Math.max(0.018, width * 0.24), Math.max(width, length * 0.58));
    feather.castShadow = true;
    feather.receiveShadow = true;
    parent.add(feather);
    return feather;
  }

  function buildFalconHead(parent) {
    const head = new THREE.Group();
    head.name = 'Cabeça falconídea de Freak';
    head.scale.setScalar(0.80);
    parent.add(head);

    function volume(name, position, scale, material) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), material);
      mesh.name = name;
      mesh.position.set(...position);
      mesh.scale.set(...scale);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      head.add(mesh);
      return mesh;
    }

    // Crânio mais estreito e alongado; evita a aparência de uma cabeça redonda de leão.
    volume('coroa do falcão', [0, 0.035, 0.015], [0.225, 0.255, 0.285], rustMaterials.dark);
    volume('máscara facial ferrugem', [0, -0.075, 0.145], [0.195, 0.18, 0.235], rustMaterials.red);
    volume('garganta dourado-ocre', [0, -0.205, 0.20], [0.135, 0.105, 0.17], rustMaterials.cream);

    // Cera do bico e bico superior comprido, fino e curvado para baixo.
    volume('cera dourada do bico', [0, -0.005, 0.245], [0.095, 0.067, 0.078], rustMaterials.gold);
    addTube(head, [
      [0, 0.015, 0.245],
      [0, -0.035, 0.355],
      [0, -0.115, 0.465],
      [0, -0.245, 0.435]
    ], rustMaterials.beak, 0.044, 26, 10);
    const beakHook = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.125, 12), rustMaterials.beak);
    beakHook.name = 'ponta adunca do bico';
    beakHook.position.set(0, -0.263, 0.424);
    beakHook.rotation.x = -0.48;
    beakHook.castShadow = true;
    head.add(beakHook);

    lowerBeak = new THREE.Group();
    lowerBeak.name = 'mandíbula inferior móvel';
    lowerBeak.position.set(0, -0.125, 0.235);
    head.add(lowerBeak);
    const lowerMandible = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), rustMaterials.beak);
    lowerMandible.name = 'bainha inferior do bico';
    lowerMandible.position.set(0, -0.035, 0.095);
    lowerMandible.scale.set(0.061, 0.043, 0.125);
    lowerMandible.castShadow = true;
    lowerBeak.add(lowerMandible);

    // Olhos âmbar laterais, cavidade escura e sobrancelha de penas inclinada.
    for (const side of [-1, 1]) {
      volume('anel orbital escuro', [side * 0.178, 0.065, 0.145], [0.066, 0.086, 0.052], rustMaterials.dark);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), rustMaterials.eye);
      iris.name = 'íris âmbar de falcão';
      iris.position.set(side * 0.207, 0.066, 0.162);
      iris.scale.set(0.039, 0.052, 0.027);
      iris.castShadow = true;
      head.add(iris);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), rustMaterials.pupil);
      pupil.name = 'pupila vertical';
      pupil.position.set(side * 0.219, 0.066, 0.176);
      pupil.scale.set(0.012, 0.039, 0.012);
      head.add(pupil);
      addFeather(head,
        [side * 0.12, 0.16, 0.12],
        [side * 0.285, 0.205, -0.005],
        0.047, rustMaterials.dark, 'sobrancelha de falcão'
      );
    }

    // Crista curta para trás, sem o tufo esférico ou as pontas metálicas da versão anterior.
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.065;
      addFeather(head,
        [x * 0.55, 0.205, -0.045],
        [x * 1.15, 0.285 + (1.5 - Math.abs(i - 1.5)) * 0.018, -0.34 - (i % 2) * 0.045],
        0.048, i % 2 ? rustMaterials.gold : rustMaterials.red, 'pena da crista'
      );
    }

    // Penas laterais compridas fazem a transição entre a cabeça de ave e o pescoço leonino.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        addFeather(head,
          [side * (0.13 + i * 0.012), -0.045 - i * 0.045, -0.075],
          [side * (0.25 + i * 0.018), -0.16 - i * 0.035, -0.31 - i * 0.035],
          0.052, i === 2 ? rustMaterials.gold : rustMaterials.red, 'pena de transição da nuca'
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

  function buildDorsalWings(lion, backHeight = 1.04) {
    const assembly = new THREE.Group();
    assembly.name = 'par de asas dorsais eriçadas de Freak';
    assembly.position.set(0, backHeight, -0.16);
    lion.add(assembly);

    const wings = [];
    for (const side of [-1, 1]) {
      const wing = new THREE.Group();
      wing.name = side < 0 ? 'asa-escova dorsal esquerda' : 'asa-escova dorsal direita';
      wing.position.set(side * 0.12, 0.015, 0);
      assembly.add(wing);

      // Uma haste baixa e curva sustenta as cerdas; a asa permanece deitada sobre o dorso.
      addTube(wing, [
        [0, 0, 0.02],
        [side * 0.25, 0.025, -0.015],
        [side * 0.56, 0.005, -0.085],
        [side * 0.91, -0.025, -0.19]
      ], rustMaterials.dark, 0.043, 26, 8);

      // Duas fileiras de penas finas criam o contorno eriçado de uma escova invertida.
      for (let i = 0; i < 15; i++) {
        const t = i / 14;
        const x = side * (0.045 + t * 0.82);
        const y = 0.025 + Math.sin(t * Math.PI) * 0.035;
        const z = -0.015 - t * 0.15;
        const length = 0.19 + Math.sin(t * Math.PI) * 0.055;

        addFeather(wing,
          [x, y, z],
          [x + side * 0.035, y + 0.095, z - length],
          0.043,
          i % 5 === 0 ? rustMaterials.gold : (i % 2 ? rustMaterials.red : rustMaterials.dark),
          'cerda posterior da asa dorsal'
        );
        addFeather(wing,
          [x, y - 0.018, z + 0.015],
          [x + side * 0.025, y - 0.045, z + 0.145],
          0.034,
          i % 3 === 0 ? rustMaterials.gold : rustMaterials.red,
          'cerda dianteira da asa dorsal'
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
          if (/mane|dark|shadow/.test(name)) next.color.setHex(0x683326);
          else if (/skin|muzzle|belly/.test(name)) next.color.setHex(0xb8794e);
          else if (/fur|lion/.test(name)) next.color.setHex(0x99452d);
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
    body.name = 'Freak — corpo leonino local de contingência';
    const fur = new THREE.MeshStandardMaterial({ color: 0x99452d, roughness: 0.9 });
    const mane = new THREE.MeshStandardMaterial({ color: 0x683326, roughness: 0.94 });
    const tawny = new THREE.MeshStandardMaterial({ color: 0xb8794e, roughness: 0.9 });
    const pawMat = new THREE.MeshStandardMaterial({ color: 0x623126, roughness: 0.94 });
    const clawMat = new THREE.MeshStandardMaterial({ color: 0x342b25, roughness: 0.72 });

    function ellipsoid(name, position, scale, material, parent = body) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), material);
      mesh.name = name;
      mesh.position.set(...position);
      mesh.scale.set(...scale);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    function segment(name, start, end, radiusTop, radiusBottom, material, parent = body) {
      const a = new THREE.Vector3(...start);
      const b = new THREE.Vector3(...end);
      const axis = new THREE.Vector3().subVectors(b, a);
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radiusTop, radiusBottom, axis.length(), 20, 1),
        material
      );
      mesh.name = name;
      mesh.position.copy(a).add(b).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    // Tronco único e comprido; peito e garupa se sobrepõem suavemente, sem parecerem blocos.
    ellipsoid('tronco leonino contínuo', [0, 1.00, -0.08], [0.49, 0.43, 0.91], fur);
    ellipsoid('peito e ombros', [0, 1.04, 0.46], [0.47, 0.44, 0.49], fur);
    ellipsoid('garupa', [0, 0.99, -0.61], [0.48, 0.42, 0.49], fur);
    ellipsoid('ventre inferior', [0, 0.70, -0.05], [0.35, 0.17, 0.65], tawny);

    // Juba curta, assentada atrás do crânio do falcão. Não forma uma esfera na frente do corpo.
    ellipsoid('volume posterior da juba', [0, 1.24, 0.63], [0.43, 0.43, 0.34], mane);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        addFeather(body,
          [side * (0.25 + (i % 2) * 0.025), 1.39 - i * 0.075, 0.64 - i * 0.018],
          [side * (0.37 + (i % 2) * 0.035), 1.23 - i * 0.075, 0.25 - i * 0.045],
          0.075, i % 3 === 0 ? tawny : mane, 'mecha alongada da juba'
        );
      }
    }
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.105;
      addFeather(body,
        [x, 0.94, 0.77],
        [x * 1.08, 0.68, 0.88],
        0.055, i % 2 ? tawny : mane, 'franja inferior da juba'
      );
    }

    const legs = [];
    for (const side of [-1, 1]) {
      // Dianteira: pivô no ombro para a passada alternada; os volumes ficam no mesmo grupo.
      const frontLeg = new THREE.Group();
      frontLeg.name = side < 0 ? 'perna dianteira esquerda articulada' : 'perna dianteira direita articulada';
      frontLeg.position.set(side * 0.335, 0.98, 0.44);
      body.add(frontLeg);
      ellipsoid('músculo do ombro', [0, -0.02, 0], [0.20, 0.30, 0.27], fur, frontLeg);
      const frontElbow = [side * 0.018, -0.53, 0.09];
      segment('braço dianteiro', [0, 0, 0], frontElbow, 0.14, 0.105, fur, frontLeg);
      ellipsoid('cotovelo dianteiro', frontElbow, [0.108, 0.125, 0.12], tawny, frontLeg);
      segment('antebraço dianteiro', frontElbow, [side * 0.028, -0.79, 0.24], 0.104, 0.09, fur, frontLeg);
      ellipsoid('pata dianteira', [side * 0.03, -0.84, 0.28], [0.15, 0.105, 0.195], pawMat, frontLeg);
      for (let toe = -1; toe <= 1; toe++) {
        ellipsoid('dedo dianteiro', [side * 0.03 + toe * 0.082, -0.865, 0.405], [0.045, 0.05, 0.085], pawMat, frontLeg);
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.065, 9), clawMat);
        claw.name = 'garra dianteira';
        claw.position.set(side * 0.03 + toe * 0.082, -0.87, 0.472);
        claw.rotation.x = Math.PI / 2;
        claw.castShadow = true;
        frontLeg.add(claw);
      }

      // Traseira: coxa mais larga, joelho alto e jarrete avançado, como a locomoção felina.
      const rearLeg = new THREE.Group();
      rearLeg.name = side < 0 ? 'perna traseira esquerda articulada' : 'perna traseira direita articulada';
      rearLeg.position.set(side * 0.335, 0.88, -0.57);
      body.add(rearLeg);
      ellipsoid('coxa traseira', [0, -0.08, 0], [0.225, 0.33, 0.31], fur, rearLeg);
      const rearHock = [side * 0.018, -0.55, 0.25];
      segment('perna superior traseira', [0, 0, 0], rearHock, 0.15, 0.092, fur, rearLeg);
      ellipsoid('jarrete traseiro', rearHock, [0.10, 0.115, 0.11], tawny, rearLeg);
      segment('metatarso traseiro', rearHock, [side * 0.025, -0.78, 0.44], 0.082, 0.092, fur, rearLeg);
      ellipsoid('pata traseira', [side * 0.025, -0.82, 0.48], [0.145, 0.10, 0.18], pawMat, rearLeg);
      for (let toe = -1; toe <= 1; toe++) {
        ellipsoid('dedo traseiro', [side * 0.025 + toe * 0.078, -0.84, 0.595], [0.043, 0.05, 0.075], pawMat, rearLeg);
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.06, 9), clawMat);
        claw.name = 'garra traseira';
        claw.position.set(side * 0.025 + toe * 0.078, -0.855, 0.655);
        claw.rotation.x = Math.PI / 2;
        claw.castShadow = true;
        rearLeg.add(claw);
      }

      legs.push({ leg: frontLeg, side, front: true }, { leg: rearLeg, side, front: false });
    }

    // Cauda flexível com ponta de penas, em vez da esfera solta na extremidade.
    addTube(body, [
      [0, 1.00, -0.96], [0.035, 1.06, -1.23],
      [0.075, 1.14, -1.52], [0.035, 1.21, -1.78]
    ], fur, 0.052, 34, 10);
    for (let i = 0; i < 4; i++) {
      addFeather(body,
        [0.035, 1.20, -1.72],
        [(i - 1.5) * 0.065, 1.26 + (i % 2) * 0.035, -2.03 - (i % 2) * 0.035],
        0.055, i % 2 ? mane : rustMaterials.gold, 'pena terminal da cauda'
      );
    }

    const falcon = buildFalconHead(body);
    falcon.position.set(0, 1.31, 0.98);
    headPivot = falcon;
    [leftWing, rightWing] = buildDorsalWings(body, 1.38);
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
      const gait = moving ? Math.sin(elapsed * 7.2) * 0.16 : Math.sin(elapsed * 1.4) * 0.002;
      for (const item of fallbackLegs) {
        const diagonalPhase = item.side * (item.front ? 1 : -1);
        item.leg.rotation.x = gait * diagonalPhase;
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