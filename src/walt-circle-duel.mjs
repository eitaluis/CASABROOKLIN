// Model-neutral Casa Brooklin duel with two supervised ring-out circles.
// Pure staged gameplay. Real placement/push, camera, spells and UI need adapters.
export const DUEL_SPELLS = Object.freeze({
  'ha-di': Object.freeze({id:'ha-di',kind:'push',cost:30,impact:.82,recover:1.68,minRange:3.5,maxRange:12.5,minFacing:.78,push:1.15}),
  protection: Object.freeze({id:'protection',kind:'ward',cost:18,duration:3.4,cooldown:.48}),
});
const E_INIT=100, E_DELAY=1.25, E_REGEN=8, STEP=1/60;
const IDS=['carter','npc'];
const other=id=>id==='carter'?'npc':'carter';
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const point=p=>p&&finite(p.x)&&finite(p.y)&&finite(p.z);
const xyz=p=>({x:p.x,y:p.y,z:p.z});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const position = p=>({position:xyz(p.position),forward:point(p.forward)?xyz(p.forward):null});
const stageLife=18;
const cleanActor = ()=>({energy:E_INIT,regenAfter:0,wardUntil:0,wardReady:0,busyUntil:0,action:null});
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const poseValid=p=>p&&point(p.position);
function validRing(r) {
  return r&&point(r.center)&&finite(r.radius)&&r.radius>=1&&r.radius<=3;
}
function validSpell(s) {
  if(!s||typeof s.id!=='string'||!finite(s.cost)||s.cost<=0||s.cost>100)return false;
  if(s.kind==='ward')return finite(s.duration)&&s.duration>0&&finite(s.cooldown)&&s.cooldown>=0;
  return s.kind==='push'&&['impact','recover','minRange','maxRange','minFacing','push'].every(k=>finite(s[k]))
    &&s.impact>0&&s.recover>=s.impact&&s.minRange>=0&&s.maxRange>s.minRange&&s.minFacing>=-1&&s.minFacing<=1&&s.push>0&&s.push<=3;
}
export function createCircleDuel({
  arenaAvailable, npcEligible, ringLayoutClear, lineOfSight, sweepPush,
  spells = DUEL_SPELLS, localeZone='training', npcAI=true, npcSpell='ha-di', npcWard='protection'
} = {}) {
  const kit=Object.freeze(Object.fromEntries(Object.values(spells).filter(validSpell).map(s=>[s.id,Object.freeze({...s})])));
  let phase='idle', t=0, deadline=Infinity, npcId=null, rings=null, actors=null, poses=null, result=null, nextNpcThink=0;
  const events=[];
  function emit(type,data={}){events.push({type,...data});}
  function open(ctx){
    return !!ctx && ctx.zone===localeZone && !ctx.classActive && !ctx.targetPractice && ctx.alive!==false
      && arenaAvailable?.(ctx)===true;
  }
  function clearSession() {
    phase='idle';deadline=Infinity;npcId=rings=actors=poses=result=null;nextNpcThink=0;
  }
  function finish(reason,winner=null){
    if(phase==='idle'||phase==='resolved')return;
    const old=phase;
    phase='resolved';result={reason,winner};deadline=t+4;
    if(actors)for(const id of IDS){actors[id].action=null;actors[id].wardUntil=0;}
    emit('result',{...result,npcId,previousPhase:old});
  }
  function invite(id,layout,ctx){
    if(phase!=='idle'||!open(ctx)||typeof id!=='string'||!id||id==='carter'||
       npcEligible?.(id,ctx)!==true||!IDS.every(k=>validRing(layout?.[k])))return false;
    if(distance(layout.carter.center,layout.npc.center)<layout.carter.radius+layout.npc.radius+.75 ||
       Math.abs(layout.carter.center.y-layout.npc.center.y)>.5||ringLayoutClear?.(layout,ctx)!==true)return false;
    rings=Object.fromEntries(IDS.map(k=>[k,{center:xyz(layout[k].center),radius:layout[k].radius}]));
    npcId=id;phase='invited';deadline=t+10;emit('invited',{npcId});return true;
  }
  function reply(id, accepts,ctx) {
    if(phase!=='invited'||id!==npcId||!open(ctx))return false;
    if(accepts!==true){finish('declined');return true;}
    if(npcEligible?.(id,ctx)!==true){finish('opponent-unavailable');return false;}
    phase='staging';deadline=t+stageLife;emit('accepted',{npcId,rings:snapshot().rings});return true;
  }
  function within(id,p,extra=0){
    const r=rings[id];
    return Math.abs(r.center.y-p.y)<=.60&&distance(r.center,p)<=r.radius+extra+1e-6;
  }
  function ready(ctx,formation){
    if(phase!=='staging'||!open(ctx)||!IDS.every(id=>poseValid(formation?.[id])&&within(id,formation[id].position)))return false;
    actors={carter:cleanActor(),npc:cleanActor()};poses=Object.fromEntries(IDS.map(id=>[id,position(formation[id])]));
    nextNpcThink=t+.7;phase='active';deadline=t+90;emit('start',{npcId});return true;
  }
  function aimOK(caster,s,sample=poses) {
    const from=sample?.[caster],to=sample?.[other(caster)];
    if(!poseValid(from)||!poseValid(to)||!from.forward||!within(caster,from.position)||!within(other(caster),to.position))return false;
    const a=from.position,b=to.position,d=distance(a,b),m=Math.hypot(from.forward.x,from.forward.z);
    const facing=m>1e-5&&d>1e-5?((b.x-a.x)*from.forward.x+(b.z-a.z)*from.forward.z)/(d*m):-1;
    return d>=s.minRange&&d<=s.maxRange&&facing>=s.minFacing&&lineOfSight?.(xyz(a),xyz(b),caster,other(caster))===true;
  }
  function canCast(id,spell){
    const actor=actors?.[id],s=kit[spell];
    if(phase!=='active'||!IDS.includes(id)||!actor||!s||actor.energy+1e-8<s.cost||t+1e-8<actor.busyUntil)return false;
    return s.kind==='ward'?within(id,poses[id].position)&&t+1e-8>=actor.wardReady:aimOK(id,s);
  }
  function cast(id,spell){
    if(!canCast(id,spell))return false;
    const actor=actors[id],s=kit[spell];
    actor.energy=Math.max(0,actor.energy-s.cost);actor.regenAfter=t+E_DELAY;
    if(s.kind==='ward'){
      actor.wardUntil=t+s.duration;actor.wardReady=t+s.duration+s.cooldown;
    }else{
      actor.action={id:s.id,at:t+s.impact};actor.busyUntil=t+s.recover;
    }
    emit('cast',{actor:id,spell,impactAfter:s.impact??null,duration:s.duration??null});return true;
  }
  function chooseNPC(){
    if(!npcAI||t+1e-8<nextNpcThink)return;
    nextNpcThink=t+.24;
    const danger=actors.carter.action;
    if(danger&&danger.at-t<=.35&&danger.at>t&&actors.npc.wardUntil<=danger.at&&canCast('npc',npcWard)){
      cast('npc',npcWard);nextNpcThink=t+.43;return;
    }
    if(actors.carter.wardUntil>t+(kit[npcSpell]?.impact??0)) return;
    if(cast('npc',npcSpell))nextNpcThink=t+.73;
  }
  function resolveHit(from,s,before){
    const target=other(from), state=actors[target];
    if(!aimOK(from,s,before)){emit('miss',{actor:from,target,spell:s.id});return;}
    if(state.wardUntil>t){emit('blocked',{actor:from,target,spell:s.id});return;}
    const a=before[from].position,b=before[target].position,d=distance(a,b);
    const dest={x:b.x+(b.x-a.x)*s.push/d,y:b.y,z:b.z+(b.z-a.z)*s.push/d};
    // Only the host can clear contact-safe physical displacement. No blind teleport.
    const final=sweepPush?.(target,xyz(b),dest,{rings:snapshot().rings,from,spell:s.id});
    if(!point(final)||Math.abs(final.y-b.y)>.35||distance(final,b)>s.push+1e-6){
      emit('obstructed',{actor:from,target,spell:s.id});return;
    }
    const progressed=((final.x-b.x)*(dest.x-b.x)+(final.z-b.z)*(dest.z-b.z))/(s.push*s.push);
    if(progressed<.025){emit('obstructed',{actor:from,target,spell:s.id});return;}
    poses[target].position=xyz(final);
    emit('push',{actor:from,target,spell:s.id,from:xyz(b),to:xyz(final)});
  }
  function finishRingOut(){
    const out=IDS.filter(id=>!within(id,poses[id].position));
    if(out.length===2)finish('double-ring-out');
    else if(out.length===1)finish('ring-out',other(out[0]));
  }
  function tick(dt){
    t+=dt;
    if(phase==='active'){
      for(const id of IDS){
        const a=actors[id];
        const regen=Math.min(dt,Math.max(0,t-a.regenAfter));
        a.energy=Math.min(E_INIT,a.energy+E_REGEN*regen);
      }
      chooseNPC();
      const before=Object.fromEntries(IDS.map(k=>[k,position(poses[k])]));
      for(const id of IDS){
        const a=actors[id];if(!a.action||a.action.at>t+1e-8)continue;
        const s=kit[a.action.id];a.action=null;resolveHit(id,s,before);
      }
      finishRingOut();
    }
    if(t+1e-8>=deadline){
      if(phase==='resolved'){emit('cleanup',{npcId});clearSession();}
      else if(phase==='active')finish('time');
      else if(phase!=='idle')finish('invite-expired');
    }
  }
  function update(dt,ctx={},frame){
    if(phase==='active'||phase==='invited'||phase==='staging'){
      if(!open(ctx)||npcEligible?.(npcId,ctx)!==true){finish('interrupted');}
    }
    if(phase==='active'&&frame){
      if(!IDS.every(id=>poseValid(frame[id]))){finish('interrupted');}
      else{
        poses=Object.fromEntries(IDS.map(id=>[id,position(frame[id])]));
        finishRingOut();
      }
    }
    let left=clamp(finite(dt)?dt:0,0,.12);
    while(left>1e-6){const next=Math.min(STEP,left);tick(next);left-=next;}
    return snapshot();
  }
  function snapshot(){
    return {phase,npcId,result:result&&{...result},
      rings:rings&&Object.fromEntries(IDS.map(id=>[id,{center:xyz(rings[id].center),radius:rings[id].radius}])),
      actors:actors&&Object.fromEntries(IDS.map(id=>[id,{
        energy:actors[id].energy,maxEnergy:E_INIT,protected:actors[id].wardUntil>t,
        casting:actors[id].action?.id??null,position:xyz(poses[id].position),
      }]))};
  }
  function reset(){
    if(phase!=='idle')emit('cleanup',{npcId});
    clearSession();
  }
  return {invite,reply,ready,canCast,cast,update,snapshot,reset,cancel:()=>finish('withdrawn'),drainEvents:()=>events.splice(0)};
}
