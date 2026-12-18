import {MAGE_KIT} from './shared-mage-kit.mjs?v=1';
import {createCircleDuel,circleEntry} from './walt-circle-duel.mjs?v=brooklyn-shared-npcs-20261217';
import {HA_DI_FALL_SECONDS} from './hadi-knockdown.mjs?v=20261217-c6';
import {WALT_RINGS} from './walt-escort.mjs?v=walt-natural-gait-01';
const ids=['carter','npc'], other=id=>id==='carter'?'npc':'carter';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const wrap=(a,b)=>({x:b.x-a.x,y:0,z:b.z-a.z});
const inside=p=>p.x>-34.05&&p.x<-18.95&&p.z>-13.1&&p.z<13.05&&Math.abs(p.y-WALT_RINGS.carter.center.y)<.8;
export function createResidentExhibitionCombat(clear=()=>true,{formal=false}={}){
 const ctx={zone:'training',classActive:false,targetPractice:false,alive:true};

 let now=0,marks=[],recent=[],actors=null;
 const duel=createCircleDuel({
  arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,npcAI:false,tactical:true,formalHealth:()=>formal,circleShields:true,sharedMage:true,spells:MAGE_KIT,
  insideArena:inside,lineOfSight:clear,
  sweepPush(_id,a,b){let last=a;for(let i=1;i<=16;i++){const f=i/16,p={x:a.x+(b.x-a.x)*f,y:a.y,z:a.z+(b.z-a.z)*f};if(!clear(last,p))break;last=p;}return last;}
 });
 function start(positions){
  actors=Object.fromEntries(ids.map((id,i)=>[id,{position:{...positions[i]},due:2+i*2.15,attack:0,attempt:0,downUntil:-Infinity,wardAt:-Infinity,forward:wrap(positions[i],positions[1-i])}]));
  const formation=Object.fromEntries(ids.map(id=>[id,{position:actors[id].position,forward:wrap(actors[id].position,actors[other(id)].position)}]));
  if(!duel.invite('resident-pair',WALT_RINGS,ctx)||!duel.reply('resident-pair',true,ctx)||!duel.ready(ctx,formation))return false;
  duel.drainEvents();return true;
 }
 function update(dt,player){
  now+=dt;recent=recent.filter(x=>now-x.at<1.70);
  if(!actors)return null;
  const old=duel.snapshot();if(old.phase!=='active')return snapshot();
  for(const id of ids){
   const p=actors[id],enemy=actors[other(id)],state=old.actors[id],threat=old.actors[other(id)];
   if(now<p.downUntil)continue;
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
   const spell=gap<=5.45&&p.attack%3!==2?'ha-di':'a-max';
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
   if(e.type==='push'&&b){b.position={...e.to};if(e.knockdown)b.downUntil=now+HA_DI_FALL_SECONDS;}
   recent.push({...e,at:now,from,to,ring});
  }
  return snapshot();
 }
 function snapshot(){const state=duel.snapshot();return {...state,now,recent,
  look:actors&&Object.fromEntries(ids.map(id=>{
   const a=actors[id];return [id,{forward:a.forward,hidden:state.actors[id].hidden,walk:a.walk,fall:Math.max(0,a.downUntil-now),wardAge:Math.max(0,now-a.wardAt)}];
  }))};}
 return {start,update,snapshot};
}
