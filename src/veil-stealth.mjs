export const VEIL_SECONDS=10;
export function createVeilStealth({onChange=()=>{},smoke=()=>{}}={}) {
 const time=new Map();
 const isHidden=actor=>(time.get(actor)??0)>0;
 function hide(actor){
  if(!['carter','walt'].includes(actor)||isHidden(actor))return false;
  time.set(actor,VEIL_SECONDS);smoke(actor);onChange(actor,true);return true;
 }
 function reveal(actor){if(!time.delete(actor))return false;onChange(actor,false);return true;}
 function update(dt){
  if(!Number.isFinite(dt)||dt<=0)return;
  for(const [actor,left] of time)if(left<=dt+1e-8)reveal(actor);else time.set(actor,left-dt);
 }
 return {hide,reveal,isHidden,update,left:actor=>time.get(actor)??0};
}
// Do not mutate Ara materials shared with the independent avatar/rig or their textures.
export function setVeilGhost(root,{createMaterial}={}){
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
  update(on){
   if(!on){
    for(const [mesh,{base,ghost,shadow}] of meshes){if(mesh.material===ghost)mesh.material=base;mesh.castShadow=shadow;}
    for(const ghost of materials.values())ghost.dispose();materials.clear();meshes.clear();
    return;
   }
   root?.traverseVisible(mesh=>{
    if(!mesh.isMesh||!mesh.material||meshes.has(mesh))return;
    const base=mesh.material;
    const ghost=Array.isArray(base)?base.map(material):material(base);
    meshes.set(mesh,{base,ghost,shadow:mesh.castShadow});mesh.material=ghost;mesh.castShadow=false;
   });
  }
 };
}
