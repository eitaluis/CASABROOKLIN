// Full native face, skin, hair and clothes stay detailed. At gameplay distance
// the tiny inside-mouth, eyebrow, eyelash and secondary cloth/shoe/normal maps
// do not fill a 384px screen area even in a duel. Keep their material response.
const micro=/^(?:teeth|tongue|eyelashes?|eyebrows?|sneaker (?:midsole|outsole|laces))/i;
const secondary=/^(?:eyes|skin details|sneaker leather|shoes?)/i;
export function residentTextureLimit(materialName,slot){
 if(/^(?:normalMap|roughnessMap|metalnessMap|aoMap|bumpMap)$/.test(slot))return 256;
 if(micro.test(materialName))return 128;
 if(secondary.test(materialName))return 256;
 return 512;
}
export function trimMobileResidentMaps(root,{makeCanvas=()=>document.createElement('canvas')}={}){
 const sources=new Map(),images=new Map();
 root.traverse(n=>{
  for(const m of Array.isArray(n.material)?n.material:n.material?[n.material]:[]){
   for(const [slot,t] of Object.entries(m??{})){
    if(!t?.isTexture||t.isDataTexture||t.isCompressedTexture||!t.source?.data)continue;
    const image=t.source.data;
    if(!sources.has(t.source))sources.set(t.source,{image,limit:0,textures:new Set()});
    const s=sources.get(t.source);s.limit=Math.max(s.limit,residentTextureLimit(m.name??'',slot));s.textures.add(t);
    if(!images.has(image))images.set(image,new Set());images.get(image).add(s);
   }
  }
 });
 let originalBytes=0,retainedBytes=0,resized=0;
 for(const [image,groups] of images){
  const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
  if(!w||!h)continue;
  originalBytes+=w*h*4;
  // Any shared large face/body slot wins over a small secondary slot.
  const limit=Math.max(...[...groups].map(s=>s.limit)),scale=Math.min(1,limit/Math.max(w,h));
  if(scale===1){retainedBytes+=w*h*4;continue;}
  try{
   const c=makeCanvas();c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));
   const ctx=c.getContext('2d');if(!ctx)throw Error('no 2d context');ctx.drawImage(image,0,0,c.width,c.height);
   for(const s of groups)for(const t of s.textures){t.source.data=c;t.needsUpdate=true;}
   retainedBytes+=c.width*c.height*4;resized++;
   // Loader owns these embedded NPC images, and all material uses above have
   // moved to the resized source; don't keep the large bitmap allocation.
   try{image.close?.();}catch{}
  }catch{retainedBytes+=w*h*4;}
 }
 return {originalBytes,retainedBytes,resized};
}
// Prefer nearby real residents rather than loading all named residents when
// a room is first seen, while exhibition participants always remain eligible.
export function canLoadMobileResident(distance,priority,alreadyLoaded){
 return Boolean(priority||alreadyLoaded||distance<=16);
}
export function chooseDormantResident(entries,now,{protectedNames=new Set(),targetCount=8,minIdleMs=30000}={}){
 const loaded=[...entries].filter(([,e])=>e.state==='ready');
 if(loaded.length<=targetCount)return null;
 return loaded.filter(([name,e])=>!protectedNames.has(name)&&!e.seen&&!e.group?.visible
  &&now-(e.lastWanted??now)>=minIdleMs).sort((a,b)=>a[1].lastWanted-b[1].lastWanted)[0]?.[0]??null;
}
