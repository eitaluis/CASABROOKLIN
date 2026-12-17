// Keep the approved staff's WeaponR palm anchor and longitudinal axis; the
// khopesh pulls four fingers around its narrower handle and opposes the thumb.
export function createKhopeshGrip(T,hand,findBone){
 const groups=['Index','Middle','Ring','Pinky','Thumb'].map(name=>{
  const bones=[1,2,3,4].map(i=>findBone('RightHand'+name+i));
  return {thumb:name==='Thumb',bones};
 });
 const y=new T.Vector3(0,1,0),flex=new T.Vector3(0,0,1),curl=new T.Quaternion(),p=new T.Vector3(),target=new T.Vector3(),from=new T.Vector3(),
   point=new T.Vector3(),center=new T.Vector3(),axis=new T.Vector3(),radial=new T.Vector3(),tangent=new T.Vector3(),
   wrist=new T.Quaternion(),inverse=new T.Quaternion(),delta=new T.Quaternion(),desired=new T.Quaternion();
 function aim(bone,a,b,save,weight=1){
  if(!bone?.parent||weight<.001||a.lengthSq()<.001||b.lengthSq()<.001)return;
  save(bone);bone.parent.getWorldQuaternion(inverse).invert();
  delta.setFromUnitVectors(a.normalize(),b.normalize());
  desired.copy(inverse).multiply(delta).multiply(inverse.invert()).multiply(bone.quaternion);
  bone.quaternion.slerp(desired,weight);bone.updateWorldMatrix(false,true);
 }
 return function pose(socket,save,heading=null,wristBlend=1){
  if(!hand||!socket?.parent)return;
  if(heading){
   socket.getWorldQuaternion(wrist);from.copy(y).applyQuaternion(wrist);
   aim(hand,from,heading,save,wristBlend);
  }
  socket.getWorldPosition(point);axis.copy(y).applyQuaternion(socket.getWorldQuaternion(wrist));
  // World bone lengths and the unchanged model grip measure in metres on Carter.
  const r=.020;
  for(const {thumb,bones} of groups){
   if(bones.some(b=>!b))continue;
   bones[0].getWorldPosition(p);
   center.copy(point).addScaledVector(axis,p.clone().sub(point).dot(axis));
   radial.copy(p).sub(center).normalize();
   // Finger bases are spread along the hilt. Curve toward the far side
   // rather than stretching bones or allowing fingers to pass through it.
   tangent.copy(axis).cross(radial).normalize();
   const fingerForward=bones[1].getWorldPosition(new T.Vector3()).sub(p);
   if(tangent.dot(fingerForward)<0)tangent.negate();
   if(thumb)tangent.negate();
   let turn=0;
   for(let i=0;i<3;i++){
    const bone=bones[i],end=bones[i+1];
    bone.getWorldPosition(p);end.getWorldPosition(from).sub(p);
    const len=from.length();
    turn+=thumb?[.30,.55,.68][i]:2*Math.asin(Math.min(.82,len/(2*r)));
    target.copy(center).addScaledVector(radial,r*Math.cos(turn)).addScaledVector(tangent,r*Math.sin(turn)).sub(p);
    aim(bone,from,target,save,thumb?.80:.96);
    if(!thumb){
     // The same staff anchor leaves the khopesh's dark hilt slightly
     // narrower. Close the distal pads farther instead of moving the object.
     const factor=bones[0].name.includes('Pinky')?.81:1;
     bone.quaternion.multiply(curl.setFromAxisAngle(flex,[.72,.46,.32][i]*factor));
     bone.updateWorldMatrix(false,true);
    }
   }
  }
 };
}
