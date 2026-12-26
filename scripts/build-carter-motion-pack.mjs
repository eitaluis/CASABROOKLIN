import { mkdir, rm, writeFile, copyFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';

const root = process.cwd();
const buildDir = path.join(root, 'assets/animations/_carter-motion-build');
const generatedPack = path.join(root, 'assets/animations/carter-moves.ara-pack.json');
const finalPack = path.join(root, 'assets/animations/carter-movement.ara-pack.json');
const finalCredits = path.join(root, 'assets/animations/carter-movement-source-credits.json');
const bagAssetPath = path.join(root, 'assets/models/carter/innerscene-crossbody-bag.glb');
const bagDownloadUrl = 'https://files.innerscene.com/library/crossbody-bag-42a4ebf2/14c278501b0655fa74c6/crossbody-bag.glb';

const selectedClips = [
  {
    slug: 'overhandthrow', id: 'overhandthrow', name: 'Arremesso do cajado',
    category: 'Actions', loop: false,
    sourcePage: 'https://kinemiq.app/animations/action-overhand-throw/',
    sourceLibrary: 'Universal Animation Library by Quaternius'
  },
  {
    slug: 'sprint_shield_loop', id: 'sprint_shield_loop', name: 'Corrida com cajado',
    category: 'Locomotion', loop: true,
    sourcePage: 'https://kinemiq.app/animations/run-sprint-with-a-shield/',
    sourceLibrary: 'Universal Animation Library 2 by Quaternius'
  },
  {
    slug: 'sprint_loop', id: 'sprint_loop', name: 'Corrida sem objeto',
    category: 'Locomotion', loop: true,
    sourcePage: 'https://kinemiq.app/animations/run-sprint/',
    sourceLibrary: 'Universal Animation Library by Quaternius'
  },
  {
    slug: 'ninjajump_start', id: 'ninjajump_start', name: 'Salto ninja — impulso',
    category: 'Actions', loop: false,
    sourcePage: 'https://kinemiq.app/animations/?q=jump&a=k%3Aninjajump_start',
    sourceLibrary: 'Universal Animation Library 2 by Quaternius'
  },
  {
    slug: 'ninjajump_double', id: 'ninjajump_double', name: 'Salto ninja — impulso aéreo',
    category: 'Actions', loop: false,
    sourcePage: 'https://kinemiq.app/animations/jump-ninja-double/',
    sourceLibrary: 'Universal Animation Library 2 by Quaternius'
  },
  {
    slug: 'ninjajump_land', id: 'ninjajump_land', name: 'Salto ninja — aterrissagem',
    category: 'Actions', loop: false,
    sourcePage: 'https://kinemiq.app/animations/jump-ninja-landing/',
    sourceLibrary: 'Universal Animation Library by Quaternius'
  },
  {
    slug: 'idle_shield_break', id: 'protection_block', name: 'Bloqueio defensivo — entrada da proteção',
    category: 'Actions', loop: false,
    sourcePage: 'https://kinemiq.app/animations/block-with-the-shield/',
    sourceLibrary: 'Universal Animation Library by Quaternius'
  },
  {
    slug: 'crouch_idle_loop', id: 'protection_crouch', name: 'Guarda compacta — proteção sustentada',
    category: 'Locomotion', loop: true,
    sourcePage: 'https://kinemiq.app/animations/idle-crouching/',
    sourceLibrary: 'Universal Animation Library by Quaternius'
  },
  {
    slug: 'jump_land', id: 'jump_land', name: 'Aterrissagem',
    category: 'Actions', loop: false,
    sourcePage: 'https://kinemiq.app/animations/jump-landing/',
    sourceLibrary: 'Universal Animation Library by Quaternius'
  },
  {
    slug: 'melee_combo', id: 'melee_combo', name: 'Combo desarmado',
    category: 'Combat', loop: false,
    sourcePage: 'https://kinemiq.app/animations/punch-combo-of-punches-and-kicks/',
    sourceLibrary: 'Universal Animation Library 2 by Quaternius'
  },
  {
    slug: 'sword_heavy_combo', id: 'sword_heavy_combo', name: 'Combo pesado com arma',
    category: 'Combat', loop: false,
    sourcePage: 'https://kinemiq.app/animations/sword-heavy-combo/',
    sourceLibrary: 'Universal Animation Library by Quaternius'
  }
];

function readGlbJson(buffer, name) {
  if (buffer.length < 20 || buffer.subarray(0, 4).toString('ascii') !== 'glTF') {
    throw new Error(name + ': resposta não é um arquivo GLB válido.');
  }
  if (buffer.readUInt32LE(4) !== 2) {
    throw new Error(name + ': versão GLB diferente de 2.');
  }
  const jsonLength = buffer.readUInt32LE(12);
  const jsonType = buffer.readUInt32LE(16);
  if (jsonType !== 0x4e4f534a || jsonLength < 2 || 20 + jsonLength > buffer.length) {
    throw new Error(name + ': chunk JSON do GLB inválido.');
  }
  return JSON.parse(buffer.subarray(20, 20 + jsonLength).toString('utf8').replace(/\0+$/u, '').trim());
}

async function prepare() {
  await rm(buildDir, { recursive: true, force: true });
  await mkdir(path.dirname(bagAssetPath), { recursive: true });
  const bagResponse = await fetch(bagDownloadUrl, { signal: AbortSignal.timeout(60000) });
  if (!bagResponse.ok) {
    throw new Error('Innerscene não entregou o GLB da bolsa (HTTP ' + bagResponse.status + ').');
  }
  const bagBuffer = Buffer.from(await bagResponse.arrayBuffer());
  const bagGltf = readGlbJson(bagBuffer, 'innerscene-crossbody-bag');
  if (!Array.isArray(bagGltf.meshes) || !bagGltf.meshes.length) {
    throw new Error('O GLB da Innerscene não contém malhas.');
  }
  await writeFile(bagAssetPath, bagBuffer);
  const sceneNodes = (bagGltf.nodes || []).map((node, index) => ({
    index, name: node.name || 'node-' + index, mesh: node.mesh ?? null,
    children: node.children || [], translation: node.translation || null,
    rotation: node.rotation || null, scale: node.scale || null
  }));
  const meshSummary = (bagGltf.meshes || []).map((mesh, index) => ({
    index, name: mesh.name || 'mesh-' + index,
    primitives: mesh.primitives?.length || 0,
    materials: [...new Set((mesh.primitives || []).map(p => p.material).filter(Number.isInteger))]
  }));
  console.log('Innerscene CC0 bag stored: ' + bagBuffer.byteLength + ' bytes.');
  console.log('Innerscene node hierarchy: ' + JSON.stringify(sceneNodes));
  console.log('Innerscene mesh summary: ' + JSON.stringify(meshSummary));
  console.log('Innerscene materials: ' + JSON.stringify((bagGltf.materials || []).map((m, i) => ({ index:i, name:m.name || 'material-'+i }))));

  await mkdir(buildDir, { recursive: true });
  const animations = [];
  const creditRecords = [];

  for (const clip of selectedClips) {
    const url = 'https://kinemiq.app/wp-content/kinemiq-app/library/clips/' + clip.slug + '.glb';
    const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
    if (!response.ok) {
      throw new Error('KinemIQ não entregou ' + clip.slug + '.glb (HTTP ' + response.status + ').');
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    const gltf = readGlbJson(buffer, clip.slug);
    const sourceClips = Array.isArray(gltf.animations) ? gltf.animations : [];
    if (!sourceClips.length) {
      throw new Error(clip.slug + ': GLB baixado sem animações.');
    }
    const filename = clip.slug + '.glb';
    await writeFile(path.join(buildDir, filename), buffer);

    const animation = {
      file: filename,
      id: clip.id,
      name: clip.name,
      category: clip.category,
      loop: clip.loop,
      fps: 30
    };
    if (sourceClips[0]?.name) animation.clip = sourceClips[0].name;
    animations.push(animation);
    creditRecords.push({
      id: clip.id,
      source: url,
      sourcePage: clip.sourcePage,
      sourceLibrary: clip.sourceLibrary,
      author: 'Quaternius',
      license: 'CC0-1.0',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      sourceClip: sourceClips[0]?.name || null,
      glbBytes: buffer.byteLength,
      ...(clip.id==='ninjajump_double'||clip.id==='ninjajump_land'?{sha256:createHash('sha256').update(buffer).digest('hex')}:{ }),
      assetExtras: gltf.asset?.extras || null
    });
    console.log('Baixado e validado: ' + filename + ' (' + buffer.byteLength + ' bytes; ' + sourceClips.length + ' clip(s)).');
  }

  const pack = {
    $schema: 'https://ara3dgen.com/schemas/pack-source.v1.json',
    id: 'carter-moves',
    name: 'Carter — corrida, salto e combate',
    author: 'Quaternius (Universal Animation Library / Universal Animation Library 2), distributed by KinemIQ',
    license: 'CC0-1.0',
    homepage: 'https://kinemiq.app/animations/',
    description: 'Onze clipes CC0 escolhidos para Carter Kane, baixados do catálogo KinemIQ e retargetados para o rig Ara por ara3d pack.',
    animations
  };
  await writeFile(path.join(buildDir, 'pack.json'), JSON.stringify(pack, null, 2) + '\n');
  await writeFile(path.join(buildDir, 'source-credits.json'), JSON.stringify({
    generatedAt: new Date().toISOString(),
    bagAsset: { source: 'Innerscene - original model', url: 'https://www.innerscene.com/tools/library/3d-parts/crossbody-bag-42a4ebf2', license: 'CC0-1.0', file: 'assets/models/carter/innerscene-crossbody-bag.glb', bytes: bagBuffer.byteLength },
    sourceLibrary: 'KinemIQ public animation library; all eleven selected clips are Quaternius Universal Animation Library / Universal Animation Library 2',
    sourceCreditsPage: 'https://kinemiq.app/sources/',
    licensingNote: 'Each of the eleven selected clip pages identifies the motion as CC0 1.0 and names the corresponding Quaternius Universal Animation Library or Universal Animation Library 2. The wider KinemIQ catalogue also contains CC BY 3.0 and CC BY 4.0 motions, but those licences do not apply to these eleven selected clips. Page-level source and licence are recorded on each clip below.',
    clips: creditRecords
  }, null, 2) + '\n');
  console.log('Pack source preparado com ' + animations.length + ' animações.');
}

async function publish() {
  const pack = JSON.parse(await readFile(generatedPack, 'utf8'));
  // Both KinemIQ sprint clips contain forward/backward Hips translation
  // inside their cycles. The player controller already moves the character root,
  // so flatten only the local forward axis while retaining vertical bounce,
  // lateral weight shifts, and the full upper/lower-body pose.
  for (const sprintId of ['sprint_loop', 'sprint_shield_loop']) {
    const sprint = pack.animations?.find((animation) => animation.id === sprintId);
    if (!sprint?.motion?.hips || !Number.isInteger(sprint.motion.frames)) {
      throw new Error('O pack Ara não contém o Hips track esperado de ' + sprintId + '.');
    }
    const hipsBuffer = Buffer.from(sprint.motion.hips, 'base64');
    if (hipsBuffer.byteLength !== sprint.motion.frames * 6) {
      throw new Error('O Hips track de ' + sprintId + ' tem tamanho inválido.');
    }
    for (let frame = 0; frame < sprint.motion.frames; frame++) {
      hipsBuffer.writeInt16LE(0, frame * 6 + 4);
    }
    sprint.motion.hips = hipsBuffer.toString('base64');
  }
  const throwMotion = pack.animations?.find(animation => animation.id === 'overhandthrow')?.motion;
  if (!throwMotion?.bones?.includes('RightHand') || !Number.isInteger(throwMotion.frames) || Math.abs(throwMotion.frames - 41) > 2 || throwMotion.loop !== false) {
    throw new Error('Arremesso: o retarget precisa preservar 41 frames, a mão direita e a execução única.');
  }
  await writeFile(finalPack, JSON.stringify(pack, null, 2) + '\n');
  await copyFile(path.join(buildDir, 'source-credits.json'), finalCredits);
  await rm(buildDir, { recursive: true, force: true });
  await rm(generatedPack, { force: true });
  console.log('Pack pronto em assets/animations/carter-movement.ara-pack.json');
}

const mode = process.argv[2];
if (mode === 'prepare') await prepare();
else if (mode === 'publish') await publish();
else throw new Error('Use: node scripts/build-carter-motion-pack.mjs prepare|publish');
