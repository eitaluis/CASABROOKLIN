import {createCircleDuel} from './walt-circle-duel.mjs?v=approved-20261227-01';
import {MAGE_KIT,mageFrontalWard} from './shared-mage-kit.mjs?v=approved-20261227-01';
import {PRACTICE_CONTACT_REACH} from './ambient-practice.mjs?v=approved-20261227-01';
import {HA_DI_FALL_SECONDS} from './hadi-knockdown.mjs?v=approved-20261227-01';
const ctx={zone:'training',alive:true};
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const forward=(a,b)=>({x:b.x-a.x,y:0,z:b.z-a.z});
const step=(a,b,f)=>({x:a.x+(b.x-a.x)*f,y:a.y,z:a.z+(b.z-a.z)*f});
const ROTATION=['a-max','ha-di','l-mun'];
export function createPracticeMage(pair,clear=()=>true){
 const {student:s,target:t}=pair;
 const home={x:s.x,y:s.y,z:s.z},dummy={x:t.x,y:t.y,z:t.z};
 const gap=d(home,dummy),away=step(home,dummy,2.82/Math.max(gap,.01));
 let time=0,round=-1,due=0,swing=null,nextSwing=0,swingCount=0,serial=0;
 let human=home,shabti=away,cast=null,recoilAt=-9,impactCount=0,downUntil=0,events=[];
 let core,currentViewer=null;
 const poses=()=>({carter:{position:human,forward:forward(human,shabti)},npc:{position:shabti,forward:forward(shabti,human)}});
 const reset=()=>{
   core?.reset();core=null;swing=cast=null;events=[];round=-1;due=time+.35;
 };
 function start(player){
   if(gap<.5||!clear(dummy,away)||!clear(home,away)||d(home,player)<1.1||d(away,player)<1.1)return false;
   human={...home};shabti={...away};cast=null;swing=null;
   const ring={carter:{center:home,radius:1},npc:{center:away,radius:1}};
   core=createCircleDuel({spells:MAGE_KIT,sharedMage:true,npcAI:false,
      arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,lineOfSight:clear,
      canWardBlock:(_id,p,f,o)=>mageFrontalWard(p,f,o),
      sweepPush(id,p,q){
        const ctr=ring[id].center;
        let last=p;
        for(let i=1;i<=18;i++){const n=step(p,q,i/18);if(d(n,ctr)>.91||!clear(last,n)||(currentViewer&&d(n,currentViewer)<.80))break;last=n;}
        return last;
      }});
   if(!core.invite(t.name,ring,ctx)||!core.reply(t.name,true,ctx)||!core.ready(ctx,poses())){reset();return false;}
   core.drainEvents();round=0;due=time+.45;downUntil=nextSwing=time;impactCount=0;return true;
 }
 function emit(e){events.push({...e,serial:++serial,time,from:{...human},to:{...shabti}});}
 function update(dt,active,player){
   if(!active||!player){reset();return null;}
   currentViewer=player;time+=Math.min(.1,Math.max(0,dt));
   if(!core&&!start(player))return null;
   events=events.filter(e=>time-e.time<2.1);
   const mage=core.snapshot().actors.carter;
   // The mannequin is a melee opponent with its authentic sword rig, not a second magician.
   if(!swing&&time>nextSwing&&time>=downUntil&&!mage.hidden&&round>0&&!mage.casting&&time+1<due){
     swing={at:time+.57,id:swingCount++};nextSwing=time+3.75;
   }
   if(swing){
     const reach=d(human,shabti);
     if(!mage.hidden&&reach>PRACTICE_CONTACT_REACH-.085&&time<swing.at+.02){
       const q=step(shabti,human,Math.min(.27,dt*3.55/Math.max(.01,reach)));
       if(d(q,away)<=.96&&d(q,player)>.85&&clear(shabti,q))shabti=q;
     }
     if(!mage.hidden&&reach>1.04&&time>swing.at-.26){
       const q=step(human,shabti,Math.min(.19,dt*2.9/Math.max(.01,reach)));
       if(d(q,home)<=.94&&d(q,player)>.85&&clear(human,q))human=q;
     }
     if(time>swing.at-.25&&!swing.ward){swing.ward=core.cast('carter','protection')||swing.ward;}
     if(time>=swing.at&&!swing.contacted){
       swing.contacted=true;
       if(!mage.hidden&&d(human,shabti)<=PRACTICE_CONTACT_REACH&&clear(shabti,human)){
        emit({type:mageFrontalWard(human,forward(human,shabti),shabti)&&core.snapshot().actors.carter.protected?'melee-block':'melee-contact'});
       }
     }
     if(time>swing.at+.42)swing=null;
   }else{
     for(const [id,center] of [['human',home],['shabti',away]]){
       if(id==='shabti'&&time<downUntil)continue;
       const cur=id==='human'?human:shabti;
       if(d(cur,center)>.018&&!mage.casting){
         const q=step(cur,center,Math.min(1,dt*.88/d(cur,center)));
         if(clear(cur,q)&&d(q,player)>.85){if(id==='human')human=q;else shabti=q;}
       }
     }
     if(time>=due&&!mage.hidden&&!mage.protected&&time>=downUntil){
       const spell=ROTATION[round%ROTATION.length];
       if(core.cast('carter',spell)){round++;due=time+4.4;}
       else due=time+.18;
     }
   }
   core.update(dt,ctx,poses());
   for(const e of core.drainEvents()){
     if(e.type==='cast'&&e.actor==='carter')cast={spell:e.spell,at:time,impact:e.impactAfter,duration:e.duration};
     if(e.type==='push'&&e.target==='npc'){shabti=e.to;recoilAt=time;impactCount++;downUntil=time+(e.knockdown?HA_DI_FALL_SECONDS:.37);swing=null;}
     if(e.type==='result'){reset();return null;}
     emit(e);
   }
   const state=core.snapshot().actors.carter;
   const age=cast?time-cast.at:99;
   const motion=cast&&age<(cast.spell==='l-mun'?.76:cast.spell==='protection'?.82:1.5)?cast.spell:'ready';
   const hitAge=time-recoilAt;
   return {
     state:'mage-rehearsal',t:time,human,shabti,events:[...events],mage:{state:'exhibition',motion,motionAge:motion==='ready'?time:age,hidden:state.hidden},
     cast,protected:state.protected,counter:swing?.id!==undefined?1:0,counterAge:swing?Math.max(0,time-(swing.at-.57)):0,
     impacts:impactCount,recoil:hitAge<.43?1:0,recoilAge:hitAge,knockdown:downUntil-recoilAt>.6&&time<downUntil
   };
 }
 return {update,reset};
}
