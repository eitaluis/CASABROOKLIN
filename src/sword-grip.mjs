// Native KinemIQ/Quaternius UAL sword idle. Apply only to a currently held
// sword. Per-rig hilt basis is measured on the socket, never on mouse aim.
export const NATIVE_BLADE_ID='carter-native-kinemiq-blade/sword_idle';
const nativePack=new URL('../assets/animations/carter-native-kinemiq-blade.ara-pack.json?v=shared-sword-01',import.meta.url);
export async function loadNativeBlade(){
  try{const res=await fetch(nativePack,{signal:AbortSignal.timeout(7000)});if(res.ok)return await res.text();}catch{}
  return null;
}
export function swordHiltOrientation(THREE){
  const turn=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1,0,0),new THREE.Vector3(0,1,0));
  return turn.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-.27));
}
export function createSwordGrip(THREE,{root,clip,findBone,upperArm,socket,localForward=[0,0,-1],bladeAxis=[0,1,0],yawLimit=1.42}){
  const tracks=[];
  for(const track of clip?.tracks??[]){
    const match=THREE.PropertyBinding.parseTrackName(track.name);
    const name=match.objectIndex??match.nodeName;
    if(match.propertyName!=='quaternion'||!/^Right(?:Hand(?:Index|Middle|Ring|Pinky|Thumb)?[123]?|Shoulder|ForeArm|Arm)$/.test(name))continue;
    const bone=findBone?.(name);if(bone)tracks.push({bone,interp:track.createInterpolant(new Float32Array(4)),finger:/Hand.+[123]$/.test(name)});
  }
  const arm=upperArm||findBone?.('RightArm');
  const up=new THREE.Vector3(0,1,0), forward=new THREE.Vector3(),axis=new THREE.Vector3();
  const sample=new THREE.Quaternion(),yaw=new THREE.Quaternion(),parent=new THREE.Quaternion();
  const saved=new Map();let age=0;
  function save(bone){if(!saved.has(bone))saved.set(bone,bone.quaternion.clone());}
  return {
    fingerTracks:tracks.filter(t=>t.finger).length,
    restore(){for(const [bone,q] of saved)bone.quaternion.copy(q);saved.clear();},
    apply({equipped,dt=0,armWeight=1}){
      if(!equipped){age=0;return;}
      if(clip&&tracks.length){
        age=(age+dt)%clip.duration;
        for(const {bone,interp,finger} of tracks){
          const weight=finger?1:armWeight;if(weight<=.001)continue;
          save(bone);bone.quaternion.slerp(sample.fromArray(interp.evaluate(age)),weight);
        }
      }
      const anchor=armWeight>.001&&socket?.();
      if(!anchor||!arm?.parent)return;
      axis.fromArray(bladeAxis).applyQuaternion(anchor.getWorldQuaternion(yaw)).setY(0);
      forward.fromArray(localForward).applyQuaternion(root.getWorldQuaternion(yaw)).setY(0);
      if(axis.lengthSq()<=.01||forward.lengthSq()<=.9)return;
      axis.normalize();forward.normalize();
      const turn=Math.atan2(axis.z*forward.x-axis.x*forward.z,axis.dot(forward));
      yaw.setFromAxisAngle(up,THREE.MathUtils.clamp(turn,-yawLimit,yawLimit)*armWeight);
      arm.parent.getWorldQuaternion(parent);
      save(arm);arm.quaternion.premultiply(sample.copy(parent).invert().multiply(yaw).multiply(parent));
      arm.updateWorldMatrix(false,true);
    }
  };
}
