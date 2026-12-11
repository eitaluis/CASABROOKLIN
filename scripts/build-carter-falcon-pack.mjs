import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';

const defs = [
  ['spell_simple_enter','spell-start','spell_start','Concentração da metamorfose',17],
  ['jump_start','jump-take-off','jump_takeoff','Impulso da metamorfose',40],
  ['jump_land','jump-landing','jump_land','Aterrissagem da metamorfose',39],
];
const sourceBase='https://kinemiq.app/wp-content/kinemiq-app/library/clips/';
const attribution='Quaternius, Universal Animation Library; distribuída pela KinemIQ';
const packId='carter-falcon', license='CC0-1.0';
const [mode,input,output]=process.argv.slice(2);
const json=data=>JSON.stringify(data,null,2)+'\n';
assert(input && output,'Use prepare <dir with downloaded GLBs> <Ara input dir> or finalize <generated pack> <final pack>');
if(mode==='prepare') {
 await mkdir(output,{recursive:true});
 const animations=[], sources=[];
 for(const [slug,page,id,name,frames] of defs) {
  const file=slug+'.glb', bytes=await readFile(join(input,file));
  assert(bytes.toString('ascii',0,4)==='glTF' && bytes.readUInt32LE(4)===2
    && bytes.readUInt32LE(8)===bytes.length && bytes.readUInt32LE(16)===0x4e4f534a);
  const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString('utf8').trim());
  assert.equal(doc.animations?.length,1, 'Exactly one official source clip expected');
  const clip=doc.animations[0].name;
  sources.push({id,packId:id==='jump_land'?'carter-moves':packId,author:attribution,license,
    licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/', sourcePage:'https://kinemiq.app/animations/'+page+'/',
    source:sourceBase+file, sourceClip:clip, sourceFrames:frames, glbBytes:bytes.length,
    sha256:createHash('sha256').update(bytes).digest('hex'),sourceCopyright:doc.asset.copyright??null});
  if(id==='jump_land') continue;
  await copyFile(join(input,file),join(output,file));
  animations.push({file,id,name,category:'Actions',clip,loop:false,fps:30});
 }
 await writeFile(join(output,'pack.json'),json({$schema:'https://ara3dgen.com/schemas/pack-source.v1.json',
    id:packId,name:'Carter — metamorfose em falcão',author:attribution,license,
    homepage:'https://kinemiq.app/animations/',description:'Duas ações humanas CC0 retargetadas para Ara. A aterrissagem G continua no pack compartilhado carter-moves.',animations}));
 await writeFile(join(dirname(output),'carter-falcon-source-credits.json'),json({sources}));
} else if(mode==='finalize'){
 const pack=JSON.parse(await readFile(input,'utf8'));
 assert(pack.kind==='ara-pack' && pack.version===1 && pack.id===packId && pack.license===license);
 for(const [, , id,, expected] of defs.slice(0,2)) {
  const m=pack.animations.find(a=>a.id===id)?.motion;
  assert(m && m.loop===false && Math.abs(m.frames-expected)<=1);
  assert(['Hips','LeftFoot','RightFoot','RightHand','LeftHand'].every(b=>m.bones.includes(b)));
  assert.equal(Buffer.from(m.hips,'base64').byteLength,m.frames*6);
  console.log(id, m.frames, m.duration, m.travel);
 }
 await writeFile(output,json(pack));
} else throw Error('Unknown mode '+mode);
