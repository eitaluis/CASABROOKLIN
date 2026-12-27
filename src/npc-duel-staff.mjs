import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { STAFF_TIP_FROM_GRIP, STAFF_PITCH, bodyAim, staffAimQuaternion } from './carter-held-aim.mjs?v=approved-20261227-01';
import { createStaffGrip } from './staff-grip.mjs?v=approved-20261227-01';
import { AMAX_DONOR } from './carter-spell-motion.mjs?v=approved-20261227-01';

// Same approved Vinish Rune Staff as Carter's inventory: 0.91 m leather grip
// center and apex 1.707484 m. No generated replacement, no world-space muzzle.
const staffUrl=new URL('../assets/models/rune-staff-vinish.glb?v=rune-staff-20261211a',import.meta.url).href;
let shared=null;
function loadStaff(){
  if(!shared)shared=new GLTFLoader().loadAsync(staffUrl).then(({scene})=>scene).catch(err=>{shared=null;throw err;});
  return shared;
}
const normalize=name=>String(name).toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^(?:bip\d*|mixamorig\d*|armature)+/,'');
const aliases={rhand:'righthand',rforearm:'rightforearm',rupperarm:'rightarm'};
for(const [fi,name] of ['thumb','index','middle','ring','pinky'].entries()){
  for(const k of [0,1,2]) aliases['rfinger'+fi+(k||'')]='righthand'+name+(k+1);
}
export function createNpcDuelStaff(T,model,{forward,load=loadStaff}={}){
  const bones=new Map();model.traverse(n=>{if(n.isBone){const k=normalize(n.name);bones.set(aliases[k]??k,n);}});
  const find=name=>bones.get(normalize(name));
  const hand=find('RightHand'),weapon=find('WeaponR'),arm=find('RightArm'),forearm=find('RightForeArm');
  const index=find('RightHandIndex1'),pinky=find('RightHandPinky1'),middle=find('RightHandMiddle1');
  const knuckles=['RightHandMiddle1','RightHandMiddle2','RightHandMiddle3','RightHandRing1','RightHandRing2','RightHandRing3'].map(find).filter(Boolean);
  // Ara has an authored WeaponR bone in the palm. Other supplied humanoid
  // rigs have explicit finger joints, not a weapon node; use the same six
  // joints as Carter's grip center. No guessed offset if neither is present.
  const anchor=weapon??(hand&&index&&pinky&&middle&&knuckles.length>=4?hand:null);
  const prop=new T.Group();prop.name='NPC · Rune Staff · approved Vinish';prop.visible=false;
  if(anchor)anchor.add(prop);
  const tip=new T.Object3D();tip.name='NPC · Rune Staff · real tip';tip.position.y=STAFF_TIP_FROM_GRIP;prop.add(tip);
  const getForward=forward??(()=>new T.Vector3(0,0,1).applyQuaternion(model.getWorldQuaternion(new T.Quaternion())));
  const grip=createStaffGrip(T,{findBone:find,forward:getForward,staffPitch:STAFF_PITCH});
  const a=new T.Vector3(),b=new T.Vector3(),center=new T.Vector3(),axis=new T.Vector3(),worldQ=new T.Quaternion(),localQ=new T.Quaternion();
  let equipped=false,loading=false,loaded=false,disposed=false,applied=[];
  async function prepare(){
    if(!anchor||disposed||loading||loaded)return;
    loading=true;
    try{
      const source=await load();if(disposed)return;
      const item=source.clone(true);item.position.set(0,-.91,0);item.name='VinishRuneStaffGLB';
      item.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});prop.add(item);loaded=true;prop.visible=equipped;
    }catch(err){console.warn('[NPC Rune Staff]',err?.message??err);}
    finally{loading=false;}
  }
  function equip(on){const next=Boolean(on&&anchor&&!disposed);if(next===equipped)return;equipped=next;prop.visible=equipped&&loaded;if(next)void prepare();else resetPose();}
  function ready(){return equipped&&loaded&&Boolean(anchor)&&prop.visible&&!disposed;}
  function resetPose(){grip.restore();for(const [bone,q] of applied)bone.quaternion.copy(q);applied=[];}
  // Same arm directions and contact envelope as Carter's approved staff release
  // (carter-spell-motion.mjs alignRelease); solve against each real rig length.
  function alignArm(weight){
    if(weight<=0||!arm||!forearm||!hand||!index)return;
    const forward=getForward().setY(0).normalize(),down=new T.Vector3(0,-1,0);
    if(forward.lengthSq()<.9)return;
    const side=forward.clone().cross(new T.Vector3(0,1,0)).normalize();
    const upper=forward.clone().multiplyScalar(.93).addScaledVector(down,.33).addScaledVector(side,.14).normalize();
    const lower=forward.clone().multiplyScalar(.45).addScaledVector(down,-.36).addScaledVector(side,.82).normalize();
    const aim=(bone,end,direction)=>{
      const a=end.getWorldPosition(new T.Vector3()).sub(bone.getWorldPosition(new T.Vector3())).normalize();
      if(!bone.parent||a.lengthSq()<.9)return;
      applied.push([bone,bone.quaternion.clone()]);
      const parent=bone.parent.getWorldQuaternion(new T.Quaternion());
      const local=parent.clone().invert().multiply(new T.Quaternion().setFromUnitVectors(a,direction)).multiply(parent).multiply(bone.quaternion);
      bone.quaternion.slerp(local,weight);bone.updateWorldMatrix(false,true);
    };
    aim(arm,forearm,upper);aim(forearm,hand,lower);aim(hand,index,lower);
  }
  function pose(mode,age=0){
    if(!ready())return false;
    prop.position.set(0,0,0);prop.quaternion.identity();
    const staffCast=mode==='a-max'||mode==='ha-di-native'||mode==='ha-di';
    const r=AMAX_DONOR.release,t=Number.isFinite(age)?age:0;
    const w=staffCast?T.MathUtils.smoothstep(t,r*.23,r*.72)*(1-T.MathUtils.smoothstep(t,r+.16,r+.37)):0;
    if(w>0){if(mode!=='a-max')alignArm(w);grip.apply(w);}
    if(!weapon){
      // Transform actual knuckle center and index-to-pinky grip axis into the
      // right hand's local coordinates. This follows the authored hand pose.
      center.set(0,0,0);for(const bone of knuckles)center.add(bone.getWorldPosition(a));
      center.multiplyScalar(1/knuckles.length);prop.position.copy(anchor.worldToLocal(center));
      axis.copy(index.getWorldPosition(a)).sub(pinky.getWorldPosition(b)).normalize();
      if(axis.lengthSq()<.8)return false;
      prop.quaternion.copy(staffAimQuaternion(T,axis,worldQ).premultiply(anchor.getWorldQuaternion(localQ).invert()));
    }
    if(w>0){
      const aim=bodyAim(T,getForward(),STAFF_PITCH);
      localQ.copy(staffAimQuaternion(T,aim,worldQ)).premultiply(anchor.getWorldQuaternion(new T.Quaternion()).invert());
      prop.quaternion.slerp(localQ,w);
      const palm=grip.center(center);
      if(palm)prop.position.lerp(anchor.worldToLocal(palm),Math.min(1,w*1.5));
    }
    prop.updateWorldMatrix(true,true);return true;
  }
  return {equip,ready,pose,resetPose,prepare,getMuzzle(out){if(!ready())return null;tip.getWorldPosition(out);return out;},dispose(){disposed=true;resetPose();prop.removeFromParent();}};
}
