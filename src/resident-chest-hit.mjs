import {STOMACH_SOURCE,HEAD_SOURCE} from './kinemiq-resident-summon-hits.mjs?v=approved-20261227-01';
import {HIT_CHEST_SOURCE} from './kinemiq-hit-chest-data.mjs?v=approved-20261227-01';
// Hit Chest by Quaternius from the existing KinemIQ CC0 source:
// https://kinemiq.app/animations/hit-to-the-chest/ . Rotation channels only: combat
// owns displacement; a regular fire contact never applies the knockdown clip.
export const RESIDENT_CHEST_HIT_SECONDS=.52;
export const RESIDENT_CHEST_HIT_ID='kinemiq/hit_chest';
// The selected free, existing Hit Stomach by Quaternius (not Premium b:620).
export const AMAX_BODY_HIT_ID='kinemiq/hit_stomach';
export const AMAX_BODY_HIT_MODE='hit-stomach';
export const AMAX_BODY_HIT_SECONDS=.76;
const sources={hit:HIT_CHEST_SOURCE,'hit-stomach':STOMACH_SOURCE,'hit-head':HEAD_SOURCE};
const ids={hit:'hit_chest','hit-stomach':'hit_stomach','hit-head':'hit_head'};
export const RESIDENT_SUMMON_HITS=Object.freeze({'carter-leopard':'hit-stomach','wax-guardian':'hit-head'});
export const residentImpactSeconds=mode=>mode==='hit-stomach'?AMAX_BODY_HIT_SECONDS:mode==='hit-head'?.52:RESIDENT_CHEST_HIT_SECONDS;
export const buildResidentChestHit=(T,rig)=>buildResidentImpact(T,rig,'hit');
export function buildResidentImpact(T,rig,mode){
 const source=sources[mode];if(!source)return null;
 const target=new Map();
 rig.traverse(n=>{if(n.isBone)target.set(n.name.replace(/^mixamorig[:_]?/i,''),n);});
 rig.updateWorldMatrix(true,true);
 const root=rig.getWorldQuaternion(new T.Quaternion()).invert();
 const tracks=[];
 for(const b of source.bones){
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
 return tracks.length>=15?new T.AnimationClip('kinemiq/'+ids[mode],source.duration,tracks):null;
}
