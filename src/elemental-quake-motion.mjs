// Private composition of approved CC0 H Spellcast_Summon and approved
// Quaternius Pickup_Kneeling (full mapped rig). No Rapa sample data.
// Release is a hand contact marker, not a field duration.
export const QUAKE_PALM_CONTACT=1.9667;
export const QUAKE_PALM_DONOR_CONTACT=.8667;
export const QUAKE_PALM_HOLD=1.7;
export const QUAKE_MOTION_END=4.74;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{const v=clamp(x,0,1);return v*v*(3-2*v);};
export function quakeMotionSample(t,hDuration=4.3,palmDuration=1.9333){
 const age=clamp(t,0,QUAKE_MOTION_END);
 const blend=smooth((age-.88)/.29);
 const palm=age<QUAKE_PALM_CONTACT?Math.min(QUAKE_PALM_DONOR_CONTACT,Math.max(0,age-1.1)):
 age<QUAKE_PALM_CONTACT+QUAKE_PALM_HOLD?QUAKE_PALM_DONOR_CONTACT:
 Math.min(palmDuration,QUAKE_PALM_DONOR_CONTACT+age-QUAKE_PALM_CONTACT-QUAKE_PALM_HOLD);
 return {h:Math.min(hDuration,3.65,2.45+age),palm,blend,done:t>=QUAKE_MOTION_END};
}
export function createElementalQuakeMotion({THREE,findBone,hClip,palmClip,onContact=()=>{}}){
 const left=new THREE.Quaternion(),right=new THREE.Quaternion();
 function tracks(clip){
  const out=new Map();
  for(const tr of clip?.tracks??[]){const m=/(?:\.bones\[([^\]]+)\]|([^./\[\]]+))\.quaternion$/.exec(tr.name);
   const b=m&&findBone(m[1]??m[2]);if(b)out.set(b,tr.createInterpolant(new Float32Array(4)));
  }return out;
 }
 const hips=findBone('Hips'),aPos=hClip?.tracks?.find(tr=>/(?:Hips\]|Hips)\.position$/i.test(tr.name))?.createInterpolant(new Float32Array(3)),bPos=palmClip?.tracks?.find(tr=>/(?:Hips\]|Hips)\.position$/i.test(tr.name))?.createInterpolant(new Float32Array(3));
 const h=tracks(hClip),p=tracks(palmClip),bones=[...new Set([...h.keys(),...p.keys()])];
 let applied=[],hipBefore=null,age=0,released=false,running=false;
 function restore(){for(const [b,q] of applied)b.quaternion.copy(q);applied=[];if(hips&&hipBefore)hips.position.copy(hipBefore);hipBefore=null;}
 function stop(){restore();running=false;}
 return {start(){stop();age=0;released=false;running=h.size>0&&p.size>0;return running;},restore,stop,
 apply(dt){if(!running)return false;
  restore();const prev=age;age+=dt;const at=prev<QUAKE_PALM_CONTACT&&age>=QUAKE_PALM_CONTACT?QUAKE_PALM_CONTACT:age;
  const q=quakeMotionSample(at,hClip.duration,palmClip.duration);
  const weight=smooth(at/.12)*(1-smooth((at-QUAKE_MOTION_END+.17)/.17));
  for(const b of bones){const a=h.get(b),c=p.get(b);applied.push([b,b.quaternion.clone()]);
   a?left.fromArray(a.evaluate(q.h)):left.copy(b.quaternion);
   c?right.fromArray(c.evaluate(q.palm)):right.copy(b.quaternion);
   b.quaternion.slerp(left.slerp(right,q.blend),weight);}
  // Native mapped Hips translation drives the actual kneel. Root is never moved.
  if(hips&&aPos&&bPos){hipBefore=hips.position.clone();const av=new THREE.Vector3().fromArray(aPos.evaluate(q.h)),bv=new THREE.Vector3().fromArray(bPos.evaluate(q.palm));hips.position.lerp(av.lerp(bv,q.blend),weight);}
  if(!released&&age>=QUAKE_PALM_CONTACT){released=true;const hand=findBone('RightHand')?.getWorldPosition(new THREE.Vector3());onContact(hand);}
  if(q.done){stop();return false;}return true;},
 status:()=>({running,age,released,motionEnd:QUAKE_MOTION_END,contact:QUAKE_PALM_CONTACT})};
}
