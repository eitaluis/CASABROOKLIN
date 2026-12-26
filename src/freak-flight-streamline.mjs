// Original pose refinement of the existing skinned Freak GLB.
// Aim each existing local +Y long-bone axis in the sagittal plane; no mesh scaling,
// root translation, mesh edits, or changes to the native terrestrial clips.
const TARGETS=Object.freeze([
 ['Neck1',13],['Neck2',7],['Head',18],
 ['Leg_FL',-145],['Shin_FL',-10],['Front_Paw_L',12],
 ['Leg_FR',-145],['Shin_FR',-10],['Front_Paw_R',12],
 ['Hind_Upper_L',-152],['Hind_Lower_L',166],['Hind_Pastern_L',-165],['Hind_Paw_L',-150],
 ['Hind_Upper_R',-152],['Hind_Lower_R',166],['Hind_Pastern_R',-165],['Hind_Paw_R',-150]
].map(([name,degrees])=>Object.freeze({name,degrees})));
export const FREAK_STREAMLINE_TARGETS=TARGETS;
function wrap(v){return Math.atan2(Math.sin(v),Math.cos(v));}
export function createFreakFlightStreamline(T,model){
 const parts=TARGETS.flatMap(({name,degrees})=>{
  const bone=model.getObjectByName(name);
  return bone?[{bone,degrees,saved:new T.Quaternion(),savedPosition:new T.Vector3(),applied:false}]:[];
 });
 // Ancestor targets must be resolved before their children.
 const depth=bone=>{let d=0;for(;bone.parent;bone=bone.parent)d++;return d;};
 parts.sort((a,b)=>depth(a.bone)-depth(b.bone));
 const worldRotation=new T.Quaternion(),inverseModel=new T.Quaternion(),boneRotation=new T.Quaternion(),parentRotation=new T.Quaternion(),turn=new T.Quaternion();
 const modelAxis=new T.Vector3(),parentAxis=new T.Vector3(),direction=new T.Vector3();
 let weight=0;
 function restore(){for(const part of parts)if(part.applied){part.bone.quaternion.copy(part.saved);part.bone.position.copy(part.savedPosition);part.applied=false;}}
 function update(dt,{active=false,landing=false}={}){
  if(!active&&!landing){weight=0;return;}
  const step=Math.max(0,Math.min(.12,dt));
  weight+=((active?1:0)-weight)*(1-Math.exp(-7.4*step));
  if(weight<.001&&!active){weight=0;return;}
  model.getWorldQuaternion(worldRotation);inverseModel.copy(worldRotation).invert();
  modelAxis.set(1,0,0).applyQuaternion(worldRotation);
  for(const part of parts){
   part.saved.copy(part.bone.quaternion);part.savedPosition.copy(part.bone.position);part.applied=true;
   // Preserve the authored joint position off-flight. A very small extension
   // of the two cervical segments strengthens forward reach without scaling the head.
   if(part.bone.name==='Neck2'||part.bone.name==='Head')part.bone.position.multiplyScalar(1+.13*weight);
   part.bone.getWorldQuaternion(boneRotation);
   direction.set(0,1,0).applyQuaternion(boneRotation).applyQuaternion(inverseModel);
   const pitch=Math.atan2(direction.y,direction.z);
   const correction=wrap(pitch-part.degrees*Math.PI/180)*weight;
   if(part.bone.parent)part.bone.parent.getWorldQuaternion(parentRotation).invert();
   else parentRotation.identity();
   parentAxis.copy(modelAxis).applyQuaternion(parentRotation);
   turn.setFromAxisAngle(parentAxis,correction);
   part.bone.quaternion.premultiply(turn).normalize();
  }
 }
 return {restore,update,snapshot:()=>({weight,segments:parts.length})};
}
