// Mobile rooms stay one shared world. Only defer unrelated construction and
// release GPU copies from genuinely hidden rooms (CPU geometry/images survive).
export function mobileRoomCandidates(zone,p,{warmHall=false}={}){
 if(!p)return [];
 if(zone==='dock')return warmHall?['hall']:[];
 if(zone==='hall'){
  const out=[];
  if(p.x<-5&&p.y>14.05)out.push('training');
  if(p.x>5&&p.y>17.6)out.push('bedroom');
  if(p.z<-4)out.push('archive','library');
  return out;
 }
 if(zone==='archive')return ['library','hall'];
 if(zone==='library')return ['archive'];
 if(zone==='training'||zone==='bedroom')return ['hall'];
 return [];
}
export function roomReadyForEntry(name,finalized,{mobile=false,recovery=false}={}){
 return finalized.has(name)&&(mobile||name!=='hall'||recovery||finalized.has('training'));
}
function materials(n){return Array.isArray(n.material)?n.material:n.material?[n.material]:[];}
function textures(n){return materials(n).flatMap(m=>Object.values(m??{}).filter(v=>v?.isTexture&&!v.isRenderTargetTexture&&!v.isVideoTexture));}
function exclusiveRoomResources(scene,root){
 const members=new Set(),geometries=new Set(),maps=new Set(),protectedGeometry=new Set(),protectedMaps=new Set();
 for(const t of [scene.environment,scene.background])if(t?.isTexture)protectedMaps.add(t);
 root.traverse(n=>{
  members.add(n);
  if(n.isSkinnedMesh||n.isInstancedMesh){if(n.geometry)protectedGeometry.add(n.geometry);for(const t of textures(n))protectedMaps.add(t);return;}
  if(n.geometry?.dispose)geometries.add(n.geometry);
  for(const t of textures(n))maps.add(t);
 });
 scene.traverse(n=>{if(members.has(n))return;if(n.geometry)protectedGeometry.add(n.geometry);for(const t of textures(n))protectedMaps.add(t);});
 return [...[...maps].filter(t=>!protectedMaps.has(t)),...[...geometries].filter(g=>!protectedGeometry.has(g))];
}
export function createIOSRoomReclaimer({scene,roots,onEvict=()=>{},hiddenMs=4500,batch=10,intervalMs=200}){
 const state=new Map();let last=-Infinity,disposed=0;
 function step(now,{allow=true,urgent=false,protect=null}={}){
  for(const [name,root] of Object.entries(roots)){
   let s=state.get(name);
   if(root.visible){if(!s){s={visible:true,hiddenAt:now,queue:null,done:false};state.set(name,s);}
    s.visible=true;s.hiddenAt=now;s.queue=null;s.done=false;s.notified=false;
   }else if(s?.visible){s.visible=false;s.hiddenAt=now;}
  }
  if(!allow||(!urgent&&now-last<intervalMs))return;
  last=now;
  for(const [name,s] of state){
   const root=roots[name];
   if(!root||root.visible||s.done||protect?.has(name)||(!urgent&&now-s.hiddenAt<hiddenMs))continue;
   s.queue??=exclusiveRoomResources(scene,root);
   if(!s.queue.length){s.done=true;continue;}
   let count=Math.min(urgent?Math.max(batch,32):batch,s.queue.length);if(!s.notified){onEvict(name);s.notified=true;}
   while(count-->0){s.queue.shift().dispose();disposed++;}
   if(!s.queue.length)s.done=true;
   break; // one room's batch per tick; don't block a phone frame
  }
 }
 return {step,stats:()=>({disposed,waiting:[...state].filter(([,s])=>!s.visible&&!s.done).map(([n])=>n)})};
}
