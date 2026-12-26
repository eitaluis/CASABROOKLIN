// Fit the existing approved Vinish hilt into the actual Ara closed native
// sword hand. WeaponR used the generic grip anchor: its axis was correct but
// the black handle sat ~9mm towards the distal finger pads instead of inside
// the joint arc. Solve once per rig in its socket coordinates (no wrist/torso
// changes, no finger animation edits and no per-frame skin deformation).
export function createKhopeshPalmFit(T,{root,socket,baseline}){
 const names=new Map();root.traverse(b=>{if(b.isBone)names.set(b.name.toLowerCase().replace(/^mixamorig/,'').replace(/[^a-z0-9]/g,''),b);});
 const groups=['index','middle','ring','pinky'].map(f=>[1,2,3,4].map(i=>names.get('righthand'+f+i)));
 const oldAxis=new T.Vector3(1,0,0).applyQuaternion(baseline),center=new T.Vector3(),axis=new T.Vector3(),rotation=new T.Quaternion();
 let fitted=null;
 function circumcenter(a,b,c){
  const u=b.clone().sub(a),v=c.clone().sub(a),n=u.clone().cross(v),den=2*n.lengthSq();
  if(den<1e-11)return null;
  return a.clone().add(v.clone().cross(n).multiplyScalar(u.lengthSq()/den)).add(n.clone().cross(u).multiplyScalar(v.lengthSq()/den));
 }
 function calibrate(){
  if(groups.some(g=>g.some(b=>!b)))return null;
  socket.updateWorldMatrix(true,true);
  const circles=[];
  for(const g of groups){
   const pts=g.map(b=>socket.worldToLocal(b.getWorldPosition(new T.Vector3())));
   const c1=circumcenter(pts[0],pts[1],pts[2]),c2=circumcenter(pts[1],pts[2],pts[3]);
   if(!c1||!c2||c1.distanceTo(c2)>.020)return null;
   const c=c1.lerp(c2,.5),r=c.distanceTo(pts[1]);
   if(r<.008||r>.035)return null;circles.push(c);
  }
  // Positive handle direction is from the little finger towards the thumb.
  axis.subVectors(circles[0],circles[3]).normalize();
  if(axis.dot(oldAxis)<.92)return null; // no arbitrary wrist reversal
  center.set(0,0,0);for(const c of circles)center.add(c);center.multiplyScalar(.25);
  // Retain original longitudinal hilt position: move only perpendicular to
  // its fitted axis so the grip doesn't slide through the hand on swings.
  center.addScaledVector(axis,-center.dot(axis));
  if(center.length()>.025)return null;
  rotation.setFromUnitVectors(oldAxis,axis).multiply(baseline);
  fitted={position:center.clone(),quaternion:rotation.clone(),axis:axis.clone(),centers:circles.map(c=>c.clone())};return fitted;
 }
 return {apply(item){
  if(!fitted)calibrate();
  if(!fitted)return false;
  item.position.copy(fitted.position);item.quaternion.copy(fitted.quaternion);return true;
 },status(){return fitted?{position:fitted.position.toArray(),axis:fitted.axis.toArray(),centers:fitted.centers.map(c=>c.toArray())}:null;}};
}
