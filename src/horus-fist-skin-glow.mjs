// Expand only Carter's own bind-space hand vertices. The duplicate keeps
// precisely his skeleton, weights and current animation; no glove asset.
export function createHorusHandGlow(T,root){
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,toneMapped:false,
  uniforms:{clock:{value:0},gain:{value:0},leftPalm:{value:new T.Vector3()},rightPalm:{value:new T.Vector3()}},
  vertexShader:`
    #include <common>
    #include <skinning_pars_vertex>
    attribute vec3 magicOffset; attribute vec3 magicFlow;
    uniform vec3 leftPalm,rightPalm;
    varying vec2 vFlow;
    varying vec3 vBind,vEye,vNormalView;
    void main(){
      #include <skinbase_vertex>
      #include <beginnormal_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      transformed+=magicOffset;
      #include <skinning_vertex>
      vec3 palm=mix(leftPalm,rightPalm,magicFlow.z);
      // Scale the already-posed hand, not the bones. A power shell 3x
      // across keeps the real fist at its center and still follows every finger.
      float skinScale=1.0+2.0*smoothstep(.03,.68,magicFlow.x);
      transformed=palm+(transformed-palm)*skinScale;
      vec4 eye=modelViewMatrix*vec4(transformed,1.0);
      vFlow=magicFlow.xy;vBind=position;vEye=-eye.xyz;
      vNormalView=normalMatrix*objectNormal;
      gl_Position=projectionMatrix*eye;
    }`,
  fragmentShader:`
    uniform float clock; uniform float gain; varying vec2 vFlow;
    varying vec3 vBind,vEye,vNormalView;
    void main(){
      float facing=max(dot(normalize(vNormalView),normalize(vEye)),0.);
      float edge=pow(1.-facing,1.50);
      float strand=.5+.5*sin(vBind.x*128.+vBind.y*112.+vBind.z*94.-clock*9.+1.75*sin(vBind.y*86.-vBind.z*52.+clock*2.));
      float filament=pow(strand,9.);
      float pulse=.5+.5*sin(vFlow.y*16.-clock*7.);
      // Broad honey-gold fill plus a bright, legible rim. Keep the
      // face-on fill transparent so Carter's real hand still reads.
      float hot=clamp(edge*.92+filament*.37+pulse*.14,0.,1.);
      vec3 gold=mix(vec3(1.05,.58,.075),vec3(1.40,1.12,.55),hot);
      float alpha=gain*vFlow.x*min(.95,.46+.38*edge+.11*filament+.06*pulse);
      gl_FragColor=vec4(gold,alpha);
    }`
 });
 const shells=[],buckets=[];
 root.traverse(m=>{if(m.isSkinnedMesh)buckets.push(m);});
 for(const mesh of buckets){
  const g=mesh.geometry,skin=g.getAttribute('skinIndex'),w=g.getAttribute('skinWeight'),p=g.getAttribute('position'),nrm=g.getAttribute('normal');
  if(!skin||!w||!p||!nrm)continue;
  const names=mesh.skeleton.bones.map(b=>b.name.toLowerCase());
  const flow=new Float32Array(p.count*3),offset=new Float32Array(p.count*3);
  const point=new T.Vector3(),rel=new T.Vector3(),normal=new T.Vector3();
  for(const side of ['left','right']){
   const members=names.map(n=>new RegExp(side+'hand(?:thumb|index|middle|ring|pinky|[0-9]|$)').test(n));
   const digits=names.map(n=>new RegExp(side+'hand(?:thumb|index|middle|ring|pinky)').test(n));
   if(!members.some(Boolean))continue;
   const size=p.count,shares=new Float32Array(size);
   const palm=new T.Vector3(),wrist=new T.Vector3(),fingers=new T.Vector3();
   let np=0,nw=0,nf=0;
   for(let i=0;i<size;i++){
    let share=0,digit=0;
    for(let j=0;j<4;j++){
     const bone=skin.getComponent(i,j),weight=w.getComponent(i,j);
     if(members[bone])share+=weight;
     if(digits[bone])digit+=weight;
    }
    shares[i]=share;
    if(share<.08)continue;
    point.fromBufferAttribute(p,i);
    if(share>.66){palm.add(point);np++;}
    if(share<.71&&digit<.12){wrist.add(point);nw++;}
    if(digit>.7){fingers.add(point);nf++;}
   }
   if(!np)continue;
   palm.divideScalar(np);
   if(nw)wrist.divideScalar(nw);
   if(nf)fingers.divideScalar(nf);else fingers.copy(palm);
   // Wrist direction and scale are measured in the real bind geometry rather
   // than assumed from skeleton export world scale or a foreign hand mesh.
   const axis=fingers.clone().sub(wrist);
   const length=nw?axis.length():0;axis.normalize();
   let radius=0;
   for(let i=0;i<size;i++)if(shares[i]>.66){
    radius=Math.max(radius,point.fromBufferAttribute(p,i).distanceTo(palm));
   }
   for(let i=0;i<size;i++){
    const share=shares[i];if(share<.035)continue;
    point.fromBufferAttribute(p,i);
    const q=length>radius*.18?rel.copy(point).sub(wrist).dot(axis)/length:.5;
    const mask=T.MathUtils.smoothstep(share,.13,.86)*T.MathUtils.smoothstep(q,.09,.53);
    if(mask<=flow[i*3])continue;
    flow[i*3]=mask;flow[i*3+1]=q;flow[i*3+2]=side==='right'?1:0;
    rel.set(0,0,0);
    normal.fromBufferAttribute(nrm,i);
    // Keep the original knuckles/thumb and leave only a thin air gap.
    rel.addScaledVector(normal,radius*.012*mask);
    rel.clampLength(0,radius*.025).toArray(offset,i*3);
   }
  }
  const indices=[],read=i=>g.index?g.index.getX(i):i;
  for(let i=0,n=g.index?.count??p.count;i<n;i+=3){
   const a=read(i),b=read(i+1),c=read(i+2);
   if(Math.max(flow[a*3],flow[b*3],flow[c*3])>.01)indices.push(a,b,c);
  }
  if(!indices.length)continue;
  const geom=new T.BufferGeometry();
  // Store just the triangles of the two hands, not a copy of the entire body.
  const local=new Map(),original=[];
  const compact=indices.map(i=>{if(!local.has(i)){local.set(i,original.length);original.push(i);}return local.get(i);});
  for(const key of ['position','normal','skinIndex','skinWeight']){
   const src=g.getAttribute(key), data=key==='skinIndex'?new Uint16Array(original.length*4):new Float32Array(original.length*src.itemSize);
   original.forEach((v,i)=>{for(let j=0;j<src.itemSize;j++)data[i*src.itemSize+j]=src.getComponent(v,j);});
   geom.setAttribute(key,new T.BufferAttribute(data,src.itemSize));
  }
  geom.setAttribute('magicOffset',new T.Float32BufferAttribute(original.flatMap(i=>Array.from(offset.subarray(i*3,i*3+3))),3));
  geom.setAttribute('magicFlow',new T.Float32BufferAttribute(original.flatMap(i=>Array.from(flow.subarray(i*3,i*3+3))),3));
  geom.setIndex(compact);
  const copy=new T.SkinnedMesh(geom,material);
  copy.name='KHEFA · punho dourado de Carter';copy.visible=false;copy.frustumCulled=false;copy.renderOrder=35;
  copy.position.copy(mesh.position);copy.quaternion.copy(mesh.quaternion);copy.scale.copy(mesh.scale);
  copy.bindMode=mesh.bindMode;copy.bind(mesh.skeleton,mesh.bindMatrix);
  // Centers should be in each source SkinnedMesh's coordinate space.
  copy.material=material.clone();
  mesh.parent.add(copy);
  const bone=name=>mesh.skeleton.bones.find(b=>b.name.toLowerCase().endsWith(name));
  const palms=['left','right'].map(side=>[bone(side+'hand'),bone(side+'handmiddle2')]);
  shells.push({copy,mesh,palms});
 }
 const a=new T.Vector3(),b=new T.Vector3(),inv=new T.Matrix4();
 return {count:shells.length,set(active,t,opacity){
  for(const {copy,mesh,palms} of shells){
   copy.visible=active&&mesh.visible;
   if(!copy.visible)continue;
   mesh.updateWorldMatrix(true,false);
   inv.copy(mesh.matrixWorld).invert();
   const u=copy.material.uniforms;
   u.clock.value=t;u.gain.value=opacity;
   for(let i=0;i<2;i++){
    const [wrist,knuckle]=palms[i];
    if(!wrist)continue;
    wrist.getWorldPosition(a);
    if(knuckle)a.lerp(knuckle.getWorldPosition(b),.66);
    (i?u.rightPalm:u.leftPalm).value.copy(a).applyMatrix4(inv);
   }
  }
 }};

}
