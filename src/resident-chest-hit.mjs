import {HIT_CHEST_SOURCE} from './kinemiq-hit-chest-data.mjs';
// Hit Chest by Quaternius from the existing KinemIQ CC0 source:
// https://kinemiq.app/animations/hit-to-the-chest/ . Rotation channels only: combat
// owns displacement; a regular fire contact never applies the knockdown clip.
export const RESIDENT_CHEST_HIT_SECONDS=.52;
export const RESIDENT_CHEST_HIT_ID='kinemiq/hit_chest';
export function buildResidentChestHit(T,rig){
 const target=new Map();
 rig.traverse(n=>{if(n.isBone)target.set(n.name.replace(/^mixamorig[:_]?/i,''),n);});
 rig.updateWorldMatrix(true,true);
 const root=rig.getWorldQuaternion(new T.Quaternion()).invert();
 const tracks=[];
 for(const b of HIT_CHEST_SOURCE.bones){
  const n=target.get(b.id);if(!n)continue;
  const correction=new T.Quaternion().fromArray(b.basis).invert().multiply(root.clone().multiply(n.getWorldQuaternion(new T.Quaternion())));
  const uncorrect=correction.clone().invert(),invRest=new T.Quaternion().fromArray(b.local).invert();
  const pose=new T.Quaternion(),delta=new T.Quaternion(),values=[];
  for(let j=0;j<b.times.length;j++){
   pose.fromArray(b.q,j*4).normalize();
   delta.copy(invRest).multiply(pose);
   pose.copy(n.quaternion).multiply(uncorrect).multiply(delta).multiply(correction).normalize();
   values.push(...pose.toArray());
  }
  tracks.push(new T.QuaternionKeyframeTrack(n.name+'.quaternion',b.times,values));
 }
 return tracks.length>=15?new T.AnimationClip(RESIDENT_CHEST_HIT_ID,HIT_CHEST_SOURCE.duration,tracks):null;
}
