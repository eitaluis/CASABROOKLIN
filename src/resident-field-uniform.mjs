import {applyCreatorFieldUniform} from './creator-field-uniform.mjs?v=approved-20261227-01';
// Fits the field palette to the resident's existing garment surfaces. Never
// recolor a fused body texture: skin, eyes, hair and individual identities stay.
const url=n=>new URL('../assets/textures/creator-uniform/'+n,import.meta.url).href;
let cached=null,refs=0;
async function textures(T){if(!cached){const loader=new T.TextureLoader();cached=Promise.all(['linen-dark.jpg','linen-normal.jpg','gold-stitch.png'].map((n,i)=>loader.loadAsync(url(n)).then(t=>{t.flipY=false;t.colorSpace=i===1?T.NoColorSpace:T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t;}))).catch(e=>{cached=null;throw e;});}refs++;try{return await cached;}catch(e){refs--;throw e;}}
function materialRole(name){const k=String(name??'').toLowerCase();if(/skin|head|eyes|mouth|teeth|tongue|eyebrow|eyelash|hair|braid|glass|face|bandana|pendant|^cm\d|^cf\d/.test(k))return null;if(/button|buckle|epaulette|horsebit|edge piping|waistband|collar|brass|punho/.test(k))return 'gold';if(/shirt|blouse|top|jacket|overcoat|outfit|tee|sleeves|pocket|uniform.*hem/.test(k))return 'top';if(/trouser|pants|jeans|shorts|skirt|calça/.test(k))return 'bottom';if(/boot|shoe|leather|laces|sole|loafer|sneaker|oxford/.test(k))return 'boot';return null;}
export async function dressResident(T,root){
 // Compatible native Ara fitted garments get the exact approved uniform,
 // including skinned embossed trim and pouch. Other imported cuts preserve
 // their geometry and receive the shared fabric palette only.
 const native=[];root.traverse(n=>{if(n.isSkinnedMesh&&['Uniform shirt','Uniform trousers'].includes(n.material?.name))native.push(n);});
 if(native.length===2&&root.getObjectByName('RightArm')&&root.getObjectByName('LeftLeg')){const original=native.map(n=>[n,n.material]);const fitted=await applyCreatorFieldUniform(T,root);if(fitted.metrics?.panels&&Object.keys(fitted.metrics.panels).length===2){return {metrics:{...fitted.metrics,exactTailored:true},dispose(){fitted.dispose();for(const [n,m] of original)n.material=m;}};}fitted.dispose?.();for(const [n,m] of original)n.material=m;}
 const changes=[],clones=new Set();let tex=null,disposed=false;
 const metrics={tops:0,bottoms:0,boots:0,gold:0,unmatched:0};
 root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),bounds=new T.Box3().setFromObject(root,true),height=bounds.getSize(new T.Vector3()).y;
 try{tex=await textures(T);}catch{return {metrics:{fallback:true},dispose(){}};}
 const geometryBounds=new T.Box3();
 root.traverse(mesh=>{if(!mesh.isSkinnedMesh||!mesh.geometry?.attributes?.position)return;const orig=mesh.material,materials=Array.isArray(orig)?orig:[orig];const M=inv.clone().multiply(mesh.matrixWorld);const p=mesh.geometry.attributes.position;geometryBounds.makeEmpty();for(let i=0;i<p.count;i++)geometryBounds.expandByPoint(new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(M));const box=geometryBounds.clone();
  const mapped=materials.map(old=>{const role=materialRole(old?.name);if(!role){metrics.unmatched++;return old;}const m=old.clone();clones.add(m);m.name='Field uniform · '+old.name;m.color.set(role==='gold'?'#bd9855':role==='boot'?'#29282b':'#ffffff');m.map=role==='top'||role==='bottom'?tex[0]:role==='gold'?tex[2]:null;m.normalMap=role==='top'||role==='bottom'?tex[1]:null;if(m.normalScale)m.normalScale.set(.32,.32);m.roughness=role==='gold'?.72:.86;m.metalness=role==='gold'?.13:0;m.vertexColors=false;metrics[role==='top'?'tops':role==='bottom'?'bottoms':role==='boot'?'boots':'gold']++;
   // The gold trim is evaluated in bind-pose garment space so it follows skinning.
   if(role==='top'&&box.getSize(new T.Vector3()).y>height*.12){const lo=box.min.y,hi=box.max.y,center=(box.min.x+box.max.x)*.5,half=Math.max(.035,(box.max.x-box.min.x)*.5);const key='field-top-20261227';m.customProgramCacheKey=()=>key;m.onBeforeCompile=s=>{s.uniforms.fieldM={value:M};s.uniforms.fieldLo={value:lo};s.uniforms.fieldHi={value:hi};s.uniforms.fieldX={value:center};s.uniforms.fieldHalf={value:half};s.vertexShader='uniform mat4 fieldM; varying vec3 vFieldRest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFieldRest=(fieldM*vec4(position,1.0)).xyz;');s.fragmentShader='uniform float fieldLo,fieldHi,fieldX,fieldHalf; varying vec3 vFieldRest;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\nfloat fy=(vFieldRest.y-fieldLo)/max(.001,fieldHi-fieldLo);float fx=abs(vFieldRest.x-fieldX)/fieldHalf;float bend=.07*fx*fx;float strip=(1.-smoothstep(.018,.036,abs(fy-.77+bend)))+(1.-smoothstep(.011,.024,abs(fy-.67+bend)));float area=1.-smoothstep(.48,.72,fx);float cuffs=smoothstep(.68,.78,fx)*(1.-smoothstep(.018,.04,abs(fy-.63)));float gold=clamp(strip*area+cuffs,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.58,.37,.11),gold*.95);`);};}
   m.needsUpdate=true;return m;});
  if(mapped.some((m,i)=>m!==materials[i])){changes.push([mesh,orig]);mesh.material=Array.isArray(orig)?mapped:mapped[0];}
 });
 return {metrics,dispose(){if(disposed)return;disposed=true;for(const [mesh,orig] of changes)mesh.material=orig;for(const m of clones)m.dispose();if(--refs===0){for(const t of tex)t.dispose();cached=null;}}};
}
export {materialRole as residentGarmentRole};
