// Pure in-game repair prototype; no campaign, health, result or scene mutation.
export const HI_NEHM = Object.freeze({id:'hi-nehm',cost:16,cooldown:2.4,range:4.5});
const cleanPoint=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const within=(a,b,max)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=max;
const denial=reason=>({ok:false,reason});
const BUSY=new Set(['invited','staging','active']);
const MODES=new Set(['idle','finished']);
export function canJoin({caster,object,context,lineOfSight}={}){
  if(!caster||!['carter','npc'].includes(caster.role)||!Number.isFinite(caster.energy))return denial('invalid-caster');
  if(!context||context.classActive!==false||context.targetPracticeActive!==false
      ||context.challengeActive!==false||BUSY.has(context.duelPhase)||!['idle','resolved'].includes(context.duelPhase))
    return denial('practice-or-duel-active');
  if(!object||typeof object.id!=='string'||!Number.isSafeInteger(object.version)||object.version<0
    ||object.version>=Number.MAX_SAFE_INTEGER||object.repairable!==true||object.condition!=='broken'
    ||!Number.isSafeInteger(object.pieceCount)||object.pieceCount<2)return denial('not-marked-broken');
  // Only inert props or a retired/inert demonstration dummy. Never actor,
  // official shabti, live spell target, progression trigger, or tracked result.
  if(object.isActor!==false||object.isLive!==false||object.isScored!==false
    ||object.resultBound!==false||!MODES.has(object.exercisePhase)
    ||(object.kind!=='prop'&&(object.kind!=='practice-dummy'||object.exercisePhase!=='finished'||object.dummyRole!=='inert-demo')))
    return denial('not-inert');
  if(!cleanPoint(caster.position)||!cleanPoint(object.position)||caster.zone!==object.zone||!caster.zone
      ||!within(caster.position,object.position,HI_NEHM.range)
      ||lineOfSight?.(caster.position,object.position)!==true)return denial('out-of-reach');
  if(caster.energy<HI_NEHM.cost)return denial('energy');
  if(!Number.isFinite(context.time)||!Number.isFinite(caster.nextHiNehm)||context.time<caster.nextHiNehm)return denial('cooldown');
  return {ok:true};
}

// Read-only proposal: caller dispatches the event. commit revalidates current
// snapshots (including version and activity) before producing changes in one
// atomic reducer. No score/session/health fields can ever be written.
export function planHiNehm(args){
  const eligible=canJoin(args);
  if(!eligible.ok)return eligible;
  const {caster,object}=args;
  if(typeof caster.id!=='string'||!caster.id)return denial('invalid-caster');
  return {ok:true,intent:Object.freeze({spell:HI_NEHM.id,casterId:caster.id,objectId:object.id,version:object.version})};
}
export function commitHiNehm(intent,args={}){
  if(!intent||intent.spell!==HI_NEHM.id||intent.casterId!==args.caster?.id||
     intent.objectId!==args.object?.id||intent.version!==args.object?.version)return denial('stale-target');
  const eligible=canJoin(args);if(!eligible.ok)return eligible;
  return {ok:true, event:'hi-nehm-repaired', casterId:args.caster.id, objectId:args.object.id,
    casterPatch:{energy:args.caster.energy-HI_NEHM.cost,nextHiNehm:args.context.time+HI_NEHM.cooldown},
    objectPatch:{condition:'mended',pieceCount:1,version:args.object.version+1}};
}
