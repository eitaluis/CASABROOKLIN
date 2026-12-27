import {stairTravelSpeed} from './stair-gait.mjs?v=approved-20261227-01';
import {RESIDENT_SPELL_DURATIONS} from './resident-spell-timing.mjs?v=approved-20261227-01';
import {createResidentExhibitionCombat} from './resident-exhibition-combat.mjs?v=approved-20261227-01';
const dx=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const point=p=>({x:p.x,y:p.y,z:p.z,zone:p.zone});
const level=(a,b)=>Math.abs(a.y-b.y)<.12;
const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const namesOf=actors=>actors.map(p=>p.source.name);
export const eligibleExhibitionResident=p=>Boolean(p&&p.age!=='child'&&p.age!=='shabti'&&p.age!==undefined);
export function createResidentExhibition({
 plan,list=()=>[],clear=()=>true,readStair=()=>null,hold=()=>{},release=()=>{},onInvite=()=>{},
 onRound=()=>{},onFinish=()=>{},onDefeat=()=>false,formalRounds=false,readyActor=()=>true,staffReady=()=>false,sampleStaff=null,secondsBeforeInvite=14,cooldown=42
}={}){
 let now=0,next=secondsBeforeInvite,phase='idle',seconds=0,actors=[],pairHistory=new Map(),lastPair='',exchange=-1;
 let combat=null,duelFrame=null,traceSeconds=0;
 const occupants=new Map();
 let previousResult=null,exhibitionSerial=0;
 function publish(a,activity='observe',bout=null,speed=0,grade=0){
   occupants.set(a.source.name,{...a.source,...a.point,yaw:a.yaw,activity,travel:true,exhibition:true,bout,speed,grade});
 }
 function setPhase(value){phase=value;seconds=0;}
 function start(player,onlyNames){
  if(phase!=='idle'||!['hall','training','library','bedroom','archive'].includes(player?.zone))return false;
  const candidates=list().filter(p=>eligibleExhibitionResident(p)&&(!onlyNames||onlyNames.includes(p.name)));
  const rank=p=>(pairHistory.get(p.name)??0)*50+(p.zone===player.zone?0:8)+Math.min(10,dx(p,player)*.3);
  candidates.sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name));
  const withRoutes=candidates.slice(0,8).map(p=>({p,r:[plan(p,0),plan(p,1)]})).filter(q=>q.r.some(Boolean));
  let selection;
  for(const a of withRoutes)for(const b of withRoutes){
    if(selection||a===b||!a.r[0]||!b.r[1]||[a.p.name,b.p.name].sort().join('|')===lastPair)continue;
    if(!onlyNames&&a.p.zone!==player.zone&&b.p.zone!==player.zone)continue;
    selection=[[a.p,a.r[0]],[b.p,b.r[1]]];
  }
  if(!selection)return false;
  actors=selection.map(([source,route])=>({source,route,point:point(route[0]),index:1,yaw:source.yaw??0,speed:0,arrived:false,stuck:0}));
  lastPair=namesOf(actors).sort().join('|');
  for(const a of actors){hold(a.source.name);pairHistory.set(a.source.name,(pairHistory.get(a.source.name)??0)+1);publish(a,'talk');}
  previousResult=null;exhibitionSerial++;setPhase('inviting');onInvite(namesOf(actors),actors[0].point);return true;
 }
 function returnHome(){
  if(phase==='idle'||phase==='returning')return;
  for(const a of actors){
    // Returning residents follow the existing ground route, never fly between
    // rooms if a player/another activity interrupts the spar in mid-leap.
    if(a.point.zone==='training'&&occupants.get(a.source.name)?.bout?.jumpMotion)a.point={...a.point,y:16.875};
    a.route=[point(a.point),...a.route.slice(0,Math.min(a.route.length,a.index)).reverse()];
    a.index=1;a.arrived=false;a.speed=0;a.stuck=0;publish(a,'observe');
  }
  combat=null;duelFrame=null;exchange=-1;setPhase('returning');onFinish(namesOf(actors));
 }
 function advance(a,dt,player){
  if(a.arrived)return;
  let goal=a.route[a.index];if(!goal){a.arrived=true;publish(a);return;}
  let d=distance(a.point,goal);
  if(d<.022){a.point=point(goal);a.index++;return;}
  const slope=(goal.y-a.point.y)/Math.max(.07,dx(a.point,goal));
  const comfort=player&&Math.abs(player.y-a.point.y)<.9&&dx(a.point,player)<2.3;
  const running=phase==='travelling'&&level(a.point,goal)&&d>1.9&&!comfort;
  const horizontal=dx(a.point,goal),heading=horizontal>.001?{x:(goal.x-a.point.x)/horizontal,z:(goal.z-a.point.z)/horizontal}:null;
  const support=heading&&readStair(a.point,heading);
  const speed=running?3.0:Math.abs(slope)>.10?stairTravelSpeed(support??{grade:slope,treadDepth:.39})*Math.hypot(1,slope):1.60;
  const step=Math.min(d,dt*speed),f=step/d;
  const q={x:a.point.x+(goal.x-a.point.x)*f,y:a.point.y+(goal.y-a.point.y)*f,z:a.point.z+(goal.z-a.point.z)*f,zone:f>=.99?goal.zone:a.point.zone};
  const other=actors.find(x=>x!==a);
  if(!clear(a.point,q)||player&&Math.abs(q.y-player.y)<.90&&dx(q,player)<.64&&dx(q,player)<dx(a.point,player)
      ||other&&Math.abs(q.y-other.point.y)<.90&&dx(q,other.point)<.62&&dx(q,other.point)<dx(a.point,other.point)){
    a.stuck+=dt;publish(a,'observe');return;
  }
  a.stuck=0;a.yaw=angle(a.point,goal);a.point=q;
  if(step>=d-.001){a.point=point(goal);a.index++;if(!a.route[a.index])a.arrived=true;}
  publish(a,a.arrived?'observe':running?'run':'walk',null,a.arrived?0:step/Math.max(dt,.001)*horizontal/d,slope);
 }
 function update(dt,{player,blocked=false,ready=true}={}){
  dt=Math.min(.12,Math.max(0,Number(dt)||0));now+=dt;seconds+=dt;
  if(phase==='idle'){
    if(now>=next&&ready&&!blocked){next=now+9;start(player);}
    return;
  }
  if(blocked&&!['returning','victory','recovery'].includes(phase))returnHome();
  if(phase==='inviting'&&seconds>=1.8)setPhase('travelling');
  if(phase==='travelling'||phase==='returning'){
    const leading=actors[0];
    // The follower waits in its original ring until the leader has cleared the
    // shared stair throat. This avoids opposing final turns blocking in a lane.
    // At the end of a moving bout either actor may have crossed center.
    // A waiting follower must be allowed to clear the court if it is the
    // obstacle stopping the leader. Each step still uses live swept checks.
    const canYieldInCourt=leading?.point.zone==='training'&&actors[1]?.point.zone==='training'
      &&leading.stuck>.48;
    const turnClear=leading?.arrived||canYieldInCourt||(['archive','library','bedroom'].includes(leading?.point.zone)
      && leading.index>3);
    for(const [i,a] of actors.entries())if(i===0||(phase==='returning'?turnClear:seconds>.42))advance(a,dt,player);
    if(actors.every(a=>a.arrived)){
      if(phase==='travelling'){setPhase('preparing');exchange=-1;traceSeconds=0;}
      else{
       for(const a of actors){occupants.delete(a.source.name);release(a.source.name);}
       next=now+cooldown;actors=[];setPhase('idle');
      }
    }else if(phase==='travelling'&&(actors.some(a=>a.stuck>7)||seconds>210))returnHome();
  }
  if(phase==='preparing'){
    const outfitsReady=actors.every(a=>readyActor(a.source.name));
    if(outfitsReady)traceSeconds+=dt;
    if(!outfitsReady&&seconds>=18){returnHome();return;}
    actors.forEach((a,i)=>{
      a.yaw=angle(a.point,actors[1-i].point);
      publish(a,'spar',{state:'exhibition',strike:0,counter:.20,studentAdvance:0,shabtiAdvance:0,trace:outfitsReady?clamp((traceSeconds-i*.35)/1.1):0,tipDepth:.65});
    });
    if(traceSeconds>=1.65&&outfitsReady){
      const nameOf=id=>actors[id==='carter'?0:1].source.name;
      combat=createResidentExhibitionCombat(clear,{formal:formalRounds,
        staffReady:id=>staffReady(nameOf(id)),
        sampleStaff:sampleStaff?(id,mode,age,position,forward)=>sampleStaff(nameOf(id),mode,age,position,forward):null});
      if(!combat.start(actors.map(a=>a.point),actors.map(a=>a.name)))returnHome();
      else{duelFrame=combat.snapshot();setPhase('exhibition');onRound(namesOf(actors));}
    }
  }
  if(phase==='exhibition'){
    duelFrame=combat.update(dt,player);
    if(duelFrame?.phase!=='active'){
      if(formalRounds&&duelFrame?.result?.reason==='ko'&&duelFrame.result.winner){
        previousResult=duelFrame.result;setPhase('victory');
      }else returnHome();
      return;
    }
    const ids=['carter','npc'];
    actors.forEach((a,i)=>{
      const id=ids[i], f=duelFrame.actors[id], look=duelFrame.look[id], other=duelFrame.actors[ids[1-i]];
      a.point={...f.position,zone:'training'};
      a.yaw=look.forward?Math.atan2(look.forward.x,look.forward.z):angle(a.point,other.position);
      const activeCast=[...duelFrame.recent].reverse().find(e=>e.actor===id&&e.type==='cast');
      const age=activeCast?Math.max(0,duelFrame.now-activeCast.at):Infinity;
      const spell=f.casting||(activeCast?.spell!=='ha-wi'&&age<(RESIDENT_SPELL_DURATIONS[activeCast?.spell]??0)?activeCast.spell:null);
      const motion=look.jumpMotion||(look.fall?'fall':look.hit|| (f.protected?'protection':spell==='ha-di'?'ha-di-native':spell||'ready'));
      const motionAge=look.jumpMotion?look.jump.age:look.fall?2.7-look.fall:look.hit?look.hitAge:f.protected?look.wardAge:spell==='ha-wi'?(look.hawiAge??0):spell?age:duelFrame.now;
      const strike=f.casting?clamp(1-f.castingIn/.9):0,counter=f.protected?1:.08;
      const hidden=look.hidden===true||f.hidden===true;
      const walking=look.walk&&!look.jumpMotion&&!look.fall&&!look.hit&&!spell&&!f.protected;
      publish(a,walking?'walk':'spar',{state:'exhibition',strike,counter,studentAdvance:0,shabtiAdvance:0,tipDepth:.65,fall:look.fall,hidden,motion,motionAge,jumpMotion:look.jumpMotion},walking?.95:0);
    });
    exchange=duelFrame.recent.filter(e=>e.type==='cast').length;
  }
  if(phase==='victory'){
    const winnerIndex=previousResult.winner==='carter'?0:1;
    for(const [j,a] of actors.entries())publish(a,'spar',{state:'exhibition',strike:0,counter:.1,studentAdvance:0,tipDepth:.6,
      motion:j===winnerIndex?'victory':'ready',motionAge:seconds});
    if(seconds>=4.28){
      const winner=actors[winnerIndex],loser=actors[1-winnerIndex];
      const anchor=point(loser.point);let path=[];
      function set(at,zone,activity,sleep=false){
        loser.point={x:at[0],y:at[1],z:at[2],zone};
        publish(loser,activity,sleep?{state:'recovery',lying:true}:null,activity==='walk'?1.38:0);
      }
      const adapter={
        bed(ward){loser.yaw=0;set([ward.bed[0],ward.bed[1],ward.bed[2]+.76],ward.zone,'observe',true);return true;},
        rise(ward){set(ward.stand,ward.zone,'observe');},
        walk(ward,dt){
          if(!path.length)path=[...ward.courtRoute].reverse().concat([[-20.4,16.875,-11],[anchor.x,anchor.y,anchor.z]]);
          const at=loser.point,goal=path[0],dx=goal[0]-at.x,dy=goal[1]-at.y,dz=goal[2]-at.z,len=Math.hypot(dx,dy,dz);
          if(len<.045){path.shift();return !path.length;}
          const f=Math.min(1,dt*1.38/len),q={x:at.x+dx*f,y:at.y+dy*f,z:at.z+dz*f};
          if(!clear(at,q))return false;
          loser.yaw=Math.atan2(dx,dz);set([q.x,q.y,q.z],q.z<ward.entry[2]?ward.zone:'training','walk');return false;
        },
        release(){if(phase==='recovery')returnHome();}
      };
      const result={round:'exhibition:'+exhibitionSerial,reason:'ko',mode:'exhibition',
        winner:{id:winner.source.name,name:winner.source.name},loser:{id:loser.source.name,name:loser.source.name,adapter}};
      if(onDefeat(result)){setPhase('recovery');publish(winner,'observe');}
      else returnHome();
    }
  }
 }
 const clamp=(v)=>Math.min(1,Math.max(0,v));
 return {update,start,returnHome,occupants,state:()=>({phase,seconds,exhibitionSerial,names:namesOf(actors),exchange,
  duel:duelFrame,traceSeconds,positions:actors.map(a=>({...a.point,name:a.source.name,index:a.index,stuck:a.stuck}))})};
}
