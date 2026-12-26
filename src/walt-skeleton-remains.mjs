// Separate the actual Duznot skin into rigid anatomical fragments at defeat.
// Geometry derives only from the approved existing model; no new asset fetch,
// procedural replacement skeleton, independent physics body or per-frame skin scan.
const digits=/thumb|index|middle|ring|pinky|finger/i;
export function skeletonPartName(name){
 const n=String(name).toLowerCase(),side=n.includes('left')?'left':n.includes('right')?'right':'';
 if(n.includes('jaw'))return 'jaw';
 if(n.includes('head'))return 'skull';
 if(n.includes('neck'))return 'neck';
 if(n.includes('chest'))return 'ribcage';
 if(n.includes('spine'))return 'spine';
 if(n.includes('hips'))return 'pelvis';
 if(side){
  if(digits.test(n)||n.includes('hand'))return side+'-hand';
  if(n.includes('shoulder')||n.includes('arm'))return side+'-upper-arm';
  if(n.includes('elbow'))return side+'-forearm';
  if(n.includes('leg'))return side+'-thigh';
  if(n.includes('knee'))return side+'-shin';
  if(n.includes('ankle')||n.includes('toe'))return side+'-foot';
 }
 return 'pelvis';
}
export function partitionSkeletonSkin(mesh){
 const g=mesh.geometry,si=g.getAttribute('skinIndex'),sw=g.getAttribute('skinWeight'),pos=g.getAttribute('position'),index=g.index;
 if(!si||!sw||!pos||!mesh.skeleton?.bones)return [];
 const groups=new Map(),parts=mesh.skeleton.bones.map(b=>skeletonPartName(b.name));
 const attr=(a,v,i)=> i===0?a.getX(v):i===1?a.getY(v):i===2?a.getZ(v):a.getW(v);
 const count=index?.count??pos.count;
 for(let f=0;f+2<count;f+=3){
  const tri=[0,1,2].map(k=>index?index.getX(f+k):f+k),votes=new Map();
  for(const v of tri)for(let k=0;k<4;k++){
   const p=parts[attr(si,v,k)],w=attr(sw,v,k);if(!p||w<=0)continue;votes.set(p,(votes.get(p)??0)+w);
  }
  const part=[...votes].sort((a,b)=>b[1]-a[1])[0]?.[0]??'pelvis';
  if(!groups.has(part))groups.set(part,[]);
  groups.get(part).push(...tri);
 }
 return [...groups.entries()].map(([part,indices])=>({part,indices}));
}
export function createSkeletonRemains(T,parent,model,body,{seed=0}={}){
 const root=new T.Group();root.name='Esqueleto · ossos separados';root.visible=false;parent.add(root);
 let source=null;model.traverse(n=>{if(n.isSkinnedMesh&&!source)source=n;});
 if(!source)return null;
 const ownMaterial=(Array.isArray(source.material)?source.material[0]:source.material).clone();
 const srcUv=source.geometry.getAttribute('uv'),sourceParts=partitionSkeletonSkin(source);
 const parts=sourceParts.map(({part,indices},i)=>{
  const geometry=new T.BufferGeometry(),verts=new Float32Array(indices.length*3);
  geometry.setAttribute('position',new T.BufferAttribute(verts,3).setUsage(T.DynamicDrawUsage));
  if(srcUv){const uv=new Float32Array(indices.length*2);for(let j=0;j<indices.length;j++){uv[j*2]=srcUv.getX(indices[j]);uv[j*2+1]=srcUv.getY(indices[j]);}geometry.setAttribute('uv',new T.BufferAttribute(uv,2));}
  const node=new T.Mesh(geometry,ownMaterial);node.name='Osso '+part;node.castShadow=false;node.receiveShadow=false;node.frustumCulled=false;root.add(node);
  const a=(i+seed*.77)*2.399963229728653,h=.35+(i%4)*.085;
  return {part,indices,geometry,verts,node,angle:a,scatter:h,initial:new T.Vector3(),landed:new T.Vector3(),q:new T.Quaternion(),axis:new T.Vector3(Math.cos(a),.32,Math.sin(a)).normalize()};
 });
 const p=new T.Vector3(),center=new T.Vector3(),mat=new T.Matrix4(),inv=new T.Matrix4();
 let state='hidden',elapsed=0,alpha=1;
 const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
 function begin(){
  root.position.copy(body.position);root.rotation.set(0,0,0);root.updateWorldMatrix(true,true);body.updateWorldMatrix(true,true);source.skeleton.update();
  inv.copy(root.matrixWorld).invert();mat.multiplyMatrices(inv,source.matrixWorld);
  for(const f of parts){
   center.set(0,0,0);
   for(let j=0;j<f.indices.length;j++){source.getVertexPosition(f.indices[j],p).applyMatrix4(mat);center.add(p);p.toArray(f.verts,j*3);}
   center.multiplyScalar(1/Math.max(1,f.indices.length));f.initial.copy(center);
   for(let j=0;j<f.verts.length;j+=3){f.verts[j]-=center.x;f.verts[j+1]-=center.y;f.verts[j+2]-=center.z;}
   f.geometry.getAttribute('position').needsUpdate=true;f.geometry.computeVertexNormals();f.geometry.computeBoundingBox();
   f.q.setFromAxisAngle(f.axis,1.45+(f.indices.length%13)*.12);
   // Find the actual rotated fragment's sole, not an approximate body height.
   let minY=Infinity;for(let j=0;j<f.verts.length;j+=3)minY=Math.min(minY,p.fromArray(f.verts,j).applyQuaternion(f.q).y);
   f.landed.set(center.x*.27+Math.cos(f.angle)*f.scatter,.018-minY,center.z*.27+Math.sin(f.angle)*f.scatter);
   f.node.position.copy(f.initial);f.node.quaternion.identity();
  }
  root.visible=true;state='collapse';elapsed=0;alpha=1;ownMaterial.opacity=1;ownMaterial.transparent=false;ownMaterial.depthWrite=true;
 }
 function reconstruct(){if(state!=='resting')return false;state='rebuild';elapsed=0;ownMaterial.opacity=1;ownMaterial.transparent=false;ownMaterial.depthWrite=true;return true;}
 function update(dt){
  if(!root.visible)return state;elapsed+=dt;
  if(state==='collapse'){
   const f=Math.min(1,elapsed/.67),q=smooth(f);
   for(const a of parts){a.node.position.copy(a.initial).lerp(a.landed,q);a.node.position.y+=Math.sin(f*Math.PI)*(.13+(a.scatter-.35)*.38);a.node.quaternion.identity().slerp(a.q,q);}
   if(f===1){state='resting';elapsed=0;}
  }else if(state==='rebuild'){
   // Gather different bones with a very short stagger, all converging on the
   // exact captured source pose. Reappearance is the actual skinned skeleton.
   parts.forEach((a,i)=>{const f=Math.max(0,Math.min(1,(elapsed-i*.012)/.82)),q=smooth(f);a.node.position.copy(a.landed).lerp(a.initial,q);a.node.position.y+=Math.sin(f*Math.PI)*.24;a.node.quaternion.copy(a.q).slerp(new T.Quaternion(),q);});
   if(elapsed>=.82+Math.max(0,parts.length-1)*.012){state='rebuilt';root.visible=false;}
  }
  return state;
 }
 function fade(value){alpha=Math.max(0,Math.min(1,value));ownMaterial.opacity=alpha;ownMaterial.transparent=alpha<.999;ownMaterial.depthWrite=alpha>=.999;if(alpha===0)hide();}
 function hide(){root.visible=false;state='hidden';elapsed=0;alpha=1;ownMaterial.opacity=1;ownMaterial.transparent=false;ownMaterial.depthWrite=true;}
 return {begin,update,reconstruct,fade,hide,root,snapshot:()=>({state,pieces:parts.length,visible:root.visible,alpha,parts:parts.map(p=>p.part)})};
}
