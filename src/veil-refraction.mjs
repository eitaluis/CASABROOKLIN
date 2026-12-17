import {setVeilGhost} from './veil-stealth.mjs?v=brooklyn-veil-native-20261217';
// Native Three.js transmission, referenced against the official demo.
// No custom shader, external texture, time-based deformation or third-party renderer.
export function createVeilRefraction(T,root){
 const internal=/^(mouth|eyes|eyebrows|eyelashes|teeth|tongue|skin details|DOC print)$/i;
 let mode='off';
 const ghost=setVeilGhost(root,{createMaterial(original){
  if(internal.test(original.name||''))return new T.MeshBasicMaterial({visible:false,depthWrite:false,colorWrite:false});
  if(mode==='simple')return new T.MeshBasicMaterial({name:'L’MUN · translucidez leve',color:0xb4bdcc,transparent:true,opacity:.16,depthWrite:false});
  return new T.MeshPhysicalMaterial({
   name:'L’MUN · transmissão nativa',color:0xffffff,transmission:1,opacity:1,
   ior:1.13,thickness:.38,roughness:.16,metalness:0,clearcoat:0,specularIntensity:.10,
   envMapIntensity:0,attenuationDistance:Infinity,side:T.FrontSide,depthWrite:true
  });
 }});
 return {update(hidden,canTransmit=true){
   const next=hidden?(canTransmit?'native':'simple'):'off';
   if(next!==mode){ghost.update(false);mode=next;}
   ghost.update(mode!=='off');
  },status:()=>mode};
}
