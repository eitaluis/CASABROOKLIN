// Sampled character-motion data already approved for residents; this module
// retargets the two approved KinemIQ cycles onto the original terracotta joints.
const sprintBank=new URL('../assets/animations/resident-carter-gait.json?v=resident-shared-gait-20261217a',import.meta.url);
const walkBank=new URL('../assets/animations/terracotta-kinemiq-walk.json?v=kinemiq-shabti-walk-01',import.meta.url);
const WALK_SOURCE='a6212b5f39e546f421f72b3e7b628db4d83e59c66e3affea83664bc507aa2118';
const names=Object.freeze({
 Hips:'pelvis',Spine:'spine_01',Spine1:'spine_02',Spine2:'spine_03',Neck:'neck_01',Head:'Head',
 LeftShoulder:'clavicle_l',LeftArm:'upperarm_l',LeftForeArm:'lowerarm_l',LeftHand:'hand_l',
 RightShoulder:'clavicle_r',RightArm:'upperarm_r',RightForeArm:'lowerarm_r',RightHand:'hand_r',
 LeftUpLeg:'thigh_l',LeftLeg:'calf_l',LeftFoot:'foot_l',LeftToeBase:'ball_l',
 RightUpLeg:'thigh_r',RightLeg:'calf_r',RightFoot:'foot_r',RightToeBase:'ball_r'
});
const expected={walk:'k:walk_fwd_loop',run:'carter-moves/sprint_loop'};
let promise;
export function loadTerracottaGait(){
 const read=url=>fetch(url,{signal:AbortSignal.timeout(8500)}).then(r=>{
   if(!r.ok)throw new Error('Terracotta gait HTTP '+r.status);
   return r.json();
 });
 return promise??=Promise.all([read(sprintBank),read(walkBank)]).then(([bank,walk])=>{
   if(walk.sourceSha256!==WALK_SOURCE||walk.names?.join()!==bank.names?.join())throw Error('Caminhada KinemIQ incorreta.');
   const data={names:bank.names,clips:{walk,run:bank.clips.run}};
   if(data.names?.length!==22||data.names.some(n=>!names[n])||Object.entries(expected).some(([k,id])=>{
    const a=data.clips[k];
    return !a?.duration||a.id!==id||!a.data?.length||a.data.some(row=>row.length!==89||row.some(x=>!Number.isFinite(x)));
   }))throw new Error('Clipes Terracotta incompatíveis');
   return data;
 }).catch(e=>{promise=null;throw e;});
}
export function bindTerracottaGait(T,root,data){
 const joints=[],byName=new Map(),gq=new T.Quaternion(),inv=new T.Quaternion();
 const q1=new T.Quaternion(),q2=new T.Quaternion(),pInv=new T.Quaternion();
 const v=new T.Vector3(),base=new T.Vector3();
 let previous=null, phase=0, corrected=false, last=null, lean=0;
 root.updateWorldMatrix(true,true);root.getWorldQuaternion(inv).invert();
 root.traverse(o=>{if(o.isBone)byName.set(o.name,o);});
 for(const [i,name] of data.names.entries()){
  const bone=byName.get(names[name]);
  if(bone)joints.push({bone,name,i,rest:inv.clone().multiply(bone.getWorldQuaternion(new T.Quaternion())),local:bone.quaternion.clone()});
 }
 if(joints.length!==22)return null;
 const feet=joints.filter(j=>/Foot|Toe/.test(j.name)).map(j=>j.bone);
 const minFoot=()=>{root.getWorldPosition(base);return Math.min(...feet.map(j=>j.getWorldPosition(v).y-base.y));};
 const initialScale=root.getWorldScale(v).y;
 const restFloor=minFoot()/initialScale;
 function reset(){
  if(previous){for(const j of joints)j.bone.quaternion.copy(j.local);}
  lean=0;previous=null;last=null;corrected=false;
 }
 function step(dt,mode,speed,height){
  const clip=data.clips[mode];if(!clip||!Number.isFinite(speed)||speed<.10){reset();return null;}
  lean=0;
  const pace=(mode==='run'?3.65:1.45)*(height/1.60);
  const rate=T.MathUtils.clamp(speed/pace,.55,1.65);
  phase=(phase+Math.min(.08,dt)*rate/clip.duration)%1;
  root.updateWorldMatrix(true,true);
  root.getWorldQuaternion(gq);
  const i=Math.floor(phase*clip.data.length),f=phase*clip.data.length-i;
  const a=clip.data[i], b=clip.data[(i+1)%clip.data.length];
  const alpha=previous===mode?1:T.MathUtils.clamp(dt*12,.05,1);
  const row=new Array(a.length);row[0]=0;
  for(const j of joints){
    const o=1+j.i*4;
    q1.fromArray(a,o).slerp(q2.fromArray(b,o),f).normalize();
    if(last&&alpha<1)q1.slerp(q2.fromArray(last,o),1-alpha);
    q1.toArray(row,o);
    j.bone.parent.getWorldQuaternion(pInv).invert();
    j.bone.quaternion.copy(pInv.multiply(gq).multiply(q1).multiply(j.rest));
    j.bone.updateWorldMatrix(false,true);
  }
  const scale=root.getWorldScale(v).y, target=restFloor*scale, before=minFoot();
  // The stance sole meets the room plane; sprint may retain small flight phases.
  const donorBob=T.MathUtils.lerp(a[0],b[0],f)*height/1.6;
  const desired=mode==='run'?Math.max(0,Math.min(.055,donorBob)):0;
  const parentScale=root.parent?.getWorldScale(v).y??1;
  lean=T.MathUtils.clamp((target+desired-before)/parentScale,-.10,.15);
  root.position.y+=lean;root.updateWorldMatrix(true,true);
  corrected=true;previous=mode;last=row;
  return {clip:clip.id,mapped:joints.length,pace,rate,clearance:minFoot()+lean*parentScale-target};
 }
 return {step,reset};
}
