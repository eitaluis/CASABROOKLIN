import {residentCapabilities,residentCanCast} from './resident-capabilities.mjs?v=approved-20261227-01';
import {MAGE_KIT} from './shared-mage-kit.mjs?v=approved-20261227-01';
import {createCircleDuel,circleEntry} from './walt-circle-duel.mjs?v=approved-20261227-01';
import {HA_DI_FALL_SECONDS} from './hadi-knockdown.mjs?v=approved-20261227-01';
import {WALT_RINGS} from './walt-escort.mjs?v=approved-20261227-01';
import {AMAX_DONOR} from './carter-spell-motion.mjs?v=approved-20261227-01';
import {residentImpactSeconds} from './resident-chest-hit.mjs?v=approved-20261227-01';
import {createNpcCombatJump,npcJumpMotion as jumpMotion,DUEL_JUMP_PROFILE} from './npc-combat-jump.mjs?v=approved-20261227-01';
import {HAWI_SPELL,HAWI_STRIKES} from './hawi-combo.mjs?v=approved-20261227-01';
import {requiresDuelStaff} from './duel-staff-rules.mjs?v=approved-20261227-01';
const ids=['carter','npc'], other=id=>id==='carter'?'npc':'carter';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const wrap=(a,b)=>({x:b.x-a.x,y:0,z:b.z-a.z});
const floorY=WALT_RINGS.carter.center.y;
const inside=(p,airborne=false)=>p.x>-34.05&&p.x<-18.95&&p.z>-13.1&&p.z<13.05&&(Math.abs(p.y-floorY)<.8||(airborne&&p.y>=floorY&&p.y<floorY+DUEL_JUMP_PROFILE.maxHeight));
export function createResidentExhibitionCombat(clear=()=>true,{formal=false,staffReady=()=>false,sampleStaff=null}={}){
 const ctx={zone:'training',classActive:false,targetPractice:false,alive:true};

 let now=0,recent=[],actors=null;
 const duel=createCircleDuel({
  arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,npcAI:false,tactical:true,formalHealth:()=>formal,circleShields:true,sharedMage:true,spells:{...MAGE_KIT,[HAWI_SPELL.id]:HAWI_SPELL},
  actorCanCast:(id,spell)=>(!actors?.[id]?.name||residentCanCast(actors[id].name,spell))&&!actors?.[id]?.jump.active()&&(!requiresDuelStaff(spell)||staffReady(id)),
  insideArena:(p,id)=>inside(p,actors?.[id]?.jump.snapshot().airborne),lineOfSight:clear,
  projectileRelease:s=>s.id==='a-max'?AMAX_DONOR.release:null,
  projectileTravel:(s,gap)=>s.id==='a-max'?Math.min(.70,Math.max(.48,gap/12)):null,
  sweepPush(id,a,b){let last=a;for(let i=1;i<=16;i++){const f=i/16,p={x:a.x+(b.x-a.x)*f,y:a.y,z:a.z+(b.z-a.z)*f};
   if(!clear(last,p)||(actors?.[id]?.jump.airborne()&&!clear({...p,y:floorY},p)))break;last=p;}return last;}
 });
 function start(positions,names=[]){
  actors=Object.fromEntries(ids.map((id,i)=>[id,{position:{...positions[i]},name:names[i]??null,due:2+i*2.15,attack:0,attempt:0,airAttempts:{},downUntil:-Infinity,wardAt:-Infinity,hitAt:-Infinity,hitMode:'hit-stomach',hawi:null,jump:createNpcCombatJump(),boostAt:null,lastJump:-Infinity,forward:wrap(positions[i],positions[1-i])}]));
  const formation=Object.fromEntries(ids.map(id=>[id,{position:actors[id].position,forward:wrap(actors[id].position,actors[other(id)].position)}]));
  if(!duel.invite('resident-pair',WALT_RINGS,ctx)||!duel.reply('resident-pair',true,ctx)||!duel.ready(ctx,formation))return false;
  duel.drainEvents();return true;
 }
 function tryAirDodge(e,b,state){
  if(!b||state.circle.hits||state.protected||state.casting||now<b.downUntil||now-b.hitAt<residentImpactSeconds(b.hitMode)||jumpMotion(b.jump.snapshot())||now-b.lastJump<2.6)return;
  // One leap in every three otherwise-eligible release cues. The others can
  // be defended or land: exhibition partners are fallible, not invulnerable.
  const attempt=b.airAttempts[e.spell]??0;b.airAttempts[e.spell]=attempt+1;
  if(attempt%3!==(e.spell==='ha-di'?2:0))return;
  const double=(!b.name||residentCapabilities(b.name).maxJumps===2)&&e.spell==='a-max'&&e.seconds>=.42, targetY=floorY+(double?2.15:1.22);
  if(!clear(b.position,{...b.position,y:targetY})||!b.jump.start(floorY))return;
  b.boostAt=double?now+.28:null;b.lastJump=now;b.due=Math.max(b.due,now+1.7);b.walk=0;
 }
 function update(dt,player){
  now+=dt;recent=recent.filter(x=>now-x.at<1.70);
  if(!actors)return null;
  const old=duel.snapshot();if(old.phase!=='active')return snapshot();
  for(const id of ids){
   const p=actors[id],enemy=actors[other(id)],state=old.actors[id],threat=old.actors[other(id)];
   // Always advance the actual feet height, even if casting is interrupted,
   // the rival hides, or a low airborne hit has recently been confirmed.
   let j=p.jump.snapshot();
   if(j.airborne||j.phase==='landing'){
    if(p.boostAt!==null&&now>=p.boostAt&&j.airborne){p.jump.boost();p.boostAt=null;}
    j=p.jump.advance(dt);p.position={...p.position,y:j.height};p.walk=0;
   }
   const combo=p.hawi;
   if(combo){
    if(state.casting!==HAWI_SPELL.id||jumpMotion(j)||state.protected||now<p.downUntil||now-p.hitAt<residentImpactSeconds(p.hitMode)||!staffReady(id)){
     p.hawi=null;duel.cancelHawi(id);
    }else{
     // The render adapter samples the approved clip at the exact authored
     // contact frame and reads the world-space tip on this actual actor.
     while(combo.next<HAWI_STRIKES.length&&now-combo.at+1e-7>=HAWI_STRIKES[combo.next]){
      const index=combo.next++,marker=HAWI_STRIKES[index];
      const tip=sampleStaff?.(id,HAWI_SPELL.id,marker,p.position,p.forward);
      if(!tip){p.hawi=null;duel.cancelHawi(id);break;}
      duel.fireHawi(tip,index+1,id);
     }
     p.walk=0;continue;
    }
   }
   if(jumpMotion(j)||now<p.downUntil||now-p.hitAt<residentImpactSeconds(p.hitMode))continue;
   if(threat.hidden){p.walk=0;continue;}
   const gap=distance(p.position,enemy.position);
   p.forward=wrap(p.position,enemy.position);
   let moved=false;
   if(!state.casting&&!state.protected&&!state.circle.hits&&(gap>3.8||gap<2.3)){
    const delta=(gap>3.8?.95:-.9)*dt/Math.max(.01,gap),a=p.position;
    const q={x:a.x+(enemy.position.x-a.x)*delta,y:a.y,z:a.z+(enemy.position.z-a.z)*delta};
    if(inside(q)&&clear(a,q)&&(!player||Math.abs(player.y-q.y)>.9||distance(player,q)>.70)){p.position=q;moved=true;}
   }
   p.walk=Number(moved);
   if(!state.circle.hits&&['ha-di','a-max'].includes(threat.casting)&&threat.castingIn>0){
    // Read the opponent’s wind-up rather than commit to a simultaneous spell.
    // Let some attacks pass so both residents get a chance to take a hit.
    if(threat.castingIn>=.12&&threat.castingIn<=.34&&p.lastReaction!==p.incoming){
     p.lastReaction=p.incoming;
     if(p.attempt++%3!==2&&duel.cast(id,'protection'))p.due=Math.max(p.due,now+.55);
    }
    continue;
   }
   p.incoming=(p.incoming??0)+1;
   if(now<p.due||state.protected)continue;
   if(!state.circle.hits&&gap>2.2&&gap<9.8&&p.attack%5===3&&duel.cast(id,'l-mun')){p.attack++;p.due=now+2.1;continue;}
   if(sampleStaff&&(p.attack%4===3||p.name&&!residentCanCast(p.name,'a-max')&&gap>5.45)&&staffReady(id)&&duel.beginHawi(id)){
     p.hawi={at:now,next:0};p.attack++;p.due=now+5.1;p.walk=0;continue;
   }
   const canFire=!p.name||residentCanCast(p.name,'a-max');const spell=canFire&&(gap>5.45||p.attack%3===2)?'a-max':'ha-di';
   if(duel.cast(id,spell)){p.attack++;p.due=now+3.9+(p.attack%2)*.55;}else p.due=now+.27;
  }
  duel.update(dt,ctx,Object.fromEntries(ids.map(id=>[id,{position:actors[id].position,forward:actors[id].forward}])));
  for(const e of duel.drainEvents()){
   const a=actors[e.actor],b=actors[e.target];
   const ring=b&&old.rings[e.target];
   let from=a&&{...a.position},to=b&&{...b.position};
   if(e.type==='cast'&&e.spell==='a-max'){
     to={...actors[other(e.actor)].position};
     const target=old.actors[other(e.actor)];
     if(target.circle.hits>0)to=circleEntry(from,to,old.rings[other(e.actor)])??to;
   }
   if(e.type==='cast'&&e.spell==='protection')a.wardAt=now;
   // The release/mark is already fixed by the resolver before the jump begins.
   // It is never aimed at a spectator, and collision/damage still use the body.
   if((e.type==='projectile-release'&&['a-max','ha-wi'].includes(e.spell))||e.type==='hadi-mark'){
    const receiver=e.target??other(e.actor),r=actors[receiver],state=duel.snapshot().actors[receiver];
    tryAirDodge(e,r,state);
    if(e.spell==='ha-wi'&&!r.jump.active()&&!state.circle.hits&&!state.casting&&!state.protected&&
      now>=r.downUntil&&now-r.hitAt>=residentImpactSeconds(r.hitMode)&&r.attempt++%3===1&&duel.cast(receiver,'protection')){
       r.due=Math.max(r.due,now+.55);
    }
   }
   if(e.type==='push'&&b){
    b.position={...e.to};if(e.knockdown)b.downUntil=now+HA_DI_FALL_SECONDS;
    if(e.spell==='a-max'||e.spell==='ha-wi'){
      b.hitAt=now;b.hitMode=e.spell==='a-max'?'hit-stomach':'hit';
    }
    if(b.hawi){b.hawi=null;duel.cancelHawi(e.target);}
   }
   // Source of the exhibition fire sprite is also the actual Rune Staff tip.
   // The fixed endpoint and all damage remain owned by the resolver.
   const tip=e.type==='projectile-release'&&e.spell==='a-max'?sampleStaff?.(e.actor,'a-max',AMAX_DONOR.release,a.position,a.forward):null;
   recent.push({...e,...(tip?{origin:{x:tip.x,y:tip.y,z:tip.z}}:{}),at:now,from,to,ring});
  }
  return snapshot();
 }
 function snapshot(){const state=duel.snapshot();return {...state,now,recent,
  look:actors&&Object.fromEntries(ids.map(id=>{
   const a=actors[id],jump=a.jump.snapshot(),hitAge=now-a.hitAt;
   return [id,{forward:a.forward,hidden:state.actors[id].hidden,walk:a.walk,fall:Math.max(0,a.downUntil-now),wardAge:Math.max(0,now-a.wardAt),
    jump,jumpMotion:jumpMotion(jump),hitAge:Number.isFinite(hitAge)?hitAge:null,hawiAge:a.hawi?now-a.hawi.at:null,hit:hitAge<residentImpactSeconds(a.hitMode)?a.hitMode:null}];
  }))};}
 return {start,update,snapshot};
}
