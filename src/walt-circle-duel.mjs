import {ELEMENTAL_SPELLS} from './elemental-specials.mjs?v=solo-recovery-dec28';
import {FIRE_SPECIALS} from './fire-specials.mjs?v=solo-recovery-dec28';
const ARENA_SPECIALS=Object.freeze({...ELEMENTAL_SPELLS,...FIRE_SPECIALS});
import {HAWI_SPELL} from './hawi-combo.mjs?v=approved-20261227-01';
import {duelProjectileImpactAt,duelProjectileHits,projectileFallbackEnd} from './duel-projectile-dodge.mjs?v=approved-20261227-01';
import {mageFrontalWard} from './shared-mage-kit.mjs?v=approved-20261227-01';
import {HA_DI_FALL_SECONDS} from './hadi-knockdown.mjs?v=approved-20261227-01';
import {makeHaDiMark,haDiTargetInMark} from './hadi-impact.mjs?v=approved-20261227-01';
import {WALT_TACTICS,shouldAttemptWaltGuard} from './walt-duel-tactics.mjs?v=approved-20261227-01';
// Model-neutral Casa Brooklin duel with two supervised ring-out circles.
// Pure staged gameplay. Real placement/push, camera, spells and UI need adapters.
export const DUEL_SPELLS = Object.freeze({
  'ha-di': Object.freeze({id:'ha-di',kind:'push',cost:30,impact:.82,recover:1.68,minRange:3.5,maxRange:12.5,minFacing:.78,push:1.15}),
  protection: Object.freeze({id:'protection',kind:'ward',cost:18,duration:3.4,cooldown:.48}),
});
export const DUEL_CIRCLE_LIFE=34,DUEL_CIRCLE_HITS=4;
const E_INIT=100, E_DELAY=1.25, E_REGEN=8, STEP=1/60;
const IDS=['carter','npc'];
const other=id=>id==='carter'?'npc':'carter';
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const point=p=>p&&finite(p.x)&&finite(p.y)&&finite(p.z);
const xyz=p=>({x:p.x,y:p.y,z:p.z});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const position = p=>({position:xyz(p.position),forward:point(p.forward)?xyz(p.forward):null});
const stageLife=18;
const cleanActor = ()=>({energy:E_INIT,regenAfter:0,wardUntil:0,wardReady:0,veilUntil:0,veilSince:0,veilRelease:0,veilReady:0,busyUntil:0,hawiUntil:0,hawiReleased:0,frozenUntil:0,action:null});
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const poseValid=p=>p&&point(p.position);
export function circleEntry(a,b,ring){
  if(!a||!b||!ring)return null;
  const dx=b.x-a.x,dz=b.z-a.z,ox=a.x-ring.center.x,oz=a.z-ring.center.z;
  const d=dx*dx+dz*dz,c=ox*ox+oz*oz-ring.radius*ring.radius;
  if(c<=0||d<1e-6)return null;
  const dot=ox*dx+oz*dz,disc=dot*dot-d*c;
  if(disc<0)return null;
  const t=(-dot-Math.sqrt(disc))/d;
  return t>=0&&t<=1?{x:a.x+dx*t,y:a.y+(b.y-a.y)*t,z:a.z+dz*t}:null;
}
function validRing(r) {
  return r&&point(r.center)&&finite(r.radius)&&r.radius>=1&&r.radius<=3;
}
function validSpell(s) {
  if(!s||typeof s.id!=='string'||!finite(s.cost)||s.cost<=0||s.cost>100)return false;
  if(s.kind==='veil')return s.duration>0&&s.cooldown>=0&&s.recover>=0;
  if(s.kind==='summon')return ['recover','minRange','maxRange','minFacing'].every(k=>finite(s[k]))&&s.recover>0;
  if(s.kind==='ward')return finite(s.duration)&&s.duration>0&&finite(s.cooldown)&&s.cooldown>=0;
  return s.kind==='push'&&['impact','recover','minRange','maxRange','minFacing','push'].every(k=>finite(s[k]))
    &&s.impact>0&&s.recover>=s.impact&&s.minRange>=0&&s.maxRange>s.minRange&&s.minFacing>=-1&&s.minFacing<=1&&s.push>0&&s.push<=3;
}
export function createCircleDuel({
  arenaAvailable, npcEligible, ringLayoutClear, lineOfSight, sweepPush,
  spells = DUEL_SPELLS, localeZone='training', npcAI=true, npcSpell='ha-di', npcWard='protection',tactical=false,hidden=()=>false,npcSummonReady=()=>false,npcSkeletonReady=()=>false,playerSkeletonReady=()=>false,circleShields=false,insideArena=()=>true,canWardBlock=()=>true,formalHealth=()=>false,sharedMage=false,uniqueWalt=()=>true,alternateTarget=()=>null,alternateImpact=()=>false,npcFocus=()=>null,refreshAlternate=()=>null,projectileRelease=()=>null,projectileTravel=()=>null,actorCanCast=()=>true,startNpcHawi=()=>false,startNpcElemental=()=>false,elementalActorAllowed=()=>false,elementalAlternate=()=>null,elementalAlternateHit=()=>false
} = {}) {
  const kit=Object.freeze(Object.fromEntries(Object.values(spells).filter(validSpell).map(s=>[s.id,Object.freeze({...s})])));
  let phase='idle', t=0, deadline=Infinity, npcId=null, rings=null, actors=null, poses=null, result=null, nextNpcThink=0;
  let hawiFlights=[],hawiSerial=0,elementalSerial=0;const elementalTickets=new Map();
  let reaction=null,seenDanger=null,attacksSeen=0,nextAttack=0,turn=0,veilReady=0;
  const events=[];
  function emit(type,data={}){events.push({type,...data});}
  function open(ctx){
    return !!ctx && ctx.zone===localeZone && !ctx.classActive && !ctx.targetPractice && ctx.alive!==false
      && arenaAvailable?.(ctx)===true;
  }
  function clearSession() {
    hawiFlights=[];elementalTickets.clear();phase='idle';deadline=Infinity;npcId=rings=actors=poses=result=null;nextNpcThink=0;reaction=seenDanger=null;attacksSeen=turn=nextAttack=veilReady=0;
  }
  function finish(reason,winner=null){
    if(phase==='idle'||phase==='resolved')return;
    const old=phase;
    for(const a of hawiFlights)emit('miss',{actor:a.actor,target:other(a.actor),spell:HAWI_SPELL.id,reason:'duel-ended',...a.hawi,point:a.projectileAim});
    hawiFlights=[];elementalTickets.clear();phase='resolved';result={reason,winner};deadline=t+4;
    if(actors)for(const id of IDS){actors[id].action=null;actors[id].wardUntil=0;actors[id].hawiUntil=0;actors[id].frozenUntil=0;}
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
    actors=Object.fromEntries(IDS.map(id=>[id,{...cleanActor(),hp:formalHealth()?100:null,summonUsed:false,circleHits:circleShields?DUEL_CIRCLE_HITS:0,circleUntil:t+DUEL_CIRCLE_LIFE}]));poses=Object.fromEntries(IDS.map(id=>[id,position(formation[id])]));
    nextNpcThink=t+.7;nextAttack=t+WALT_TACTICS.firstAction;phase='active';deadline=t+(tactical?180:90);emit('start',{npcId});return true;
  }
  const present=(id,p)=>circleShields?insideArena(p,id):within(id,p);
  function perimeter(from,sample=poses){
    const id=other(from);
    return actors?.[id]?.circleHits>0?circleEntry(sample?.[from]?.position,sample?.[id]?.position,rings[id]):null;
  }
  function breakCircle(id,reason){
    const a=actors[id];
    if(a.circleHits<=0)return;
    a.circleHits=0;emit('circle-broken',{target:id,reason,hits:0});
  }
  const concealed=id=>hidden(id)||(Boolean(actors?.[id])&&actors[id].veilSince<=t&&actors[id].veilUntil>t);
  function reveal(id,reason){
    const a=actors?.[id];
    if(!a||a.veilUntil<=t)return;
    a.veilUntil=a.veilRelease=0;emit('veil-change',{actor:id,hidden:false,reason});
  }
  const frontWard=(id,position,forward,source)=>sharedMage?mageFrontalWard(position,forward,source):canWardBlock(id,position,forward,source);
  function aimOK(caster,s,sample=poses) {
    const from=sample?.[caster],to=sample?.[other(caster)];
    if(concealed(other(caster)))return false;
    if(!poseValid(from)||!poseValid(to)||!from.forward||!present(caster,from.position)||!present(other(caster),to.position))return false;
    const a=from.position,b=to.position,d=distance(a,b),m=Math.hypot(from.forward.x,from.forward.z);
    const facing=m>1e-5&&d>1e-5?((b.x-a.x)*from.forward.x+(b.z-a.z)*from.forward.z)/(d*m):-1;
    return d>=s.minRange&&d<=s.maxRange&&facing>=s.minFacing&&lineOfSight?.(xyz(a),xyz(b),caster,other(caster))===true;
  }
  function canCast(id,spell){
    const actor=actors?.[id],s=kit[spell];
    if(phase!=='active'||!IDS.includes(id)||!actor||!s||actor.energy+1e-8<s.cost||t+1e-8<actor.busyUntil||!actorCanCast(id,spell))return false;
    if(s.kind==='veil')return present(id,poses[id].position)&&t>=actor.veilReady&&t>=actor.veilUntil&&!concealed(id);
    if(sharedMage&&['walt-jaguar','walt-pulse','walt-skeletons'].includes(spell)&&!uniqueWalt())return false;
    if(s.kind==='summon'&&spell==='walt-veil')return id==='npc'&&t>=veilReady&&!hidden('npc');
    if(s.kind==='summon'&&spell==='carter-leopard')return id==='carter';
    if(s.kind==='summon'&&spell==='necromancy-skeletons')return id==='carter'&&!actor.skeletonUsed&&playerSkeletonReady()&&present(id,poses[id].position);
    if(s.kind==='summon'&&spell==='walt-skeletons')return id==='npc'&&uniqueWalt()&&!actor.skeletonUsed&&npcSkeletonReady()&&aimOK(id,s);
    if(s.kind==='summon')return id==='npc'&&!actor.summonUsed&&npcSummonReady()&&aimOK(id,s);
    if(s.kind==='ward')return present(id,poses[id].position)&&t+1e-8>=actor.wardReady;
    const alternate=alternateTarget(id,s,poses,perimeter(id));
    if(id==='npc'&&npcFocus())return Boolean(alternate);
    return aimOK(id,s)||Boolean(alternate);
  }
  function cast(id,spell){
    if(spell===HAWI_SPELL.id||!canCast(id,spell))return false;
    const actor=actors[id],s=kit[spell];
    actor.energy=Math.max(0,actor.energy-s.cost);actor.regenAfter=t+E_DELAY;
    if(s.kind==='veil'){
      actor.veilRelease=t+(s.release??0);actor.veilSince=actor.veilRelease+(s.acquire??0);actor.veilUntil=actor.veilSince+s.duration;actor.veilReady=t+s.cooldown;actor.busyUntil=t+s.recover;
    }else if(s.kind==='summon'){
      reveal(id,'attack');
      if(spell==='walt-jaguar')actor.summonUsed=true;
      if(spell==='walt-skeletons'||spell==='necromancy-skeletons')actor.skeletonUsed=true;
      actor.busyUntil=t+s.recover;
    }else if(s.kind==='ward'){
      actor.wardUntil=t+s.duration;actor.wardReady=t+s.duration+s.cooldown;
    }else{
      reveal(id,'attack');
      const travelRelease=projectileRelease(s);
      const projectile=finite(travelRelease)&&travelRelease>=0&&travelRelease<s.impact&&!s.fixedImpact;
      const alternate=alternateTarget(id,s,poses,perimeter(id));
      const requestedTravel=projectile?projectileTravel(s,distance(poses[id].position,alternate?.position??poses[other(id)].position)):null;
      const impact=finite(requestedTravel)&&requestedTravel>0?Math.min(s.recover,travelRelease+requestedTravel):s.impact;
      actor.action={id:s.id,at:t+impact,started:t,release:s.fixedImpact?t+s.release:projectile?t+travelRelease:null,marked:false,mark:null,source:null,alternate,projectile,projectileAim:null,projectileValid:false,projectileCircle:null};actor.busyUntil=t+s.recover;
    }
    emit('cast',{actor:id,spell,impactAfter:actor.action?.id===s.id?actor.action.at-t:s.impact??null,duration:s.duration??null,alternate:actor.action?.alternate??null});return true;
  }
  // A staff combo can have multiple already-released pulses in flight. They
  // do not replace the actor's normal spell action (A’MAX / HA-DI).
  // NPC and Carter may reserve the same four-swing native animation; no
  // pulse costs are paid until the actual authored contact marker is reached.
  function beginHawi(id,play=()=>true){
    if(!canCast(id,HAWI_SPELL.id)||!play())return false;
    const a=actors[id];a.hawiUntil=t+130/30;a.hawiReleased=0;a.busyUntil=a.hawiUntil;
    emit('cast',{actor:id,spell:HAWI_SPELL.id,impactAfter:14/30,duration:130/30,alternate:null});return true;
  }
  function cancelHawi(id){if(actors?.[id])actors[id].hawiUntil=0;}
  function fireHawi(origin,swing,id='carter'){
    const target=other(id),s=kit[HAWI_SPELL.id],actor=actors?.[id];
    if(phase!=='active'||!IDS.includes(id)||!s||!actor||actor.action||actor.energy<s.cost||!actorCanCast(id,s.id)||!point(origin)||!Number.isInteger(swing)||swing<1||swing>4)return false;
    if(id==='npc'||actor.hawiUntil>0){
      if(t>=actor.hawiUntil||swing<=actor.hawiReleased)return false;actor.hawiReleased=swing;
    }
    actor.energy-=s.cost;actor.regenAfter=t+E_DELAY;reveal(id,'attack');
    const from=poses[id],aimed=poses[target].position,alternate=alternateTarget(id,s,poses,perimeter(id));
    const exclusive=id==='npc'&&Boolean(npcFocus());
    const valid=Boolean(alternate)||(!exclusive&&aimOK(id,s)&&!concealed(target));
    const source={x:origin.x,y:from.position.y,z:origin.z};
    const chest=alternate?.chest??duelProjectileImpactAt(alternate?.position??aimed,target);
    const ringHit=valid&&!alternate&&circleShields&&actors[target].circleHits>0?circleEntry(origin,chest,rings[target]):null;
    const contact=ringHit?{x:ringHit.x,y:rings[target].center.y,z:ringHit.z}:null;
    const end=valid?(ringHit||chest):projectileFallbackEnd(source,from.forward,Math.min(8,s.maxRange),id);
    const flight=clamp(Math.hypot(end.x-origin.x,end.y-origin.y,end.z-origin.z)/17,.16,.78);
    const serial=++hawiSerial;
    hawiFlights.push({id:s.id,actor:id,at:t+flight,source,projectile:true,projectileValid:valid,
      projectileCircle:contact,projectileAim:xyz(end),alternate,hawi:{id:serial,swing,origin:xyz(origin)}});
    emit('projectile-release',{actor:id,target,spell:s.id,point:xyz(end),origin:xyz(origin),seconds:flight,id:serial,swing,alternate});
    return true;
  }
  function tryVeil(){
    const npc=actors.npc;
    if(!kit['walt-veil']||npc.circleHits>0||npc.energy<22||npc.busyUntil>t||veilReady>t||concealed('npc')||hidden('carter'))return false;
    const gap=distance(poses.npc.position,poses.carter.position);
    if(gap<2.2||gap>9.8)return false;
    if(!cast('npc','walt-veil'))return false;
    veilReady=t+28;nextAttack=t+2.45;return true;
  }
  function chooseTacticalNPC(){
    const cfg=WALT_TACTICS, danger=actors.carter.action;
    if(reaction){
      if(reaction.animal){
        if(t<reaction.at)return;
        if(distance(reaction.origin,poses.npc.position)<=2.9&&cast('npc',npcWard))nextAttack=Math.max(nextAttack,t+.55);
        reaction=null;
      }else if(!danger||danger!==reaction.danger||danger.at<=t){reaction=null;}
      else if(t+1e-8>=reaction.at){
        if(aimOK('carter',kit[danger.id])&&cast('npc',npcWard))nextAttack=Math.max(nextAttack,t+cfg.firstCounterGap);
        reaction=null;
      }
      if(reaction)return;
    }
    if(t+1e-8<nextNpcThink)return;
    nextNpcThink=t+cfg.thinkStep;
    if(danger&&t-danger.started>=cfg.readDelay&&danger!==seenDanger&&danger.at-t<=.49&&danger.at-t>=cfg.warnLead+.06){
      seenDanger=danger;attacksSeen++;
      const valid=aimOK('carter',kit[danger.id]);
      const attempts=shouldAttemptWaltGuard({attackNumber:attacksSeen,kind:danger.id,circleHits:actors.npc.circleHits});
      if(valid&&attempts&&canCast('npc',npcWard)){
        reaction={at:t+cfg.warnLead,danger};
        emit('ward-tell',{actor:'npc',spell:npcWard,incoming:danger.id,seconds:cfg.warnLead});return;
      }
    }
    // No instant counters through a readable windup. Allow the already cast
    // strike to land/miss, then wait for Walt's own recovery or ward opening.
    const focus=npcFocus();
    if(danger||t<nextAttack||actors.npc.wardUntil>t+cfg.minWardTime||(concealed('carter')&&!focus))return;
    if(sharedMage){
      // A living nearby summon is an actual rival, not a cosmetic ignored by combat.
      // If it is close, start the inexpensive pulse; ranged threats invite A-MAX.
      if(focus){
        const gap=distance(poses.npc.position,focus.position);
        if((gap<.75||turn%3===1)&&beginHawi('npc',startNpcHawi)){turn++;nextAttack=t+130/30+.9;return;}
        for(const pick of (gap<2.5?['ha-di','a-max','walt-pulse']:['a-max','ha-di','walt-pulse']))if(cast('npc',pick)){turn++;nextAttack=t+kit[pick].recover+.95;return;}
        if(beginHawi('npc',startNpcHawi)){turn++;nextAttack=t+130/30+.9;return;}
        return;
      }
      const gap=distance(poses.npc.position,poses.carter.position);
      if(turn%3!==1&&startNpcElemental({gap,turn})){turn++;nextAttack=t+2.8;return;}
      if(turn>=2&&cast('npc','walt-skeletons')){turn++;nextAttack=t+5.4;return;}
      if(!actors.npc.circleHits&&gap>2.2&&gap<9.8&&turn%4===2&&cast('npc','l-mun')){turn++;nextAttack=t+2;return;}
      if(turn%3===1&&gap<=12.5&&beginHawi('npc',startNpcHawi)){turn++;nextAttack=t+130/30+1.1;return;}
      const options=uniqueWalt()&&turn%5===4?['walt-pulse','ha-di','a-max']:gap<=5.55?['ha-di','a-max']:['a-max','ha-di'];
      for(const pick of options)if(cast('npc',pick)){turn++;nextAttack=t+kit[pick].recover+1.1;return;}
      // All classes retain the shared pulse even when elemental/signature ranges do not reach.
      if(gap<=12.5&&beginHawi('npc',startNpcHawi)){turn++;nextAttack=t+130/30+1.1;return;}
      return;
    }
    if(kit['walt-veil']&&actors.npc.circleHits===0&&t>=veilReady&&!hidden('npc')){
      if(tryVeil())return;
      // At low energy, one defensive pause buys L’MUN instead of endless low-cost fire.
      const veilGap=distance(poses.npc.position,poses.carter.position);
      if(veilGap>=2.2&&veilGap<=9.8&&actors.npc.energy<22)return;
    }
    if(turn!==2&&cast('npc','walt-hadi')){turn=(turn+1)%3;nextAttack=t+2.65;return;}
    if(turn===2&&cast('npc','walt-jaguar')){turn=0;nextAttack=t+4.8;return;}
    const cycle=cfg.rotations;
    for(let i=0;i<cycle.length;i++){
      const pick=cycle[(turn+i)%cycle.length],spell=kit[pick];
      if(spell&&actors.carter.wardUntil<=t+spell.impact&&cast('npc',pick)){
        turn=(turn+i+1)%cycle.length;
        nextAttack=t+spell.recover+1.15;return;
      }
    }
  }
  function chooseNPC(){
    if(!npcAI)return;
    if(tactical){chooseTacticalNPC();return;}
    if(t+1e-8<nextNpcThink)return;
    nextNpcThink=t+.24;
    const danger=actors.carter.action;
    if(danger&&danger.at-t<=.35&&danger.at>t&&actors.npc.wardUntil<=danger.at&&canCast('npc',npcWard)){
      cast('npc',npcWard);nextNpcThink=t+.43;return;
    }
    if(actors.carter.wardUntil>t+(kit[npcSpell]?.impact??0)) return;
    if(cast('npc',npcSpell))nextNpcThink=t+.73;
  }
  function animalContact(owner,from,to,summonSpell){
    if(phase!=='active'||!IDS.includes(owner))return null;
    const target=other(owner),a=actors[target],spell=summonSpell??(owner==='npc'?'walt-jaguar':'carter-leopard');
    if(a.circleHits<=0)return null;
    const contact=circleEntry(from,to,{...rings[target],radius:rings[target].radius+.32});
    if(!contact)return null;
    const broken=a.circleHits<=1;
    if(!broken)a.circleHits--;
    emit('circle-blocked',{actor:owner,target,spell,contact,hits:broken?0:a.circleHits});
    if(broken)breakCircle(target,'four-hits');
    return contact;
  }
  const jaguarContact=(from,to)=>animalContact('npc',from,to);
  function skeletonStrike(origin,owner='npc'){
    if(phase!=='active'||!point(origin)||!IDS.includes(owner)||!actors.npc.skeletonUsed)return false;
    const target=other(owner);if(concealed(target))return false;
    const a=actors[target],pos=poses[target].position,spell='walt-skeletons';
    if(a.circleHits>0){
      const edge=circleEntry(origin,pos,{...rings[target],radius:rings[target].radius+.32});
      return Boolean(edge&&distance(origin,edge)<=1.18&&animalContact(owner,origin,pos,spell));
    }
    if(distance(origin,pos)>1.18||lineOfSight?.(origin,pos,owner,target)!==true)return false;
    if(a.wardUntil>t&&frontWard(target,pos,poses[target].forward,origin)){
      emit('blocked',{actor:owner,target,spell,source:xyz(origin)});return true;
    }
    const terminal=damage(target,spell);
    emit('push',{actor:owner,target,spell,from:xyz(pos),to:xyz(pos),terminal});
    checkKnockout();return true;
  }
  // Arena-owned cost/cooldown for a target that is neither humanoid rival nor
  // a damage spell (HI-NEHM only commits after its defeated remnant revalidates).
  function canUtility(id,cost){
    const a=actors?.[id];return phase==='active'&&a&&IDS.includes(id)&&finite(cost)&&cost>0&&a.energy+1e-8>=cost&&t+1e-8>=a.busyUntil&&t+1e-8>=(a.utilityReady??0)&&present(id,poses[id].position);
  }
  function spendUtility(id,cost,cooldown=0,recover=0){
    if(!canUtility(id,cost))return false;
    const a=actors[id];a.energy=Math.max(0,a.energy-cost);a.regenAfter=t+E_DELAY;a.utilityReady=t+Math.max(0,cooldown);a.busyUntil=t+Math.max(0,recover);
    reveal(id,'spell');return true;
  }
  // Authority for both elemental player and NPC. Ticket only after the
  // actual release animation; cannot replay one stroke or hit a substituted
  // human when a selected summoned actor disappeared.
  function canElemental(id,spell){
    const s=ARENA_SPECIALS[spell],a=actors?.[id];
    return Boolean(s&&a&&phase==='active'&&elementalActorAllowed(id,s.actor,spell)&&actorCanCast(id,spell)&&a.energy+1e-8>=s.cost&&t+1e-8>=a.busyUntil&&t+1e-8>=(a.elementalReady?.[spell]??0)&&present(id,poses[id].position));
  }
  function beginElemental(id,spell){
    const s=ARENA_SPECIALS[spell];
    if(!canElemental(id,spell))return null;
    const a=actors[id];a.energy=Math.max(0,a.energy-s.cost);a.regenAfter=t+E_DELAY;
    (a.elementalReady??={})[spell]=t+(s.cooldown??s.recover);
    a.busyUntil=t+s.recover;reveal(id,'spell');
    const ticket=++elementalSerial;const life=s.motion==='fire-prison'?s.warning+s.duration+.35:s.motion==='storm-charge'||s.motion==='earth-quake'?(s.duration??9.2)+(s.maxTravel??0)+.25:(s.motion.startsWith('earth-')||['ice-trail','water-wave'].includes(s.motion))?Math.max(1.5,(s.range??0)/(s.speed??8)+.35):.65;
    for(const [k,v] of elementalTickets)if(v.expires<t)elementalTickets.delete(k);
    elementalTickets.set(ticket,{id,spell,expires:t+life,origin:xyz(poses[id].position),used:new Set(),targets:new Set()});
    emit('elemental-release',{actor:id,spell,ticket});return ticket;
  }
  function elementalPreview({actor:id,spell,target,origin,point:at}={}){
    if(phase!=='active'||!IDS.includes(id)||target!==other(id)||!ARENA_SPECIALS[spell]||!point(origin)||!point(at))return null;
    const pos=poses[target].position,a=actors[target],source=spell==='amos-storm'?poses[id].position:origin;
    let contact=a.circleHits>0?circleEntry(source,at,rings[target]):null;
    // Vertical lightning also strikes the protective ring, not through its
    // roof; allow the same limited four impacts to wear out the circle.
    if(!contact&&spell==='amos-storm'&&a.circleHits>0&&within(target,pos)){
      const r=rings[target],dx=source.x-r.center.x,dz=source.z-r.center.z,len=Math.hypot(dx,dz)||1;
      contact={x:r.center.x+dx/len*r.radius,y:r.center.y+1.12,z:r.center.z+dz/len*r.radius};
    }
    if(contact)return {kind:'circle',point:contact,normal:{x:(contact.x-rings[target].center.x)/rings[target].radius,y:0,z:(contact.z-rings[target].center.z)/rings[target].radius}};
    if(a.wardUntil>t&&frontWard(target,pos,poses[target].forward,source)){
      const dx=source.x-pos.x,dz=source.z-pos.z,len=Math.hypot(dx,dz)||1;
      return {kind:'ward',point:{x:pos.x+dx/len*.57,y:Math.max(pos.y+.48,Math.min(pos.y+1.45,at.y)),z:pos.z+dz/len*.57},normal:{x:dx/len,y:0,z:dz/len}};
    }
    return null;
  }
  function elementalContact({ticket,actor:id,spell,target,origin,fieldCenter=null,point:at,strike=0}={}){
    const cast=elementalTickets.get(ticket),s=ARENA_SPECIALS[spell],miss={kind:'miss',point:at};
    if(phase!=='active'||!s||!cast||cast.id!==id||cast.spell!==spell||t>cast.expires||!point(origin)||!point(at)||!Number.isInteger(strike)||strike<0||strike>=(s.strikes??1)||cast.used.has(strike))return miss;
    if(s.motion==='earth-quake'&&cast.targets.has(target))return miss;
    cast.used.add(strike);cast.targets.add(target);
    if(s.motion==='earth-quake'&&!cast.fieldCenter&&point(fieldCenter)){
      if(distance(cast.origin,fieldCenter)>s.range+.85||lineOfSight?.(xyz(cast.origin),xyz(fieldCenter),id,other(id))!==true)return miss;
      cast.fieldCenter=xyz(fieldCenter);
    }
    const from=s.motion==='earth-quake'?(cast.fieldCenter??cast.origin):s.motion.startsWith('fire-')?cast.origin:poses[id].position,to=other(id);
    if(target!==to){
      if(s.motion==='fire-prison')return miss;
      const live=elementalAlternate(id,target,s);
      if(!live||live.id!==target||!point(live.position)||distance(from,live.position)>(s.motion==='earth-quake'?s.radius+.55:s.range+.55)||lineOfSight?.(xyz(from),xyz(live.position),id,to)!==true)return miss;
      const chest=live.chest??live.position;
      if(!point(chest)||distance(chest,at)>.95||Math.abs(chest.y-at.y)>1.25)return miss;
      const result=elementalAlternateHit(id,live,s,origin,at);return result===true||result?.hit===true?{kind:'impact',point:xyz(chest),freezeDuration:result?.freezeDuration??0,targetPoint:result?.targetPoint??xyz(live.position)}:miss;
    }
    const a=actors[to],pos=poses[to].position;
    if(concealed(to)||!present(id,poses[id].position)||!present(to,pos)||distance(from,pos)>(s.motion==='earth-quake'?s.radius+.55:s.range+(s.radius??.8))||lineOfSight?.(xyz(from),xyz(pos),id,to)!==true)return miss;
    if((s.motion.startsWith('earth-')||s.motion==='ice-trail')&&Math.abs(pos.y-rings[to].center.y)>.40)return miss;
    if(s.motion==='water-wave'&&Math.abs(pos.y-rings[to].center.y)>.85)return miss;
    const shield=elementalPreview({actor:id,spell,target:to,origin,point:{x:pos.x,y:pos.y+.88,z:pos.z}});
    if(shield?.kind==='circle'){
      const broken=a.circleHits===1;if(!broken)a.circleHits--;
      emit('circle-blocked',{actor:id,target:to,spell,contact:shield.point,hits:broken?0:a.circleHits});
      if(broken)breakCircle(to,'four-hits');
      return {kind:'blocked',point:shield.point,normal:shield.normal};
    }
    if(shield?.kind==='ward'){
      emit('blocked',{actor:id,target:to,spell,source:xyz(from),point:shield.point});return {kind:'blocked',point:shield.point,normal:shield.normal};
    }
    // The host already tested timed, aimed contact. Reject stale coordinates
    // again here, and never use the caller-supplied damage amount.
    if(distance(pos,at)>.95||Math.abs(pos.y+.88-at.y)>1.1)return miss;
    reveal(id,'attack');reveal(to,'hit');
    if(s.motion==='fire-prison'){emit('fire-prison-contact',{actor:id,target:to,spell,point:xyz(at)});return {kind:'impact',point:xyz(at)};}
    const push=s.push??(spell==='alyssa-earth'?.22:.10),dx=pos.x-from.x,dz=pos.z-from.z,len=Math.hypot(dx,dz)||1;
    const end={x:pos.x+dx/len*push,y:pos.y,z:pos.z+dz/len*push};
    const swept=sweepPush?.(to,xyz(pos),end,{rings:snapshot().rings,from:id,spell});
    const final=point(swept)&&distance(swept,pos)<=push+.001&&Math.abs(swept.y-pos.y)<.25?swept:pos;
    poses[to].position=xyz(final);if(a.hawiUntil>t)a.hawiUntil=0;
    if(s.knockdown){a.busyUntil=Math.max(a.busyUntil,t+HA_DI_FALL_SECONDS);a.action=null;}
    const terminal=damage(to,spell),freezeDuration=!terminal?(s.freezeDuration??0):0;
    if(freezeDuration>0){a.frozenUntil=t+freezeDuration;a.busyUntil=Math.max(a.busyUntil,a.frozenUntil);a.action=null;a.hawiUntil=0;a.wardUntil=0;emit('frozen',{actor:id,target:to,spell,seconds:freezeDuration,point:xyz(final)});}
    emit('push',{actor:id,target:to,spell,terminal,freezeDuration,knockdown:Boolean(s.knockdown),from:xyz(pos),to:xyz(final),point:xyz(at)});checkKnockout();
    return {kind:'impact',point:xyz(at),targetPoint:xyz(final),freezeDuration};
  }
  function leopardApproach(origin){
    if(phase!=='active'||actors.npc.circleHits>0||concealed('npc')||actors.npc.wardUntil>t||
      distance(origin,poses.npc.position)>2.6||actors.npc.energy<20||actors.npc.busyUntil>t||!canCast('npc',npcWard))return false;
    if((reaction?.animal??false))return true;
    // Leave an offensive window when actively facing the incoming animal.
    // This is a telegraphed, period-limited defensive choice, not always-on armor.
    if(npcFocus()&&t>=nextAttack-.14)return false;
    if(Math.floor(t/3)%2===0)return false;
    reaction={at:t+WALT_TACTICS.warnLead,animal:true,origin:xyz(origin)};
    emit('ward-tell',{actor:'npc',spell:npcWard,incoming:'carter-leopard',seconds:WALT_TACTICS.warnLead});return true;
  }
  function damage(target,spell){
    const a=actors[target];if(a.hp==null)return false;
    const amount=ARENA_SPECIALS[spell]?.damage??(spell==='ha-wi'?6:spell==='walt-skeletons'?7:spell.includes('hadi')||spell==='ha-di'?28:spell==='a-max'||spell==='walt-ember'?24:spell.includes('leopard')||spell.includes('jaguar')?22:spell==='wax-guardian'?9:18);
    a.hp=Math.max(0,a.hp-amount);return a.hp===0;
  }
  function checkKnockout(){
    if(phase!=='active')return;
    const fallen=IDS.filter(id=>actors[id].hp===0);
    if(fallen.length===2)finish('double-ko');
    else if(fallen.length===1)finish('ko',other(fallen[0]));
  }
  function leopardHit(origin){
    if(phase!=='active'||concealed('npc')||actors.npc.circleHits>0||distance(origin,poses.npc.position)>2.2)return false;
    if(actors.npc.wardUntil>t&&frontWard('npc',poses.npc.position,poses.npc.forward,origin)){
      emit('blocked',{actor:'carter',target:'npc',spell:'carter-leopard',source:xyz(origin)});return true;
    }
    const pos=poses.npc.position,d=distance(origin,pos);
    if(d<.10)return false;
    const dest={x:pos.x+(pos.x-origin.x)/d*.44,y:pos.y,z:pos.z+(pos.z-origin.z)/d*.44};
    const final=sweepPush?.('npc',xyz(pos),dest,{rings:snapshot().rings,from:'carter',spell:'carter-leopard'});
    if(point(final)&&distance(pos,final)>.03&&distance(pos,final)<.45) {
      poses.npc.position=xyz(final);const terminal=damage('npc','carter-leopard');emit('push',{actor:'carter',target:'npc',spell:'carter-leopard',from:xyz(pos),to:xyz(final),terminal});checkKnockout();
    }
    return true;
  }
  function guardianHit(origin){
    const a=actors?.npc,pos=poses?.npc?.position;
    if(phase!=='active'||!point(origin)||!a||!pos||concealed('npc')||a.circleHits>0||
      Math.abs(origin.y-pos.y)>.28||distance(origin,pos)>.24)return null;
    if(a.wardUntil>t&&frontWard('npc',pos,poses.npc.forward,origin)){
      emit('blocked',{actor:'carter',target:'npc',spell:'wax-guardian',source:xyz(origin)});
      return null;
    }
    const terminal=damage('npc','wax-guardian');
    emit('push',{actor:'carter',target:'npc',spell:'wax-guardian',from:xyz(pos),to:xyz(pos),terminal});
    checkKnockout();
    return {remaining:a.hp??100,kind:'wax-guardian'};
  }
  function resolveHit(from,s,before,action){
    const target=other(from), state=actors[target];
    const outcome=(type,data)=>emit(type,action?.hawi?{...data,...action.hawi,point:action.projectileAim}:data);
    const diverted=alternateImpact(from,s,before,action);
    // A shot explicitly aimed at a summon cannot silently damage the player,
    // including a fixed HA-DI mark if the summon moves or disappears before contact.
    if(action?.alternate?.exclusive)return;
    if(!s.fixedImpact&&diverted)return;
    if(action?.projectile){
      // A visible bolt follows its fixed release endpoint. It cannot magically
      // rotate towards the new player pose after a double jump or sidestep.
      const hits=action.projectileValid&&action.source&&action.projectileAim&&
        (action.projectileCircle?state.circleHits>0:(duelProjectileHits(before[target].position,action.projectileAim)&&!concealed(target)));
      if(!hits){outcome('miss',{actor:from,target,spell:s.id,reason:action.projectileValid?'evaded':'aim',point:action.projectileAim});return;}
    }else if(s.fixedImpact?(!action?.source||concealed(target)||!haDiTargetInMark(before[target].position,action.mark)||lineOfSight?.(action.source,action.mark,from,target)!==true):!aimOK(from,s,before)){outcome('miss',{actor:from,target,spell:s.id});return;}
    const contact=action?.projectile?action.projectileCircle:circleShields?(s.fixedImpact&&state.circleHits>0?circleEntry(action.source,before[target].position,rings[target]):perimeter(from,before)):null;
    if(contact){
      const broken=state.circleHits===1;
      if(!broken)state.circleHits--;
      if(tactical&&target==='npc')nextAttack=Math.max(nextAttack,t+.39);
      outcome('circle-blocked',{actor:from,target,spell:s.id,contact,hits:broken?0:state.circleHits});
      if(broken)breakCircle(target,'four-hits');
      return;
    }
    if(state.wardUntil>t&&frontWard(target,before[target].position,before[target].forward,action?.source??before[from].position)){
      outcome('blocked',{actor:from,target,spell:s.id,source:xyz(before[from].position)});return;
    }
    const a=action?.source??before[from].position,b=before[target].position,d=Math.max(.05,distance(a,b));
    const dest={x:b.x+(b.x-a.x)*s.push/d,y:b.y,z:b.z+(b.z-a.z)*s.push/d};
    // Only the host can clear contact-safe physical displacement. No blind teleport.
    const final=sweepPush?.(target,xyz(b),dest,{rings:snapshot().rings,from,spell:s.id});
    if(!point(final)||Math.abs(final.y-b.y)>.35||distance(final,b)>s.push+1e-6){
      outcome('obstructed',{actor:from,target,spell:s.id});return;
    }
    const progressed=((final.x-b.x)*(dest.x-b.x)+(final.z-b.z)*(dest.z-b.z))/(s.push*s.push);
    if(progressed<.025){outcome('obstructed',{actor:from,target,spell:s.id});return;}
    reveal(target,'hit');
    poses[target].position=xyz(final);
    if(tactical&&target==='npc')nextAttack=Math.max(nextAttack,t+.37);
    if(state.hawiUntil>t)state.hawiUntil=0;
    if(s.fixedImpact){state.busyUntil=Math.max(state.busyUntil,t+HA_DI_FALL_SECONDS);state.action=null;}
    const terminal=damage(target,s.id);
    outcome('push',{actor:from,target,spell:s.id,terminal,from:xyz(b),to:xyz(final),knockdown:Boolean(s.fixedImpact),mark:action?.mark});
  }
  function finishRingOut(){
    const out=IDS.filter(id=>!present(id,poses[id].position));
    if(out.length===2)finish('double-ring-out');
    else if(out.length===1)finish('ring-out',other(out[0]));
  }
  function tick(dt){
    t+=dt;
    if(phase==='active'){
      for(const id of IDS){
        const a=actors[id];
        if(a.frozenUntil>0&&t>=a.frozenUntil){a.frozenUntil=0;emit('thawed',{target:id});}
        if(a.veilRelease>0&&t>=a.veilRelease){a.veilRelease=0;emit('veil-change',{actor:id,hidden:true,seconds:a.veilUntil-a.veilSince});}
        if(a.veilUntil>0&&t>=a.veilUntil){a.veilUntil=a.veilRelease=0;emit('veil-change',{actor:id,hidden:false,reason:'expired'});}
        if(circleShields&&t>=a.circleUntil)breakCircle(id,'timeout');
        const regen=Math.min(dt,Math.max(0,t-a.regenAfter));
        a.energy=Math.min(E_INIT,a.energy+E_REGEN*regen);
      }
      chooseNPC();
      const before=Object.fromEntries(IDS.map(k=>[k,position(poses[k])]));
      for(const id of IDS){
        const a=actors[id],action=a.action;if(!action)continue;
        const s=kit[action.id];
        if(s.fixedImpact&&!action.marked&&t>=action.release){
          action.marked=true;
          if(action.alternate){const live=refreshAlternate(id,s,action.alternate,before);if(live)action.alternate=live;}
          const extra=action.alternate;
          if(extra||aimOK(id,s,before)){
            action.source=xyz(before[id].position);action.mark=makeHaDiMark(action.source,extra?.position??before[other(id)].position);
            if(action.mark)emit('hadi-mark',{actor:id,spell:s.id,mark:action.mark,seconds:Math.max(0,action.at-t),alternate:extra});
          }
        }
        if(action.projectile&&!action.marked&&t>=action.release){
          action.marked=true;
          action.source=xyz(before[id].position);
          if(action.alternate){const live=refreshAlternate(id,s,action.alternate,before);if(live)action.alternate=live;}
          const target=other(id),extra=action.alternate;
          action.projectileValid=Boolean(extra||aimOK(id,s,before));
          if(action.projectileValid){
            const aimed=extra?.position??before[target].position;
            action.projectileCircle=!extra&&circleShields&&actors[target].circleHits>0?circleEntry(action.source,aimed,rings[target]):null;
            action.projectileAim=action.projectileCircle?{...action.projectileCircle,y:action.projectileCircle.y+1.12}:extra?.chest??duelProjectileImpactAt(aimed,target);
          }else action.projectileAim=projectileFallbackEnd(action.source,before[id].forward,Math.min(8,s.maxRange),id);
          emit('projectile-release',{actor:id,target,spell:s.id,point:xyz(action.projectileAim),seconds:Math.max(.06,action.at-t),alternate:extra});
        }
        if(action.at>t+1e-8)continue;
        a.action=null;resolveHit(id,s,before,action);
      }
      const due=hawiFlights.filter(a=>a.at<=t+1e-8);
      hawiFlights=hawiFlights.filter(a=>a.at>t+1e-8);
      for(const action of due){if(phase!=='active')break;
        // Refresh the live target after every impact so two pulses in one
        // tick never overwrite an earlier push or skip a broken barrier.
        const sample=Object.fromEntries(IDS.map(k=>[k,position(poses[k])]));
        resolveHit(action.actor,kit[action.id],sample,action);checkKnockout();
      }
      checkKnockout();if(phase==='active')finishRingOut();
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
    return {phase,npcId,seconds:phase==='active'?Math.max(0,deadline-t):null,result:result&&{...result},
      rings:rings&&Object.fromEntries(IDS.map(id=>[id,{center:xyz(rings[id].center),radius:rings[id].radius}])),
      actors:actors&&Object.fromEntries(IDS.map(id=>[id,{
        energy:actors[id].energy,maxEnergy:E_INIT,...(sharedMage?{hidden:concealed(id)}:{}),...(actors[id].hp==null?{}:{health:actors[id].hp,maxHealth:100}),protected:actors[id].wardUntil>t,frozen:actors[id].frozenUntil>t,frozenSeconds:Math.max(0,actors[id].frozenUntil-t),
        alternate:actors[id].action?.alternate??null,casting:actors[id].action?.id??(actors[id].hawiUntil>t?HAWI_SPELL.id:null),castingIn:actors[id].action?Math.max(0,actors[id].action.at-t):actors[id].hawiUntil>t?actors[id].hawiUntil-t:null,position:xyz(poses[id].position),
        circle:circleShields?{hits:actors[id].circleHits,maxHits:DUEL_CIRCLE_HITS,seconds:actors[id].circleHits>0?Math.max(0,actors[id].circleUntil-t):0}:null,
      }]))};
  }
  function potionHeal(id,amount){
    if(phase!=='active'||actors?.[id]?.frozenUntil>t||!Number.isFinite(amount)||amount<=0||!actors?.[id]||!(actors[id].hp>0))return {ok:false,amount:0,reason:'blocked'};
    const a=actors[id],added=Math.min(100-a.hp,amount);
    if(added<=0)return {ok:false,amount:0,reason:'full'};
    a.hp+=added;return {ok:true,amount:added,reason:null};
  }
  function reset(){
    if(phase!=='idle')emit('cleanup',{npcId});
    clearSession();
  }
  return {invite,reply,ready,perimeter,jaguarContact,animalContact,leopardApproach,leopardHit,guardianHit,skeletonStrike,canUtility,spendUtility,canElemental,beginElemental,elementalPreview,elementalContact,canCast,cast,beginHawi,cancelHawi,fireHawi,update,snapshot,potionHeal,reset,cancel:()=>finish('withdrawn'),drainEvents:()=>events.splice(0)};
}
