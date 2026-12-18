// Formal KO recovery is transient session state. It doesn't modify potion inventory.
export function createDuelRecovery({prepareWard=()=>null,putInBed=()=>false,rise=()=>true,animateRise=()=>{},tryReturn=()=>true,
 onRelease=()=>{},onPhase=()=>{},canStart=()=>true}={}){
 const pending=[],seen=new Set();
 let current=null,sequence=0;
 const publish=()=>onPhase(snapshot());
 function request({round,loser,winner,reason,mode='player'}={}){
   if(reason!=='ko'||!round||!loser?.id||!winner?.id||loser.id===winner.id||seen.has(round))return false;
   seen.add(round);
   if(seen.size>256)seen.delete(seen.values().next().value);
   pending.push({round,loser:{...loser},winner:{...winner},mode,serial:++sequence});
   return true;
 }
 function finish(reason){
   if(!current)return;
   const settled=current;
   current=null;onRelease(settled,reason);publish();
 }
 function tick(delta){
   const dt=Math.min(.12,Math.max(0,Number(delta)||0));
   if(!current){
     if(!pending.length||!canStart(pending[0]))return;
     current={...pending.shift(),age:0,wait:0,phase:'waiting',ward:null};publish();
   }
   const c=current;c.age+=dt;
   if(c.phase==='waiting'){
     c.ward??=prepareWard(c);
     if(c.ward&&putInBed(c,c.ward)){c.phase='waking';c.age=0;publish();}
     else if(c.age>=25)finish('ward-unavailable');
   }else if(c.phase==='waking'&&c.age>=1.55){
     c.phase='rising';c.age=0;rise(c,c.ward);publish();
   }else if(c.phase==='rising'){
     animateRise(c,c.ward,Math.min(1,c.age/1.25));
     if(c.age>=1.25){c.phase='returning';c.age=0;publish();}
   }else if(c.phase==='returning'){
     if(tryReturn(c,c.ward,dt))finish('complete');
     else if(c.age>=210)finish('route-unavailable');
   }
 }
 function snapshot(){
   return current?{round:current.round,loser:{...current.loser},winner:{...current.winner},mode:current.mode,phase:current.phase,elapsed:current.age,ward:current.ward,pending:pending.length}
   :{phase:'idle',pending:pending.length};
 }
 return {request,update:tick,snapshot,cancel:()=>finish('cancelled')};
}
