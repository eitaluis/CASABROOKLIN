// Transparent Fresnel edge principle: MinusZero, Simple Energy Shield (CC0 1.0).
// Curved panels, edge reveal, local contact pulse and pooled boundary panels are original game work.
export const FRONT_WARD_HALF_ANGLE=53*Math.PI/180;
const FRONT_THRESHOLD=Math.cos(FRONT_WARD_HALF_ANGLE);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function angleFromSource(pos,forward,source){
 if(![pos?.x,pos?.z,forward?.x,forward?.z,source?.x,source?.z].every(Number.isFinite))return null;
 const dx=source.x-pos.x,dz=source.z-pos.z, d=Math.hypot(dx,dz),f=Math.hypot(forward.x,forward.z);
 if(d<.001||f<.001)return null;
 const dot=clamp((dx*forward.x+dz*forward.z)/(d*f),-1,1);
 const cross=(dx*forward.z-dz*forward.x)/(d*f);
 return {dot,angle:Math.atan2(cross,dot)};
}
export function isWithinFrontWard(pos,forward,source){
 const hit=angleFromSource(pos,forward,source);
 return !!hit&&hit.dot>=FRONT_THRESHOLD-1e-7;
}
const vertex=`
varying vec2 wardUV;
varying vec3 wardNormal;
varying vec3 wardView;
void main(){
 wardUV=uv;
 vec4 p=modelViewMatrix*vec4(position,1.0);
 wardNormal=normalize(normalMatrix*normal);
 wardView=-p.xyz;
 gl_Position=projectionMatrix*p;
}`;
const fragment=`
varying vec2 wardUV;
varying vec3 wardNormal;
varying vec3 wardView;
uniform vec3 wardColor;
uniform float wardAge;
uniform float wardFade;
uniform float wardImpact;
uniform vec2 wardContact;
uniform float wardFadeEdges;
void main(){
 vec2 p=wardUV;
 float distRim=min(min(p.x,1.0-p.x),min(p.y,1.0-p.y));
 float cut=smoothstep(0.0,.045,distRim);
 float rim=1.0-smoothstep(.009,.036,distRim);
 float support=1.0-smoothstep(.012,.11,distRim);
 float f=pow(1.0-abs(dot(normalize(wardNormal),normalize(wardView))),3.0);
 float engrave=(1.0-smoothstep(.007,.021,abs(p.y-.78)))*smoothstep(.11,.34,p.x)*smoothstep(.11,.34,1.0-p.x);
 float stroke=(.78+.22*sin(p.x*67.0+wardAge*10.0));
 float impulse=(1.0-smoothstep(.025,.18,distance(p,wardContact)))*wardImpact*wardImpact;
 float outward=.28*(1.0-wardImpact);
 float ripple=(1.0-smoothstep(.007,.039,abs(distance(p,wardContact)-outward)))*wardImpact;
 float haloColor=clamp(rim*.55+impulse+ripple*.54,0.0,1.0);
 float alpha=(.029+rim*.62+support*.12+f*.07+engrave*stroke*.15+impulse*.40+ripple*.39);
 alpha*=wardFade*mix(1.0,cut,wardFadeEdges);
 gl_FragColor=vec4(mix(wardColor,vec3(1.0,.965,.85),haloColor*.78),alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
function panelGeometry(THREE,n=18,r=5){
 const geo=new THREE.BufferGeometry(),v=new Float32Array((n+1)*(r+1)*3),uv=new Float32Array((n+1)*(r+1)*2),idx=[];
 for(let j=0;j<=r;j++)for(let i=0;i<=n;i++){
  const k=j*(n+1)+i;uv[k*2]=i/n;uv[k*2+1]=j/r;
  if(i<n&&j<r){let c=k+n+1;idx.push(k,c,k+1,k+1,c,c+1);}
 }
 geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setAttribute('position',new THREE.BufferAttribute(v,3));geo.setIndex(idx);
 return geo;
}
function shapePanel(geo,{radius,half,height,cap}){
 const p=geo.attributes.position,uv=geo.attributes.uv;
 for(let i=0;i<p.count;i++){
  const u=uv.getX(i),v=uv.getY(i),h=(u-.5)*2,θ=h*half;
  const cut=cap?Math.max(0,(Math.abs(h)-.65)*.22):Math.max(0,Math.abs(h)-.58)*.28;
  const rr=radius+(cap?Math.sin(v*Math.PI)*.15:0);
  p.setXYZ(i,Math.sin(θ)*rr, (v-.5)*(height-cut)*(cap?.91:1),Math.cos(θ)*rr);
 }
 p.needsUpdate=true;
 geo.computeVertexNormals();
 geo.computeBoundingSphere();
}
function panelMaterial(THREE,color,edgeFade){
 return new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:THREE.DoubleSide,
  transparent:true,depthWrite:false,toneMapped:false,uniforms:{
  wardColor:{value:new THREE.Color(color)},wardAge:{value:0},wardFade:{value:0},
  wardImpact:{value:0},wardContact:{value:new THREE.Vector2(.5,.52)},wardFadeEdges:{value:edgeFade}
 }});
}
export function createFrontWardVisual({THREE,parent,heightScale=1,color=0xf7b457}){
 const geometry=panelGeometry(THREE);
 shapePanel(geometry,{radius:.89*heightScale,half:FRONT_WARD_HALF_ANGLE,height:1.16*heightScale,cap:true});
 const material=panelMaterial(THREE,color,.05);
 const node=new THREE.Mesh(geometry,material);
 node.name='N’Dah · setor angular frontal';
 node.position.y=1.12*heightScale;node.renderOrder=6;node.visible=false;parent.add(node);
 const u=material.uniforms;
 return {
  mesh:node,
  present(yaw,elapsed,remaining){
   node.visible=true;node.rotation.y=yaw;
   u.wardAge.value=elapsed/1000;
   u.wardFade.value=THREE.MathUtils.smoothstep(elapsed,0,110)*THREE.MathUtils.smoothstep(remaining,0,148);
  },
  hit(angle,height,ratio){
   u.wardImpact.value=clamp(ratio,0,1);
   if(Number.isFinite(angle))u.wardContact.value.set(clamp(angle/FRONT_WARD_HALF_ANGLE*.5+.5,0,1),clamp(.5+height/(1.16*heightScale),0,1));
  },
  hide(){node.visible=false;u.wardFade.value=0;u.wardImpact.value=0;},
  dispose(){node.removeFromParent();geometry.dispose();material.dispose();}
 };
}

export function createDuelBoundaryImpact({THREE,scene}){
 const entries=Array.from({length:4},()=>{
  const geometry=panelGeometry(THREE,12,4),material=panelMaterial(THREE,0xffe7a9,.45);
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='Duelo · painel temporário de contato na borda';
  mesh.visible=false;mesh.renderOrder=7;scene.add(mesh);
  return {mesh,geometry,material,age:Infinity};
 });
 const lifetime=1.62;
 function strike({center,radius,point,color=0xffe7a9}={}){
  if(![center?.x,center?.y,center?.z,point?.x,point?.z,radius].every(Number.isFinite)||radius<=.15)return false;
  const dx=point.x-center.x,dz=point.z-center.z,atRadius=Math.hypot(dx,dz);
  if(atRadius<.001)return false;
  const slot=entries.reduce((a,b)=>a.age>=b.age?a:b);
  const half=Math.min(Math.PI*.24,.64/radius);
  const y=Number.isFinite(point.y)?point.y-center.y:.95;
  shapePanel(slot.geometry,{radius,half,height:1.38,cap:false});
  slot.mesh.position.set(center.x,center.y+Math.max(.72,Math.min(y,1.44)),center.z);
  slot.mesh.rotation.y=Math.atan2(dx,dz);
  slot.mesh.visible=true;slot.age=0;
  const u=slot.material.uniforms;
  u.wardColor.value.set(color);u.wardAge.value=0;u.wardFade.value=.75;u.wardImpact.value=1;
  u.wardContact.value.set(.5,clamp(.5+(center.y+y-slot.mesh.position.y)/1.38,.05,.95));
  return true;
 }
 return {
  strike,
  update(dt){
   if(!Number.isFinite(dt)||dt<=0)return;
   for(const slot of entries){
    if(!slot.mesh.visible)continue;
    slot.age+=dt;
    if(slot.age>=lifetime){slot.mesh.visible=false;continue;}
    const u=slot.material.uniforms;
    u.wardAge.value=slot.age;
    u.wardFade.value=(.75+.25*THREE.MathUtils.smoothstep(slot.age,0,.09))*(1-THREE.MathUtils.smoothstep(slot.age,.29,lifetime));
    u.wardImpact.value=1-THREE.MathUtils.smoothstep(slot.age,0,.94);
   }
  },
  dispose(){for(const {mesh,geometry,material} of entries){mesh.removeFromParent();geometry.dispose();material.dispose();}}
 };
}
