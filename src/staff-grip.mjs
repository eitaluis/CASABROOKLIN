// Adapt the existing approved Quaternius sword-grip fingers to the cylindrical
// rune staff without introducing a new animation asset. The staff axis goes
// through the closed fist from the little-finger side towards the index/thumb.
export function createStaffGrip(T,{findBone,forward,staffPitch=0}) {
 const hand=findBone('RightHand'), elbow=findBone('RightForeArm'), index=findBone('RightHandIndex1'),pinky=findBone('RightHandPinky1');
 const joints=['Middle1','Middle2','Middle3','Ring1','Ring2','Ring3'].map(n=>findBone('RightHand'+n)).filter(Boolean);
 const a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3(),aim=new T.Vector3(),handLength=new T.Vector3(),forearm=new T.Vector3(),z=new T.Vector3(),q=new T.Quaternion(),fromBasis=new T.Quaternion(),parent=new T.Quaternion(),out=new T.Quaternion(),basis=new T.Matrix4();
 let saved=null,active=false;
 return {
  restore(){if(saved&&hand)hand.quaternion.copy(saved);saved=null;active=false;},
  apply(weight){
   if(!hand?.parent||!index||!pinky||joints.length<4||weight<=.001)return false;
   hand.updateWorldMatrix(true,true);
   axis.copy(index.getWorldPosition(a)).sub(pinky.getWorldPosition(b)).normalize();
   aim.copy(forward()).setY(0).normalize().multiplyScalar(Math.cos(staffPitch));aim.y=Math.sin(staffPitch);
   if(axis.lengthSq()<.8||aim.lengthSq()<.8)return false;
   saved=hand.quaternion.clone();
   if(elbow){
    handLength.copy(index.getWorldPosition(a)).add(pinky.getWorldPosition(b)).multiplyScalar(.5).sub(hand.getWorldPosition(a));
    handLength.addScaledVector(axis,-handLength.dot(axis)).normalize();
    forearm.copy(hand.getWorldPosition(a)).sub(elbow.getWorldPosition(b));
    forearm.addScaledVector(aim,-forearm.dot(aim)).normalize();
    if(handLength.lengthSq()>.8&&forearm.lengthSq()>.8){
      // Match both the staff axis and the neutral wrist/forearm axis, avoiding
      // the 90-degree downward break of the wrist that a one-axis solve caused.
      fromBasis.setFromRotationMatrix(basis.makeBasis(axis,handLength,z.crossVectors(axis,handLength)));
      q.setFromRotationMatrix(basis.makeBasis(aim,forearm,z.crossVectors(aim,forearm))).multiply(fromBasis.invert());
    }else q.setFromUnitVectors(axis,aim);
   }else q.setFromUnitVectors(axis,aim);
   hand.parent.getWorldQuaternion(parent);
   out.copy(parent).invert().multiply(q).multiply(parent).multiply(saved);
   hand.quaternion.slerp(out,weight);
   hand.updateWorldMatrix(false,true);active=true;return true;
  },
  center(target){
   if(!active)return null;
   target.set(0,0,0);
   for(const joint of joints)target.add(joint.getWorldPosition(a));
   return target.multiplyScalar(1/joints.length);
  }
 };
}
