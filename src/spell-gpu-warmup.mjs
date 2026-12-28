// Incremental GPU preparation of real effect materials and atlas objects.
// Never render the hidden effect, spawn damage, or duplicate model/texture data.
export function createSpellGpuWarmup({renderer,camera,scene,withLights,interval=120,now=()=>performance.now()}){
 let last=-Infinity;const jobs=[],queuedNodes=new WeakMap(),queuedTextures=new WeakSet();
 const compiled=new WeakMap();let completed=0,failed=0;
 function add(root,zone){
  if(!root)return;
  root.traverse(node=>{
   if(!node.material)return;
   if(queuedNodes.get(node)!==zone){queuedNodes.set(node,zone);jobs.push({node,zone});}
   collectTextures(node); // new atlas objects may replace old sampler values
  });
 }
 function collectTextures(node){
  const all=Array.isArray(node.material)?node.material:[node.material];
  for(const m of all){
   if(!m)continue;
   for(const t of [...Object.values(m),...Object.values(m.uniforms||{}).map(u=>u?.value)]){
    if(!t?.isTexture||queuedTextures.has(t)||t.isRenderTargetTexture)continue;
    queuedTextures.add(t);jobs.push({texture:t,zone:null});
   }
  }
 }
 function cancelZone(zone){
  for(let i=jobs.length-1;i>=0;i--)if(jobs[i].zone===zone||jobs[i].texture){if(jobs[i].node)queuedNodes.delete(jobs[i].node);else queuedTextures.delete(jobs[i].texture);jobs.splice(i,1);}
 }
 function step(zone,allowed){
  if(!allowed||now()-last<interval||!jobs.length)return false;
  const i=jobs.findIndex(j=>j.node?j.zone===zone:j.texture.image?.width>0&&j.texture.image?.height>0);
  if(i<0)return false;
  const j=jobs.splice(i,1)[0];last=now();
  try{
   if(j.texture){renderer.initTexture(j.texture);completed++;return true;}
   collectTextures(j.node);
   const key=zone+':'+(j.node.isInstancedMesh?'inst':j.node.isSprite?'sprite':'mesh');
   const mat=Array.isArray(j.node.material)?j.node.material[0]:j.node.material;
   // Deduplicate exact material objects, not shader type (defines/maps differ).
   if(mat&&compiled.get(mat)===key){completed++;return true;}
   // Real spell meshes; resident skins own a separate loading lifecycle.
   if(j.node.isSkinnedMesh)return true;
   withLights(zone,()=>renderer.compile(j.node,camera,scene));
   if(mat)compiled.set(mat,key);completed++;
  }catch{failed++;}
  return true;
 }
 return {add,step,cancelZone,status:()=>({pending:jobs.length,completed,failed})};
}
