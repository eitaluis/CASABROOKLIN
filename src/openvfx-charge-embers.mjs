// Authored OpenVFX exports (Zlib), original PNG and manifest kept unmodified.
// Tinting, game-space sizing and compressed playback are local adaptations.
const ROOT=new URL('../assets/vfx/openvfx/',import.meta.url);
export const OPENVFX_SPELL_ATLASES=Object.freeze({motes:{file:'arcane.wands.png',frames:36},embers:{file:'fire.arcing-embers.png',frames:34}});
const caches=new WeakMap();
const now=()=>globalThis.performance?.now?.()??Date.now();
export function reclaimOpenVfxSpellAtlases(T,time=now(),idleMs=15000){
 const cache=caches.get(T);let released=0;
 for(const asset of cache?.values()??[]){
  if(asset.ready&&!asset.reclaimed&&time-asset.lastUse>=idleMs){
   asset.texture.dispose();asset.reclaimed=true;released++;
  }
 }
 return released;
}
export function openVfxAtlasStatus(T){
 const cache=caches.get(T);
 return [...(cache?.entries()??[])].map(([id,a])=>({id,ready:a.ready,reclaimed:a.reclaimed}));
}
export function spellAtlasCell(frame){
 const n=Math.max(0,Math.min(35,Math.floor(frame))),inset=1/1152;
 return [n%6/6+inset,1-(Math.floor(n/6)+1)/6+inset,1/6-2*inset,1/6-2*inset];
}
function atlas(T,loader,id){
 let cache=caches.get(T);if(!cache){cache=new Map();caches.set(T,cache);}
 if(cache.has(id))return cache.get(id);
 const entry={ready:false,texture:null,lastUse:now(),reclaimed:false};cache.set(id,entry);
 entry.texture=loader.load(new URL(OPENVFX_SPELL_ATLASES[id].file+'?v=official-20261226',ROOT).href,()=>{entry.ready=true;},undefined,()=>{entry.ready=false;});
 entry.texture.colorSpace=T.SRGBColorSpace;entry.texture.generateMipmaps=false;entry.texture.minFilter=entry.texture.magFilter=T.LinearFilter;
 return entry;
}
export function createOpenVfxSpellLayer({T,root,camera,id,tint=0xffffff,loader=new T.TextureLoader()}){
 const info=OPENVFX_SPELL_ATLASES[id];if(!info)throw Error('Unknown OpenVFX spell');
 const asset=atlas(T,loader,id),geometry=new T.PlaneGeometry(1,1);
 const material=new T.ShaderMaterial({uniforms:{sheet:{value:asset.texture},cell:{value:new T.Vector4()},strength:{value:0},tint:{value:new T.Color(tint)},recolor:{value:id==='motes'||tint!==0xffffff?1:0}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D sheet;uniform vec4 cell;uniform float strength;uniform vec3 tint;uniform float recolor;varying vec2 vUv;
   void main(){vec4 c=texture2D(sheet,cell.xy+vUv*cell.zw);float l=max(c.r,max(c.g,c.b));vec3 col=mix(c.rgb,vec3(l)*tint,recolor);gl_FragColor=vec4(col,c.a*strength);
   #include <colorspace_fragment>
   }`,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending});
 const mesh=new T.Mesh(geometry,material);mesh.name='OpenVFX · '+id;mesh.renderOrder=69;mesh.visible=false;root.add(mesh);
 function paint({point,progress,size,opacity=1,maxFrame=info.frames-1}){
  if(!asset.ready||!point||!Number.isFinite(progress)){mesh.visible=false;return false;}
  asset.lastUse=now();
  if(asset.reclaimed){asset.texture.needsUpdate=true;asset.reclaimed=false;}
  material.uniforms.cell.value.set(...spellAtlasCell(Math.min(maxFrame,Math.max(0,progress*maxFrame))));
  material.uniforms.strength.value=Math.max(0,Math.min(1,opacity));
  mesh.position.copy(point);mesh.scale.set(size,size,1);if(camera)mesh.quaternion.copy(camera.quaternion);
  mesh.visible=opacity>.01;return mesh.visible;
 }
 return {mesh,paint,hide:()=>{mesh.visible=false;},ready:()=>asset.ready,dispose:()=>{mesh.removeFromParent();geometry.dispose();material.dispose();}};
}
