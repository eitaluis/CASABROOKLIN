// Three rotated moving normal-map layers adapted from CheapWater, © 2024 Mirko Kunze (MIT).
// No second render scene, render targets, mesh displacement, wave collision or camera reflection pass.
const source=new URL('../assets/textures/cheapwater-normal.png',import.meta.url);
const textures=new WeakMap();
const waterProfiles=Object.freeze({
 pool:Object.freeze({strength:.112,scale:.58,stretch:.96,speed:.035,near:23,far:53,reflect:.41,shimmer:.185,tint:0x9dc6c3}),
 river:Object.freeze({strength:.122,scale:.082,stretch:.68,speed:.030,near:95,far:265,reflect:.50,shimmer:.045,tint:0xaabcb6})
});
function normalTexture(THREE){
 let n=textures.get(THREE);
 if(n)return n;
 n=new THREE.TextureLoader().load(source.href);
 n.name='CheapWater · normal Mirko Kunze MIT';
 n.wrapS=n.wrapT=THREE.RepeatWrapping;
 n.colorSpace=THREE.NoColorSpace;
 n.anisotropy=2;
 textures.set(THREE,n);
 return n;
}
const vertexHead=`
varying vec3 cheapwaterPosition;
varying float cheapwaterTop;
`;
const fragmentHead=`
varying vec3 cheapwaterPosition;
varying float cheapwaterTop;
uniform sampler2D cheapwaterNormal;
uniform float cheapwaterTime;
uniform vec4 cheapwaterMotion;
uniform vec4 cheapwaterFalloff;
uniform vec3 cheapwaterTint;

vec2 cheapwaterWave(vec2 point,float angle,float drift,float phase) {
  float c=cos(angle);float s=sin(angle);
  mat2 spin=mat2(c,-s,s,c);
  mat2 unspin=mat2(c,s,-s,c);
  vec2 uv=spin*point+vec2(cheapwaterTime*drift,phase);
  return unspin*(texture2D(cheapwaterNormal,uv).xy*2.0-1.0);
}
`;
const waveCode=`
#include <normal_fragment_maps>
float cwTop=smoothstep(0.68,0.98,cheapwaterTop);
vec2 cwDelta=cheapwaterPosition.xz-cameraPosition.xz;
float cwDetail=(1.0-smoothstep(cheapwaterFalloff.x,cheapwaterFalloff.y,length(cwDelta)))*cwTop;
vec2 cwNoise=vec2(0.0);
if(cwDetail>0.001){
  vec2 cwPoint=cheapwaterPosition.xz*cheapwaterMotion.y*vec2(1.0,cheapwaterMotion.z);
  float cwSpeed=cheapwaterMotion.w;
  cwNoise=(cheapwaterWave(cwPoint,3.0,cwSpeed,0.16)
    +cheapwaterWave(cwPoint,5.094395,cwSpeed*0.87,0.53)
    +cheapwaterWave(cwPoint,7.18879,cwSpeed*1.13,0.87))/3.0;
  vec3 cwPerturb=mat3(viewMatrix)*vec3(cwNoise.x,0.0,cwNoise.y);
  normal=normalize(normal+cwPerturb*(cheapwaterMotion.x*cwDetail));
}
`;
const outputCode=`
vec3 cwView=normalize(vViewPosition);
vec3 cwUp=normalize(mat3(viewMatrix)*vec3(0.0,1.0,0.0));
vec3 cwNormal=normalize(mix(cwUp,normal,cwDetail));
float cwGrazing=pow(1.0-clamp(dot(cwNormal,cwView),0.0,1.0),3.3);
float cwSky=cheapwaterFalloff.z*cwTop*(0.09+0.91*cwGrazing);
outgoingLight=mix(outgoingLight,cheapwaterTint,cwSky);
outgoingLight+=cheapwaterTint*dot(cwNoise,vec2(0.78,0.63))*cwDetail*cheapwaterFalloff.w;
#include <opaque_fragment>
`;
export function installCheapWater(THREE,material,profile){
 const preset=waterProfiles[profile];
 if(!preset)throw Error('Perfil de água desconhecido: '+profile);
 const uniforms={
  cheapwaterNormal:{value:normalTexture(THREE)},
  cheapwaterTime:{value:0},
  cheapwaterMotion:{value:new THREE.Vector4(preset.strength,preset.scale,preset.stretch,preset.speed)},
  cheapwaterFalloff:{value:new THREE.Vector4(preset.near,preset.far,preset.reflect,preset.shimmer)},
  cheapwaterTint:{value:new THREE.Color(preset.tint)}
 };
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=vertexHead+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n cheapwaterPosition=(modelMatrix * vec4(transformed,1.0)).xyz;\n cheapwaterTop=normal.y;');
  shader.fragmentShader=fragmentHead+shader.fragmentShader
   .replace('#include <normal_fragment_maps>',waveCode)
   .replace('#include <opaque_fragment>',outputCode);
 };
 material.customProgramCacheKey=()=>'brooklyn-cheapwater-v1';
 material.userData.cheapwaterProfile=profile;
 material.needsUpdate=true;
 return {update(time){if(Number.isFinite(time))uniforms.cheapwaterTime.value=time;}};
}
