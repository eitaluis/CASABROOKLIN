// Existing Ara-compatible Carter assets. Use upper-body quaternion tracks only;
// sampled poses are blended over locomotion instead of taking over his feet.
// A’MAX borrows the approved arm movement, not the staff throw’s torso hinge.
const START='carter-falcon/spell_start', THROW='carter-moves/overhandthrow';
const BLOCK='carter-moves/protection_block', COMBO='carter-moves/melee_combo';
const segment=(id,from,to)=>Object.freeze({id,from,to});
const profile=(release,duration,prepare,fire,recover)=>Object.freeze({release,duration,prepare,fire,recover});
const start=segment(START,0,.49);
// The approved overhand toss emits at frame 12/40 (~0.40 s); HA-DI's
// established Point release is ~0.56 s into its 1.4 s take.
const throwRelease=.30, pointRelease=.40;
const point=segment('point',.12,pointRelease);
const returnPoint=segment('point',pointRelease,.96);
export const CARTER_SPELL_MOTIONS=Object.freeze({
  ember: profile(.35,.91,start,segment(THROW,.08,throwRelease),segment(THROW,throwRelease,.98)),
  still: profile(.29,.78,segment(BLOCK,.06,.26),point,returnPoint),
  peace: profile(.41,.99,start,segment('bow',.12,.48),segment('bow',.48,.94)),
  staff: profile(.28,.76,segment(START,.11,.36),segment('use_press',.12,.50),segment('use_press',.50,.97)),
  veil: profile(.33,.94,segment(START,.04,.36),segment(BLOCK,.16,.50),segment(BLOCK,.50,.98)),
  opening: profile(.24,.70,segment('use_press',.02,.23),segment('use_press',.23,.49),segment('use_press',.49,.98)),
  bind: profile(.37,1.03,segment(START,.12,.53),segment('point',.16,pointRelease),segment(BLOCK,.38,.96)),
  strike: profile(.26,.78,segment('fight_idle',.04,.29),segment(THROW,.16,throwRelease),segment(THROW,throwRelease,.97)),
  fist: profile(.32,.87,segment('fight_idle',.06,.24),segment(COMBO,.01,.19),segment(COMBO,.19,.28)),
  knot: profile(.43,1.08,segment(START,.04,.49),segment('bow',.14,.56),segment('bow',.56,.98)),
  repair: profile(.35,1.26,start,point,returnPoint),
  avatar: profile(.35,1.00,start,segment(BLOCK,.13,.52),segment(BLOCK,.52,.99)),
});
const fallback={
  [START]:['fight_idle','use_press'], [THROW]:['throw_grenade','point'],
  [BLOCK]:['fight_idle','bow'], [COMBO]:['point','use_press'],
  point:['use_press'], bow:['use_press','point'], use_press:['point'], fight_idle:['point']
};
const upperBody=/^(?:mixamorig:?)?(?:Spine[0-9]*|(?:Left|Right)(?:Shoulder|Arm|ForeArm|Hand(?:Thumb|Index|Middle|Ring|Pinky)?[0-9]*))$/i;
const torsoTrack=/^(?:mixamorig:?)?Spine[0-9]*$/i;
const upperTrack=/(?:\.bones\[([^\]]+)\]|([^./\[\]]+))\.quaternion$/;
const clamp=(v)=>Math.max(0,Math.min(1,v));
const smooth=(v)=>{v=clamp(v);return v*v*(3-2*v);};
const mix=(a,b,t)=>a+(b-a)*clamp(t);
export function createCarterSpellMotion({THREE,findBone,findClip}) {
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
    motion={mode,plan,layers,t:0,used:layers.map(l=>l?.id??null)};
    return true;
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
      if(motion.mode==='ember'&&(a?.torso.has(bone)||b?.torso.has(bone)))continue;
      const from=a?.tracks.get(bone),to=b?.tracks.get(bone);
      const base=bone.quaternion.clone();applied.push([bone,base]);
      if(from)left.fromArray(from.evaluate(ta*a.duration));else left.copy(base);
      if(to)right.fromArray(to.evaluate(tb*b.duration));else if(!b)right.copy(left);else right.copy(base);
      left.slerp(right,blend);
      bone.quaternion.slerp(left,weight);
    }
  }
  return {start:startMotion,stop,restore,apply,get active(){return Boolean(motion);},status:()=>motion?
    {mode:motion.mode,elapsed:motion.t,phase:motion.t<motion.plan.release?'preparation':'recovery',release:motion.plan.release,clips:motion.used}:null};
}
