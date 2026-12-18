// Expand only Carter's own bind-space hand vertices. The duplicate keeps
// precisely his skeleton, weights and current animation; no glove asset.
export function createHorusHandGlow(T,root){
 const material=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
  uniforms:{clock:{value:0},gain:{value:0}},
  vertexShader:`
    #include <common>
    #include <skinning_pars_vertex>
    attribute vec3 magicOffset; attribute vec2 magicFlow;
    varying vec2 vFlow;
    void main(){
      #include <skinbase_vertex>
      #include <begin_vertex>
      transformed+=magicOffset*(.82+.18*sin(magicFlow.y*3.14));
      #include <skinning_vertex>
      vFlow=magicFlow;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.0);
    }`,
  fragmentShader:`
    uniform float clock; uniform float gain; varying vec2 vFlow;
    void main(){
      float pulse=.5+.5*cos(vFlow.y*13.0-clock*6.);
      float soft=pow(pulse,2.5);
      vec3 hue=mix(vec3(1.,.40,.045),vec3(1.,.81,.46),soft);
      gl_FragColor=vec4(hue,gain*vFlow.x*(.11+.31*soft));
    }`
 });
 const shells=[],buckets=[];
 root.traverse(m=>{if(m.isSkinnedMesh)buckets.push(m);});
 for(const mesh of buckets){
  const g=mesh.geometry,skin=g.getAttribute('skinIndex'),w=g.getAttribute('skinWeight'),p=g.getAttribute('position');
  if(!skin||!w||!p)continue;
  const names=mesh.skeleton.bones.map(b=>b.name.toLowerCase());
  const flow=new Float32Array(p.count*2),offset=new Float32Array(p.count*3);
  const point=new T.Vector3(),rel=new T.Vector3();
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
    const mask=T.MathUtils.smoothstep(share,.11,.84)*T.MathUtils.smoothstep(q,.07,.45)*
     (1-.7*T.MathUtils.smoothstep(q,.88,1.52));
    if(mask<=flow[i*2])continue;
    flow[i*2]=mask;flow[i*2+1]=q;
    rel.copy(point).sub(palm).multiplyScalar(.16*mask);
    rel.clampLength(0,radius*.125).toArray(offset,i*3);
   }
  }
  const indices=[],read=i=>g.index?g.index.getX(i):i;
  for(let i=0,n=g.index?.count??p.count;i<n;i+=3){
   const a=read(i),b=read(i+1),c=read(i+2);
   if(Math.max(flow[a*2],flow[b*2],flow[c*2])>.01)indices.push(a,b,c);
  }
  if(!indices.length)continue;
  const geom=new T.BufferGeometry();
  for(const key of ['position','skinIndex','skinWeight'])geom.setAttribute(key,g.getAttribute(key));
  geom.setAttribute('magicOffset',new T.BufferAttribute(offset,3));
  geom.setAttribute('magicFlow',new T.BufferAttribute(flow,2));
  geom.setIndex(indices);
  const copy=new T.SkinnedMesh(geom,material);
  copy.name='KHEFA · expansão da mão de Carter';copy.visible=false;copy.frustumCulled=false;copy.renderOrder=35;
  copy.position.copy(mesh.position);copy.quaternion.copy(mesh.quaternion);copy.scale.copy(mesh.scale);
  copy.bindMode=mesh.bindMode;copy.bind(mesh.skeleton,mesh.bindMatrix);mesh.parent.add(copy);shells.push({copy,mesh});
 }
 return {count:shells.length,set(active,t,opacity){
  material.uniforms.clock.value=t;material.uniforms.gain.value=opacity;
  shells.forEach(({copy,mesh})=>{copy.visible=active&&mesh.visible;});
 }};
}
