export const HA_DI_FALL_ID='hadi-knockdown-c6';
export const HA_DI_FALL_SECONDS=2.7;
let data;
function donor(){
  return data??=fetch(new URL('../assets/animations/hadi-knockdown-c6.json?v=20261217-c6',import.meta.url),{signal:AbortSignal.timeout(5000)})
    .then(r=>r.ok?r.json():null).catch(()=>null);
}
const clean=n=>n.toLowerCase().replace(/^mixamorig[:_]?/,'').replace(/[^a-z0-9]/g,'');
export async function buildHaDiFall(THREE,rig){
  const pack=await donor();if(pack?.id!==HA_DI_FALL_ID)return null;
  const bones=new Map();rig.traverse(b=>{if(b.isBone)bones.set(clean(b.name),b);});
  const hips=bones.get('hips');if(!hips)return null;
  rig.updateWorldMatrix(true,true);
  const matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),parent=new THREE.Quaternion(),donorBone=new THREE.Quaternion(),targetBone=new THREE.Quaternion(),correction=new THREE.Quaternion(),delta=new THREE.Quaternion(),rest=new THREE.Quaternion();
  const relativeRoot=rig.getWorldQuaternion(new THREE.Quaternion()).invert(),v=new THREE.Vector3(),scale=new THREE.Vector3(),hipAt=rig.worldToLocal(hips.getWorldPosition(new THREE.Vector3()));
  const tracks=[];
  for(const src of pack.bones){
    const node=bones.get(clean(src.id));if(!node)continue;
    matrix.fromArray(src.inv).invert().decompose(v,donorBone,scale);
    matrix.fromArray(src.parent).invert().decompose(v,parent,scale);
    rest.copy(parent).invert().multiply(donorBone);
    targetBone.copy(relativeRoot).multiply(node.getWorldQuaternion(q));
    correction.copy(donorBone).invert().multiply(targetBone);
    const inverseCorrection=correction.clone().invert();
    const bytes=Uint8Array.from(atob(src.quat),ch=>ch.charCodeAt(0));
    const buffer=new DataView(bytes.buffer),values=[];
    for(let i=0;i<src.times.length;i++){
      q.set(...[0,2,4,6].map(j=>buffer.getInt16(i*8+j,true)/32767)).normalize();
      delta.copy(rest).invert().multiply(q);
      q.copy(node.quaternion).multiply(inverseCorrection).multiply(delta).multiply(correction).normalize();
      values.push(q.x,q.y,q.z,q.w);
    }
    tracks.push(new THREE.QuaternionKeyframeTrack(node.name+'.quaternion',src.times,values));
  }
  // Collision displacement belongs to the duel sweep. No authored horizontal
  // slide from the source pelvis/root is allowed in either render rig.
  const bindingScale=hipAt.y/.9491;
  const positions=pack.hips.worldY.flatMap(y=>[hips.position.x,hips.position.y+(y-.9491)*bindingScale,hips.position.z]);
  tracks.push(new THREE.VectorKeyframeTrack(hips.name+'.position',pack.hips.times,positions));
  if(tracks.length<20)return null;
  return new THREE.AnimationClip(HA_DI_FALL_ID,HA_DI_FALL_SECONDS,tracks);
}
