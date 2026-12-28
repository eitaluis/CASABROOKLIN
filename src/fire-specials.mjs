// Approved fire prison. The arena remains authoritative; no bystander damage.
export const FIRE_SPECIALS=Object.freeze({
 'fire-prison':Object.freeze({id:'fire-prison',actor:'zia',motion:'fire-prison',strikes:1,name:'PRISÃO DE FOGO',classId:'elemental',elementId:'fire',cost:42,cooldown:10,range:9,radius:1.75,height:2.60,warning:.85,duration:5.8,recover:1.15,damage:0}),
});
export const canUseFireSpecial=(profile,id)=>Boolean(FIRE_SPECIALS[id]&&profile?.classId==='elemental'&&profile?.elementId==='fire');
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const isPoint=p=>p?.isVector3&&[p.x,p.y,p.z].every(Number.isFinite);
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
// Only selected actor gets a temporary interior boundary; ground collision and
// unrelated occupants are untouched. Explicit high jumps can clear the wall.
export function restrictFirePrison({T,from,to,center,radius,height,ground,bodyRadius=.30}){
 if(![from,to,center].every(isPoint)||!Number.isFinite(radius)||radius<=bodyRadius)return to;
 if(to.y>ground+height+.15)return to;
 const allowed=radius-bodyRadius,dx=to.x-center.x,dz=to.z-center.z,length=Math.hypot(dx,dz);
 if(length<=allowed||flat(from,center)>radius+.15)return to;
 return to.clone().set(center.x+dx*allowed/length,to.y,center.z+dz*allowed/length);
}
export function createFireSpecials({T,readCaster,readTargets,readFloor,readRoomBounds=()=>null,readCeiling=()=>Infinity,readRaisedHand=()=>null,lineClear,canSpend,spend,beginMotion,stopMotion=()=>{},resolveContact,previewContact=()=>null,onEffect=()=>{},onPrison=()=>{},onGroundStrike=()=>{},onFlash=()=>{},allowConstructs=()=>false}){
 let clock=0,serial=0,pending=null;const live=new Map(),ready=new Map();
 const ctx=()=>{const c=readCaster?.();return c&&{...c,position:isPoint(c.position)?c.position.clone():null,forward:isPoint(c.forward)?c.forward.clone().setY(0).normalize():null};};
 const valid=(c,s,zone=null)=>c&&canUseFireSpecial(c.profile,s.id)&&c.position&&c.forward?.lengthSq()>.9&&c.zone&&(!zone||zone===c.zone)&&c.alive!==false&&c.grounded!==false&&!c.blocked&&!c.interrupted;
 const currentTargets=c=>(readTargets?.(c)??[]).filter(t=>t&&t.id!==c.id&&t.id!=null&&t.alive!==false&&!t.hidden&&t.zone===c.zone&&isPoint(t.position));
 const chest=t=>isPoint(t.chest)?t.chest.clone():t.position.clone().add(new T.Vector3(0,.9,0));
 const clear=(a,b,c,t)=>lineClear?.(a,b,c.zone,t)===true;
 const floor=(p,c)=>{const y=readFloor?.(p,c.zone);return Number.isFinite(y)?p.clone().setY(y):null;};
 function eligible(c,s,t){
   const d=t.position.clone().sub(c.position).setY(0),n=d.length();
   return n>.35&&n<=s.range&&d.normalize().dot(c.forward)>=.58&&clear(c.position.clone().add(new T.Vector3(0,1,0)),chest(t),c,t);
 }
 const event=(phase,r,extra={})=>onEffect(phase,{id:r.id,spell:r.spec.id,zone:r.zone,point:r.point?.clone(),origin:r.origin?.clone(),target:r.target,radius:r.spec.radius,...extra});
 function close(r,reason){if(r.prison){r.prison=false;onPrison({target:r.target,active:false,id:r.id,reason});}live.delete(r.id);event('end',r,{reason});}
 function release(r,data){
  if(pending!==r)return false;const c=ctx(),s=r.spec;
  const t=c?currentTargets(c).find(x=>x.id===r.target):null;
  const origin=isPoint(data?.position)?data.position.clone():null;
  if(!valid(c,s,r.zone)||!origin||!t||!eligible(c,s,t)||!canSpend?.(s.cost,c,s)){pending=null;stopMotion(s);event('cancel',r,{reason:'interrupted'});return false;}
  const p=floor(t.position,c),b=readRoomBounds(c.zone),safe=s.radius+.20;
  if(!p||(b&&(p.x-safe<b.min.x||p.x+safe>b.max.x||p.z-safe<b.min.z||p.z+safe>b.max.z))||!clear(origin,p.clone().add(new T.Vector3(0,.25,0)),c,t)){
   pending=null;stopMotion(s);event('cancel',r,{reason:'no-safe-ground'});return false;
  }
  const payment=spend?.(s.cost,c,s);if(!payment){pending=null;stopMotion(s);event('cancel',r,{reason:'no-energy'});return false;}
  pending=null;r.origin=origin;r.point=p;r.age=0;r.ticket=payment===true?null:payment;r.closed=false;r.prison=false;ready.set(s.id,clock+s.cooldown);live.set(r.id,r);
  event('release',r,{warning:s.warning,duration:s.duration,height:s.height});return true;
 }
 function cast(id){
  const s=FIRE_SPECIALS[id],c=ctx();if(!s||!valid(c,s)||pending||live.size>=2||clock<(ready.get(id)??0)||[...live.values()].some(r=>r.spec.id===id)||!canSpend?.(s.cost,c,s))return {ok:false,message:'Especialidade indisponível.'};
  const list=currentTargets(c).filter(t=>eligible(c,s,t)&&(s.id!=='fire-prison'||!['construct','summon','shabti'].includes(t.kind)||(t.kind==='construct'&&allowConstructs(c)))),t=list.find(x=>x.id===c.targetId)??list.sort((a,b)=>flat(c.position,a.position)-flat(c.position,b.position))[0];if(!t)return {ok:false,message:'Nenhum alvo dentro do alcance.'};
  const r={id:'fire-'+(++serial),spec:s,target:t.id,zone:c.zone,origin:c.position.clone(),point:t.position.clone(),started:clock};pending=r;event('charge',r);
  if(!beginMotion?.(s,d=>release(r,d))){pending=null;event('cancel',r,{reason:'motion-unavailable'});return {ok:false,message:'Conjuração indisponível.'};}
  return {ok:true,message:s.name+' · conjurando.'};
 }
 function resolved(r,c,t){
  if(!t)return {kind:'miss',point:r.point};const point=chest(t);
  const result=resolveContact?.({actor:c.id,profile:c.profile,spell:r.spec.id,target:t.id,targetRef:t,origin:r.origin.clone(),point,castId:r.id,ticket:r.ticket,strike:0,damage:r.spec.damage})??{kind:'miss',point};
  return {kind:['impact','blocked','miss'].includes(result.kind)?result.kind:'miss',point:isPoint(result.point)?result.point.clone():point,normal:result.normal};
 }
 function update(dt){
  const delta=clamp(Number.isFinite(dt)?dt:0,0,.12);clock+=delta;const c=ctx();
  if(pending&&(!valid(c,pending.spec,pending.zone)||clock-pending.started>(pending.spec.charge??3)+1.25)){event('cancel',pending,{reason:'interrupted'});stopMotion(pending.spec);pending=null;}
  for(const r of [...live.values()]){
   if(!c||!canUseFireSpecial(c.profile,r.spec.id)||c.alive===false||c.zone!==r.zone||c.duelEnded===true){close(r,'interrupted');continue;}
   const s=r.spec;r.age+=delta;const t=currentTargets(c).find(x=>x.id===r.target);
    if(!r.closed&&r.age>=s.warning){r.closed=true;
     const ok=t&&flat(t.position,r.point)<=s.radius-.25&&Math.abs(t.position.y-r.point.y)<.40;
     const shield=ok&&previewContact({actor:c.id,spell:s.id,target:t.id,origin:r.origin.clone(),point:chest(t),zone:r.zone});
     if(isPoint(shield?.point)){const h=resolved(r,c,t);event(h.kind,r,h);}
     else if(ok){const h=resolved(r,c,t);if(h.kind==='impact'){r.prison=true;onPrison({target:t.id,active:true,id:r.id,zone:r.zone,center:r.point.clone(),radius:s.radius,height:s.height,ground:r.point.y,duration:s.duration});}event(h.kind,r,h);}
     else event('miss',r,{point:r.point.clone()});
    }
    if(r.prison&&(!t||t.position.y>r.point.y+s.height+.15)){r.prison=false;onPrison({target:r.target,active:false,id:r.id,reason:'escape'});}
    if(r.age>=s.warning+s.duration)close(r,'complete');

  }
 }
 function cancel(reason='interrupted'){if(pending){stopMotion(pending.spec);event('cancel',pending,{reason});pending=null;}for(const r of [...live.values()])close(r,reason);}
 return {cast,update,cancel,status:()=>({pending:pending?.spec.id??null,live:[...live.values()].map(r=>({id:r.id,spell:r.spec.id,age:r.age,target:r.target,point:r.point.toArray(),imprisoned:r.prison,closed:r.closed}))})};
}
