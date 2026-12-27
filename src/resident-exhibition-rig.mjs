import {createQuakeBraceGesture} from './quake-brace-gesture.mjs?v=approved-20261227-01';
import {buildResidentChestHit,buildResidentImpact} from './resident-chest-hit.mjs?v=approved-20261227-01';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {AMAX_DONOR} from './carter-spell-motion.mjs?v=approved-20261227-01';
import {residentSpellSample,RESIDENT_POSE_CLIPS} from './resident-spell-timing.mjs?v=approved-20261227-01';
const key=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^(bip\d*|mixamorig\d*|armature)+/,'');
const aliases={pelvis:'hips',spineone:'spine1',spinetwo:'spine2'};
for(const [short,long] of [['l','left'],['r','right']]){
 for(const [nm,tgt] of Object.entries({upperarm:'arm',forearm:'forearm',lowerarm:'forearm',hand:'hand',thigh:'upleg',upperleg:'upleg',calf:'leg',lowerleg:'leg',foot:'foot',toe:'toebase',toe0:'toebase',clavicle:'shoulder'})){
  aliases[short+nm]=long+tgt;aliases[long+nm]=long+tgt;
 }
 ['thumb','index','middle','ring','pinky'].forEach((finger,i)=>{
  for(let knuckle=0;knuckle<3;knuckle++)aliases[short+'finger'+i+(knuckle||'')]=long+'hand'+finger+(knuckle+1);
 });
}
export const residentJointId=s=>aliases[key(s)]??key(s);
export function createExhibitionRig(THREE,readCharacter){
 let source=null;
 const c=new THREE.Quaternion(),delta=new THREE.Quaternion(),local=new THREE.Quaternion(),temp=new THREE.Quaternion();
 function bind(root){
  root.updateWorldMatrix(true,true);
  const rootQ=root.getWorldQuaternion(new THREE.Quaternion()).invert(),m=new Map();
  root.traverse(n=>{if(n.isBone){
   const id=residentJointId(n.name);
   if(!m.has(id))m.set(id,{n,rest:n.quaternion.clone(),world:rootQ.clone().multiply(n.getWorldQuaternion(temp)),pos:n.position.clone()});
  }});
  return m;
 }
 function getSource(){
  if(source)return source;
  const actor=readCharacter?.();
  if(!actor?.ara?.scene)return null;
  const copy=clone(actor.ara.scene);copy.position.set(0,0,0);copy.rotation.set(0,0,0);
  // SkeletonUtils clones the bones, not the custom Ara expression channel.
  // Donor clips bind to it even when only skeletal rotations are sampled.
  if(Array.isArray(actor.ara.scene.araFace))copy.araFace=actor.ara.scene.araFace.map(()=>0);
  copy.traverse(n=>{if(n.isSkinnedMesh)n.skeleton.pose();});
  const joints=bind(copy),mixer=new THREE.AnimationMixer(copy);
  const clips=Object.fromEntries(RESIDENT_POSE_CLIPS.map(id=>[id,actor.ara.clip(id)]));clips.fall=actor.haDiFallClip;clips.victory=actor.formalCelebrationClip;
  clips.hit=buildResidentChestHit(THREE,copy);
  for(const id of ['hit-stomach','hit-head'])clips[id]=buildResidentImpact(THREE,copy,id);
  const duration=Object.fromEntries(Object.entries(clips).filter(([,clip])=>clip?.tracks.length&&clip.duration>0).map(([id,clip])=>[id,clip.duration]));
  source={joints,mixer,clips,duration};return source;
 }
 return {attach(group){
   const joints=bind(group);
   const core=['hips','spine','leftarm','leftforearm','lefthand','rightarm','rightforearm','righthand','leftupleg','leftleg','rightupleg','rightleg'];
   const V=()=>new THREE.Vector3();
   const body=V(),forward=V(),side=V(),shoulder=V(),palm=V(),scratch=V(),offset=V(),up=new THREE.Vector3(0,1,0);
   const q=new THREE.Quaternion(),parent=new THREE.Quaternion();let brace=null;
   function centerFire(age){
     const arm=joints.get('leftarm')?.n,hand=joints.get('lefthand')?.n,index=joints.get('lefthandindex1')?.n;
     const smooth=(x)=>THREE.MathUtils.smoothstep(x,0,1);
     const envelope=smooth((age-.145)/.175)*(1-smooth((age-AMAX_DONOR.release-.71)/.14));
     if(!arm?.parent||!hand||envelope<.001)return;
     group.getWorldPosition(body);group.getWorldQuaternion(q);
     forward.set(0,0,1).applyQuaternion(q).setY(0).normalize();side.crossVectors(forward,up);
     arm.getWorldPosition(shoulder);hand.getWorldPosition(palm);
     if(index)palm.lerp(index.getWorldPosition(scratch),.72);
     offset.subVectors(palm,shoulder);
     const x=offset.dot(side),z=offset.dot(forward),radial=Math.hypot(x,z);
     if(radial<.03)return;
     const distance=shoulder.distanceTo(body);
     const scale=THREE.MathUtils.clamp(distance/1.34,.56,1.13);
     const relative=offset.subVectors(shoulder,body).dot(side);
     const weight=envelope*smooth((palm.y-body.y-.76*scale)/(.20*scale));
     const desired=Math.asin(THREE.MathUtils.clamp((-.055*scale-relative)/radial,-.98,.98));
     const raw=desired-Math.atan2(x,z),theta=THREE.MathUtils.clamp(Math.atan2(Math.sin(raw),Math.cos(raw)),-1.34,1.34);
     arm.parent.getWorldQuaternion(parent);
     q.setFromAxisAngle(up,-theta*weight).multiply(parent).premultiply(parent.clone().invert());
     arm.quaternion.premultiply(q).normalize();
   }
   return {coverage:()=>({mapped:joints.size,core:core.filter(name=>joints.has(name)).length,fingers:[...joints.keys()].filter(name=>/hand(?:thumb|index|middle|ring|pinky)[123]$/.test(name)).length}),
   restoreBrace(){brace?.restore();},
   sample(mode,age,{staff=false}={}){
     if(mode==='quake-balance'){
       if(!brace){
         const src=getSource(),raw=src?.clips['brooklyn-quake-brace/z5_upper'],tracks=[];
         // Transfer the donor's upper joint rotations to this exact resident
         // bind before applying the original Z5 planted-foot solver.
         for(const tr of raw?.tracks??[]){
           const m=/(?:\.bones\[([^\]]+)\]|([^./\[\]]+))\.quaternion$/.exec(tr.name),name=m?.[1]??m?.[2],id=name&&residentJointId(name);
           const j=id&&joints.get(id),d=id&&src.joints.get(id);if(!j||!d||!/(arm|forearm|hand|shoulder|spine|head|neck)/.test(id))continue;
           const C=d.world.clone().invert().multiply(j.world),Ci=C.clone().invert(),restInv=d.rest.clone().invert(),values=[];
           const k=new THREE.Quaternion();
           for(let i=0;i<tr.values.length;i+=4){k.fromArray(tr.values,i);k.copy(j.rest).multiply(Ci).multiply(restInv.clone().multiply(new THREE.Quaternion().fromArray(tr.values,i))).multiply(C).normalize();values.push(k.x,k.y,k.z,k.w);}
           tracks.push(new THREE.QuaternionKeyframeTrack(j.n.name+'.quaternion',tr.times,values));
         }
         const upper=tracks.length?new THREE.AnimationClip('Z5 source only',raw.duration,tracks):null;
         brace=createQuakeBraceGesture(THREE,{findBone:n=>joints.get(residentJointId(n))?.n,bodyForward:()=>new THREE.Vector3(0,0,1).applyQuaternion(group.getWorldQuaternion(new THREE.Quaternion())),upperClip:upper});
       }
       return brace.apply(age);
     }
     brace?.restore();
     const s=getSource();if(!s||!core.every(name=>joints.has(name)&&s.joints.has(name)))return false;
     const take=residentSpellSample(mode,age,s.duration),clip=s.clips[take.clip];
     const staffCasting=staff&&['a-max','fire','ha-di-native','ha-di'].includes(mode);
     if(!clip?.tracks.length||clip.duration<=0)return false;
     s.mixer.stopAllAction();
     for(const d of s.joints.values()){d.n.quaternion.copy(d.rest);d.n.position.copy(d.pos);}
     const action=s.mixer.clipAction(clip).reset().play();
     action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;
     action.paused=true;action.time=take.loop?take.age%clip.duration:THREE.MathUtils.clamp(take.age,0,clip.duration-.0001);
     s.mixer.update(0);
     if(take.blendClip&&take.blend>0&&s.clips[take.blendClip]){
       const before=new Map([...s.joints].map(([name,d])=>[name,[d.n.quaternion.clone(),d.n.position.clone()]]));
       s.mixer.stopAllAction();for(const d of s.joints.values()){d.n.quaternion.copy(d.rest);d.n.position.copy(d.pos);}
       const b=s.mixer.clipAction(s.clips[take.blendClip]).reset().play();b.setLoop(THREE.LoopOnce,1);b.paused=true;b.time=take.blendAge;s.mixer.update(0);
       for(const [name,d] of s.joints){const q=before.get(name);if(q){d.n.quaternion.copy(q[0].slerp(d.n.quaternion,take.blend));d.n.position.copy(q[1].lerp(d.n.position,take.blend));}}
     }
     for(const [name,j] of joints){
       if(staffCasting&&((!['a-max','fire'].includes(mode)&&/^(left)(shoulder|arm|forearm|hand)/.test(name))||/^righthand(?:thumb|index|middle|ring|pinky)/.test(name)))continue;
       if(!take.preserveBase)j.n.position.copy(j.pos);
       const d=s.joints.get(name);
       const upper=/^(left|right)(shoulder|arm|forearm|hand)/.test(name)||(take.preserveBase&&/^(spine|neck|head)/.test(name));
       if(!d||(take.upperOnly&&!upper)){if(!take.preserveBase)j.n.quaternion.copy(j.rest);continue;}
       c.copy(d.world).invert().multiply(j.world);
       delta.copy(d.rest).invert().multiply(d.n.quaternion);
       local.copy(j.rest).multiply(temp.copy(c).invert()).multiply(delta).multiply(c);
       if(!take.preserveBase)j.n.quaternion.copy(j.rest);
       j.n.quaternion.slerp(local.normalize(),take.weight??1);
       if(take.hips&&name==='hips')j.n.position.y+=(d.n.position.y-d.pos.y)*j.pos.y/Math.max(.3,d.pos.y);
     }
     group.updateWorldMatrix(true,true);
     // A’MAX now derives its complete arm and torso motion from KayKit; no legacy left-palm centering.
     return true;
   },restore(){
     brace?.restore();for(const j of joints.values()){j.n.position.copy(j.pos);j.n.quaternion.copy(j.rest);}
   }};
 }};
}
