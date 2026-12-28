// Approved original 3D fire-prison ring and bounded spark pool. No unapproved solar assets are loaded.
const TAU=Math.PI*2;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const fireVert=`
uniform float uTime,uGrow,uRadius,uHeight,uSeed;
varying vec2 vUv;
varying vec3 vLocal;
void main(){
 vUv=uv;vec3 p=position;
 float spin=atan(p.z,p.x);
 float rattle=sin(spin*11.0-uTime*4.1+uSeed)+.5*sin(spin*23.0+uTime*2.8+uSeed);
 p.xz*=uRadius*(1.0+.035*rattle*sin(uv.y*4.7));
 float tip=.77+.14*sin(spin*9.0-uTime*4.3)+.07*sin(spin*23.0+uTime*4.7);
 p.y=(p.y+.5)*uHeight*uGrow*tip;
 vLocal=p;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const fireFrag=`
uniform float uTime,uOpacity,uSeed;
varying vec2 vUv;varying vec3 vLocal;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){return .56*noise(p)+.27*noise(p*2.1)+.12*noise(p*4.21)+.05*noise(p*8.2);}
void main(){
 float y=vUv.y;vec2 p=vec2(vUv.x*31.+uSeed,y*4.1-uTime*1.8);
 float f=fbm(p+vec2(fbm(p*.7)*3.0,0.0));float height=fbm(vec2(vUv.x*24.+uSeed,uTime*.9));
 float body=smoothstep(.25,.63,f+.21*(1.-y));float crown=1.-smoothstep(height*.36+.48,height*.42+.72,y);
 float edge=body*crown;float bright=clamp((f-.19)*2.2*(1.-.56*y),0.,1.);
 vec3 color=mix(vec3(.83,.045,.003),vec3(1.,.34,.014),bright);
 color=mix(color,vec3(1.0,.91,.44),smoothstep(.51,.91,bright));
 float alpha=edge*(.94-.36*y)*uOpacity;
 if(alpha<.015)discard;
 gl_FragColor=vec4(color*1.35,alpha);
}`;
const createWallMat=(T,seed,opacity)=>new T.ShaderMaterial({vertexShader:fireVert,fragmentShader:fireFrag,uniforms:{uTime:{value:0},uHeight:{value:2.7},uRadius:{value:1.75},uGrow:{value:0},uOpacity:{value:opacity},uSeed:{value:seed}},side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false});
export function createFireSpecialVfx({T,scene,mobile=false,reducedMotion=()=>false,onExposure=()=>{}}){
 const root=new T.Group();root.name='Especiais de fogo · somente visual';scene.add(root);
 const cap=mobile?1:2,pool=[],active=new Map(),dummy=new T.Object3D();
 const circleGeo=new T.CylinderGeometry(1,1,1,mobile?56:96,mobile?6:10,true);
 const ringGeo=new T.RingGeometry(.965,1.035,mobile?44:72);
 const debrisGeo=new T.IcosahedronGeometry(1,0);
 function make(){
  const group=new T.Group();root.add(group);group.visible=false;
  const ring=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xff9e33,transparent:true,opacity:0,side:T.DoubleSide,toneMapped:false,depthWrite:false}));ring.rotation.x=-Math.PI/2;group.add(ring);
  const walls=[new T.Mesh(circleGeo,createWallMat(T,.3,.84)),new T.Mesh(circleGeo,createWallMat(T,7.2,.62))];walls.forEach(w=>{w.visible=false;group.add(w);});walls[0].renderOrder=1;walls[1].renderOrder=2;
  const sparks=new T.InstancedMesh(debrisGeo,new T.MeshBasicMaterial({color:0xffaa42,transparent:true,opacity:.92,toneMapped:false}),mobile?24:58);sparks.count=0;sparks.visible=false;sparks.frustumCulled=false;sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(sparks);
  const light=new T.PointLight(0xff9b36,0,12,2);group.add(light);
  const r={group,ring,walls,sparks,light,point:new T.Vector3(),age:0};pool.push(r);return r;
 }
 function hide(r){r.ring.visible=false;r.walls.forEach(w=>w.visible=false);r.sparks.visible=false;r.light.intensity=0;}
 function free(r){active.delete(r.id);hide(r);r.group.visible=false;r.id=null;}
 function borrow(id){let r=active.get(id);if(r)return r;r=pool.find(x=>x.id==null);if(!r&&pool.length<cap)r=make();if(!r){r=[...active.values()][0];free(r);}r.id=id;r.group.visible=true;r.age=0;r.stage='charge';active.set(id,r);return r;}
 function event(phase,e){
  if(!e?.id||e.spell!=='fire-prison')return;
  if(phase==='charge'){const r=borrow(e.id);r.spell=e.spell;r.zone=e.zone;r.stage='charge';r.point.copy(e.point);r.radius=e.radius;return;}
  const r=active.get(e.id);if(!r)return;
  if(phase==='cancel'){free(r);return;}if(phase==='end'){r.stage='end';r.endAge=0;return;}
  if(phase==='release'){r.stage='release';r.age=0;r.point.copy(e.point);r.radius=e.radius;r.warning=e.warning;r.duration=e.duration;r.height=e.height;}
 }
 const rand=i=>{const f=Math.sin(i*78.233+11.13)*43758.5453;return f-Math.floor(f);};
 function sparks(r,point,age,radius,blast=false){
  const n=r.sparks.instanceMatrix.count;for(let i=0;i<n;i++){
   const a=TAU*rand(i+15),phase=blast?age:(age*1.2+rand(i+41))%1.0;
   const rad=blast?radius*(.12+phase*(.65+rand(i+2)*.52)):radius*(.96+.09*Math.sin(phase*6+i));
   const y=blast?Math.max(.04,phase*(2.9+rand(i+5)*2.6)-phase*phase*3.1):phase*(2.4+rand(i+5)*.60);
   dummy.position.set(point.x+Math.cos(a)*rad,point.y+y,point.z+Math.sin(a)*rad);
   dummy.rotation.set(a,phase*6,i);const size=(.025+.032*rand(i+7))*(blast?1-smooth(age/1.45):1-smooth(phase));dummy.scale.set(size,size*(blast?2.8:4.5),size);dummy.updateMatrix();r.sparks.setMatrixAt(i,dummy.matrix);
  }r.sparks.count=n;r.sparks.visible=true;r.sparks.instanceMatrix.needsUpdate=true;
 }
 function prison(r){
  const t=r.age,p=r.point,rad=r.radius,warning=r.warning??.85,duration=r.duration??6.65;
  r.ring.visible=true;r.ring.position.copy(p).y+=.035;r.ring.scale.setScalar(rad);r.ring.material.opacity=(t<warning?.82*(.5+.5*Math.sin(t*8)):.42)*(1-smooth((t-(duration-.45))/.45));
  const grow=smooth((t-warning)/.30),fade=1-smooth((t-(warning+duration-.42))/.42);if(grow<=0)return;
  for(let i=0;i<r.walls.length;i++){const w=r.walls[i];w.position.copy(p);w.visible=true;const u=w.material.uniforms;u.uTime.value=t*(i?1.12:1.0);u.uRadius.value=rad+(i?-.12:.14);u.uHeight.value=r.height*(i?.87:1.08);u.uGrow.value=grow;u.uOpacity.value=fade*(i?.59:.88);}
  sparks(r,p,t,rad);r.light.position.copy(p).y+=1.2;r.light.intensity=reducedMotion()?0:8*grow*fade;
 }
 function update(dt,zone){const d=Math.min(.12,Math.max(0,dt||0));for(const r of [...active.values()]){if(r.zone!==zone){free(r);continue;}r.age+=d;hide(r);if(r.stage==='end'){r.endAge+=d;if(r.endAge>.10)free(r);continue;}if(r.stage==='charge'){r.light.position.copy(r.point).y+=1;r.light.intensity=reducedMotion()?0:2.5*smooth(r.age/.3);continue;}prison(r);}onExposure(1);}
 return {prepare(){return (pool[0]??make()).group;},event,update,clear(){for(const r of [...active.values()])free(r);onExposure(1);},status:()=>({exposure:1,pool:pool.length,active:[...active.values()].map(r=>({id:r.id,spell:r.spell,stage:r.stage,age:r.age,wall:r.walls.filter(w=>w.visible).length,sparks:r.sparks.visible?r.sparks.count:0}))})};
}
