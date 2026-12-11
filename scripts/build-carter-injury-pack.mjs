// Rebuild: curl the credited GLB, prepare, convert with ara3d@0.18.1, finalize.
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';

const [mode, input, output] = process.argv.slice(2);
const author = "The 100STYLE Dataset — Ian Mason, Sebastian Starke and Taku Komura (2022); distributed by KinemIQ";
const homepage = 'https://kinemiq.app/animations/walk-limping-right/';
const packId = 'carter-injury', clipId = 'limp_right', license = 'CC-BY-4.0';
if (!input || !output) throw new Error('Use prepare <source.glb> <workdir> or finalize <generated.json> <asset.json>');

if (mode === 'prepare') {
  const bytes=await readFile(input);
  if (bytes.length<20 || bytes.toString('ascii',0,4)!=='glTF' ||
      bytes.readUInt32LE(4)!==2 || bytes.readUInt32LE(16)!==0x4e4f534a) throw new Error('Expected a GLB v2.');
  const end=20+bytes.readUInt32LE(12);
  if(end>bytes.length)throw new Error('GLB JSON chunk truncated');
  const gltf=JSON.parse(bytes.toString('utf8',20,end).replace(/\0+$/u,'').trim());
  const clip=gltf.animations?.find(a=>a.name==='Armature');
  if(!clip || !gltf.asset?.copyright?.includes('CC BY 4.0'))throw new Error('Missing credited Armature source clip.');
  await mkdir(output,{recursive:true});
  const filename='limpright_fw.glb';
  await copyFile(input,join(output,filename));
  await writeFile(join(output,'pack.json'),JSON.stringify({
    $schema:'https://ara3dgen.com/schemas/pack-source.v1.json',
    id:packId,name:"Carter — caminhada ferida",author,license,homepage,
    animations:[{file:filename,id:clipId,name:"Caminhada mancando — perna direita",category:'Locomotion',clip:'Armature',loop:true,fps:30}]
  },null,2)+'\n');
} else if (mode === 'finalize') {
  const pack=JSON.parse(await readFile(input,'utf8'));
  const motion=pack.animations?.find(a=>a.id===clipId)?.motion;
  if(pack.kind!=='ara-pack'||pack.version!==1||pack.id!==packId||pack.license!==license||
    !motion?.loop||motion.frames!==117||motion.duration<3.7||motion.duration>4||
    !['LeftFoot','RightFoot','Hips'].every(b=>motion.bones?.includes(b))) throw new Error('Unexpected Ara limp retarget.');
  const hips=Buffer.from(motion.hips,'base64');
  if(hips.byteLength!==motion.frames*6)throw new Error('Invalid Hips track');
  const x0=hips.readInt16LE(0),xEnd=hips.readInt16LE((motion.frames-1)*6);
  for(let f=0;f<motion.frames;f++){
    const i=f*6, x=hips.readInt16LE(i);
    const drift=x0+(xEnd-x0)*f/(motion.frames-1);
    hips.writeInt16LE(Math.min(32767,Math.max(-32768,Math.round(x-drift))),i);
    hips.writeInt16LE(0,i+4);
  }
  motion.hips=hips.toString('base64');
  motion.travel=[0,0,0];
  await mkdir(dirname(output),{recursive:true});
  await writeFile(output,JSON.stringify(pack,null,2)+'\n');
} else throw new Error('Use prepare or finalize.');
