// Summons are actual alternative living targets, not an invisible shield over the player.
// A stable invocation id survives every snapshot and is never reused after recall.
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z);
const attackIds=new Set(['a-max','ha-di','ha-wi','walt-pulse','walt-ember','walt-hadi']);
export const summonName=t=>({leopard:'leopardo',kite:'milhafre',wax:'guardião de cera',bone:'esqueleto aliado'})[t?.kind]??'invocação';
export function livingSummons(list){
 return (list??[]).filter(t=>t?.id&&t.health>0&&finite(t.position)&&finite(t.chest));
}
export function chooseSummonThreat(list,from,player,{lineOfSight=()=>true,previous=null,playerVisible=true}={}){
 const candidates=livingSummons(list).filter(t=>{
  const distance=gap(t.position,from),limit=t.kind==='wax'?4.8:8.3;
  return distance<limit&&Math.abs(t.chest.y-from.y)<3.25&&lineOfSight(from,t.chest);
 });
 const playerGap=playerVisible&&finite(player)?gap(from,player):Infinity;
 let choice=null,score=Infinity;
 for(const t of candidates){
  const d=gap(t.position,from);
  // A close or approaching animal that actually threatens the NPC has priority;
  // a guardian milling far behind the player does not steal every attack.
  if(playerVisible&&d>3.4&&d>playerGap+(t.engaged?2.0:.8))continue;
  const s=d-(t.engaged?1.7:0)-(t.id===previous?.id?0.42:0);
  if(s<score){score=s;choice=t;}
 }
 return choice;
}
export function summonAim(from,target,spell,{visible=()=>true,ignoreFacing=false}={}){
 if(!target||!attackIds.has(spell?.id)||!finite(from?.position)||!finite(from?.forward)||!finite(target.chest)||!visible(from.position,target.chest))return false;
 const d=gap(from.position,target.position);
 // Fixed HA-DI is a ground mark. A high flying kite must be hit by an aimed projectile.
 if(spell.fixedImpact&&Math.abs(target.position.y-from.position.y)>.85)return false;
 const veryClose=spell.id==='ha-wi'&&d<.45;
 if((!veryClose&&d<spell.minRange)||d>spell.maxRange||Math.abs(target.chest.y-from.position.y)>3.2)return false;
 const n=Math.hypot(from.forward.x,from.forward.z);
 const facing=d*n>.00001?((target.position.x-from.position.x)*from.forward.x+(target.position.z-from.position.z)*from.forward.z)/(d*n):-1;
 return ignoreFacing||veryClose||facing>=spell.minFacing;
}
export function snapshotSummon(t){
 if(!t)return null;
 const copy=p=>({x:p.x,y:p.y,z:p.z});
 return {id:t.id,kind:t.kind,label:summonName(t),position:copy(t.position),chest:copy(t.chest),radius:t.radius,exclusive:true};
}
export function summonImpactHits(live,aim,source,{spell,mark=null,haDiTargetInMark=()=>false,lineOfSight=()=>true}={}){
 if(!live||live.health<=0||!finite(live.chest)||!finite(source)||!lineOfSight(source,live.chest))return false;
 if(mark)return haDiTargetInMark(live.position,mark);
 if(!finite(aim))return false;
 const radius=Math.max(.08,live.radius??.4)+.23;
 return Math.hypot(live.chest.x-aim.x,live.chest.y-aim.y,live.chest.z-aim.z)<=radius;
}
