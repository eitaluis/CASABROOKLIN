import {setVeilGhost} from './veil-stealth.mjs?v=brooklyn-veil-fade-20261217';
// Real Three transmission, with only the fade of donor pigment interpolated.
// No noise, displacement, spectral color or extra custom render pass.
export function createVeilRefraction(T,root){
 const internal=/^(mouth|eyes|eyebrows|eyelashes|teeth|tongue|skin details|DOC print)$/i;
 let mode='off',weight=0;
 const ghost=setVeilGhost(root,{createMaterial(original){
  if(mode==='simple'||internal.test(original.name||'')){
   const material=original.clone();material.transparent=true;material.depthWrite=false;return material;
  }
  const shade={value:weight};
  const material=new T.MeshPhysicalMaterial({
   name:'L’MUN · transmissão nativa',color:original.color??0xffffff,map:original.map??null,
   transmission:Math.max(.005,weight),opacity:1,ior:1.13,thickness:.38,roughness:original.roughness??.45,
   metalness:0,clearcoat:0,specularIntensity:.10,envMapIntensity:0,
   attenuationDistance:Infinity,side:original.side??T.FrontSide,depthWrite:true
  });
  material.userData.veilShade=shade;
  material.onBeforeCompile=shader=>{
   shader.uniforms.uVeilShade=shade;
   shader.fragmentShader='uniform float uVeilShade;\n'+shader.fragmentShader.replace(
    '#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),uVeilShade);');
  };
  material.customProgramCacheKey=()=> 'lmun-pigment-fade-native-v1';
  return material;
 },updateMaterial(original,m){
  const uniform=m.userData.veilShade;
  if(uniform){
   uniform.value=weight;m.transmission=Math.max(.005,weight);
   m.roughness=(original.roughness??.45)*(1-weight)+.16*weight;
  }else{
   const face=internal.test(original.name||'');
   m.opacity=(original.opacity??1)*(face?Math.max(0,1-weight*1.7):(1-.84*weight));
   m.visible=original.visible&&m.opacity>.005;
  }
 }});
 return {update(amount,canTransmit=true){
   weight=Math.min(1,Math.max(0,Number(amount)||0));
   const next=weight>.001?(canTransmit?'native':'simple'):'off';
   if(next!==mode){ghost.update(false);mode=next;}
   ghost.update(mode!=='off',weight<.34);
  },status:()=>mode};
}
export function createVeilBodyFade(root){
 let amount=0;
 const fade=setVeilGhost(root,{createMaterial(original){
  const copy=original.clone();copy.transparent=true;copy.depthWrite=false;return copy;
 },updateMaterial(original,copy){copy.opacity=(original.opacity??1)*(1-amount);}});
 return (value)=>{
  amount=value;
  // At full concealment the group is hidden by the pilot. Restore its original materials
  // while unrendered; the next rising frame starts translucent at Walt’s new location.
  fade.update(amount>.001&&amount<.999,amount<.34);
 };
}
