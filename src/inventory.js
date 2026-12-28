import {createKhopeshPalmFit} from './khopesh-palm-fit.mjs?v=approved-20261227-01';
import {getKhopeshSwingVfx} from './khopesh-swing-vfx.mjs?v=solo-recovery-dec28';
import {createDuatShadowStep} from './duat-shadow-step.mjs?v=approved-20261227-01';
import {loadTerracottaMini,placeTerracottaMini} from './terracotta-mini-family.mjs?v=solo-recovery-dec28';
import {swordHiltOrientation} from './sword-grip.mjs?v=approved-20261227-01';
import {createJazHealingPotion,JAZ_POTION_HEAL} from './jaz-healing-potion.mjs?v=approved-20261227-01';
import {createPalmContact} from './palm-contact.mjs?v=approved-20261227-01';
import {staffThrowPitch} from './staff-throw-arc.mjs?v=approved-20261227-01';
import {createStaffShaftAim} from './staff-shaft-axis.mjs?v=approved-20261227-01';
import {STAFF_JAVELIN_ID,STAFF_JAVELIN_RELEASE,STAFF_JAVELIN_RELEASE_PITCH,STAFF_JAVELIN_READY_PITCH} from './staff-javelin-motion.mjs?v=approved-20261227-01';
import {STAFF_TIP_FROM_GRIP,STAFF_PITCH,staffChannels,bodyAim,staffAimQuaternion} from './carter-held-aim.mjs?v=approved-20261227-01';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Inventário diegético do Carter: os objetos ficam no Duat até serem retirados.
// O fluxo de portal e os IDs dos itens são genéricos para reutilização por outros magos.
export function createInventory({
  THREE,
  scene,
  mobile = false,
  character,
  onUse = () => {},
  onMeleeEffort = () => {},
  healPotion = () => ({ok:false,amount:0,reason:'blocked'}),
  notify = () => {},
  canEquip = () => true,
  staffModel = null,
  onUnarmedAttack = () => false, onUnarmedContact = () => {},
  clayScout = null,
  waxGuardian = null,
  deferStaff = false,
  canUse = () => true,
  staffSpellContext = () => 'spell',
  onBlockedUse = () => {},
  setControlsLocked = () => {},
  handBoneCandidates = ['weaponr', 'righthand', 'mixamorigrighthand', 'handr', 'righthandindex1'],
  fallbackSocketPosition = [0.4, 0.94, 0.04]
}) {
  const brass = new THREE.MeshStandardMaterial({ color: 0xb98b4d, metalness: 0.78, roughness: 0.28 });
  const darkBrass = new THREE.MeshStandardMaterial({ color: 0x654322, metalness: 0.68, roughness: 0.38 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x3a251c, roughness: 0.74 });
  const lapis = new THREE.MeshStandardMaterial({ color: 0x245a78, metalness: 0.46, roughness: 0.24 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xb2b9b2, metalness: 0.88, roughness: 0.24 });
  const darkGrip = new THREE.MeshStandardMaterial({ color: 0x241b18, roughness: 0.9 });
  const wax = new THREE.MeshStandardMaterial({ color: 0xd7b979, roughness: 0.76, metalness: 0.01 });
  const waxShade = new THREE.MeshStandardMaterial({ color: 0x9f7a42, roughness: 0.84 });
  const linen = new THREE.MeshStandardMaterial({ color: 0xe2d3ad, roughness: 0.92 });
  const ink = new THREE.MeshStandardMaterial({ color: 0x342a25, roughness: 0.82 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xc69a4c, metalness: 0.72, roughness: 0.32 });

  let weaponBone = null;
  const bonePriority = new Map(handBoneCandidates.map((name, index) => [String(name).toLowerCase().replace(/[^a-z0-9]/g, ''), index]));
  let selectedPriority = Infinity;
  character.model.traverse((node) => {
    if (!node.isBone) return;
    const name = String(node.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const priority = bonePriority.get(name);
    if (priority !== undefined && priority < selectedPriority) {
      weaponBone = node;
      selectedPriority = priority;
    }
  });

  const socket = new THREE.Group();
  socket.name = 'DuatRightHandSocket';
  if (weaponBone) {
    weaponBone.add(socket);
  } else {
    character.model.add(socket);
    socket.position.set(...fallbackSocketPosition);
  }

  function metalBand(parent, y, radius = 0.075) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.018, 7, 18), brass);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    parent.add(band);
  }

  const itemCapabilities = {
    staff: { actions: ['channel_magic', 'melee_impact'], reactions: ['focus_for_spell'] },
    khopesh: { actions: ['melee_slash', 'melee_impact'], reactions: ['weapon_enchantment'] },
    wax_shabti: { actions: ['summon_servant'], reactions: ['levitate', 'animate', 'break', 'repair', 'bind'] },
    magic_box: { actions: ['store_tools', 'open_container'], reactions: ['open', 'close', 'unlock', 'levitate'] },
    papyrus: { actions: ['write', 'draw_hieroglyph'], reactions: ['inscribe', 'burn', 'tear', 'levitate'] },
    reed_pen: { actions: ['write', 'draw_hieroglyph'], reactions: ['enchant', 'levitate'] },
    ink: { actions: ['write', 'draw_hieroglyph'], reactions: ['spill', 'freeze', 'levitate'] },
    protective_amulet: { actions: ['wear', 'ward'], reactions: ['activate_ward', 'enchant', 'levitate'] },
    wax_lump: { actions: ['mold', 'create_shabti'], reactions: ['heat', 'melt', 'levitate'] },
    scribe_palette: { actions: ['mix_pigment', 'hold_ink'], reactions: ['break', 'levitate'] },
    brown_twine: { actions: ['tie', 'bind'], reactions: ['cut', 'burn', 'levitate'] },
    ebony_cat: { actions: ['place_artifact'], reactions: ['animate', 'levitate', 'break', 'repair'] }
  };

  function registerItem(id, group, kind, description) {
    group.name = 'DuatItem_' + id;
    group.visible = false;
    group.userData.itemId = id;
    group.userData.kind = kind;
    group.userData.description = description;
    group.userData.capabilities = itemCapabilities[id] || { actions: [], reactions: [] };
    group.userData.restPosition = group.position.clone();
    group.userData.restQuaternion = group.quaternion.clone();
    group.userData.baseScale = group.scale.clone();
    items.set(id, group);
    socket.add(group);
    return group;
  }

  const items = new Map();

  function buildStaff() {
    const item = registerItem('staff', new THREE.Group(), 'weapon',
      staffModel?.description??'Rune Staff da Vinish: haste de madeira escura, ferro e pedra azul.');
    item.userData.assetState = 'pending';
    return item;
  }

  function buildKhopesh() {
    // Modelo aprovado: Khopesh Vinish.dev, com pivô de empunhadura.
    // O GLB é carregado abaixo; este grupo permanece vazio durante o carregamento.
    const group = new THREE.Group();
    group.name = 'ApprovedVinishKhopesh';
    const item = registerItem('khopesh', group, 'weapon', 'Khopesh Vinish.dev: lâmina curva de bronze, empunhadura de ébano e detalhes discretos');
    item.userData.assetState = 'loading-approved-vinish-khopesh';
    return item;
  }

  function addRod(parent, start, end, radius, material, name) {
    const direction = new THREE.Vector3().subVectors(end, start);
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.82, radius, direction.length(), 10, 1),
      material
    );
    mesh.name = name;
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function buildWaxShabti() {
    // Keep the established item ID and game capabilities; only its presentation changes.
    const group=new THREE.Group();group.position.set(0,-.105,.055);
    const item=registerItem('wax_shabti',group,'artifact','Miniatura do shabti de terracota');
    void loadTerracottaMini().then(source=>{
      item.add(placeTerracottaMini(THREE,source,.1752,{shadow:true}));
    }).catch(error=>console.warn('Miniatura nativa indisponível no inventário:',error));
    return item;
  }

  function buildMagicBox() {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x493021, roughness: 0.82 });
    const lidMat = new THREE.MeshStandardMaterial({ color: 0x65422b, roughness: 0.76 });
    const inlayMat = new THREE.MeshStandardMaterial({ color: 0x99713e, metalness: 0.48, roughness: 0.46 });
    const boxBody = new THREE.Mesh(new THREE.BoxGeometry(0.235, 0.135, 0.17), bodyMat);
    boxBody.position.y = 0.07;
    group.add(boxBody);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.028, 0.18), lidMat);
    lid.position.set(0, 0.15, 0);
    group.add(lid);
    for (const x of [-0.09, 0.09]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.16, 0.19), inlayMat);
      band.position.set(x, 0.078, 0);
      group.add(band);
    }
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.055, 0.012), gold);
    clasp.position.set(0, 0.12, 0.094);
    group.add(clasp);
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.004, 7, 20), gold);
    eye.position.set(0, 0.154, 0.094);
    group.add(eye);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.004, 7, 18, Math.PI), inlayMat);
    handle.position.set(0, 0.19, -0.02);
    handle.rotation.x = Math.PI / 2;
    group.add(handle);
    group.traverse(obj => { if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; } });
    group.position.set(0, -0.075, 0.07);
    return registerItem('magic_box', group, 'container', 'Caixa portátil de instrumentos mágicos');
  }

  function buildPapyrus() {
    const group = new THREE.Group();
    const paperCanvas = document.createElement('canvas');
    paperCanvas.width = 256;
    paperCanvas.height = 160;
    const ctx = paperCanvas.getContext('2d');
    ctx.fillStyle = '#d9c18c';
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = '#9a7847';
    ctx.lineWidth = 3;
    for (let y = 12; y < 160; y += 11) {
      ctx.globalAlpha = 0.22;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y + 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#49372a';
    for (let col = 0; col < 5; col++) {
      const x = 23 + col * 47;
      for (let row = 0; row < 4; row++) {
        const y = 28 + row * 31;
        ctx.strokeRect(x, y, 9, 8);
        ctx.beginPath(); ctx.moveTo(x + 14, y + 3); ctx.lineTo(x + 25, y + 3); ctx.stroke();
      }
    }
    const paperTexture = new THREE.CanvasTexture(paperCanvas);
    paperTexture.colorSpace = THREE.SRGBColorSpace;
    const sheet = new THREE.Mesh(
      new THREE.BoxGeometry(0.205, 0.125, 0.004),
      new THREE.MeshStandardMaterial({ map: paperTexture, roughness: 0.96, side: THREE.DoubleSide })
    );
    sheet.position.z = 0.004;
    group.add(sheet);
    const rollMaterial = new THREE.MeshStandardMaterial({ color: 0xc7a66c, roughness: 0.9 });
    for (const x of [-0.105, 0.105]) {
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.145, 14), rollMaterial);
      roll.rotation.z = Math.PI / 2;
      roll.position.set(x, 0, 0);
      group.add(roll);
      const end = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 12), gold);
      end.rotation.z = Math.PI / 2;
      end.position.set(x + (x > 0 ? 0.076 : -0.076), 0, 0);
      group.add(end);
    }
    group.position.set(0, 0, 0.08);
    group.traverse(obj => { if (obj.isMesh) obj.castShadow = true; });
    return registerItem('papyrus', group, 'tool', 'Folha de papiro preparada para inscrições');
  }

  function buildReedPen() {
    const group = new THREE.Group();
    const reed = new THREE.MeshStandardMaterial({ color: 0x9a794a, roughness: 0.84 });
    const darkReed = new THREE.MeshStandardMaterial({ color: 0x44352a, roughness: 0.74 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.22, 10), reed);
    shaft.position.y = 0.11;
    group.add(shaft);
    const nib = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.035, 8), darkReed);
    nib.position.y = -0.012;
    nib.rotation.x = Math.PI;
    group.add(nib);
    const grip = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0025, 6, 12), gold);
    grip.position.y = 0.045;
    grip.rotation.x = Math.PI / 2;
    group.add(grip);
    group.position.set(0, -0.105, 0.08);
    return registerItem('reed_pen', group, 'tool', 'Cálamo de cana para desenhar hieróglifos');
  }

  function buildInk() {
    const group = new THREE.Group();
    const ceramic = new THREE.MeshStandardMaterial({ color: 0x625044, roughness: 0.48 });
    const darkInk = new THREE.MeshStandardMaterial({ color: 0x171b1d, roughness: 0.22, metalness: 0.08 });
    const vessel = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.045, 0.078, 18, 1), ceramic);
    vessel.position.y = 0.039;
    group.add(vessel);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.027, 16), ceramic);
    neck.position.y = 0.09;
    group.add(neck);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.004, 7, 18), gold);
    lip.position.y = 0.105;
    lip.rotation.x = Math.PI / 2;
    group.add(lip);
    const inkSurface = new THREE.Mesh(new THREE.CircleGeometry(0.019, 20), darkInk);
    inkSurface.position.y = 0.105;
    inkSurface.rotation.x = -Math.PI / 2;
    group.add(inkSurface);
    group.position.set(0, -0.05, 0.08);
    group.traverse(obj => { if (obj.isMesh) obj.castShadow = true; });
    return registerItem('ink', group, 'tool', 'Pequeno recipiente de tinta para inscrições');
  }

  function buildProtectiveAmulet() {
    const group = new THREE.Group();
    const faience = new THREE.MeshStandardMaterial({ color: 0x287f8e, roughness: 0.34, metalness: 0.2 });
    const eyeShape = new THREE.Shape();
    eyeShape.moveTo(-0.058, 0.008);
    eyeShape.quadraticCurveTo(-0.01, 0.065, 0.058, 0.008);
    eyeShape.quadraticCurveTo(0.015, -0.045, -0.058, 0.008);
    const eyeGeo = new THREE.ExtrudeGeometry(eyeShape, {
      depth: 0.018, bevelEnabled: true, bevelSegments: 2,
      bevelSize: 0.004, bevelThickness: 0.003, curveSegments: 16
    });
    const eye = new THREE.Mesh(eyeGeo, gold);
    group.add(eye);
    const inset = new THREE.Mesh(new THREE.ShapeGeometry(eyeShape), faience);
    inset.position.z = 0.021;
    group.add(inset);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), gold);
    pupil.scale.set(0.7, 1.25, 0.45);
    pupil.position.set(0, 0.008, 0.028);
    group.add(pupil);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 8, 20), gold);
    loop.position.set(0, 0.071, 0.004);
    group.add(loop);
    group.position.set(0, -0.045, 0.08);
    group.traverse(obj => { if (obj.isMesh) obj.castShadow = true; });
    return registerItem('protective_amulet', group, 'artifact', 'Amuleto de faiança azul inspirado no olho wedjat');
  }


  function buildWaxLump() {
    const group = new THREE.Group();
    const waxLumpMaterial = new THREE.MeshStandardMaterial({
      color: 0xf0ce89, emissive: 0x775125, emissiveIntensity: .11, roughness: 0.87, metalness: 0.0
    });
    const geometry = new THREE.IcosahedronGeometry(0.075, 2);
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
      const ripple = 1 + 0.075 * Math.sin(x * 34 + z * 17) * Math.cos(y * 27 - x * 11);
      positions.setXYZ(i, x * ripple * 1.15, y * ripple * 0.82, z * ripple);
    }
    geometry.computeVertexNormals();
    const lump = new THREE.Mesh(geometry, waxLumpMaterial);
    lump.name = 'WhiteWaxLump';
    lump.position.y = 0.075;
    lump.rotation.set(0.18, 0.4, -0.12);
    lump.castShadow = true;
    lump.receiveShadow = true;
    group.add(lump);

    const thumbMark = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 12, 8),
      new THREE.MeshStandardMaterial({ color: 0xd6af70, roughness: 0.91 })
    );
    thumbMark.scale.set(1.25, 0.28, 0.82);
    thumbMark.position.set(-0.018, 0.115, 0.045);
    group.add(thumbMark);
    group.position.set(0, -0.055, 0.08);
    return registerItem('wax_lump', group, 'material', 'Pequeno pedaço irregular de cera branca para modelar shabtis');
  }

  function buildScribePalette() {
    const group = new THREE.Group();
    const ebony = new THREE.MeshStandardMaterial({ color: 0x30251d, roughness: 0.78 });
    const edge = new THREE.MeshStandardMaterial({ color: 0x59412c, roughness: 0.88 });
    const pigmentBlack = new THREE.MeshStandardMaterial({ color: 0x161a1a, roughness: 0.38 });
    const pigmentRed = new THREE.MeshStandardMaterial({ color: 0x7c3025, roughness: 0.72 });

    const shape = new THREE.Shape();
    shape.moveTo(-0.092, -0.118);
    shape.lineTo(0.092, -0.118);
    shape.lineTo(0.075, 0.068);
    shape.quadraticCurveTo(0.07, 0.12, 0.028, 0.128);
    shape.lineTo(-0.028, 0.128);
    shape.quadraticCurveTo(-0.07, 0.12, -0.075, 0.068);
    shape.closePath();
    const plateGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.014, bevelEnabled: true, bevelSegments: 3,
      bevelSize: 0.004, bevelThickness: 0.003, curveSegments: 12
    });
    const plate = new THREE.Mesh(plateGeo, ebony);
    plate.name = 'ScribePaletteWood';
    plate.castShadow = true;
    group.add(plate);

    for (const [x, material] of [[-0.043, pigmentBlack], [0.043, pigmentRed]]) {
      const well = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.006, 24), material);
      well.rotation.x = Math.PI / 2;
      well.position.set(x, 0.065, 0.018);
      group.add(well);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.0035, 7, 28), edge);
      rim.position.set(x, 0.065, 0.02);
      group.add(rim);
    }
    for (const y of [-0.075, -0.045, -0.015]) {
      const groove = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.0022, 0.0018), edge);
      groove.position.set(0, y, 0.015);
      group.add(groove);
    }
    const handleHole = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 7, 20), edge);
    handleHole.position.set(0, 0.108, 0.021);
    group.add(handleHole);
    group.position.set(0, -0.085, 0.075);
    return registerItem('scribe_palette', group, 'tool', 'Paleta de escriba com dois poços de pigmento');
  }

  function buildBrownTwine() {
    const group = new THREE.Group();
    const fiber = new THREE.MeshStandardMaterial({ color: 0x987247, roughness: 0.98 });
    const cordPoints = [];
    for (let i = 0; i <= 120; i++) {
      const angle = (i / 120) * Math.PI * 6;
      const radius = 0.052 + 0.003 * Math.sin(angle * 2);
      const y = 0.05 + 0.0035 * Math.sin(angle * 1.4);
      cordPoints.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    }
    const coil = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cordPoints), 120, 0.006, 7, false),
      fiber
    );
    coil.name = 'BrownTwineCoil';
    group.add(coil);

    const looseEnd = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.048, 0.05, -0.01),
      new THREE.Vector3(0.078, 0.043, -0.02),
      new THREE.Vector3(0.092, 0.023, -0.045),
      new THREE.Vector3(0.12, 0.015, -0.055)
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(looseEnd, 24, 0.0055, 7, false), fiber));
    group.position.set(0, -0.035, 0.085);
    return registerItem('brown_twine', group, 'tool', 'Pequeno rolo de cordão marrom');
  }

  function buildEbonyCat() {
    const group = new THREE.Group();
    const ebony = new THREE.MeshStandardMaterial({ color: 0x171719, roughness: 0.38, metalness: 0.12 });
    const ebonySoft = new THREE.MeshStandardMaterial({ color: 0x242326, roughness: 0.52, metalness: 0.08 });
    const bronze = new THREE.MeshStandardMaterial({ color: 0xb28b4e, roughness: 0.42, metalness: 0.7 });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.095, 0.024, 28), ebonySoft);
    base.position.y = 0.012;
    group.add(base);

    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.073, 20, 16), ebony);
    haunch.scale.set(0.9, 1.14, 0.88);
    haunch.position.set(0, 0.105, -0.018);
    group.add(haunch);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.057, 18, 14), ebony);
    chest.scale.set(0.82, 1.52, 0.82);
    chest.position.set(0, 0.17, 0.035);
    group.add(chest);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 16), ebonySoft);
    head.scale.set(1.02, 0.96, 0.92);
    head.position.set(0, 0.285, 0.048);
    group.add(head);

    for (const x of [-0.032, 0.032]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.06, 4), ebony);
      ear.position.set(x, 0.33, 0.045);
      ear.rotation.z = x < 0 ? -0.12 : 0.12;
      group.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), bronze);
      eye.position.set(x * 0.62, 0.29, 0.094);
      group.add(eye);
    }

    for (const x of [-0.041, 0.041]) {
      const foreleg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, 0.11, 12), ebony);
      foreleg.position.set(x, 0.075, 0.072);
      group.add(foreleg);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10), ebonySoft);
      paw.scale.set(1.3, 0.72, 1.5);
      paw.position.set(x, 0.028, 0.08);
      group.add(paw);
    }

    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.05, 0.09, -0.07),
      new THREE.Vector3(0.095, 0.045, -0.11),
      new THREE.Vector3(0.12, 0.09, -0.135),
      new THREE.Vector3(0.115, 0.15, -0.12),
      new THREE.Vector3(0.08, 0.16, -0.105)
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 36, 0.011, 9, false), ebony));
    group.scale.setScalar(0.92);
    group.position.set(0, -0.02, 0.08);
    group.traverse(obj => { if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; } });
    return registerItem('ebony_cat', group, 'artifact', 'Pequena estátua sentada de gato em ébano');
  }

  buildStaff();
  buildKhopesh();
  buildWaxShabti();
  const ritualShabti=new THREE.Group();
  ritualShabti.name='L’MUN · miniatura do shabti de combate';
  let ritualReady=false;
  void loadTerracottaMini().then(source=>{
    ritualShabti.add(placeTerracottaMini(THREE,source,.1752,{shadow:true}));ritualReady=true;
  }).catch(error=>console.warn('Miniatura nativa indisponível no L’MUN:',error));
  ritualShabti.visible=false;
  scene.add(ritualShabti);
  let ritualHandItem=null;
  const ritualPalm=new THREE.Vector3();
  const ritualSupport=createPalmContact(THREE,character.ara?.scene);
  function presentLmunShabti(){
    const pose=character.amaxMotionStatus;
    const show=Boolean(ritualReady&&pose?.mode==='veil'&&pose.elapsed>.13&&pose.elapsed<pose.release);
    ritualShabti.visible=show;
    if(show){
      const item=items.get(activeItem);
      if(item?.visible&&item!==ritualHandItem){ritualHandItem=item;item.visible=false;}
      character.getCastPalmPosition('Left',ritualPalm);
      const surface=ritualSupport(ritualPalm,ritualShabti.position);
      if(!surface)ritualShabti.position.y+=.004;
      ritualShabti.userData.contact=surface?'skin':'bone-fallback';
      const facing=character.getForward();
      ritualShabti.rotation.set(0,Math.atan2(facing.x,facing.z),0);
    }else if(ritualHandItem){
      if(items.get(activeItem)===ritualHandItem&&!transition)ritualHandItem.visible=true;
      ritualHandItem=null;
    }
  }
  buildMagicBox();
  buildPapyrus();
  buildReedPen();
  buildInk();
  buildProtectiveAmulet();
  buildWaxLump();
  buildScribePalette();
  buildBrownTwine();
  buildEbonyCat();

  // Modelo local de Carter, aprovado com os materiais originais da Vinish.
  const approvedStaffLoader = new GLTFLoader();
  const approvedStaffUrl = new URL(staffModel?.url??'../assets/models/rune-staff-vinish.glb?v=rune-staff-20261211a', import.meta.url);
  const approvedStaffItem = items.get('staff');
  const staffGripOffset=new THREE.Vector3().fromArray(staffModel?.grip??[0,.91,0]);
  const staffTipOffset=new THREE.Vector3().fromArray(staffModel?.tip??[0,.91+STAFF_TIP_FROM_GRIP,0]).sub(staffGripOffset);
  if(staffModel){const item=document.querySelector('[data-equip=staff] small');if(item)item.textContent=staffModel.description;}

  const approvedKhopeshLoader = new GLTFLoader();
  const approvedKhopeshUrl = new URL('../assets/models/khopesh-vinish.glb?v=khopesh-local-20261211a', import.meta.url).href;
  const approvedKhopeshItem = items.get('khopesh');
  approvedKhopeshLoader.load(
    approvedKhopeshUrl,
    (gltf) => {
      const model = gltf.scene;
      model.name = 'VinishKhopeshGLB';
      // A página do autor usa o nó Sword como pivô no meio da empunhadura.
      // Preserve the published blade profile and bend, at Carter’s own grip pivot.
      const pivot = model.getObjectByName('Sword') || model;
      pivot.position.set(0,0,0);
      pivot.scale.setScalar(.95);
      model.rotation.set(Math.PI/2,0,0);
      model.position.set(0,0,0);
      model.traverse((node) => {
        if (!node.isMesh) return;
        node.castShadow = true;
        node.receiveShadow = true;
      });
      approvedKhopeshItem.add(model);
      approvedKhopeshItem.userData.assetState = 'loaded';
      approvedKhopeshItem.userData.assetSource = approvedKhopeshUrl;
    },
    undefined,
    (error) => {
      approvedKhopeshItem.userData.assetState = 'fallback-curved';
      const shape=new THREE.Shape();
      shape.moveTo(-.071,-.014);shape.lineTo(.059,-.014);shape.lineTo(.129,-.025);
      shape.quadraticCurveTo(.40,-.035,.50,.095);shape.quadraticCurveTo(.522,.118,.48,.134);
      shape.quadraticCurveTo(.407,.056,.29,.025);shape.lineTo(.059,.014);shape.lineTo(-.071,.014);shape.closePath();
      const backup=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.013,bevelEnabled:true,bevelSegments:2,bevelSize:.005,bevelThickness:.003}),[bladeMat,darkGrip]);
      backup.name='KhopeshFallbackCurved';backup.rotation.x=Math.PI/2;backup.castShadow=true;approvedKhopeshItem.add(backup);
      console.warn('CASABROOKLIN: não foi possível carregar o GLB aprovado da khopesh Vinish.dev.', error);
    }
  );

  let staffEquipRequested=false;
  async function loadApprovedStaff() {
    if (['loading','loaded'].includes(approvedStaffItem.userData.assetState)) return;
    approvedStaffItem.userData.assetState = 'loading';
    refresh();
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), deferStaff ? 22000 : 12000);
    try {
      const response = await fetch(approvedStaffUrl, { signal: abort.signal });
      if (!response.ok) throw Error('GLB HTTP ' + response.status);
      const buffer = await response.arrayBuffer();
      const {scene:model} = await approvedStaffLoader.parseAsync(buffer, new URL('.', approvedStaffUrl).href);
      model.name = staffModel?.name??'VinishRuneStaffGLB';
      // A empunhadura de couro do GLB vai de 0,82 a 1,00 m acima do pé.
      // Alinhe o centro real do couro a WeaponR, sem reescalar o modelo.
      model.position.copy(staffGripOffset).negate();
      const staffTip=new THREE.Object3D();staffTip.name='RuneStaffRealTip';
      staffTip.position.copy(staffTipOffset);approvedStaffItem.add(staffTip);
      if(!staffModel){
        // Carter's original GLB foot is y=0 and crystal tip y=1.707484. Both are physical landmarks, not VFX offsets.
        const staffBase=new THREE.Object3D();staffBase.name='RuneStaffRealBase';
        staffBase.position.copy(staffGripOffset).negate();approvedStaffItem.add(staffBase);
      }
      model.traverse(node => {
        if (!node.isMesh) return;
        node.castShadow = true;
        node.receiveShadow = true;
      });
      approvedStaffItem.add(model);
      approvedStaffItem.userData.assetState = 'loaded';
      approvedStaffItem.userData.assetSource = approvedStaffUrl.href;
    } catch (error) {
      approvedStaffItem.userData.assetState = 'unavailable';
      // Timeout is recoverable through inventory UI; keep non-timeout failures diagnosable.
      if(!abort.signal.aborted)console.warn('CASABROOKLIN: cajado local indisponível; toque no item para tentar de novo.', error);
    } finally {
      clearTimeout(timer);
      const proceed=staffEquipRequested&&approvedStaffItem.userData.assetState==='loaded';
      staffEquipRequested=false;
      refresh();
      if(proceed&&equip('staff'))toggle(false);
    }
  }

  // Track the real right palm during the reach, then retain the contact
  // point while the hand withdraws. The existing artwork is unchanged.
  const chestBoneCandidates = ['spine2', 'mixamorigspine2', 'spine1', 'mixamorigspine1', 'chest', 'spine'];
  const chestBones = new Map();
  const chestBoneNames = new Set(chestBoneCandidates);
  character.model.traverse((node) => {
    if (!node.isBone) return;
    const name = String(node.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (chestBoneNames.has(name) && !chestBones.has(name)) chestBones.set(name, node);
  });
  const chestBone = chestBoneCandidates.map(name => chestBones.get(name)).find(Boolean) || null;
  const duatUnit = (character.height || character.ara?.height || 1.75) / 1.8;
  const portalAnchor = new THREE.Group();
  portalAnchor.name = 'DuatReachAnchor';
  if (chestBone) {
    chestBone.add(portalAnchor);
  } else {
    const characterVisualRoot = character.ara?.scene || character.model;
    characterVisualRoot.add(portalAnchor);
  }

  const portal = new THREE.Group();
  portal.name = 'DuatHandPortal';
  portal.position.set(0, 0, 0);
  const portalGold = new THREE.MeshStandardMaterial({
    color: 0xd5ad62, emissive: 0x8b5a1d, emissiveIntensity: 1.15,
    metalness: 0.48, roughness: 0.38, transparent: true, opacity: 0
  });
  const portalBlue = new THREE.MeshStandardMaterial({
    color: 0x5ac6d1, emissive: 0x1b7e9a, emissiveIntensity: 1.5,
    metalness: 0.12, roughness: 0.3, transparent: true, opacity: 0
  });
  const portalCoreMaterial = new THREE.MeshBasicMaterial({
    color: 0x287c8b, transparent: true, opacity: 0,
    side: THREE.DoubleSide, depthWrite: false
  });
  const portalCore = new THREE.Mesh(new THREE.CircleGeometry(0.17, 48), portalCoreMaterial);
  portalCore.scale.set(0.72, 1.18, 1);
  portalCore.position.z = -0.012;
  portal.add(portalCore);

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.013, 10, 48), portalGold);
  outerRing.scale.set(0.76, 1.2, 1);
  portal.add(outerRing);
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.006, 8, 40), portalBlue);
  innerRing.scale.set(0.74, 1.16, 1);
  innerRing.position.z = 0.009;
  portal.add(innerRing);

  const portalArc = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.003, 6, 42, Math.PI * 1.12), portalGold);
  portalArc.scale.set(0.7, 1.16, 1);
  portalArc.position.z = 0.014;
  portal.add(portalArc);
  portal.visible = false;
  portalAnchor.add(portal);
  const shadowStep=createDuatShadowStep(THREE,portalAnchor,duatUnit);
  const portalPalm=new THREE.Vector3();
  const reachOpenAt=.30,reachContactAt=.82;
  function alignDuatPortal(){
    const palm=character.getCastPalmPosition?.('Right',portalPalm) || socket.getWorldPosition(portalPalm);
    portalAnchor.position.copy(portalAnchor.parent.worldToLocal(palm));
    portalAnchor.updateWorldMatrix(true,true);
  }

  let activeItem = null;
  let transition = null;
  let queuedItem = null;
  let staffWorldDropped = false;
  let pendingStaffThrow = null;
  // Only the old fallback retains its earlier release marker. The approved
  // native javelin clip has its own measured hand-crossing frame at 1.12s.
  const fallbackStaffThrowAction='carter-moves/overhandthrow';
  const fallbackStaffReleaseAt=10/30;
  let pendingKhopesh=null,wardPresentation=false;
  const khopeshSwing=getKhopeshSwingVfx(THREE,scene,{mobile});
  const desiredGrip=new THREE.Quaternion(),parentRotation=new THREE.Quaternion();
  const shaftAim=createStaffShaftAim(THREE);
  const javelinPitch=context=>staffModel?STAFF_JAVELIN_RELEASE_PITCH:staffThrowPitch(context);
  const palmPosition=new THREE.Vector3();
  // Both the native staff and the sword now share the fixed WeaponR contact.
  // +Y is the staff's leather grip axis; the sword's handle runs along +X.
  const khopeshHandle=swordHiltOrientation(THREE);
  const khopeshPalmFit=createKhopeshPalmFit(THREE,{root:character.model,socket,baseline:khopeshHandle});
  function alignItem(item,pitch,blade=false,weight=1){
    const axis=bodyAim(THREE,character.getForward(),pitch);
    const facing=staffAimQuaternion(THREE,axis,desiredGrip);
    socket.getWorldQuaternion(parentRotation).invert();
    item.quaternion.copy(item.userData.restQuaternion).slerp(facing.premultiply(parentRotation),weight);
    item.position.copy(item.userData.restPosition);
    const palm=(!blade?character.getStaffGripPosition?.(palmPosition):null)??character.getCastPalmPosition('Right',palmPosition);
    if(palm)item.position.lerp(socket.worldToLocal(palm),Math.min(1,weight*1.5));
    item.updateWorldMatrix(true,true);
  }
  function usesStaff(mode){return activeItem==='staff'&&!transition&&!wardPresentation&&!staffWorldDropped&&
    approvedStaffItem.userData.assetState==='loaded'&&staffChannels(mode);}
  function presentHeldWeapon(){
    if(transition||wardPresentation||staffWorldDropped)return;
    if(activeItem==='staff'){
      const casting=character.amaxMotionStatus;
      if(casting?.staff&&usesStaff(casting.mode)){
        const t=casting.elapsed,r=casting.release;
        const weight=THREE.MathUtils.smoothstep(t,r*.23,r*.72)*(1-THREE.MathUtils.smoothstep(t,r+.16,r+.37));
        alignItem(approvedStaffItem,STAFF_PITCH,false,weight);
      }else if(pendingStaffThrow){
        const t=character.activeActionElapsed,r=pendingStaffThrow.release;
        if(pendingStaffThrow.action===STAFF_JAVELIN_ID){
          // Carry the staff like a spear while the actual authored body winds up.
          // Keep contact on the skinned palm and align the shaft to the upcoming arc.
          const w=THREE.MathUtils.smoothstep(t,0,.18);
          const pitch=THREE.MathUtils.lerp(STAFF_JAVELIN_READY_PITCH,javelinPitch(pendingStaffThrow.castContext),THREE.MathUtils.smoothstep(t,r*.66,r));
          alignItem(approvedStaffItem,pitch,false,w);
          if(!staffModel&&w>=.999)shaftAim.align(approvedStaffItem,bodyAim(THREE,character.getForward(),pitch));
        }else{
          const w=THREE.MathUtils.smoothstep(t,r*.46,r*.9);
          alignItem(approvedStaffItem,STAFF_PITCH,false,w);
        }
      }else {
        approvedStaffItem.quaternion.copy(approvedStaffItem.userData.restQuaternion);
        approvedStaffItem.position.copy(approvedStaffItem.userData.restPosition);
      }
    }else if(activeItem==='khopesh'){
      const item=approvedKhopeshItem;
      item.quaternion.copy(khopeshHandle);
      item.position.copy(item.userData.restPosition);
      khopeshPalmFit.apply(item);
      item.updateWorldMatrix(true,true);
    }
  }
  const meleeRelease=.44;
  const restRotation = socket.rotation.clone();
  const panel = document.getElementById('inventoryPanel');
  const status = document.getElementById('inventoryStatus');
  const potionButton=document.createElement('button');
  potionButton.id='inventoryPotion';potionButton.className='inventory-item';potionButton.type='button';potionButton.hidden=true;
  potionButton.innerHTML='<span class="inventory-symbol" aria-hidden="true">◈</span><span><strong>Poção de cura</strong><small>Jaz · recupera até '+JAZ_POTION_HEAL+' de vida</small></span><em>BEBER · 1</em>';
  potionButton.setAttribute('aria-label','Beber a poção de cura de Jaz');
  status?.after(potionButton);
  const potion=createJazHealingPotion({heal:amount=>{
    if(transition||pendingStaffThrow||pendingKhopesh||wardPresentation||character.amaxMotionStatus)return {ok:false,amount:0,reason:'blocked'};
    return healPotion(amount);
  },notify,onChange:held=>{potionButton.hidden=!held;}});
  potionButton.addEventListener('click',()=>{if(potion.drink())toggle(false);});
  const clayButton=document.createElement('button');
  const clayMessages={
    clay:['Argila de modelar','Material para um rastreador de treino','MODELAR'],
    molding:['Argila de modelar','Carter está modelando o cão','MODELAGEM'],
    dog:['Cão de argila','A forma está pronta. Falta o selo.','TRAÇAR'],
    tracing:['Cão de argila','Traçando o selo sobre a argila','SELO'],
    marked:['Cão de argila','O selo está pronto.','ANIMAR'],
    waking:['Cão de argila','A magia está despertando o cão','DESPERTANDO'],
    scouting:['Cão de argila','Em busca de pistas de treino','FAREJANDO']
  };
  clayButton.id='inventoryClayScout';clayButton.className='inventory-item';clayButton.type='button';
  clayButton.innerHTML='<span class="inventory-symbol" aria-hidden="true">◇</span><span><strong></strong><small></small></span><em></em>';
  if(clayScout)potionButton.after(clayButton);
  const clayTitle=clayButton.querySelector('strong'),clayDetail=clayButton.querySelector('small'),clayAction=clayButton.querySelector('em');
  let lastClayPhase=null;
  const refreshClay=()=>{
    const phase=clayScout?.status().phase;if(!phase||phase===lastClayPhase)return;
    lastClayPhase=phase;const [title,detail,action]=clayMessages[phase];
    clayTitle.textContent=title;clayDetail.textContent=detail;clayAction.textContent=action;
    clayButton.disabled=!['clay','dog','marked'].includes(phase);
    clayButton.setAttribute('aria-label',action+' · '+title);
  };
  refreshClay();
  clayButton.addEventListener('click',()=>{
    if(transition||pendingStaffThrow||pendingKhopesh||wardPresentation)return;
    if(clayScout?.act()){refreshClay();toggle(false);}
  });



  const itemNames = {
    staff: 'CAJADO MÁGICO',
    khopesh: 'KHOPESH',
    wax_shabti: 'SHABTI DE TERRACOTA',
    magic_box: 'CAIXA DE MAGIA',
    papyrus: 'PAPIRO',
    reed_pen: 'CÁLAMO',
    ink: 'TINTA',
    protective_amulet: 'AMULETO DE PROTEÇÃO',
    wax_lump: 'CERA BRANCA',
    scribe_palette: 'PALETA DE ESCRIBA',
    brown_twine: 'CORDÃO MARROM',
    ebony_cat: 'ESTÁTUA DE GATO EM ÉBANO'
  };

  const toggle = (force) => {
    const open = typeof force === 'boolean' ? force : Boolean(panel?.hidden);
    if (panel) panel.hidden = !open;
    if(open){void shadowStep.prepare();if(deferStaff&&canEquip('staff'))void loadApprovedStaff();}
  };

  const refresh = () => {
    document.querySelectorAll('[data-equip]').forEach((button) => {
      const id = button.dataset.equip;
      if(!canEquip(id)){button.hidden=true;button.disabled=true;return;}
      const selected = id === activeItem || (transition && transition.name === id);
      button.classList.toggle('selected', Boolean(selected));
      const state = button.querySelector('em');
      if (!state) return;
      if (transition?.name === id) {
        state.textContent = transition.mode === 'retrieve' ? 'RETIRANDO' : 'GUARDANDO';
      } else if (id === 'staff' && staffWorldDropped) {
        state.textContent = 'NO CHÃO';
      } else if (id === 'staff' && approvedStaffItem.userData.assetState !== 'loaded') {
        state.textContent = approvedStaffItem.userData.assetState === 'unavailable' ? 'TENTAR DE NOVO' : 'CARREGANDO';
      } else {
        state.textContent = activeItem === id ? 'EM MÃOS' : 'NO DUAT';
      }
    });

    if (status) {
      if (transition?.mode === 'retrieve') status.textContent = 'ABRINDO O DUAT · ' + itemNames[transition.name];
      else if (transition?.mode === 'store') status.textContent = 'RECOLHENDO AO DUAT · ' + itemNames[transition.name];
      else if (activeItem) status.textContent = 'EM MÃOS · ' + itemNames[activeItem];
      else if (staffWorldDropped) status.textContent = 'CAJADO NO CHÃO · APROXIME-SE PARA RECOLHER';
      else status.textContent = 'MÃOS LIVRES · OBJETOS NO DUAT';
    }

    const armed = activeItem === 'staff' || activeItem === 'khopesh';
    character.setHeldCombatItem?.(transition?null:activeItem);
    character.setSprintArmed?.(armed);
    const wax=activeItem==='wax_lump'&&waxGuardian;
    const itemAction=wax?'Criar guardião':'Atacar';
    const label=document.getElementById('inventoryUseLabel');
    if(label)label.textContent=itemAction;
    const touchAction=document.getElementById('inventoryMobileUse');
    if(touchAction)touchAction.textContent=itemAction;
    document.body.classList.toggle('touch-equipment-ready',Boolean(wax||armed));
    [document.getElementById('inventoryUse'), touchAction]
      .forEach((button) => {
        if (!button) return;
        button.disabled = Boolean(transition);
        button.setAttribute('aria-label', activeItem==='wax_lump'&&waxGuardian ? 'Invocar ou recolher o guardião de cera' : armed ? 'Atacar com arma equipada' : 'Ataque corpo a corpo');
      });
  };

  function beginDuatReach(retrieve=false) {
    pendingKhopesh = null;
    socket.rotation.copy(restRotation);
    // The interaction is locked for the full body clip on desktop and mobile.
    setControlsLocked(true);
    character.playAction?.('use_press', { fade: 0.18 });
    shadowStep.stop();
    if(retrieve)void shadowStep.prepare();
    portal.visible = false;
    alignDuatPortal();
    portal.scale.setScalar(0.2);
    portalGold.opacity = 0;
    portalBlue.opacity = 0;
    portalCoreMaterial.opacity = 0;
  }

  function beginRetrieve(name) {
    const group = items.get(name);
    if (!group || transition) return;
    beginDuatReach(true);
    group.visible = true;
    group.scale.setScalar(0.025);
    group.position.copy(group.userData.restPosition).add(new THREE.Vector3(0, 0, 0.19));
    transition = { name, mode: 'retrieve', elapsed: 0, duration: 1.65 };
    refresh();
  }

  function beginStore() {
    if (!activeItem || transition) return;
    beginDuatReach();
    transition = { name: activeItem, mode: 'store', elapsed: 0, duration: 1.65 };
    refresh();
  }

  const equip = (name) => {
    if(name!=='staff')staffEquipRequested=false;
    if(name==='wax_lump')void waxGuardian?.prepare();
    if (!items.has(name)||!canEquip(name)||wardPresentation||pendingKhopesh||pendingStaffThrow||character.amaxMotionStatus||character.elementalMotionStatus) return;
    if (name === 'staff') {
      if (staffWorldDropped) return;
      if (approvedStaffItem.userData.assetState !== 'loaded') {
        staffEquipRequested=true;
        void loadApprovedStaff();
        return false;
      }
    }
    if (transition) {
      queuedItem = name;
      return true;
    }
    if (activeItem === name) {
      beginStore();
      return true;
    }
    if (activeItem) {
      queuedItem = name;
      beginStore();
      return true;
    }
    beginRetrieve(name);
    return true;
  };

  const unequip = () => {
    if(wardPresentation||pendingKhopesh||pendingStaffThrow||character.amaxMotionStatus)return;
    queuedItem = null;
    beginStore();
  };

  let pendingUnarmed=null;
  const useBlocked=()=>Boolean(transition || pendingStaffThrow || pendingKhopesh || wardPresentation);
  // The duel's large attack button can strike even when the held object has its
  // own invocation button. A staff is deliberately handled by the arena spell.
  const useMelee = () => {
    if(useBlocked() || activeItem==='staff')return false;
    const weapon=activeItem==='khopesh'?'khopesh':null;
    if(!canUse(weapon)){if(weapon)onBlockedUse(weapon);return false;}
    if(!weapon){
      if(onUnarmedAttack()){onMeleeEffort();return true;}
      if(character.attack?.(false)){onMeleeEffort();pendingUnarmed=character.activeActionId;return true;}
      return false;
    }
    if(!character.attack?.(true))return false;
    onMeleeEffort();
    pendingKhopesh={action:character.activeActionId,hit:false};
    setControlsLocked(true,{haltMomentum:true});
    return true;
  };
  const use = () => {
    if(useBlocked())return;
    if(activeItem==='wax_lump'&&waxGuardian){waxGuardian.use();return;}
    if(activeItem!=='staff'){useMelee();return;}
    // The original item-specific action remains intact.
    if(!canUse(activeItem)){onBlockedUse(activeItem);return;}
    const castContext=staffSpellContext();
    if(castContext){
      for(const [action,release] of [[STAFF_JAVELIN_ID,STAFF_JAVELIN_RELEASE],[fallbackStaffThrowAction,fallbackStaffReleaseAt]]){
        if(character.playAction?.(action,{fade:.10,interruptOnMovement:false})){
          pendingStaffThrow={castContext,action,release};return;
        }
      }
    }
    const throwStarted=character.playAction?.('throw_grenade',{fade:.14,interruptOnMovement:false});
    if(!throwStarted)character.attack?.(true);
    onUse(activeItem);
  };

  document.getElementById('inventoryToggle')?.addEventListener('click', () => toggle());
  document.getElementById('inventoryMobileToggle')?.addEventListener('click', () => toggle());
  document.getElementById('inventoryClose')?.addEventListener('click', () => toggle(false));
  document.getElementById('inventoryUse')?.addEventListener('click', use);
  document.getElementById('inventoryMobileUse')?.addEventListener('click', use);
  document.querySelectorAll('[data-equip]').forEach(button => {
    button.addEventListener('click', () => {if(equip(button.dataset.equip))toggle(false);});
  });
  document.getElementById('inventoryUnequip')?.addEventListener('click', unequip);
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === 'KeyI') { event.preventDefault(); toggle(); }
    if (event.code === 'KeyF') { event.preventDefault(); use(); }
  });

  refresh();
  if(!deferStaff&&canEquip('staff'))void loadApprovedStaff();

  return {
    preloadStaff:()=>canEquip('staff')?loadApprovedStaff():Promise.resolve(false),
    toggle, equip, unequip, use, useMelee,
    takeJazPotion:()=>potion.give(),
    hasJazPotion:()=>potion.has(),
    get isStaffBraced(){const pose=character.amaxMotionStatus;return Boolean(pose?.staff&&usesStaff(pose.mode)&&pose.elapsed<pose.release+.18);},
    usesStaffChannel:usesStaff,
    getStaffMuzzle(mode){
      if(!usesStaff(mode)||(mode==='hawi'?character.activeActionId!=='carter-moves/sword_heavy_combo':!character.amaxMotionStatus))return null;
      presentHeldWeapon();
      const tip=approvedStaffItem.getObjectByName('RuneStaffRealTip');
      if(!tip)return null;
      const origin=tip.getWorldPosition(new THREE.Vector3());
      const grip=approvedStaffItem.getWorldPosition(new THREE.Vector3());
      return {origin,direction:origin.clone().sub(grip).normalize(),staff:true};
    },
    setWardPresentation(on){wardPresentation=Boolean(on);socket.visible=!wardPresentation;},
    get committedAttack(){return Boolean(pendingKhopesh||pendingStaffThrow);},
    canWordSummon:()=>!staffWorldDropped&&!transition&&activeItem!=='staff'&&approvedStaffItem.userData.assetState==='loaded',
    releaseStaff() {
      if (activeItem !== 'staff' || transition || staffWorldDropped) return null;
      const item = items.get('staff');
      if (!item) return null;
      const pitch=character.activeActionId===STAFF_JAVELIN_ID?javelinPitch(staffSpellContext()):STAFF_PITCH;
      alignItem(item,pitch);
      if(!staffModel&&character.activeActionId===STAFF_JAVELIN_ID)shaftAim.align(item,bodyAim(THREE,character.getForward(),pitch));
      item.updateWorldMatrix(true, true);
      scene.attach(item);
      if(!staffModel&&character.activeActionId===STAFF_JAVELIN_ID)shaftAim.align(item,bodyAim(THREE,character.getForward(),pitch));
      item.visible = true;
      activeItem = null;
      staffWorldDropped = true;
      refresh();
      return item;
    },
    reclaimStaff() {
      const item = items.get('staff');
      if (!item || !staffWorldDropped || transition) return false;
      if(activeItem&&activeItem!=='staff')items.get(activeItem).visible=false;
      socket.attach(item);
      item.position.copy(item.userData.restPosition);
      item.quaternion.copy(item.userData.restQuaternion);
      item.scale.copy(item.userData.baseScale);
      item.visible = true;
      staffWorldDropped = false;
      activeItem = 'staff';
      refresh();
      return true;
    },
    update(dt) {
      shadowStep.advance(dt);
      potion.advance(dt);
      clayScout?.tick(dt);refreshClay();
      waxGuardian?.tick(dt);
      if(waxGuardian&&activeItem==='wax_lump'&&!transition)items.get('wax_lump').visible=!waxGuardian.active;
      if(pendingUnarmed){
        if(character.activeActionId!==pendingUnarmed)pendingUnarmed=null;
        else if(character.activeActionElapsed>=6/30){pendingUnarmed=null;if(canUse(null))onUnarmedContact();}
      }
      if(pendingKhopesh){
        if(character.activeActionId!==pendingKhopesh.action||activeItem!=='khopesh'||wardPresentation){
          pendingKhopesh=null;if(!transition)setControlsLocked(false);
        }else if(!pendingKhopesh.hit&&character.activeActionElapsed>=meleeRelease){
          pendingKhopesh.hit=true;if(canUse('khopesh'))onUse('khopesh');
        }
      }
      if (pendingStaffThrow) {
        if (transition || activeItem !== 'staff' || staffWorldDropped
            || staffSpellContext() !== pendingStaffThrow.castContext
            || character.activeActionId !== pendingStaffThrow.action) {
          pendingStaffThrow = null;
        } else if (character.activeActionElapsed >= pendingStaffThrow.release) {
          pendingStaffThrow = null;
          if (canUse('staff')) onUse('staff');
          else onBlockedUse('staff');
        }
      }
      if (transition) {
        transition.elapsed = Math.min(transition.duration, transition.elapsed + dt);
        const progress = transition.elapsed / transition.duration;
        const smoothstep = (edge0, edge1, value) => {
          const t = THREE.MathUtils.clamp((value - edge0) / (edge1 - edge0), 0, 1);
          return t * t * (3 - 2 * t);
        };
        // In the native 1.65s use_press clip, peak reach is at ~0.82s.
        // Birth follows the rising palm; once contact is achieved, the portal
        // stays there rather than following the retreating hand.
        if(!transition.portalPinned){
          alignDuatPortal();
          if(transition.elapsed>=reachContactAt)transition.portalPinned=true;
        }
        if(!transition.portalStarted&&transition.elapsed>=reachOpenAt){
          transition.portalStarted=true;
          if(transition.mode==='retrieve')shadowStep.play();
          else portal.visible=true;
        }
        const opening = smoothstep(reachOpenAt/transition.duration, 0.42, progress);
        const closing = 1 - smoothstep(0.78, 1.0, progress);
        const portalStrength = opening * closing;
        const item = items.get(transition.name);

        if(transition.mode==='store'){
          portal.scale.set(0.62 + opening * 0.38, 0.76 + opening * 0.24, 1);
          portal.rotation.z -= dt * 0.62;
          portalGold.opacity = portalStrength * 0.92;
          portalBlue.opacity = portalStrength * 0.78;
          portalCoreMaterial.opacity = portalStrength * 0.3;
        }

        if (item) {
          const itemProgress = smoothstep(0.52, 0.94, progress);
          const from = transition.mode === 'retrieve' ? 0.025 : 1;
          const to = transition.mode === 'retrieve' ? 1 : 0.025;
          const itemEase = transition.mode === 'retrieve' ? itemProgress : itemProgress;
          item.scale.setScalar(THREE.MathUtils.lerp(from, to, itemEase));
          const rest = item.userData.restPosition;
          const offset = transition.mode === 'retrieve' ? (1 - itemProgress) * 0.19 : itemProgress * 0.19;
          item.position.copy(rest).add(new THREE.Vector3(0, 0, offset));
        }

        if (progress >= 1) {
          const finished = transition;
          const item = items.get(finished.name);
          if (finished.mode === 'store') {
            if (item) {
              item.visible = false;
              item.scale.copy(item.userData.baseScale);
              item.position.copy(item.userData.restPosition);
            }
            activeItem = null;
          } else {
            activeItem = finished.name;
            if (item) {
              item.scale.copy(item.userData.baseScale);
              item.position.copy(item.userData.restPosition);
            }
          }
          transition = null;
          portal.visible = false;
          portal.scale.setScalar(0);
          portalGold.opacity = 0;
          portalBlue.opacity = 0;
          portalCoreMaterial.opacity = 0;
          socket.rotation.copy(restRotation);
          if (finished.mode === 'retrieve' && queuedItem && queuedItem !== activeItem) {
            // Finish the current retrieval, then store that item before fetching the queued one.
            beginStore();
          } else if (finished.mode === 'store' && queuedItem) {
            const next = queuedItem;
            queuedItem = null;
            beginRetrieve(next);
          } else {
            queuedItem = null;
            setControlsLocked(false);
          }
          refresh();
        }
      }

      // The hand bone alone carries the blade. A second socket swing made
      // the blade rotate out of the palm at the hit marker.
      if(!transition){socket.rotation.copy(restRotation);presentHeldWeapon();}
      khopeshSwing.update(dt);
      khopeshSwing.sample({owner:approvedKhopeshItem,blade:approvedKhopeshItem.getObjectByName('Sword'),
        action:character.activeActionId,time:character.activeActionElapsed,
        enabled:!!pendingKhopesh&&activeItem==='khopesh'&&!transition&&!wardPresentation});
      presentLmunShabti();
    },
    get equipped() {
      return activeItem === 'staff' || activeItem === 'khopesh' ? activeItem : null;
    },
    get activeItem() { return activeItem; },
    getItemInfo(id) {
      const group = items.get(id);
      if (!group) return null;
      return {
        id,
        kind: group.userData.kind,
        description: group.userData.description,
        capabilities: {
          actions: [...group.userData.capabilities.actions],
          reactions: [...group.userData.capabilities.reactions]
        }
      };
    },
    get activeItemInfo() {
      return activeItem ? this.getItemInfo(activeItem) : null;
    },
    get isTransitioning() { return Boolean(transition); },
    get transitionMode() { return transition?.mode || null; },
    get transitionItem() { return transition?.name || null; },
    get hasWeaponSocket() { return Boolean(weaponBone); },
    get itemIds() { return [...items.keys()]; }
  };
}
