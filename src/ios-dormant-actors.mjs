// Technical-only mobile memory control: reclaim unused *GPU* copies, never the
// actor's model, decoded images, animation state, textures, or visual fidelity.
// A visible visitor may share the same mesh/material as its hidden resident;
// only release resources that no currently visible object references.
function materialsOf(n){return Array.isArray(n.material)?n.material:n.material?[n.material]:[];}
function mapsOf(n){
 const maps=[];
 for(const material of materialsOf(n)){
  if(!material)continue;
  for(const value of Object.values(material))if(value?.isTexture&&!value.isRenderTargetTexture&&!value.isVideoTexture)maps.push(value);
  for(const uniform of Object.values(material.uniforms??{}))if(uniform?.value?.isTexture&&!uniform.value.isRenderTargetTexture&&!uniform.value.isVideoTexture)maps.push(uniform.value);
 }
 return maps;
}
function resourcesOf(n){
 const r=mapsOf(n);
 if(n.geometry?.dispose)r.push(n.geometry);
 // Skeleton.dispose releases a bone texture, not the bones or inverse bind.
 // Never manufacture/dispose a bone texture if the actor was never drawn.
 if(n.isSkinnedMesh&&n.skeleton?.boneTexture)r.push(n.skeleton);
 return r;
}
function bytesOf(r){
 if(r?.isTexture){
  const image=r.image,size=(image?.naturalWidth||image?.width||0)*(image?.naturalHeight||image?.height||0)*4;
  return size*(r.generateMipmaps?4/3:1);
 }
 if(r?.boneTexture)return r.boneTexture.image?.data?.byteLength??0;
 const g=r?.attributes?.position;
 if(!g)return 0;
 const m=r.morphAttributes??{},a=m.position??m.normal??m.color;
 // Three uploads the float morph attributes into an RGBA array texture.
 const morph=(g.count??0)*(a?.length??0)*(m.color?3:m.normal?2:m.position?1:0)*16;
 const buffers=new Set();
 for(const x of [r.index,...Object.values(r.attributes??{})]){
  const array=x?.array??x?.data?.array;
  if(array?.buffer)buffers.add(array.buffer);
 }
 return morph+[...buffers].reduce((n,b)=>n+b.byteLength,0);
}
export function createIOSDormantActorReclaimer({scene,hiddenMs=7500,intervalMs=900,batch=12}={}){
 // Weak map does not keep detached or disposed actors alive.
 const state=new WeakMap();let last=-Infinity,disposed=0,estBytes=0,waiting=0,known=0;
 function step(now,{allow=true}={}){
  if(!allow||!Number.isFinite(now)||now-last<intervalMs)return;
  last=now;
  const protectedResources=new Set();
  for(const shared of [scene.background,scene.environment])if(shared?.isTexture)protectedResources.add(shared);
  scene.traverseVisible(n=>{for(const r of resourcesOf(n))protectedResources.add(r);});
  const actorResources=new Set();
  scene.traverse(n=>{if(n.isSkinnedMesh)for(const r of resourcesOf(n))actorResources.add(r);});
  known=actorResources.size;waiting=0;let remaining=batch;
  for(const r of actorResources){
   let s=state.get(r);
   if(protectedResources.has(r)){
    if(!s){s={lastVisible:now,disposed:false};state.set(r,s);}
    else {s.lastVisible=now;s.disposed=false;}
    continue;
   }
   // Ignore hidden assets which were never observed active.
   if(!s||s.disposed||now-s.lastVisible<hiddenMs)continue;
   waiting++;
   if(remaining<=0)continue;
   remaining--;const size=bytesOf(r);
   // Three's dispose event invalidates just its WebGL resource. Any future
   // draw reuploads the identical CPU image/attributes or recomputes boneTex.
   r.dispose?.();
   s.disposed=true;disposed++;estBytes+=size;waiting--;
  }
 }
 return {step,stats:()=>({known,waiting,disposed,estimatedBytesReleased:Math.round(estBytes)})};
}
export function disposeExclusiveCloneSkeletons(root){
 const skeletons=new Set();
 root?.traverse(n=>{if(n.isSkinnedMesh&&n.skeleton)skeletons.add(n.skeleton);});
 for(const skeleton of skeletons)skeleton.dispose?.();
}
