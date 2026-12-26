// Minimum Three.js FLOAT RGBA array texture allocation, without row padding.
function minMorphBytes(g, vertices){
 const m=g.morphAttributes??{}, a=m.position??m.normal??m.color;
 return vertices*(m.color?3:m.normal?2:m.position?1:0)*(a?.length??0)*16;
}
function traits(from,to){
 if(from.name!==undefined)to.name=from.name;
 if(from.usage!==undefined)to.setUsage?.(from.usage);
 if(from.gpuType!==undefined)to.gpuType=from.gpuType;
 return to;
}
function rows(array,stride,ids){
 if(!ArrayBuffer.isView(array)||!array.BYTES_PER_ELEMENT||!Number.isSafeInteger(stride)||stride<1)throw Error('Unsupported skin buffer');
 const out=new array.constructor(ids.length*stride);
 for(let i=0;i<ids.length;i++)out.set(array.subarray(ids[i]*stride,(ids[i]+1)*stride),i*stride);
 return out;
}
export function compactIOSIndexedSkin(T,g){
 const n=g?.attributes?.position?.count,index=g?.index;
 if(!Number.isSafeInteger(n)||n<1||!index?.array||index.itemSize!==1||index.isInterleavedBufferAttribute||index.normalized)return null;
 const source=index.array;
 if(!(source instanceof Uint8Array||source instanceof Uint16Array||source instanceof Uint32Array))return null;
 const table=new Int32Array(n);table.fill(-1);
 const ids=[],mapped=new source.constructor(source.length);
 for(let i=0;i<source.length;i++){
   const k=source[i];if(k>=n)return null;
   if(table[k]<0){table[k]=ids.length;ids.push(k);}
   mapped[i]=table[k];
 }
 if(!ids.length||ids.length===n)return null;
 try{
   const interleaved=new Map(),attributes=new Map();
   const copy=a=>{
     if(attributes.has(a))return attributes.get(a);
     if(a.count!==n||a.isGLBufferAttribute||a.isInstancedBufferAttribute||a.data?.isInstancedInterleavedBuffer)throw Error('Unsupported skin attribute');
     let out;
     if(a.isInterleavedBufferAttribute){
       let d=interleaved.get(a.data);
       if(!d){d=traits(a.data,new T.InterleavedBuffer(rows(a.data.array,a.data.stride,ids),a.data.stride));interleaved.set(a.data,d);}
       out=new a.constructor(d,a.itemSize,a.offset,a.normalized);
     }else if(a.isBufferAttribute)out=new a.constructor(rows(a.array,a.itemSize,ids),a.itemSize,a.normalized);
     else throw Error('Unsupported skin attribute');
     if(out.count!==ids.length||out.itemSize!==a.itemSize||out.normalized!==a.normalized||Boolean(out.isFloat16BufferAttribute)!==Boolean(a.isFloat16BufferAttribute))throw Error('Attribute representation changed');
     traits(a,out);attributes.set(a,out);return out;
   };
   const compact=new T.BufferGeometry();
   compact.setIndex(traits(index,new index.constructor(mapped,1,false)));
   for(const [name,a] of Object.entries(g.attributes))compact.setAttribute(name,copy(a));
   for(const [name,as] of Object.entries(g.morphAttributes))compact.morphAttributes[name]=as.map(copy);
   compact.morphTargetsRelative=g.morphTargetsRelative;
   for(const {start,count,materialIndex} of g.groups)compact.addGroup(start,count,materialIndex);
   compact.setDrawRange(g.drawRange.start,g.drawRange.count);
   compact.boundingBox=g.boundingBox?.clone()??null;compact.boundingSphere=g.boundingSphere?.clone()??null;
   compact.name=g.name;compact.userData={...g.userData};
   return {geometry:compact,beforeVertices:n,afterVertices:ids.length,beforeMorphBytes:minMorphBytes(g,n),afterMorphBytes:minMorphBytes(g,ids.length)};
 }catch{return null;}
}
export function compactIOSSkinnedMeshes(T,root,{includeHidden=false}={}){
 const byGeometry=new WeakMap();
 const stats={geometries:0,meshes:0,beforeVertices:0,afterVertices:0,beforeMorphBytes:0,afterMorphBytes:0};
 (includeHidden?root.traverse.bind(root):root.traverseVisible.bind(root))(mesh=>{
   const g=mesh.geometry;
   if(!mesh.isSkinnedMesh||!g)return;
   if(!byGeometry.has(g)){
     const r=compactIOSIndexedSkin(T,g);byGeometry.set(g,r);
     if(r){stats.geometries++;for(const key of ['beforeVertices','afterVertices','beforeMorphBytes','afterMorphBytes'])stats[key]+=r[key];}
   }
   const r=byGeometry.get(g);if(r){mesh.geometry=r.geometry;stats.meshes++;}
 });
 return stats;
}
