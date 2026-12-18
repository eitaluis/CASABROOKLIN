// The game's existing native fight_idle (licensed in the Carter pack) poses
// the upper body only. Legs, controller and authored punch remain in charge.
export function createHorusFistGuard(T,findBone,clip){
 const tracks=[];
 for(const track of clip?.tracks??[]){
  const {propertyName,objectIndex,nodeName}=T.PropertyBinding.parseTrackName(track.name);
  const name=objectIndex??nodeName;
  if(propertyName!=='quaternion'||!name||!/(?:Left|Right)(?:Shoulder|Arm|ForeArm|Hand(?:Thumb|Index|Middle|Ring|Pinky)?[1-3]?)$/.test(name))continue;
  const bone=findBone(name);if(bone)tracks.push({bone,track:track.createInterpolant(new Float32Array(4))});
 }
 const q=new T.Quaternion();let undo=[],weight=0,t=0;
 const limbs=['Left','Right'].map(s=>({upper:findBone(s+'Arm'),hand:findBone(s+'HandMiddle2')??findBone(s+'Hand')}));
 const [left,right]=limbs;
 const vL=new T.Vector3(),vR=new T.Vector3(),side=new T.Vector3(),origin=new T.Vector3(),tip=new T.Vector3(),now=new T.Vector3(),aim=new T.Vector3(),body=new T.Vector3();
 const parent=new T.Quaternion(),steer=new T.Quaternion();
 return {
  restore(){for(const [bone,previous] of undo)bone.quaternion.copy(previous);undo=[];},
  apply(active,dt,speed,allowed){
   if(!allowed){weight=0;return;}
   const wanted=active?1-.92*T.MathUtils.smoothstep(speed,1.25,2.75):0;
   weight+=(wanted-weight)*(1-Math.exp(-dt*16));
   if(weight<.002||!tracks.length)return;
   t=(t+dt)%clip.duration;
   for(const {bone,track} of tracks){
    undo.push([bone,bone.quaternion.clone()]);
    bone.quaternion.slerp(q.fromArray(track.evaluate(t)),weight);
   }
   if(left.upper&&right.upper){
    left.upper.getWorldPosition(vL);right.upper.getWorldPosition(vR);
    side.subVectors(vR,vL).normalize();
    body.set(0,1,0);
    for(const [i,{upper,hand}] of limbs.entries()){
     if(!upper||!hand||!upper.parent)continue;
     upper.getWorldPosition(origin);hand.getWorldPosition(tip);
     now.subVectors(tip,origin).normalize();
     aim.copy(tip).addScaledVector(side,(i===0?-1:1)*.14*weight).addScaledVector(body,-.065*weight).sub(origin).normalize();
     steer.setFromUnitVectors(now,aim);
     upper.parent.getWorldQuaternion(parent);
     steer.premultiply(parent.clone().invert()).multiply(parent);
     upper.quaternion.premultiply(steer);
    }
   }
  }
 };
}
