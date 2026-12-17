import {clone} from 'three/addons/utils/SkeletonUtils.js';
const key=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^(bip\d*|mixamorig|armature)+/,'');
const aliases={pelvis:'hips',spineone:'spine1',spinetwo:'spine2'};
for(const [short,long] of [['l','left'],['r','right']])for(const [nm,tgt] of Object.entries({upperarm:'arm',forearm:'forearm',lowerarm:'forearm',hand:'hand',thigh:'upleg',upperleg:'upleg',calf:'leg',lowerleg:'leg',foot:'foot',toe:'toebase',toe0:'toebase',clavicle:'shoulder'})){
 aliases[short+nm]=long+tgt;aliases[long+nm]=long+tgt;
}
const id=s=>aliases[key(s)]??key(s);
export function createExhibitionRig(THREE,readCharacter){
 let source=null;
 const c=new THREE.Quaternion(),delta=new THREE.Quaternion(),local=new THREE.Quaternion(),temp=new THREE.Quaternion();
 function bind(root){
  const rootQ=root.getWorldQuaternion(new THREE.Quaternion()).invert(),m=new Map();
  root.updateWorldMatrix(true,true);
  root.traverse(n=>{if(n.isBone)m.set(id(n.name),{n,rest:n.quaternion.clone(),world:rootQ.clone().multiply(n.getWorldQuaternion(temp)),pos:n.position.clone()});});
  return m;
 }
 function getSource(){
  if(source)return source;
  const actor=readCharacter?.();
  if(!actor?.ara?.scene)return null;
  const copy=clone(actor.ara.scene);copy.position.set(0,0,0);copy.rotation.set(0,0,0);
  copy.traverse(n=>{if(n.isSkinnedMesh)n.skeleton.pose();});
  const joints=bind(copy),mixer=new THREE.AnimationMixer(copy);
  const clips={
   ready:actor.ara.clip('fight_idle'),
   guard:actor.ara.clip('carter-moves/protection_block'),
   force:actor.ara.clip('point'),
   fire:actor.ara.clip('carter-incantations/spell_cast'),
   fall:actor.haDiFallClip
  };
  source={joints,mixer,clips};return source;
 }
 return {attach(group){
   const joints=bind(group);
   return {sample(mode,age){
     const s=getSource(),clip=s?.clips[mode];if(!clip?.tracks.length)return false;
     s.mixer.stopAllAction();
     for(const d of s.joints.values()){d.n.quaternion.copy(d.rest);d.n.position.copy(d.pos);}
     const action=s.mixer.clipAction(clip).reset().play();
     action.paused=true;action.time=mode==='ready'?age%clip.duration:THREE.MathUtils.clamp(age,0,clip.duration-.0001);
     s.mixer.update(0);
     for(const [name,j] of joints){
       j.n.position.copy(j.pos);
       const d=s.joints.get(name);if(!d){j.n.quaternion.copy(j.rest);continue;}
       c.copy(d.world).invert().multiply(j.world);
       delta.copy(d.rest).invert().multiply(d.n.quaternion);
       local.copy(j.rest).multiply(temp.copy(c).invert()).multiply(delta).multiply(c);
       j.n.quaternion.copy(local).normalize();
       if(mode==='fall'&&name==='hips')j.n.position.y+=(d.n.position.y-d.pos.y)*j.pos.y/Math.max(.3,d.pos.y);
     }
     group.updateWorldMatrix(true,true);return true;
   },restore(){
     for(const j of joints.values()){j.n.position.copy(j.pos);j.n.quaternion.copy(j.rest);}
   }};
 }};
}
