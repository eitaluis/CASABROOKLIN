const asset=new URL('../assets/models/horus-ara-original-hands.glb',import.meta.url).href;
// Avatar donor geometry from the actual existing Ara Powerlifter silhouette.
// Remap skin indices and bind vertices to Carter; no separately aimed props.
function fittedHand(T,source,target,side,material){
 const g=source.geometry,pos=g.attributes.position,idx=g.attributes.skinIndex,weight=g.attributes.skinWeight;
 const targetIndices=new Map(target.skeleton.bones.map((b,i)=>[b.name.toLowerCase(),i]));
 const names=source.skeleton.bones.map(b=>b.name.toLowerCase());
 const watch=names.map(n=>new RegExp(side+'hand(?:thumb|index|middle|ring|pinky|[0-9]|$)').test(n));
 const finger=names.map(n=>new RegExp(side+'hand(?:thumb|index|middle|ring|pinky)').test(n));
 const remapped=names.map(n=>targetIndices.get(n)??targetIndices.get(side+'hand'));
 const bindFromWorld=target.bindMatrix.clone().invert();
 const bindPairs=names.map((n,i)=>{
  const dest=remapped[i];
  if(dest===undefined)return null;
  return bindFromWorld.clone()
    .multiply(target.skeleton.boneInverses[dest].clone().invert())
    .multiply(source.skeleton.boneInverses[i]).multiply(source.bindMatrix);
 });
 const p=new T.Vector3(),q=new T.Vector3(),mapped=new T.Vector3();
 const coords=[],weights=[],skins=[],metadata=[],origToLocal=new Int32Array(pos.count).fill(-1);
 const palm=new T.Vector3(),wrist=new T.Vector3(),tip=new T.Vector3();
 let cp=0,cw=0,ct=0;
 for(let i=0;i<pos.count;i++){
  let grip=0,digit=0;
  for(let j=0;j<4;j++){
   const joint=idx.getComponent(i,j),a=weight.getComponent(i,j);
   if(watch[joint])grip+=a;
   if(finger[joint])digit+=a;
  }
  if(grip<.025)continue;
  p.fromBufferAttribute(pos,i);mapped.set(0,0,0);
  let total=0;
  const joints=[],wv=[];
  for(let j=0;j<4;j++){
   const joint=idx.getComponent(i,j),a=weight.getComponent(i,j);
   const tf=bindPairs[joint];
   if(!tf||a<=0){joints.push(0);wv.push(0);continue;}
   q.copy(p).applyMatrix4(tf);
   mapped.addScaledVector(q,a);total+=a;
   joints.push(remapped[joint]);wv.push(a);
  }
  if(total<.001)continue;
  mapped.divideScalar(total);
  origToLocal[i]=metadata.length;metadata.push(grip);
  coords.push(mapped.x,mapped.y,mapped.z);skins.push(...joints);weights.push(...wv.map(w=>w/total));
  if(grip>.7&&digit<.5){palm.add(mapped);cp++;}
  if(grip<.77&&digit<.1){wrist.add(mapped);cw++;}
  if(digit>.72){tip.add(mapped);ct++;}
 }
 if(!cp||!cw||!ct)return null;
 palm.divideScalar(cp);wrist.divideScalar(cw);tip.divideScalar(ct);
 const axis=tip.sub(wrist),range=axis.length();axis.normalize();
 if(range<.01||range>.45)return null;
 const cutoff=[],read=i=>g.index?g.index.getX(i):i;
 for(let i=0,n=g.index?.count??pos.count;i<n;i+=3){
  const ids=[read(i),read(i+1),read(i+2)].map(x=>origToLocal[x]);
  if(ids.every(x=>x>=0)&&Math.max(...ids.map(x=>metadata[x]))>.14)cutoff.push(...ids);
 }
 if(cutoff.length<60)return null;
 const flow=[],delta=new T.Vector3();
 for(let i=0;i<metadata.length;i++){
  p.fromArray(coords,i*3);
  const along=q.copy(p).sub(wrist).dot(axis)/range;
  const fade=T.MathUtils.smoothstep(metadata[i],.05,.75)*T.MathUtils.smoothstep(along,.02,.39);
  delta.copy(p).sub(palm);
  const stretch=delta.dot(axis);
  // Remain close at wrist, then broaden over the actual donor knuckles.
  p.addScaledVector(delta.addScaledVector(axis,-.66*stretch),.46*fade);
  p.toArray(coords,i*3);
  flow.push(fade,along);
 }
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 geom.setAttribute('skinIndex',new T.Uint16BufferAttribute(skins,4));
 geom.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 geom.setAttribute('magicFlow',new T.Float32BufferAttribute(flow,2));
 geom.setIndex(cutoff);geom.computeVertexNormals();
 const mesh=new T.SkinnedMesh(geom,material);
 mesh.name='KHEFA · mão de Hórus '+side;mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=36;
 mesh.position.copy(target.position);mesh.quaternion.copy(target.quaternion);mesh.scale.copy(target.scale);
 mesh.bindMode=target.bindMode;mesh.bind(target.skeleton,target.bindMatrix);target.parent.add(mesh);
 return mesh;
}
export function createAvatarFists(T,root){
 const targets=[];root.traverse(m=>{if(!m.name.startsWith('KHEFA')&&m.isSkinnedMesh&&m.skeleton?.bones.some(b=>b.name==='RightHand'))targets.push(m);});
 // Clothing may reference the same rig; choose the actual skin primitive by
 // how many wrist/finger-weighted triangles it presents, not by draw order.
 function coverage(m){
  const p=m.geometry,ind=p.attributes.skinIndex,w=p.attributes.skinWeight,sk=m.skeleton.bones;
  const names=sk.map(b=>/(?:Left|Right)Hand/.test(b.name));
  let sum=0;for(let i=0,n=p.index?.count??ind.count;i<n;i++){const j=p.index?p.index.getX(i):i;
   for(let k=0;k<4;k++)if(names[ind.getComponent(j,k)])sum+=w.getComponent(j,k);}
  return sum;
 }
 const target=targets.map(m=>[m,coverage(m)]).sort((a,b)=>b[1]-a[1])[0]?.[0];
 const material=new T.ShaderMaterial({
  uniforms:{clock:{value:0},gain:{value:0}},transparent:true,depthWrite:false,toneMapped:false,
  side:T.FrontSide,blending:T.NormalBlending,
  vertexShader:`
   #include <common>
   #include <skinning_pars_vertex>
   attribute vec2 magicFlow;
   varying vec3 vN,vEye,vBind;varying vec2 vPower;
   void main(){
    #include <skinbase_vertex>
    #include <beginnormal_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec4 eye=modelViewMatrix*vec4(transformed,1.);
    vN=normalize(normalMatrix*objectNormal);vEye=normalize(-eye.xyz);
    vBind=position;vPower=magicFlow;
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   uniform float clock,gain; varying vec3 vN,vEye,vBind;varying vec2 vPower;
   void main(){
    float depth=clamp(abs(dot(normalize(vN),normalize(vEye))),0.,1.);
    float edge=pow(1.-depth,1.5);
    float veil=.5+.5*sin(vPower.y*12.-clock*7.+sin(vBind.x*51.+vBind.z*34.)*.66);
    float thread=pow(.5+.5*sin(vBind.y*47.+vBind.x*36.-vBind.z*65.-clock*8.),8.);
    vec3 gold=mix(vec3(.77,.24,.028),vec3(1.,.78,.40),clamp(edge*.73+veil*.40+thread*.2,0.,1.));
    float a=gain*vPower.x*(.15+edge*.25+veil*.11+thread*.11);
    if(!gl_FrontFacing) a*=.43;
    gl_FragColor=vec4(gold,a);
   }`
 });
 let meshes=[],loading=null;
 function warm(){
  if(meshes.length===2)return Promise.resolve(true);
  if(!target)return Promise.resolve(false);
  return loading??=import('three/addons/loaders/GLTFLoader.js').then(({GLTFLoader})=>new GLTFLoader().loadAsync(asset)).then(data=>{
   let body=null;data.scene.traverse(m=>{if(m.isSkinnedMesh&&!body)body=m;});
   if(!body)return false;
   meshes=['left','right'].map(side=>fittedHand(T,body,target,side,material)).filter(Boolean);
   if(meshes.length===2)return true;
   for(const m of meshes){m.removeFromParent();m.geometry.dispose();}meshes=[];return false;
  }).catch(()=>false).finally(()=>loading=null);
 }
 return {warm,get count(){return meshes.length;},set(active,t,gain){
   material.uniforms.clock.value=t;material.uniforms.gain.value=gain;
   for(const mesh of meshes)mesh.visible=active&&target.visible;
 }};
}
