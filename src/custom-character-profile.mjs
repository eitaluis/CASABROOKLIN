// Independent appearance controls. Nothing here chooses a class, spell or NPC identity.
// Ara 0.18.1 supports these exact native proxy/texture identifiers; use one
// source configuration per selected player, not a GLB per combination.
export const CREATOR_BODY_TYPES=Object.freeze(['male','female']);
export const CREATOR_SKIN_TONES=Object.freeze(['fair','olive','brown','deep']);
export const CREATOR_HAIR_STYLES=Object.freeze({short:'short02','textured-short':'short01',buzz:'short04',afro:'afro01',bob:'bob01','side-bob':'bob02',long:'long01',ponytail:'ponytail01',braid:'braid01',cornrows:'cornrows','box-braids':'box_braids'});
export const CREATOR_HAIR_COLORS=Object.freeze({black:'#211c19',brown:'#5a3d27',blond:'#c8a76d',redhead:'#ac532d'});
export const CREATOR_BUILDS=Object.freeze({slender:.32,average:.48,full:.69});
export const CREATOR_HEIGHTS=Object.freeze({male:Object.freeze({short:.42,average:.66,tall:.87}),female:Object.freeze({short:.49,average:.72,tall:.91})});
const SKINS=Object.freeze({fair:{suffix:'caucasian',african:.03,asian:.04,caucasian:.93,tint:'#fff1e9'},olive:{suffix:'caucasian',african:.14,asian:.13,caucasian:.73,tint:'#e2c3a5'},brown:{suffix:'african',african:.54,asian:.08,caucasian:.38,tint:'#e9c6a7'},deep:{suffix:'african',african:.93,asian:.02,caucasian:.05,tint:'#ffffff'}});
const base=Object.freeze({bodyType:'male',skinToneId:'olive',hairStyleId:'short',hairColorId:'brown',buildId:'average',heightId:'average',glasses:false});
const pick=(value,options,fallback)=>typeof value==='string'&&options.includes(value)?value:fallback;
const keys=Object.keys;
export function normalizeAppearance(value={},fallback=base){
 const p=value&&typeof value==='object'?value:{};const f=fallback&&typeof fallback==='object'?fallback:base;
 return Object.freeze({bodyType:pick(p.bodyType,CREATOR_BODY_TYPES,pick(f.bodyType,CREATOR_BODY_TYPES,base.bodyType)),skinToneId:pick(p.skinToneId,CREATOR_SKIN_TONES,pick(f.skinToneId,CREATOR_SKIN_TONES,base.skinToneId)),hairStyleId:pick(p.hairStyleId,keys(CREATOR_HAIR_STYLES),pick(f.hairStyleId,keys(CREATOR_HAIR_STYLES),base.hairStyleId)),hairColorId:pick(p.hairColorId,keys(CREATOR_HAIR_COLORS),pick(f.hairColorId,keys(CREATOR_HAIR_COLORS),base.hairColorId)),buildId:pick(p.buildId,keys(CREATOR_BUILDS),pick(f.buildId,keys(CREATOR_BUILDS),base.buildId)),heightId:pick(p.heightId,['short','average','tall'],pick(f.heightId,['short','average','tall'],base.heightId)),glasses:typeof p.glasses==='boolean'?p.glasses:typeof f.glasses==='boolean'?f.glasses:false});
}
const presets={};
for(const sex of CREATOR_BODY_TYPES){
 const female=sex==='female';
 for(const [key,skin,hair,color] of [['black','deep',female?'braid':'afro','black'],['light-brown','olive',female?'side-bob':'short','brown'],['blond','fair',female?'ponytail':'textured-short','blond'],['redhead','fair',female?'long':'buzz','redhead']]){
  presets[`${sex}-${key}`]=normalizeAppearance({bodyType:sex,skinToneId:skin,hairStyleId:hair,hairColorId:color});
 }
}
export const CREATOR_PRESETS=Object.freeze(presets);
export function appearanceFromPreset(id){return CREATOR_PRESETS[id]??base;}
export function customAppearanceKey(value){const p=normalizeAppearance(value);return [p.bodyType,p.skinToneId,p.hairStyleId,p.hairColorId,p.buildId,p.heightId,Number(p.glasses)].join('|');}
export function toAraCreatorSource(value,{name='Aprendiz'}={}){
 const p=normalizeAppearance(value),s=SKINS[p.skinToneId],sex=p.bodyType;
 // Age and proportion ranges are fixed; visual presets do not determine power.
 // The same skinned native clothing slots are fitted by Ara to each body.
 // The approved refined field uniform is a separate visual treatment on this rig.
 const skin=`young_${s.suffix}_${sex}${s.suffix==='caucasian'?'2':''}`;
 return {kind:'ara-character',version:1,preset:sex==='female'?'The Schoolgirl':'The Schoolboy',params:{name:String(name||'Aprendiz').slice(0,64),seed:sex==='female'?4200:4100,ageYears:15,gender:sex==='female'?0:1,african:s.african,asian:s.asian,caucasian:s.caucasian,height:CREATOR_HEIGHTS[sex][p.heightId],weight:CREATOR_BUILDS[p.buildId],muscle:.38,proportions:.53,skin,skinTint:s.tint,eyes:p.skinToneId==='deep'?'darkbrown':'brown',hair:CREATOR_HAIR_STYLES[p.hairStyleId],hairTint:CREATOR_HAIR_COLORS[p.hairColorId],eyebrows:'eyebrow004',eyelashes:'eyelashes01',outfit:'none',top:'uniform_shirt_long',jacket:'none',bottom:'uniform_trousers',shoes:'combat_boots',outfitTint:'#24252a',hat:'none',carry:'none',accessories:['belt','arm_cuffs','crossed_straps',...(p.glasses?['sunglasses']:[])],earrings:'none',restPose:'A',rig:'game',detail:'low'}};
}
export function customCharacterConfig(value,{name='Aprendiz',lowMemory=false}={}){
 const appearance=normalizeAppearance(value);
 return {characterSource:toAraCreatorSource(appearance,{name}),characterName:String(name).slice(0,64),creatorAppearance:appearance,characterDetail:'low',sharedPlayerMotion:true,attachCarterAccessories:false,limitActorTextures:lowMemory,lowMemory};
}
// Hair donors have different baked albedos (some near black even with a tint).
// Preserve each card's original alpha and strand detail, but normalize the
// selected avatar's diffuse grayscale before applying its independent color.
export function configureCreatorHair(root,appearance){
 if(!root?.traverse||typeof document==='undefined')return 0;
 const color=CREATOR_HAIR_COLORS[normalizeAppearance(appearance).hairColorId];
 const recolored=new Map();let count=0;
 root.traverse(node=>{
  if(!node.isMesh||!node.material)return;
  const list=Array.isArray(node.material)?node.material:[node.material];let changed=false;
  const next=list.map(material=>{
   if(!/^hair$/i.test(String(material?.name??''))||!material.clone)return material;
   const m=material.clone();const map=material.map;
   if(map?.image){
    let neutral=recolored.get(map);
    if(!neutral){
     try{
      const canvas=document.createElement('canvas'),src=map.image;
      canvas.width=src.width;canvas.height=src.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(src,0,0);const data=ctx.getImageData(0,0,canvas.width,canvas.height),px=data.data,hist=new Uint32Array(256);let n=0;
      for(let i=0;i<px.length;i+=4)if(px[i+3]>=128){const l=Math.round(.2126*px[i]+.7152*px[i+1]+.0722*px[i+2]);hist[l]++;n++;}
      let p95=255,acc=0;for(let i=0;i<256;i++){acc+=hist[i];if(acc>=n*.95){p95=i;break;}}
      const gain=1/Math.max(12,p95);for(let i=0;i<px.length;i+=4){const l=.2126*px[i]+.7152*px[i+1]+.0722*px[i+2];const v=Math.round(72+178*Math.min(1,Math.pow(l*gain,.75)));px[i]=px[i+1]=px[i+2]=v;}
      ctx.putImageData(data,0,0);neutral=map.clone();neutral.source=new map.source.constructor(canvas);neutral.needsUpdate=true;recolored.set(map,neutral);
     }catch{/* preserve native texture on unsupported image decoding */}
    }
    if(neutral)m.map=neutral;
   }
   m.color?.set(color);m.needsUpdate=true;changed=true;count++;return m;
  });
  if(changed)node.material=Array.isArray(node.material)?next:next[0];
 });return count;
}
// Native eyewear geometry is skinned; only replace tint/opacity on the selected
// character's own cloned materials. No new glasses asset or face rescaling.
export function configureCreatorGlasses(root,enabled){
 if(!enabled||!root?.traverse)return 0;let count=0;
 root.traverse(node=>{
  if(!node.isMesh||!node.material)return;
  const list=Array.isArray(node.material)?node.material:[node.material];let changed=false;
  const next=list.map(material=>{
   const n=String(material?.name??'');if(!/sunglasses|eyeglass/i.test(n)||!material.clone)return material;
   const m=material.clone();changed=true;count++;
   if(/lens/i.test(n)){m.color?.set('#d5dce4');m.opacity=.13;m.transparent=true;m.alphaTest=0;m.depthWrite=false;m.roughness=.2;m.metalness=0;}
   else{m.color?.set('#393237');m.roughness=.58;m.metalness=.25;}
   m.needsUpdate=true;return m;
  });
  if(changed)node.material=Array.isArray(node.material)?next:next[0];
 });return count;
}
// Serial latest-only queue for the creator: never load eight fully rigged
// bodies or race two morph-generation jobs. Release the old preview before
// a new build, show a lightweight portrait/loading stage until it is ready.
export function createAppearancePreviewQueue({build,dispose=actor=>actor?.dispose?.(),onReady=()=>{},onError=()=>{},onLoading=()=>{}}){
 if(typeof build!=='function')throw TypeError('build required');let serial=0,pending=null,running=false,live=null,closed=false;
 async function pump(){
  if(running||closed)return;running=true;
  try{while(pending&&!closed){const request=pending;pending=null;const old=live;live=null;if(old)dispose(old);onLoading(request.profile);let actor;try{actor=await build(request.profile);}catch(error){if(!closed&&request.serial===serial)onError(error,request.profile);continue;}
    if(closed||request.serial!==serial){dispose(actor);continue;}live=actor;onReady(actor,request.profile);
  }}finally{running=false;if(pending&&!closed)void pump();}
 }
 return {request(value){if(closed)return;const profile=normalizeAppearance(value);pending={serial:++serial,profile};void pump();},close(){closed=true;serial++;pending=null;if(live){dispose(live);live=null;}},get current(){return live;},get busy(){return running;}};
}
