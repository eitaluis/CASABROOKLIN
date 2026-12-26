// Sample the original skinned shoe/foot vertices near the actual bind sole.
// Cached once per existing model; no geometry edit and no per-frame full mesh scan.
export function createSoleContact(THREE,group){
  const p=new THREE.Vector3(),inverse=new THREE.Matrix4(),meshes=[];
  function update(){
    group.updateWorldMatrix(true,false);group.updateMatrixWorld(true);
    inverse.copy(group.matrixWorld).invert();
    for(const m of meshes)m.transform.multiplyMatrices(inverse,m.mesh.matrixWorld);
  }
  group.traverse(mesh=>{
    if(mesh.isSkinnedMesh&&mesh.geometry.attributes.position)
      meshes.push({mesh,count:mesh.geometry.attributes.position.count,transform:new THREE.Matrix4(),indices:[]});
  });
  update();
  let min=Infinity;
  // Stream the real vertices without retaining a JS object for each vertex.
  for(const m of meshes)for(let i=0;i<m.count;i++){
    m.mesh.getVertexPosition(i,p).applyMatrix4(m.transform);
    min=Math.min(min,p.y);
  }
  let size=0;
  for(const m of meshes){
    const bins=new Map();
    for(let i=0;i<m.count;i++){
      m.mesh.getVertexPosition(i,p).applyMatrix4(m.transform);
      if(p.y>=min+.025)continue;
      const id=Math.floor(p.x/.022)+':'+Math.floor(p.z/.022);
      if(!bins.has(id)||bins.get(id).y>p.y)bins.set(id,{i,y:p.y});
    }
    m.indices=Array.from(bins.values(),v=>v.i);size+=m.indices.length;
  }
  function localMinimum(){
    let y=Infinity;
    update();
    for(const m of meshes)for(const i of m.indices){
      m.mesh.getVertexPosition(i,p).applyMatrix4(m.transform);
      y=Math.min(y,p.y);
    }
    return y;
  }
  return {localMinimum, correction(limit=.12){
    const y=localMinimum();
    return Number.isFinite(y)?THREE.MathUtils.clamp(-y*group.scale.y,-limit,limit):0;
  },size};
}
