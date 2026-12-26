// The authored crystal is the positive end of the physical shaft. Measure its
// actual endpoints, never infer head direction from a camera or an Euler angle.
export function createStaffShaftAim(T){
 const shaft=new T.Vector3(),desired=new T.Vector3(),tipP=new T.Vector3(),baseP=new T.Vector3(),
 inverseParent=new T.Matrix4(),swing=new T.Quaternion(),worldQ=new T.Quaternion();
 function endpoints(item){
  item.updateWorldMatrix(true,true);
  const tip=item.getObjectByName('RuneStaffRealTip'),base=item.getObjectByName('RuneStaffRealBase');
  if(tip){tip.getWorldPosition(tipP);if(base)base.getWorldPosition(baseP);else item.getWorldPosition(baseP);}
  else { // Older fixtures and the old fallback mesh are also +Y from the grip.
   item.getWorldPosition(baseP);item.getWorldQuaternion(worldQ);tipP.copy(baseP).add(shaft.set(0,1,0).applyQuaternion(worldQ));
  }
  shaft.copy(tipP).sub(baseP).normalize();
  return shaft;
 }
 return {
  align(item,tangent){
   if(!item||!tangent||tangent.lengthSq()<1e-9)return false;
   // Object3D.attach may decompose a scaled bone matrix to a slightly non-unit quaternion.
   // Normalize before observing the transformed landmarks, so one alignment is exact.
   item.quaternion.normalize();
   const actual=endpoints(item);
   if(actual.lengthSq()<.5)return false;
   desired.copy(tangent).normalize();
   // Convert both directions through the full parent transform. This stays
   // exact with scaled/mirrored bones and also when the staff is scene-attached.
   if(item.parent){
    inverseParent.copy(item.parent.matrixWorld).invert();
    actual.transformDirection(inverseParent);
    desired.transformDirection(inverseParent);
   }
   // Only the shortest necessary swing; no roll or per-frame Euler reset.
   swing.setFromUnitVectors(actual,desired);
   item.quaternion.premultiply(swing).normalize();
   item.updateWorldMatrix(true,true);
   return true;
  },
  measure(item,tangent){
   const axis=endpoints(item);
   desired.copy(tangent).normalize();
   return {dot:axis.dot(desired),tip:tipP.toArray(),base:baseP.toArray()};
  }
 };
}
