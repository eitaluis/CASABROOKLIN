import {staffChannels} from './carter-held-aim.mjs?v=staff-grip-20261217';
// Existing Ara-compatible Carter assets. Use upper-body quaternion tracks only;
// sampled poses are blended over locomotion instead of taking over his feet.
// All spell overlays leave the torso and legs to upright locomotion.
const START='carter-falcon/spell_start', THROW='carter-moves/overhandthrow';
const CAST='carter-incantations/spell_cast', END='carter-incantations/spell_end';
const BLOCK='carter-moves/protection_block', COMBO='carter-moves/melee_combo';
const segment=(id,from,to)=>Object.freeze({id,from,to});
// Exact KinemIQ donor order at 30 fps. Raw Blender audit: only the LEFT
// palm reaches forward; the first recoil/launch is frame 1 of Spell Cast.
export const AMAX_DONOR=Object.freeze({prepare:16/30,cast:15/30,recover:13/30,release:17/30,duration:44/30,side:'Left'});
const originalAmax=Object.freeze({release:AMAX_DONOR.release,duration:AMAX_DONOR.duration,exact:true,
  prepare:segment(START,0,1),fire:segment(CAST,0,1),recover:segment(END,0,1)});
const profile=(release,duration)=>Object.freeze({release,duration,prepare:segment(START,.025,.98),fire:segment(CAST,.05,.55),recover:segment(END,.03,.99)});
export const CARTER_SPELL_MOTIONS=Object.freeze({
  ember:originalAmax,still:profile(.24,.78),peace:profile(.28,.90),staff:profile(.23,.76),
  veil:profile(.25,.83),opening:profile(.20,.70),bind:profile(.29,.94),strike:profile(.21,.74),
  fist:profile(.24,.81),knot:profile(.31,.94),repair:profile(.27,.92),avatar:profile(.35,1)
});
const fallback={
  [START]:['fight_idle','use_press'], [CAST]:[START,THROW,'point'], [END]:[START,'fight_idle'], [THROW]:['throw_grenade','point'],
  [BLOCK]:['fight_idle','bow'], [COMBO]:['point','use_press'],
  point:['use_press'], bow:['use_press','point'], use_press:['point'], fight_idle:['point']
};
const upperBody=/^(?:mixamorig:?)?(?:Spine[0-9]*|(?:Left|Right)(?:Shoulder|Arm|ForeArm|Hand(?:Thumb|Index|Middle|Ring|Pinky)?[0-9]*))$/i;
const torsoTrack=/^(?:mixamorig:?)?Spine[0-9]*$/i;
const upperTrack=/(?:\.bones\[([^\]]+)\]|([^./\[\]]+))\.quaternion$/;
const clamp=(v)=>Math.max(0,Math.min(1,v));
const smooth=(v)=>{v=clamp(v);return v*v*(3-2*v);};
const mix=(a,b,t)=>a+(b-a)*clamp(t);
export function createCarterSpellMotion({THREE,findBone,findClip,bodyForward,staffHeld=()=>false}) {
  const cache=new Map();let motion=null,applied=[];
  const left=new THREE.Quaternion(),right=new THREE.Quaternion();
  function resolveClip(id,exact=false) {
    const cacheKey=exact?'exact:'+id:id;
    if(cache.has(cacheKey))return cache.get(cacheKey);
    const clip=findClip(id);
    if(!clip)return null;
    const tracks=new Map(),torso=new Set();
    for(const track of clip.tracks){
      const match=upperTrack.exec(track.name),name=match?.[1]??match?.[2];
      if(!name||(!exact&&!upperBody.test(name))||/^(root|armature)$/i.test(name))continue;
      const bone=findBone(name);
      if(bone){tracks.set(bone,track.createInterpolant(new Float32Array(4)));if(torsoTrack.test(name))torso.add(bone);}
    }
    const output=tracks.size?{id,tracks,torso,duration:clip.duration}:null;
    if(output)cache.set(cacheKey,output);return output;
  }
  function layer({id,from,to}) {
    const clip=resolveClip(id)??(fallback[id]??[]).map(resolveClip).find(Boolean);
    return clip?{...clip,from,to}:null;
  }
  function restore() {
    for(const [bone,q] of applied)bone.quaternion.copy(q);
    applied=[];
  }
  function stop() {restore();motion=null;}
  function startMotion(mode) {
    const plan=CARTER_SPELL_MOTIONS[mode];
    if(!plan)return false;
    stop();
    const source=[plan.prepare,plan.fire,plan.recover];
    const layers=plan.exact?source.map(({id})=>resolveClip(id,true)):source.map(layer);
    if(plan.exact?layers.some(l=>!l):!layers.some(Boolean))return false;
    motion={mode,plan,layers,t:0,staff:!plan.exact&&staffChannels(mode)&&staffHeld(),used:layers.map(l=>l?.id??null),
      sample:null,segment:null};
    return true;
  }
  // Retain the licensed three clip gestures. Correct only their release-point drift on
  // Carter's own bind pose, keeping head, chest, hips and feet untouched.
  function alignRelease(weight,staff=false){
    if(!bodyForward||weight<=0)return;
    const arm=findBone('RightArm'),fore=findBone('RightForeArm'),hand=findBone('RightHand'),knuckle=findBone('RightHandIndex1');
    if(!arm||!fore||!hand)return;
    const forward=bodyForward().setY(0).normalize();if(forward.lengthSq()<.9)return;
    const down=new THREE.Vector3(0,-1,0);
    const side=forward.clone().cross(new THREE.Vector3(0,1,0)).normalize();
    // Bend gently at the elbow. As elbow offsets cancel one another, the palm
    // reaches directly out from the shoulder, without folding the torso.
    const upper=forward.clone().addScaledVector(down,.13).addScaledVector(side,staff?.23:.083).normalize();
    const lower=forward.clone().addScaledVector(down,-.17).addScaledVector(side,staff?.155:-.105).normalize();
    const aim=(bone,end,direction)=>{
      if(!bone?.parent||!end)return;
      const from=end.getWorldPosition(new THREE.Vector3()).sub(bone.getWorldPosition(new THREE.Vector3())).normalize();
      if(from.lengthSq()<.9)return;
      if(!applied.some(([b])=>b===bone))applied.push([bone,bone.quaternion.clone()]);
      const parent=bone.parent.getWorldQuaternion(new THREE.Quaternion());
      const delta=new THREE.Quaternion().setFromUnitVectors(from,direction);
      const local=parent.clone().invert().multiply(delta).multiply(parent).multiply(bone.quaternion);
      bone.quaternion.slerp(local,weight);
      bone.updateWorldMatrix(false,true);
    };
    aim(arm,fore,upper);aim(fore,hand,lower);aim(hand,knuckle,forward);
  }
  function applyExact(active,dt){
    const before=active.t,t=active.t+=dt;
    if(t>=active.plan.duration){motion=null;return;}
    // On the tick crossing the release marker, hold that audited donor frame
    // for the frame that also reads the left hand position for the projectile.
    const sample=before<AMAX_DONOR.release&&t>=AMAX_DONOR.release?AMAX_DONOR.release:t;
    const index=sample<AMAX_DONOR.prepare?0:sample<AMAX_DONOR.prepare+AMAX_DONOR.cast?1:2;
    const begin=[0,AMAX_DONOR.prepare,AMAX_DONOR.prepare+AMAX_DONOR.cast][index];
    const clip=active.layers[index],local=Math.min(clip.duration,sample-begin);
    active.sample=local;active.segment=clip.id;
    const edge=smooth(sample/.055)*(1-smooth((sample-AMAX_DONOR.duration+.07)/.07));
    for(const [bone,track] of clip.tracks){
      applied.push([bone,bone.quaternion.clone()]);
      left.fromArray(track.evaluate(local));
      bone.quaternion.slerp(left,edge);
    }
  }
  function apply(dt) {
    if(!motion||!Number.isFinite(dt)||dt<=0)return;
    if(motion.plan.exact){applyExact(motion,dt);return;}
    const {plan,layers}=motion, t=motion.t+=dt, r=plan.release;
    if(t>=plan.duration){motion=null;return;}
    // Reach the release sample on the same beat as the simulation effect;
    // the short bridge in each direction smooths transitions between clips.
    const switchAt=r*.54, recoveryAt=r+(plan.duration-r)*.32;
    let a,b,ta,tb,blend;
    if(t<switchAt){
      [a,b]=layers;ta=mix(a?.from,a?.to,t/switchAt);tb=b?.from;blend=smooth((t-switchAt*.65)/(switchAt*.35));
    }else if(t<recoveryAt){
      a=layers[1];b=layers[2];ta=mix(a?.from,a?.to,(t-switchAt)/(r-switchAt));tb=b?.from;
      blend=smooth((t-r)/(recoveryAt-r));
    }else{
      a=layers[2];b=null;ta=mix(a?.from,a?.to,(t-recoveryAt)/(plan.duration-recoveryAt));blend=0;
    }
    const weight=smooth(t/.105)*(1-smooth((t-plan.duration+.19)/.19));
    for(const bone of new Set([...(a?.tracks.keys()??[]),...(b?.tracks.keys()??[])])){
      if(motion.staff&&/left/i.test(bone.name))continue;
      if(a?.torso.has(bone)||b?.torso.has(bone))continue;
      const from=a?.tracks.get(bone),to=b?.tracks.get(bone);
      const base=bone.quaternion.clone();applied.push([bone,base]);
      if(from)left.fromArray(from.evaluate(ta*a.duration));else left.copy(base);
      if(to)right.fromArray(to.evaluate(tb*b.duration));else if(!b)right.copy(left);else right.copy(base);
      left.slerp(right,blend);
      bone.quaternion.slerp(left,weight);
    }
    if(motion.mode!=='avatar'){
      const settle=motion.staff?smooth((t-r*.33)/(r*.40))*(1-smooth((t-r-.16)/.19)):
        smooth((t-r*.46)/(r*.48))*(1-smooth((t-r-.065)/.15));
      alignRelease(settle,motion.staff);
    }
  }
  return {start:startMotion,stop,restore,apply,get active(){return Boolean(motion);},status:()=>motion?
    {mode:motion.mode,elapsed:motion.t,phase:motion.t<motion.plan.release?'preparation':'recovery',release:motion.plan.release,staff:motion.staff,exact:!!motion.plan.exact,
      segment:motion.segment,sample:motion.sample,releaseSide:motion.plan.exact?AMAX_DONOR.side:null,clips:motion.used}:null};
}
