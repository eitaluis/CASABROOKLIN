import {AMAX_DONOR} from './carter-spell-motion.mjs?v=approved-20261227-01';
import {frontWardImpact} from './ward-field.mjs?v=approved-20261227-01';
import {duelProjectileImpactAt} from './duel-projectile-dodge.mjs?v=approved-20261227-01';
const ids=['carter','npc'],other=id=>id==='carter'?'npc':'carter';
const finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
// Adapt authoritative exhibition events to the identical Unity A’MAX renderer
// used by Carter/Walt. This bridge owns no damage, particles, assets or aim.
export function createExhibitionAmaxBridge({T,readActor,onFire}){
 let live=null,serial=null,seen=new WeakSet();
 const flights=new Map(),charges=new Set();
 const actorKey=(session,id)=>'exhib-'+session+'-'+id;
 const v=p=>finite(p)?new T.Vector3(p.x,p.y,p.z):null;
 function cancel(){
  if(serial!==null)for(const id of ids)onFire('cancel',{actor:actorKey(serial,id),forget:true,zone:'training'});
  live=null;serial=null;charges.clear();flights.clear();
 }
 function active(session){return live&&serial===session?live:null;}
 function model(session,id){
  const s=active(session),name=s?.names[ids.indexOf(id)],m=name&&readActor?.(name);
  return m?.visible&&!s.duel.actors[id]?.hidden?m:null;
 }
 function tip(session,id){
  const obj=model(session,id)?.getObjectByName('NPC · Rune Staff · real tip');
  return obj?.parent?.visible?obj.getWorldPosition(new T.Vector3()):null;
 }
 function chest(session,id){
  const s=active(session),p=s?.duel.actors[id]?.position;
  return model(session,id)&&finite(p)?v(duelProjectileImpactAt(p,id)):null;
 }
 function ward(session,target,source,requiresActive=false){
  const d=active(session)?.duel,a=d?.actors[target],f=d?.look[target]?.forward;
  if(!a||!f||!finite(source)||requiresActive&&!a.protected)return null;
  return frontWardImpact(a.position,Math.atan2(f.x,f.z),source);
 }
 function update(s,visible){
  const d=s?.duel,ok=visible&&s?.phase==='exhibition'&&d?.phase==='active';
  if(!ok){
   if(serial!==null)cancel();
   // No late effects replayed when the player comes back into the room.
   for(const e of d?.recent??[])seen.add(e);
   return;
  }
  if(serial!==s.exhibitionSerial){cancel();serial=s.exhibitionSerial;}
  live=s;const session=serial;
  for(const e of d.recent){
   if(e.spell!=='a-max'||!ids.includes(e.actor)||seen.has(e))continue;
   seen.add(e);
   const id=e.actor,key=actorKey(session,id),target=e.target??other(id),age=d.now-e.at;
   const data={actor:key,zone:'training'};
   if(e.type==='cast'){
    if(age>=AMAX_DONOR.release||!tip(session,id))continue;
    charges.add(id);onFire('conjure',{...data,origin:()=>tip(session,id),duration:AMAX_DONOR.release});
   }else if(e.type==='projectile-release'){
    const origin=v(e.origin),end=v(e.point);
    charges.delete(id);
    if(!origin||!end||age>=e.seconds){onFire('cancel',data);flights.delete(id);continue;}
    const source=v(e.from)??origin;
    flights.set(id,{origin,end,target,source});
    onFire('launch',{...data,origin:()=>origin.clone(),chest:()=>end.clone(),duration:Math.max(.10,e.seconds-age),
      wardContact:()=>{const k=ward(session,target,origin,true)??ward(session,target,source,true);return v(k?.point);}});
   }else if(['circle-blocked','blocked','push','miss','obstructed'].includes(e.type)){
    const flight=flights.get(id);if(!flight)continue;
    flights.delete(id);
    if(e.type==='circle-blocked'){
     const ring=d.rings[target],contact=v(e.contact);
     if(!ring||!contact){onFire('cancel',data);continue;}
     const normal=contact.clone().sub(v(ring.center)).setY(0).normalize();
     onFire('blocked',{...data,point:contact.add(new T.Vector3(0,1.12,0)),normal});
    }else if(e.type==='blocked'){
     const k=ward(session,target,flight.origin)??ward(session,target,flight.source)??ward(session,target,e.source);
     if(k)onFire('blocked',{...data,point:v(k.point),normal:v(k.normal)});
     else onFire('cancel',data); // never display a body explosion for an occluded ward
    }else if(e.type==='push'){
     const impact=v(finite(e.from)?duelProjectileImpactAt(e.from,target):flight.end);
     const burn=chest(session,target);
     // Only confirmed body hits burn, keyed by exact resident and exhibition.
     // Both callbacks expire when the actual resident leaves or bout ends.
     const resident=s.names[ids.indexOf(target)];
     const alive=()=>!!active(session)&&active(session).names[ids.indexOf(target)]===resident&&!!chest(session,target)&&active(session).duel.actors[target].health!==0;
     onFire('impact',{...data,point:impact,...(!e.terminal&&burn?{key:'exhib-'+session+'-burn-'+resident,chest:()=>chest(session,target),alive}:{})});
    }else onFire('miss',{...data,point:v(e.point)??flight.end.clone()});
   }
  }
  for(const id of charges)if(d.actors[id].casting!=='a-max'||!tip(session,id)){
    charges.delete(id);onFire('cancel',{actor:actorKey(session,id),zone:'training'});
  }
 }
 return {update,cancel};
}
