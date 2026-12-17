import {createCircleDuel,DUEL_SPELLS,circleEntry} from './walt-circle-duel.mjs?v=hadi-force-c6';
import {HA_DI} from './hadi-impact.mjs';
import {HA_DI_FALL_SECONDS} from './hadi-knockdown.mjs?v=20261217-c6';
import {WALT_RINGS} from './walt-escort.mjs?v=walt-natural-gait-01';
import {QUICK_WARD} from './quick-ward-clock.mjs?v=quick-ward-20261211a';
import {AMAX_DONOR} from './carter-spell-motion.mjs?v=brooklyn-ritual-shabti-mini-20261217';
const ids=['carter','npc'], other=id=>id==='carter'?'npc':'carter';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const wrap=(a,b)=>({x:b.x-a.x,y:0,z:b.z-a.z});
const inside=p=>p.x>-34.05&&p.x<-18.95&&p.z>-13.1&&p.z<13.05&&Math.abs(p.y-WALT_RINGS.carter.center.y)<.8;
const ward=(p,f,s)=>{const a=wrap(p,s);return (a.x*f.x+a.z*f.z)/Math.max(.001,Math.hypot(a.x,a.z)*Math.hypot(f.x,f.z))>=Math.cos(53*Math.PI/180);};
export function createResidentExhibitionCombat(clear=()=>true){
 const ctx={zone:'training',classActive:false,targetPractice:false,alive:true};
 const kit={...DUEL_SPELLS,
  'a-max':{...DUEL_SPELLS['ha-di'],id:'a-max',cost:17,impact:.87,recover:AMAX_DONOR.duration,minRange:1.2,maxRange:11,minFacing:.79,push:.64},
  'ha-di':{...DUEL_SPELLS['ha-di'],...HA_DI,fixedImpact:true},
  protection:{...DUEL_SPELLS.protection,cost:QUICK_WARD.energyCost,duration:QUICK_WARD.windowMs/1000,cooldown:QUICK_WARD.cooldownMs/1000}
 };
 let now=0,marks=[],recent=[],actors=null;
 const duel=createCircleDuel({
  arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,npcAI:false,tactical:true,circleShields:true,spells:kit,
  insideArena:inside,lineOfSight:clear,canWardBlock:(_id,p,f,s)=>ward(p,f,s),
  sweepPush(_id,a,b){let last=a;for(let i=1;i<=16;i++){const f=i/16,p={x:a.x+(b.x-a.x)*f,y:a.y,z:a.z+(b.z-a.z)*f};if(!clear(last,p))break;last=p;}return last;}
 });
 function start(positions){
  actors=Object.fromEntries(ids.map((id,i)=>[id,{position:{...positions[i]},due:2+i*2.15,attack:0,attempt:0,downUntil:-Infinity,wardAt:-Infinity}]));
  const formation=Object.fromEntries(ids.map(id=>[id,{position:actors[id].position,forward:wrap(actors[id].position,actors[other(id)].position)}]));
  if(!duel.invite('resident-pair',WALT_RINGS,ctx)||!duel.reply('resident-pair',true,ctx)||!duel.ready(ctx,formation))return false;
  duel.drainEvents();return true;
 }
 function update(dt,player){
  now+=dt;recent=recent.filter(x=>now-x.at<1.35);
  if(!actors)return null;
  const old=duel.snapshot();if(old.phase!=='active')return snapshot();
  for(const id of ids){
   const p=actors[id],enemy=actors[other(id)],state=old.actors[id],threat=old.actors[other(id)];
   if(now<p.downUntil)continue;
   const gap=distance(p.position,enemy.position);
   let moved=false;
   if(!state.casting&&!state.protected&&!state.circle.hits&&(gap>3.8||gap<2.3)){
    const delta=(gap>3.8?.95:-.9)*dt/Math.max(.01,gap),a=p.position;
    const q={x:a.x+(enemy.position.x-a.x)*delta,y:a.y,z:a.z+(enemy.position.z-a.z)*delta};
    if(inside(q)&&clear(a,q)&&(!player||Math.abs(player.y-q.y)>.9||distance(player,q)>.70)){p.position=q;moved=true;}
   }
   p.walk=Number(moved);
   if(!state.circle.hits&&threat.casting&&threat.castingIn<.27&&threat.castingIn>.12&&p.lastIncoming!==threat.castingIn.toFixed(1)){
    if(p.attempt++%4===0&&duel.cast(id,'protection'))p.due=Math.max(p.due,now+.55);
    p.lastIncoming=threat.castingIn.toFixed(1);
   }
   if(now<p.due||state.protected)continue;
   const spell=gap<=5.45&&p.attack%3!==2?'ha-di':'a-max';
   if(duel.cast(id,spell)){p.attack++;p.due=now+3.9+(p.attack%2)*.55;}else p.due=now+.27;
  }
  duel.update(dt,ctx,Object.fromEntries(ids.map(id=>[id,{position:actors[id].position,forward:wrap(actors[id].position,actors[other(id)].position)}])));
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
   if(e.type==='push'&&b){b.position={...e.to};if(e.knockdown)b.downUntil=now+HA_DI_FALL_SECONDS;}
   recent.push({...e,at:now,from,to,ring});
  }
  return snapshot();
 }
 function snapshot(){const state=duel.snapshot();return {...state,now,recent,
  look:actors&&Object.fromEntries(ids.map(id=>{
   const a=actors[id];return [id,{walk:a.walk,fall:Math.max(0,a.downUntil-now),wardAge:Math.max(0,now-a.wardAt)}];
  }))};}
 return {start,update,snapshot};
}
