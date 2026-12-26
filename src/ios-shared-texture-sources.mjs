// Same immutable environment image, same pixel data. Independent texture UV
// transforms/sampler options remain intact; Three shares the GPU upload only
// when its own sampler cache keys match. The fixed divine atlas files are
// also immutable; independent transient effect textures can retire normally.
// Never share temporary GLTF blobs or generated images.
export function installIOSSharedTextureSources(T){
 const proto=T.TextureLoader.prototype,original=proto.load;
 const sources=new Map();let shared=0,bytes=0;
 proto.load=function(url,onLoad,onProgress,onError){
  return original.call(this,url,texture=>{
   try{
    const image=texture.image,src=image?.currentSrc||image?.src;
    const absolute=src&&new URL(src,globalThis.location?.href);
    if(absolute&&/\/assets\/(?:textures|vfx\/divine|fire)\//.test(absolute.pathname)&&image.width&&image.height){
     const key=absolute.href,old=sources.get(key),source=old?.deref?.()??old;
     if(source?.data&&source!==texture.source&&source.data.width===image.width&&source.data.height===image.height){
      texture.source=source;texture.needsUpdate=true;shared++;bytes+=image.width*image.height*4;
     }else{
      sources.set(key,typeof WeakRef==='function'?new WeakRef(texture.source):texture.source);
      if(sources.size>96)sources.delete(sources.keys().next().value);
     }
    }
   }catch{}
   onLoad?.(texture);
  },onProgress,onError);
 };
 return ()=>({sources:sources.size,shared,estimatedDuplicateBytesAvoided:bytes});
}
