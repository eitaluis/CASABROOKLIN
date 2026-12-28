// Training uses the same four authored swing marks and single pulse presentation as duels.
// Authority remains in the classroom; a pulse can hit only its original, current target.
import {createHawiCombo,HAWI_ACTION,HAWI_SPELL} from './hawi-combo.mjs?v=approved-20261227-01';
const validPoint=p=>p?.isVector3&&[p.x,p.y,p.z].every(Number.isFinite);
export function createTrainingHawi({T,readCaster,readTargets,lineClear,canSpendEnergy,spendEnergy,beginCombo,getMuzzle,onContact,onEffect=()=>{}}){
 const flights=new Map();let serial=0;
 const allowed=c=>Boolean(c?.active&&c.zone==='training'&&c.grounded!==false&&!c.blocked&&c.staffReady&&validPoint(c.position)&&validPoint(c.forward));
 const targets=()=>readTargets?.()??[];
 const clear=(a,b,c,t)=>lineClear?.(a,b,c.zone,t)===true;
 function fire(swing){
   const c=readCaster();if(!allowed(c)||!canSpendEnergy(HAWI_SPELL.cost))return;
   const muzzle=getMuzzle?.(),origin=muzzle?.origin??muzzle;if(!validPoint(origin))return;
   const forward=c.forward.clone().setY(0).normalize();if(forward.lengthSq()<.9)return;
   const candidates=targets().filter(t=>t.alive!==false&&validPoint(t.chest)&&validPoint(t.position)).map(t=>{
     const d=t.position.clone().sub(c.position).setY(0),range=d.length();
     return {t,range,facing:range>.001?d.normalize().dot(forward):0};
   }).filter(q=>q.range>=HAWI_SPELL.minRange&&q.range<=HAWI_SPELL.maxRange&&q.facing>=HAWI_SPELL.minFacing&&clear(origin,q.t.chest,c,q.t)).sort((a,b)=>a.range-b.range);
   const target=candidates[0]?.t??null;
   let point=target?target.chest.clone():origin.clone().addScaledVector(forward,HAWI_SPELL.maxRange);
   if(!target&&!clear(origin,point,c,null)){let lo=0,hi=1;for(let i=0;i<12;i++){const m=(lo+hi)*.5;if(clear(origin,origin.clone().lerp(point,m),c,null))lo=m;else hi=m;}point=origin.clone().lerp(point,lo);}
   if(!spendEnergy(HAWI_SPELL.cost))return;
   const id='training-hawi-'+(++serial),duration=Math.min(.78,Math.max(.16,origin.distanceTo(point)/17));
   const r={id,zone:c.zone,origin:origin.clone(),point,target:target?.id??null,duration,age:0,swing};
   flights.set(id,r);onEffect('launch',{...r,origin:r.origin.clone(),point:r.point.clone()});
 }
 const combo=createHawiCombo(fire);
 function cancel(){combo.cancel();for(const r of flights.values())onEffect('miss',{id:r.id,point:r.point.clone()});flights.clear();}
 return {
  cast(){const c=readCaster();if(!allowed(c)||!canSpendEnergy(HAWI_SPELL.cost))return {ok:false,message:'Equipe o cajado e recupere energia para usar HA-WI.'};if(!combo.start(beginCombo))return {ok:false,message:'Aguarde o movimento atual.'};return {ok:true,message:'HA-WI · combo com o cajado'};},
  update(dt){const c=readCaster();if(!c?.active||c.zone!=='training'){cancel();return;}combo.tick(c.action,c.actionAge,allowed(c));for(const r of flights.values()){
    r.age+=Math.max(0,Math.min(.12,dt));if(r.age<r.duration)continue;flights.delete(r.id);
    const target=targets().find(t=>t.id===r.target&&t.alive!==false);
    const outcome=target&&validPoint(target.chest)&&target.chest.distanceTo(r.point)<=(target.radius??.88)&&clear(r.origin,r.point,c,target)?
     onContact({target:r.target,origin:r.origin.clone(),point:r.point.clone(),zone:r.zone}):null;
    onEffect(outcome?.kind==='impact'?'impact':'miss',{id:r.id,point:outcome?.point??r.point.clone()});
  }},
  cancel,active:()=>combo.active()||flights.size>0,status:()=>({combo:combo.snapshot(),flights:[...flights.values()].map(r=>({id:r.id,target:r.target,age:r.age,point:r.point.toArray()}))})
 };
}
