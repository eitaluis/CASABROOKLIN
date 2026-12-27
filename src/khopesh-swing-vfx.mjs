// Presentation only: actual approved Vinish sword-slash atlas (CC BY 4.0,
// already in HA-WI assets). No spell/projectile, hit query or damage callback.
// A short additive arc is skinned by the real world trajectory of the blade.
import {HAWI_ACTION,HAWI_STRIKES} from './hawi-combo.mjs?v=approved-20261227-01';
import {hawiAtlasCell} from './hawi-pulse-vfx.mjs?v=approved-20261227-01';
const systems=new WeakMap();
const MAX_SAMPLES=12,SUBDIVISIONS=4,MAX_VERTICES=(MAX_SAMPLES-1)*SUBDIVISIONS+1,TAIL=.135,WINDOW_BEFORE=.12,WINDOW_AFTER=.105;
export const KHOPESH_SWING=Object.freeze({desktopCap:6,mobileCap:3,tail:TAIL,before:WINDOW_BEFORE,after:WINDOW_AFTER});
export function swordSwingIndex(action,time){
 if(action!==HAWI_ACTION&&action!=='sword_heavy_combo'||!Number.isFinite(time))return -1;
 return HAWI_STRIKES.findIndex(at=>time>=at-WINDOW_BEFORE&&time<=at+WINDOW_AFTER);
}
export function getKhopeshSwingVfx(T,scene,{mobile=false,loader=new T.TextureLoader()}={}){
 if(!scene?.isScene)return null;
 if(systems.has(scene))return systems.get(scene);
 const cap=mobile?KHOPESH_SWING.mobileCap:KHOPESH_SWING.desktopCap;
 const pool=[],active=new Map(),group=new T.Group();group.name='Khopesh · arco luminoso';scene.add(group);
 const atlas=()=>{if(!texture){texture=loader.load(new URL('../assets/vfx/hawi/sword_slash_arc_sheet_1024.png?v=khopesh-swing-20261226',import.meta.url).href,t=>{t.userData.ready=true;});texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=texture.magFilter=T.LinearFilter;}return texture;};
 let texture=null,clock=0;
 const grip=new T.Vector3(),tip=new T.Vector3(),inner=new T.Vector3(),axis=new T.Vector3();
 function make(){
  const geo=new T.BufferGeometry(),pos=new Float32Array(MAX_VERTICES*2*3),uv=new Float32Array(MAX_VERTICES*2*2),fade=new Float32Array(MAX_VERTICES*2),indices=[];
  for(let i=0;i<MAX_VERTICES-1;i++){let a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
  geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('uv',new T.BufferAttribute(uv,2).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('trailAlpha',new T.BufferAttribute(fade,1).setUsage(T.DynamicDrawUsage));geo.setIndex(indices);geo.setDrawRange(0,0);
  const mat=new T.ShaderMaterial({uniforms:{atlas:{value:atlas()},cell:{value:new T.Vector4()},showAtlas:{value:0}},
   vertexShader:'attribute float trailAlpha; varying vec2 vUv; varying float vAlpha; void main(){vUv=uv;vAlpha=trailAlpha;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform sampler2D atlas;uniform vec4 cell;uniform float showAtlas;varying vec2 vUv;varying float vAlpha;
    void main(){float radial=clamp(vUv.y,0.,1.);float body=smoothstep(.04,.37,radial)*(1.-smoothstep(.93,1.,radial));
      float bright=exp(-pow((radial-.83)*12.,2.));vec4 src=texture2D(atlas,cell.xy+vUv*cell.zw);
      float authored=showAtlas*src.a;vec3 tint=mix(vec3(.30,.74,1.),vec3(1.,.97,.78),bright*.85);
      vec3 col=mix(tint,src.rgb,authored*.35);
      float taper=smoothstep(0.,.22,vUv.x)*(1.-smoothstep(.86,1.,vUv.x));
      float opacity=(body*.27+bright*.67+authored*.32)*vAlpha*taper;gl_FragColor=vec4(col,clamp(opacity,0.,1.));
      #include <colorspace_fragment>
    }`,transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false});
  const mesh=new T.Mesh(geo,mat);mesh.name='Khopesh · corte presente';mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=65;group.add(mesh);
  const r={mesh,owner:null,index:-1,lastTime:0,touched:0,count:0,samples:Array.from({length:MAX_SAMPLES},()=>({inner:new T.Vector3(),outer:new T.Vector3(),birth:0}))};pool.push(r);return r;
 }
 function free(r){if(r.owner)active.delete(r.owner);r.owner=null;r.count=0;r.mesh.visible=false;r.mesh.geometry.setDrawRange(0,0);}
 function borrow(owner){let r=active.get(owner);if(r)return r;r=pool.find(p=>!p.owner);if(!r&&pool.length<cap)r=make();if(!r){r=pool.reduce((a,b)=>a.touched<b.touched?a:b);free(r);}r.owner=owner;r.index=-1;active.set(owner,r);return r;}
 function visible(owner){for(let o=owner;o;o=o.parent){if(!o.visible)return false;if(o===scene)return true;}return false;}
 function trim(r){while(r.count&&clock-r.samples[0].birth>TAIL){const old=r.samples.shift();r.samples.push(old);r.count--;}}
 function render(r){
  trim(r);const {mesh,samples,count}=r,g=mesh.geometry;if(count<2){mesh.visible=false;return;}
  const pos=g.attributes.position,uv=g.attributes.uv,alpha=g.attributes.trailAlpha;
  let length=0;for(let i=1;i<count;i++)length+=samples[i].outer.distanceTo(samples[i-1].outer);
  if(length<.025){mesh.visible=false;return;}
  // Smooth interpolation is strictly between sampled native blade poses;
  // it rounds the ribbon at 30 fps without creating additional attacks.
  const cells=(count-1)*SUBDIVISIONS;
  const spline=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
  for(let i=0;i<=cells;i++){
   const j=Math.min(count-2,Math.floor(i/SUBDIVISIONS)),t=(i-j*SUBDIVISIONS)/SUBDIVISIONS,u=i/cells;
   const a=samples[Math.max(0,j-1)],b=samples[j],c=samples[j+1],d=samples[Math.min(count-1,j+2)];
   const birth=b.birth+(c.birth-b.birth)*t,opacity=Math.max(0,1-(clock-birth)/TAIL);
   for(const [k,key] of [[0,'inner'],[1,'outer']]){
    const coord=axis=>Math.max(Math.min(b[key][axis],c[key][axis])-.10,Math.min(Math.max(b[key][axis],c[key][axis])+.10,spline(a[key][axis],b[key][axis],c[key][axis],d[key][axis],t)));
    pos.setXYZ(i*2+k,coord('x'),coord('y'),coord('z'));uv.setXY(i*2+k,u,k);alpha.setX(i*2+k,opacity);
   }
  }
  pos.needsUpdate=uv.needsUpdate=alpha.needsUpdate=true;g.setDrawRange(0,cells*6);
  mesh.material.uniforms.cell.value.set(...hawiAtlasCell(8+Math.min(30,count*2),1024));mesh.material.uniforms.showAtlas.value=texture?.userData.ready?1:0;mesh.visible=true;
 }
 function sample({owner,blade,action,time,enabled=true}){
  const index=swordSwingIndex(action,time),old=active.get(owner);
  if(!enabled||!blade||index<0||!visible(owner)){if(old&&(!enabled||!visible(owner)))free(old);return;}
  // The actual native GLB's calibrated Sword pivot extends along +X,
  // curved blade tip is (.50, 0, .09) metres; no change to its equipment mesh.
  blade.updateWorldMatrix(true,false);grip.set(.067,0,0).applyMatrix4(blade.matrixWorld);tip.set(.50,0,.09).applyMatrix4(blade.matrixWorld);
  axis.subVectors(tip,grip);if(axis.length()<.12||axis.length()>1.3)return;
  inner.copy(grip).addScaledVector(axis,.23);tip.addScaledVector(axis,.12);
  const r=borrow(owner);
  if(r.index!==index||time<r.lastTime-.02||clock-r.touched>TAIL){r.count=0;r.index=index;}
  r.lastTime=time;r.touched=clock;trim(r);
  if(r.count&&r.samples[r.count-1].outer.distanceTo(tip)<.009){render(r);return;}
  if(r.count===MAX_SAMPLES){const oldest=r.samples.shift();r.samples.push(oldest);r.count--;}
  const s=r.samples[r.count++];s.inner.copy(inner);s.outer.copy(tip);s.birth=clock;render(r);
 }
 function update(dt){clock+=Math.max(0,Math.min(.12,dt));for(const r of active.values()){if(!visible(r.owner)||clock-r.touched>TAIL){free(r);continue;}render(r);}}
 const api={sample,update,clear(owner){const r=active.get(owner);if(r)free(r);},status:()=>({cap,pool:pool.length,active:[...active.values()].map(r=>({swing:r.index+1,count:r.count,visible:r.mesh.visible,vertices:r.mesh.geometry.drawRange.count,tip:r.count?r.samples[r.count-1].outer.toArray():null}))})};
 systems.set(scene,api);return api;
}
export function sceneOf(o){for(let a=o;a;a=a.parent)if(a.isScene)return a;return null;}
