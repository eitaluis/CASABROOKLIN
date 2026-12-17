export const VEIL_SECONDS=10;
export const VEIL_FADE_IN=.68,VEIL_ACQUIRE=.46,VEIL_FADE_OUT=.37;
const eased=x=>{const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t);};
export function createVeilStealth({onChange=()=>{},smoke=()=>{}}={}) {
 const states=new Map();
 const isHidden=actor=>states.get(actor)?.hidden===true;
 const active=actor=>Boolean(states.get(actor)&&states.get(actor).phase!=='return');
 function hide(actor){
  if(!['carter','walt'].includes(actor)||active(actor))return false;
  const from=amount(actor);states.set(actor,{phase:'enter',elapsed:0,from,hidden:false});smoke(actor);return true;
 }
 function reveal(actor){
  const s=states.get(actor);if(!s||s.phase==='return')return false;
  const start=amount(actor),hidden=s.hidden;
  if(start<=0)states.delete(actor);else states.set(actor,{phase:'return',elapsed:0,from:start,hidden:false});
  if(hidden)onChange(actor,false);
  return true;
 }
 function amount(actor){
  const s=states.get(actor);if(!s)return 0;
  if(s.phase==='return')return s.from*(1-eased(s.elapsed/VEIL_FADE_OUT));
  return s.from+(1-s.from)*eased(s.elapsed/VEIL_FADE_IN);
 }
 function update(dt){
  if(!Number.isFinite(dt)||dt<=0)return;
  for(const [actor,s] of states){
   s.elapsed+=dt;
   if(s.phase==='return'){if(s.elapsed>=VEIL_FADE_OUT-1e-8)states.delete(actor);continue;}
   if(!s.hidden&&s.elapsed>=VEIL_ACQUIRE-1e-8){s.hidden=true;onChange(actor,true);}
   if(s.elapsed>=VEIL_ACQUIRE+VEIL_SECONDS-1e-8){
    const overshoot=s.elapsed-(VEIL_ACQUIRE+VEIL_SECONDS);reveal(actor);
    const out=states.get(actor);if(out){out.elapsed=Math.max(0,overshoot);if(out.elapsed>=VEIL_FADE_OUT)states.delete(actor);}
   }
  }
 }
 function left(actor){const s=states.get(actor);return s&&s.phase!=='return'?Math.min(VEIL_SECONDS,Math.max(0,VEIL_ACQUIRE+VEIL_SECONDS-s.elapsed)):0;}
 return {hide,reveal,isHidden,active,amount,update,left};
}
// Do not mutate Ara materials shared with the independent avatar/rig or their textures.
export function setVeilGhost(root,{createMaterial,updateMaterial}={}){
 const meshes=new Map(),materials=new Map();
 function material(src){
  if(!materials.has(src)){
   if(createMaterial){const ghost=createMaterial(src);materials.set(src,ghost);return ghost;}
   const ghost=src.clone();ghost.transparent=true;ghost.opacity*=.35;
   ghost.depthWrite=false;if(ghost.color)ghost.color.lerp(ghost.color.clone().setHex(0xb5a1e0),.19);
   materials.set(src,ghost);}
  return materials.get(src);
 }
 return {
  update(on,shadowVisible=false){
   if(!on){
    for(const [mesh,{base,ghost,shadow}] of meshes){if(mesh.material===ghost)mesh.material=base;mesh.castShadow=shadow;}
    for(const ghost of materials.values())ghost.dispose();materials.clear();meshes.clear();
    return;
   }
   root?.traverseVisible(mesh=>{
    if(!mesh.isMesh||!mesh.material||meshes.has(mesh))return;
    const base=mesh.material;
    const ghost=Array.isArray(base)?base.map(material):material(base);
    meshes.set(mesh,{base,ghost,shadow:mesh.castShadow});mesh.material=ghost;
   });
   for(const [mesh,{shadow}] of meshes)mesh.castShadow=shadowVisible&&shadow;
   if(updateMaterial)for(const [base,ghost] of materials)updateMaterial(base,ghost);
  }
 };
}
