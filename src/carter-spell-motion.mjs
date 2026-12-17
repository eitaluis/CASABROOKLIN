import {staffChannels} from './carter-held-aim.mjs?v=staff-grip-20261217';
// Existing Ara-compatible Carter assets. Use upper-body quaternion tracks only;
// sampled poses are blended over locomotion instead of taking over his feet.
// All spell overlays leave the torso and legs to upright locomotion.
const START='carter-falcon/spell_start', THROW='carter-moves/overhandthrow';
const CAST='carter-incantations/spell_cast', END='carter-incantations/spell_end';
const BLOCK='carter-moves/protection_block', COMBO='carter-moves/melee_combo';
const segment=(id,from,to)=>Object.freeze({id,from,to});
const profile=(release,duration)=>Object.freeze({release,duration,prepare:segment(START,.025,.98),fire:segment(CAST,.05,.55),recover:segment(END,.03,.99)});
export const CARTER_SPELL_MOTIONS=Object.freeze({
  ember:profile(.23,.79),still:profile(.24,.78),peace:profile(.28,.90),staff:profile(.23,.76),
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
  function resolveClip(id) {
    if(cache.has(id))return cache.get(id);
    const clip=findClip(id);
    if(!clip){cache.set(id,null);return null;}
    const tracks=new Map(),torso=new Set();
    for(const track of clip.tracks){
      const match=upperTrack.exec(track.name),name=match?.[1]??match?.[2];
      if(!name||!upperBody.test(name))continue;
      const bone=findBone(name);
      if(bone){tracks.set(bone,track.createInterpolant(new Float32Array(4)));if(torsoTrack.test(name))torso.add(bone);}
    }
    const output=tracks.size?{id,tracks,torso,duration:clip.duration}:null;
    cache.set(id,output);return output;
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
    const layers=[plan.prepare,plan.fire,plan.recover].map(layer);
    if(!layers.some(Boolean))return false;
    motion={mode,plan,layers,t:0,staff:staffChannels(mode)&&staffHeld(),used:layers.map(l=>l?.id??null)};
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
  function apply(dt) {
    if(!motion||!Number.isFinite(dt)||dt<=0)return;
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
    {mode:motion.mode,elapsed:motion.t,phase:motion.t<motion.plan.release?'preparation':'recovery',release:motion.plan.release,staff:motion.staff,clips:motion.used}:null};
}
