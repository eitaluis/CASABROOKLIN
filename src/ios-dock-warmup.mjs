// Submit the actual opening scene in small cohorts. This does not own any
// traversal, collision, placement, lights, animations, or room state.
export function createIOSDockWarmup({
 collect, draw, canWarm=()=>true, ticketsPerFrame=16, minimumFrames=4, maxFrames=120,cohortOnly=false
}){
 const admitted=new WeakSet();
 let frames=0,steady=0,remaining=0,lastNew=0;
 function step(){
  if(!canWarm())return {paused:true,done:false,frames,remaining,lastNew};
  const candidates=collect();
  const waiting=candidates.filter(info=>!admitted.has(info.node));
  waiting.sort((a,b)=>a.rank-b.rank);
  let budget=ticketsPerFrame;
  const fresh=new Set();
  lastNew=0;
  for(const {node,cost} of waiting){
   const weight=Math.max(1,Math.min(ticketsPerFrame,Math.ceil(cost)||1));
   if(lastNew&&(budget<weight||node.isSkinnedMesh))break;
   budget-=weight;admitted.add(node);fresh.add(node);lastNew++;
   if(budget<=0||node.isSkinnedMesh)break;
  }
  remaining=waiting.length-lastNew;
  const restore=[];
  // Layers are changed only across this submit, restored even on thrown
  // errors. They do not affect picking, physics or the next render.
  const onlyNew=cohortOnly&&lastNew>0;
  for(const {node} of (onlyNew?candidates:waiting)){
   if(onlyNew?fresh.has(node):admitted.has(node))continue;
   restore.push([node,node.layers.mask]);node.layers.mask=0;
  }
  try{draw({cohortOnly:onlyNew,lastNew,remaining});}finally{for(const [node,mask] of restore)node.layers.mask=mask;}
  frames++;
  steady=remaining===0?steady+1:0;
  return {frames,remaining,lastNew,done:frames>=minimumFrames&&steady>=2,
    stalled:frames>=maxFrames&&steady<2};
 }
 return {step,snapshot:()=>({frames,remaining,lastNew})};
}

export function collectIOSDrawables(scene,camera,frustum,projection,point,actor){
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
 frustum.setFromProjectionMatrix(projection);
 const out=[],actorNodes=new Set();actor?.traverse(node=>actorNodes.add(node));
 scene.traverseVisible(node=>{
  if(!(node.isMesh||node.isLine||node.isPoints||node.isSprite)||!node.layers.test(camera.layers))return;
  const mat=node.material;
  if(!mat||!(Array.isArray(mat)?mat.some(m=>m?.visible!==false):mat.visible!==false))return;
  if(node.frustumCulled){
   const inView=node.isSprite?frustum.intersectsSprite(node):frustum.intersectsObject(node);
   if(!inView)return; // Three will not submit or compile these by itself.
  }
  const parts=Array.isArray(mat)?mat.length:1;
  const g=node.geometry, vertices=g?.index?.count??g?.attributes?.position?.count??6;
  const mapped=Array.isArray(mat)?mat.some(x=>x?.map||x?.isShaderMaterial):mat.map||mat.isShaderMaterial;
  const actorMesh=node.isSkinnedMesh||actorNodes.has(node);
  point.setFromMatrixPosition(node.matrixWorld);
  const radius=node.boundingSphere?.radius??g?.boundingSphere?.radius??0;
  const distance=Math.max(0,point.distanceTo(camera.position)-radius);
  const cost=parts+(mapped?2:0)+(actorMesh?3:0)+Math.floor(vertices*(node.count||1)/9000);
  // Skinning first, one rigged mesh per submit. The largest actor draw is
  // tested with an otherwise almost empty framebuffer, not at peak load.
  const rank=node.isSkinnedMesh&&actorMesh ? -1000-Math.min(vertices,100000)/1000 :
    (actorMesh?12:0)+(mapped?5:0)+distance*.12+Math.min(cost,30)*2;
  out.push({node,cost,rank});
 });
 return out;
}

// Three's shader uses the number of visible lights even if they are too far
// from every visible object (or their animated intensity is currently zero).
// Cull locally for WebKit while preserving every light and its gameplay state.
export function withIOSLocalLights(scene,camera,point,draw,{points=6,spots=2}={}){
 const pointLights=[],spotsList=[];
 scene.traverseVisible(light=>{
  if(!(light.isPointLight||light.isSpotLight)||!light.layers.test(camera.layers))return;
  light.getWorldPosition(point);
  const d=point.distanceTo(camera.position);
  const range=light.distance||16;
  const score=light.intensity<=0?1e6+d:light.userData?.iosPriorityLight?-100+d:Math.max(0,d-range)*2+d;
  (light.isSpotLight?spotsList:pointLights).push({light,score});
 });
 const muted=[...pointLights.sort((a,b)=>a.score-b.score).slice(points),
              ...spotsList.sort((a,b)=>a.score-b.score).slice(spots)]
              .map(({light})=>[light,light.layers.mask]);
 try{
  for(const [light] of muted)light.layers.mask=0;
  return draw({available:pointLights.length+spotsList.length,
    active:pointLights.length+spotsList.length-muted.length});
 }finally{
  for(const [light,mask] of muted)light.layers.mask=mask;
 }
}

// Separate texture uploads from the first skinned draw. Deduplicate exact
// texture objects (not sources, since sampler settings can differ).
export function collectIOSSkinnedTextures(root){
 const found=new Set();
 root.traverseVisible(node=>{
  if(!node.isSkinnedMesh)return;
  const mats=Array.isArray(node.material)?node.material:[node.material];
  for(const mat of mats)for(const texture of Object.values(mat||{})){
   if(texture?.isTexture&&texture.image?.width>0&&texture.image?.height>0&&!texture.isRenderTargetTexture)found.add(texture);
  }
 });
 return [...found];
}
