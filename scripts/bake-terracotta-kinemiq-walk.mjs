// SPDX-License-Identifier: CC0-1.0
// Generates motion-only world-relative deltas, never including donor geometry.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const approved='a6212b5f39e546f421f72b3e7b628db4d83e59c66e3affea83664bc507aa2118';
const src=await readFile(process.argv[2]);
if(createHash('sha256').update(src).digest('hex')!==approved)throw Error('Wrong KinemIQ donor');
const length=src.readUInt32LE(12),meta=JSON.parse(src.subarray(20,20+length));
delete meta.images;delete meta.textures;delete meta.materials;
for(const m of meta.meshes??[])for(const p of m.primitives)delete p.material;
const body=Buffer.from(JSON.stringify(meta)),padded=(body.length+3)&~3;
const safe=Buffer.alloc(src.length-length+padded,32);
src.copy(safe,0,0,20);body.copy(safe,20);src.copy(safe,20+padded,20+length);
safe.writeUInt32LE(padded,12);safe.writeUInt32LE(safe.length,8);
const glb=await new GLTFLoader().parseAsync(safe.buffer.slice(safe.byteOffset,safe.byteOffset+safe.byteLength),'');
const donorNames=['pelvis','spine_01','spine_02','spine_03','neck_01','Head','clavicle_l','upperarm_l','lowerarm_l','hand_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r'];
const bank=JSON.parse(await readFile('./assets/animations/resident-carter-gait.json','utf8'));
const root=glb.scene,bones=donorNames.map(n=>root.getObjectByName(n));
if(bones.some(x=>!x))throw Error('Missing native donor joints '+donorNames.filter((_,i)=>!bones[i]));
root.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.pose();});
root.updateMatrixWorld(true);
const q=()=>new T.Quaternion(),v=()=>new T.Vector3();
const toe=bones[17].getWorldPosition(v()).sub(bones[16].getWorldPosition(v()));
const axis=q().setFromAxisAngle(v().set(0,1,0),toe.z<0?Math.PI:0),inverse=axis.clone().invert();
const bind=bones.map(b=>b.getWorldQuaternion(q()).invert()), y=bones[0].getWorldPosition(v()).y;
const clip=glb.animations[0];
if(glb.animations.length!==1||clip.duration<1.3||clip.duration>1.4)throw Error('Unexpected source movement');
const mix=new T.AnimationMixer(root);mix.clipAction(clip).play();
const fps=30,count=Math.round(clip.duration*fps),data=[];
for(let i=0;i<count;i++){
 mix.setTime(i*clip.duration/count);root.updateMatrixWorld(true);
 const delta=bones.map((b,j)=>axis.clone().multiply(b.getWorldQuaternion(q()).multiply(bind[j])).multiply(inverse).normalize());
 data.push([+(bones[0].getWorldPosition(v()).y-y).toFixed(6),...delta.flatMap(q=>q.toArray().map(x=>+x.toFixed(6)))]);
}
const out={id:'k:walk_fwd_loop',sourceSha256:approved,duration:clip.duration,tracks:clip.tracks.length,fps,names:bank.names,data};
await writeFile('./assets/animations/terracotta-kinemiq-walk.json',JSON.stringify(out)+'\n');
console.log(out.id,count,clip.duration,clip.tracks.length,'forward correction',toe.z);
