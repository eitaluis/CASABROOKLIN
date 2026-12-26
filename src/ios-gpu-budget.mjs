// Reduce the resource envelope rather than change collision, actors or room layout.
export const IOS_ENTRY_RENDER_RATIO=.8;
export const IOS_RENDER_RATIO=1.2;
export const IOS_RENDER_PIXEL_BUDGET=420000;
export const IOS_SAFE_RENDER_RATIO=.5;
export function iosFixedRenderRatio(width,height,{lite=false,entry=false}={}){
 // Keep the same hard pixel budget on every viewport, including iPads.
 // A phone previously ran at only 0.8 CSS pixels per pixel (600x273).
 // Warm up with that exact budget, then use the available headroom once.
 const base=lite?IOS_SAFE_RENDER_RATIO:entry?IOS_ENTRY_RENDER_RATIO:IOS_RENDER_RATIO;
 return Math.min(base,Math.sqrt(IOS_RENDER_PIXEL_BUDGET/Math.max(1,width*height)));
}
// Never resize repeatedly between rooms/duels or in flight. Promote just once
// after a sequence of completed game draws, then keep it for the session.
export function createIOSClarityLatch(frames=6){
 let presented=0,settled=false;
 return {
   present(eligible=true){
     if(settled)return false;
     if(!eligible){presented=0;return false;}
     if(++presented<frames)return false;
     settled=true;return true;
   },
   get settled(){return settled;}
 };
}
export const IOS_GROUND_FAR=300;
export function iosVisibleDistance(flying){return flying?960:IOS_GROUND_FAR;}
export function iosTextureSize(w,h,limit=512){
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return null;
 const s=Math.min(1,limit/Math.max(w,h));
 return [Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s))];
}
// Work on the asset's texture source, not its skinned mesh or its material slots.
export function trimIOSActorTextures(root,{limit=512,makeCanvas=()=>document.createElement('canvas')}={}){
 const bySource=new Map(),replaced=new Map();
 root.traverse(node=>{
  for(const mat of Array.isArray(node.material)?node.material:[node.material]){
   if(!mat)continue;
   for(const t of Object.values(mat)){
    if(!t?.isTexture||t.isDataTexture||t.isCompressedTexture||t.isVideoTexture||
      t.isCubeTexture||t.isRenderTargetTexture||!t.source?.data)continue;
    if(!bySource.has(t.source))bySource.set(t.source,new Set());
    bySource.get(t.source).add(t);
   }
  }
 });
 let resized=0,before=0,after=0;
 for(const [source,textures] of bySource){
  const image=source.data,w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
  const dims=iosTextureSize(w,h,limit);if(!dims)continue;
  before+=w*h*4;
  for(const t of textures)t.anisotropy=Math.min(t.anisotropy||1,2);
  if(dims[0]===w&&dims[1]===h){after+=w*h*4;continue;}
  try{
   let canvas=replaced.get(image);
   if(!canvas){
    canvas=makeCanvas();[canvas.width,canvas.height]=dims;
    const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas 2D unavailable');
    ctx.drawImage(image,0,0,...dims);replaced.set(image,canvas);
   }
   source.data=canvas;
   for(const t of textures)t.needsUpdate=true;
   after+=canvas.width*canvas.height*4;resized++;
  }catch{after+=w*h*4;}
 }
 return {resized,before,after};
}
export function simplifyIOSTransmission(root){
 root.traverseVisible(node=>{
  for(const ma of Array.isArray(node.material)?node.material:[node.material]){
   if(!ma?.isMeshPhysicalMaterial||!ma.transmission)continue;
   // Transparent tint remains; avoid a fullscreen render-to-texture of the world.
   ma.transmission=0;ma.thickness=0;ma.transparent=true;ma.depthWrite=false;ma.needsUpdate=true;
  }
 });
}
