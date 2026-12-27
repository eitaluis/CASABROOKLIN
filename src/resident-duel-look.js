import {disposeExclusiveCloneSkeletons} from './ios-dormant-actors.mjs?v=approved-20261227-01';
import {createSoleContact} from './sole-contact.mjs?v=approved-20261227-01';
import {createNpcDuelStaff} from './npc-duel-staff.mjs?v=approved-20261227-01';
import {createStairGait} from './stair-gait.mjs?v=approved-20261227-01';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
export const RESIDENT_DUEL_NAMES=Object.freeze(['Nadia','Amir','Leila','Ibrahim','Omar','Hana','Salim','Rami','Tariq','Zara','Farid','Nabil','Jaz','Yasmin','Layla','Maya','Mina','Sami','Nour','Samir','Carter Kane','Sadie Kane','Alyssa','Amos Kane']);
const boneKey=s=>s.toLowerCase().replace(/[^a-z]/g,'').replace(/^(bip|mixamorig|armature)+/,'');
const aliases={head:'Head',neck:'Neck',hips:'Hips',pelvis:'Hips',spine:'Spine',spineone:'Spine1',spinetwo:'Spine2'};
for(const [pre,long] of [['l','Left'],['r','Right']])for(const [suffix,target] of Object.entries({upperarm:'Arm',forearm:'ForeArm',hand:'Hand',thigh:'UpLeg',calf:'Leg',foot:'Foot',toe:'ToeBase',clavicle:'Shoulder'})){aliases[pre+suffix]=long+target;aliases[(long+suffix).toLowerCase()]=long+target;aliases[(long+target).toLowerCase()]=long+target;}
export function attachResidentDuelLook(THREE,avatar,source,name,combatRig){
 if(!source?.isGroup||!RESIDENT_DUEL_NAMES.includes(name))return null;
 const model=clone(source);model.name='Duelista · '+name;model.position.set(0,0,0);model.rotation.set(0,0,0);model.visible=true;
 const joints=[];
 model.traverse(n=>{if(n.isSkinnedMesh){n.skeleton.pose();n.frustumCulled=false;}});
 model.traverse(n=>{if(n.isBone)joints.push({n,base:n.quaternion.clone(),id:aliases[boneKey(n.name)]??n.name});});
 if(!joints.length)return null;
 const palm=joints.find(x=>x.id==='RightHand')?.n;
 const leftPalm=joints.find(x=>x.id==='LeftHand')?.n;const rightIndex=joints.find(x=>/RightHandIndex1/i.test(x.id))?.n;
 const q=new THREE.Quaternion();
 avatar.add(model);
 const staff=createNpcDuelStaff(THREE,model,{forward:()=>new THREE.Vector3(Math.sin(avatar.rotation.y),0,Math.cos(avatar.rotation.y))});
 const sharedCombat=combatRig?.attach(model);
 const soles=createSoleContact(THREE,model);
 const stairGait=createStairGait(THREE,model,1);
 return {active:true,equipStaff:staff.equip,staffReady:staff.ready,poseStaff:staff.pose,getStaffMuzzle:staff.getMuzzle,sampleCombat:(mode,age)=>{const applied=sharedCombat?.sample(mode,age,{staff:staff.ready()})??false;if(applied&&['ha-wi','a-max','quake-balance'].includes(mode)){model.position.y=soles.correction(.65);model.updateWorldMatrix(true,true);}return applied;},show(on){model.visible=on;},sync(motion,dt,gesture){
  sharedCombat?.restoreBrace?.();staff.resetPose();
  stairGait.restore();model.position.y=0;
  for(const {n,base,id} of joints){
   const bone=motion?.rig.get(id),origin=motion?.rest.get(id);
   if(!bone||!origin){n.quaternion.copy(base);continue;}
   n.quaternion.copy(q.copy(base).multiply(origin.inv).multiply(bone.quaternion)).normalize();
  }
  model.updateWorldMatrix(true,true);stairGait.apply(dt,{support:motion?.stairSupport,speed:motion?.speed});
 },getCastPalm(out){if(!palm)return null;palm.getWorldPosition(out);if(rightIndex)out.lerp(rightIndex.getWorldPosition(new THREE.Vector3()),.72);return out;},getSpellSocket(out,side='Right'){const hand=side==='Left'?leftPalm:palm;return hand?hand.getWorldPosition(out):avatar.localToWorld(out.set(side==='Left'?-.25:.25,1.05,.12));},dispose(){staff.dispose();disposeExclusiveCloneSkeletons(model);avatar.remove(model);}};
}
