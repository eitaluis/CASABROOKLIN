// Retarget with Ara 0.18.1, then crop the authored airborne interval. Usage:
// node scripts/build-carter-airflip-pack.mjs source  (download exact CC0 GLBs)
// npx ara3d@0.18.1 pack assets/animations/_flip-source
// node scripts/build-carter-airflip-pack.mjs publish
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
const out='assets/animations', dir=path.join(out,'_flip-source');
const clips=[
 {slug:'jump_start',id:'jump_start_normal',name:'Salto normal — impulso',page:'https://kinemiq.app/animations/jump-take-off/',library:'Universal Animation Library',bytes:169776,sha256:'9fb0b9db1dcb51b1460ea75eeca55731e1f8a3de0ee4922dc4efedb9aecc073c'},
 {slug:'jogtoflip',id:'jogtoflip_airborne',name:'Salto duplo — giro acrobático',page:'https://kinemiq.app/animations/move-jog-into-a-flip/',library:'Universal Animation Library 2',bytes:161980,sha256:'5bacaf9d6c5b764fbaf758e0e02ac4533df1b617daff44af11805a0ac179347f'}
];
const link=c=>'https://kinemiq.app/wp-content/kinemiq-app/library/clips/'+c.slug+'.glb';
const hash=b=>createHash('sha256').update(b).digest('hex');
const sourcePack={id:'carter-flip-source',name:'Carter — salto e giro aéreo',author:'Quaternius (KinemIQ)',license:'CC0-1.0',homepage:'https://kinemiq.app/animations/',animations:clips.map(c=>({file:c.slug+'.glb',id:c.id,name:c.name,category:'Actions',loop:false,fps:30,clip:'Armature'}))};
if(process.argv[2]==='source'){
 await mkdir(dir,{recursive:true});
 for(const c of clips) {
  const response=await fetch(link(c)); if(!response.ok)throw Error(response.status+' '+c.slug);
  const b=Buffer.from(await response.arrayBuffer());if(hash(b)!==c.sha256||b.length!==c.bytes)throw Error('Source changed: '+c.slug);
  await writeFile(path.join(dir,c.slug+'.glb'),b);
 }
 await writeFile(path.join(dir,'pack.json'),JSON.stringify(sourcePack));
}else if(process.argv[2]==='publish'){
 for(const c of clips){const file=await readFile(path.join(dir,c.slug+'.glb'));if(hash(file)!==c.sha256)throw Error('Source changed: '+c.slug);}
 const p=JSON.parse(await readFile(path.join(out,'carter-flip-source.ara-pack.json'),'utf8'));
 p.id='carter-airflip';p.name='Carter — salto normal e segundo impulso acrobático';
 const normal=p.animations.find(a=>a.id===clips[0].id);normal.name=clips[0].name;
 const flip=p.animations.find(a=>a.id===clips[1].id);flip.name=clips[1].name;
 const m=flip.motion,start=4,end=24,frames=end-start+1,stride=m.bones.length*8;
 if(m.frames!==37||Buffer.from(m.rot,'base64').length!==37*stride)throw Error('Unexpected donor clip');
 // 37 original frames: after wind-up the feet leave the ground at 4, touch at 24.
 // Keep every authored quaternion in that interval. As the original pelvis
 // translates >3m vertically and >5m horizontally (even overflowing Ara i16),
 // discard its travel. Physics alone owns world height & horizontal motion.
 m.rot=Buffer.from(m.rot,'base64').subarray(start*stride,(end+1)*stride).toString('base64');
 const neutral=Buffer.alloc(frames*6);for(let f=0;f<frames;f++)neutral.writeInt16LE(9850,f*6+2);
 m.hips=neutral.toString('base64');delete m.travel; m.frames=frames;m.duration=Number(((frames-1)/30).toFixed(4));
 await writeFile(path.join(out,'carter-airflip.ara-pack.json'),JSON.stringify(p,null,2)+'\n');
 await writeFile(path.join(out,'carter-airflip-source-credits.json'),JSON.stringify({license:'CC0-1.0',creditsPage:'https://kinemiq.app/sources/',retarget:'Ara 0.18.1, 50 bones, 30fps',clips:clips.map(c=>({id:c.id,author:'Quaternius',source:link(c),sourcePage:c.page,sourceLibrary:c.library,license:'CC0-1.0',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/',sourceClip:'Armature',glbBytes:c.bytes,sha256:c.sha256,...(c.slug==='jogtoflip'?{sourceFrames:37,retargetFrames:[4,24],modifiedTracks:['Hips position (in-place neutral pelvis height; controller handles displacement)'],rotationTracks:'original retargeted quaternions, unchanged, cropped only'}:{sourceFrames:40,retargetFrames:41})}))},null,2)+'\n');
}else throw Error('Use source or publish');
