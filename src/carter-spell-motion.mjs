import {staffChannels} from './carter-held-aim.mjs?v=staff-grip-20261217';
// Native Grimoire motion keeps all original donor bone rotations. The old
// upper-body profile is reserved for unrelated controls and the separately edited veil.
const START='carter-falcon/spell_start', THROW='carter-moves/overhandthrow';
const CAST='carter-incantations/spell_cast', END='carter-incantations/spell_end';
export const LMUN_WRAP_ID='carter-lmun/wrap_shabti';
export const LMUN_WRAP_RELEASE=.76;
const BLOCK='carter-moves/protection_block', COMBO='carter-moves/melee_combo';
const segment=(id,from,to)=>Object.freeze({id,from,to});
// Exact KinemIQ donor order at 30 fps. Raw Blender audit: only the LEFT
// palm reaches forward; the first recoil/launch is frame 1 of Spell Cast.
export const AMAX_DONOR=Object.freeze({prepare:16/30,cast:15/30,recover:13/30,release:17/30,duration:44/30,side:'Left'});
const originalAmax=Object.freeze({release:AMAX_DONOR.release,duration:AMAX_DONOR.duration,exact:true,
  prepare:segment(START,0,1),fire:segment(CAST,0,1),recover:segment(END,0,1)});
const profile=(release,duration)=>Object.freeze({release,duration,prepare:segment(START,.025,.98),fire:segment(CAST,.05,.55),recover:segment(END,.03,.99)});
export const CARTER_SPELL_MOTIONS=Object.freeze({
  ember:originalAmax,still:originalAmax,peace:originalAmax,staff:profile(.23,.76),
  veil:Object.freeze({release:LMUN_WRAP_RELEASE,duration:1.03,only:LMUN_WRAP_ID}),opening:originalAmax,bind:originalAmax,strike:originalAmax,
  fist:originalAmax,knot:originalAmax,repair:originalAmax,avatar:profile(.35,1)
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
export function createCarterSpellMotion({THREE,findBone,findClip,bodyForward,bodyOrigin,centerAmaxRelease=false,staffHeld=()=>false}) {
  const cache=new Map();let motion=null,applied=[],shifted=[];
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
    for(const [bone,p] of shifted)bone.position.copy(p);shifted=[];
    applied=[];
  }
  function stop() {restore();motion=null;}
  function startMotion(mode) {
    const plan=CARTER_SPELL_MOTIONS[mode];
    if(!plan)return false;
    stop();
    if(plan.only){
      const donor=resolveClip(plan.only);
      if(!donor)return false;
      motion={mode,plan,layers:[donor],crouch:resolveClip('crouch',true),t:0,staff:false,used:[donor.id],sample:0,segment:donor.id};
      return true;
    }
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
  // In Carter's retarget the donor palm sweeps left while held out. Keep
  // the arm in the forward lane through the complete launch and lowering.
  // Rotating around world-up keeps release height, elbow shape and hand curl.
  function centerLeftRelease(sample){
    if(!centerAmaxRelease||!bodyOrigin||!bodyForward)return;
    const rel=AMAX_DONOR.release;
    const envelope=smooth((sample-.145)/.175)*(1-smooth((sample-rel-.71)/.14));
    if(envelope<=0)return;
    const arm=findBone('LeftArm'),hand=findBone('LeftHand'),knuckle=findBone('LeftHandIndex1');
    if(!arm?.parent||!hand)return;
    const origin=bodyOrigin(),ahead=bodyForward().setY(0).normalize();
    if(ahead.lengthSq()<.9)return;
    const up=new THREE.Vector3(0,1,0),side=ahead.clone().cross(up);
    const pivot=arm.getWorldPosition(new THREE.Vector3());
    const palm=hand.getWorldPosition(new THREE.Vector3());
    if(knuckle)palm.lerp(knuckle.getWorldPosition(new THREE.Vector3()),.72);
    const local=palm.clone().sub(pivot),x=local.dot(side),z=local.dot(ahead);
    const radial=Math.hypot(x,z);
    if(radial<.03)return;
    const pivotX=pivot.clone().sub(origin).dot(side);
    // Release the constraint only once the hand has lowered. Holding a
    // stable left-of-sternum lane avoids crossing the torso in recovery.
    const weight=envelope*smooth((palm.y-origin.y-.76)/.20);
    const target=-.055;
    const desired=Math.asin(THREE.MathUtils.clamp((target-pivotX)/radial,-.98,.98));
    const raw=desired-Math.atan2(x,z);
    const theta=THREE.MathUtils.clamp(Math.atan2(Math.sin(raw),Math.cos(raw)),-1.34,1.34);
    const parent=arm.parent.getWorldQuaternion(new THREE.Quaternion());
    const yaw=new THREE.Quaternion().setFromAxisAngle(up,-theta*weight);
    if(!applied.some(([b])=>b===arm))applied.push([arm,arm.quaternion.clone()]);
    arm.quaternion.premultiply(parent.clone().invert().multiply(yaw).multiply(parent));
    arm.updateWorldMatrix(false,true);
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
    if(active.mode==='ember')centerLeftRelease(sample);
  }
  function closeRitualWrist(weight){
    const support=findBone('LeftHandIndex1'),wrist=findBone('RightHand'),elbow=findBone('RightForeArm');
    if(!support||!wrist||!elbow?.parent||weight<.01)return;
    elbow.updateWorldMatrix(true,true);support.updateWorldMatrix(true,false);
    const pivot=elbow.getWorldPosition(new THREE.Vector3());
    const orig=wrist.getWorldPosition(new THREE.Vector3());
    const rest=support.getWorldPosition(new THREE.Vector3());rest.y+=.088;
    // Keep the source wrist arc; a small elbow trim brings it closer to the rigid
    // statue without replacing the donor or moving the supporting hand.
    const current=orig.clone().sub(pivot).normalize();
    const desired=orig.clone().lerp(rest,.38).sub(pivot).normalize();
    if(current.lengthSq()<.9||desired.lengthSq()<.9)return;
    const parent=elbow.parent.getWorldQuaternion(new THREE.Quaternion());
    const delta=new THREE.Quaternion().setFromUnitVectors(current,desired);
    const local=parent.clone().invert().multiply(delta).multiply(parent).multiply(elbow.quaternion);
    elbow.quaternion.slerp(local,weight*.52);
    elbow.updateWorldMatrix(false,true);
  }
  function focusRitual(active,w){
    const hip=findBone('Hips'),fr=findBone('RightFoot'),fl=findBone('LeftFoot'),spine=findBone('Spine1'),head=findBone('Head'),palm=findBone('LeftHandIndex1');
    if(!hip||!hip.parent||!fr||!fl||!palm||!bodyForward||w<.01)return;
    hip.updateWorldMatrix(true,true);
    const average=()=>fr.getWorldPosition(new THREE.Vector3()).add(fl.getWorldPosition(new THREE.Vector3())).multiplyScalar(.5);
    const ground=average();
    if(active.crouch){
      for(const [b,c] of active.crouch.tracks){
        if(!/^(?:left|right)(?:upleg|leg|foot)$/i.test(b.name))continue;
        applied.push([b,b.quaternion.clone()]);
        left.fromArray(c.evaluate(active.crouch.duration*.5));b.quaternion.slerp(left,.17*w);
      }
      hip.updateWorldMatrix(true,true);
      const fix=ground.sub(average()).clampLength(0,.049);
      const spot=hip.getWorldPosition(new THREE.Vector3()).add(fix);
      shifted.push([hip,hip.position.clone()]);hip.position.copy(hip.parent.worldToLocal(spot));
    }
    function turn(b,delta,mix){
      if(!b?.parent)return;
      applied.push([b,b.quaternion.clone()]);
      const frame=b.parent.getWorldQuaternion(new THREE.Quaternion());
      const local=frame.clone().invert().multiply(delta).multiply(frame).multiply(b.quaternion);
      b.quaternion.slerp(local,mix);b.updateWorldMatrix(true,true);
    }
    const front=bodyForward().setY(0).normalize(), up=new THREE.Vector3(0,1,0);
    const axis=up.clone().cross(front).normalize();
    turn(spine,new THREE.Quaternion().setFromAxisAngle(axis,.105),w);
    if(head){
      const target=palm.getWorldPosition(new THREE.Vector3());target.y+=.11;
      const direction=target.sub(head.getWorldPosition(new THREE.Vector3())).normalize();
      if(direction.dot(front)>.30)turn(head,new THREE.Quaternion().setFromUnitVectors(front,direction),w*.54);
    }
  }
  function graspRitualBase(w){
    if(w<.01)return;
    const wrist=findBone('LeftHand'),index=findBone('LeftHandIndex1'),pinky=findBone('LeftHandPinky1');
    if(!wrist||!index||!pinky)return;
    wrist.updateWorldMatrix(true,true);
    const i=index.getWorldPosition(new THREE.Vector3()),p=pinky.getWorldPosition(new THREE.Vector3());
    const base=wrist.getWorldPosition(new THREE.Vector3()).lerp(i,.72);
    const radial=p.sub(i).normalize();
    for(const [digit,offset,height,strength] of [
      ['Thumb',-.020,.023,.76],['Index',.019,.026,.72],['Middle',.023,.017,.65],['Ring',.026,.010,.32],['Pinky',.028,.006,.16]
    ]){
      const f=[1,2,3].map(k=>findBone('LeftHand'+digit+k));
      if(f.some(x=>!x))continue;
      const target=base.clone().addScaledVector(radial,offset);target.y+=height;
      for(const joint of [f[1],f[0],f[2]]){
        if(!joint?.parent)continue;
        joint.updateWorldMatrix(true,true);
        const end=f[2].getWorldPosition(new THREE.Vector3()),mid=f[1].getWorldPosition(new THREE.Vector3());
        end.addScaledVector(end.clone().sub(mid).normalize(),digit==='Thumb'?.014:.018);
        const at=joint.getWorldPosition(new THREE.Vector3());
        const from=end.sub(at).normalize(),to=target.clone().sub(at).normalize();
        if(!from.lengthSq()||!to.lengthSq())continue;
        const change=new THREE.Quaternion().setFromUnitVectors(from,to);
        const angle=2*Math.acos(Math.min(1,Math.abs(change.w)));
        if(!applied.some(([b])=>b===joint))applied.push([joint,joint.quaternion.clone()]);
        const frame=joint.parent.getWorldQuaternion(new THREE.Quaternion());
        const local=frame.clone().invert().multiply(change).multiply(frame).multiply(joint.quaternion);
        joint.quaternion.slerp(local,Math.min(strength*w,.48/Math.max(angle,.001)));
        joint.updateWorldMatrix(false,true);
      }
    }
  }
  function apply(dt) {
    if(!motion||!Number.isFinite(dt)||dt<=0)return;
    if(motion.plan.exact){applyExact(motion,dt);return;}
    if(motion.plan.only){
      const active=motion,t=active.t+=dt,p=active.plan,donor=active.layers[0];
      if(t>=p.duration){motion=null;return;}
      const local=clamp((t-.11)/(p.release-.11))*donor.duration;
      active.sample=local;
      const w=smooth(t/.18)*(1-smooth((t-p.release-.04)/(p.duration-p.release-.04)));
      for(const [bone,track] of donor.tracks){
        if(donor.torso.has(bone))continue;
        applied.push([bone,bone.quaternion.clone()]);
        left.fromArray(track.evaluate(local));bone.quaternion.slerp(left,w);
      }
      focusRitual(active,w);
      closeRitualWrist(w);
      graspRitualBase(w);
      return;
    }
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
