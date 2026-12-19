// Purely decorative opaque boxes, batched by material, visibility role and
// local cell. Each box keeps its original transform and material/UVs.
export const HALL_DISTANT_FEATURE = /^(?:janela|friso|rebaixo|quebra-sol|beiral|cornija|marcação de faixa|pilastra vertical da fachada|embasamento de cantaria|escada vertical de incêndio|corrimão da escada de incêndio|patamar de escada de incêndio|guarda-corpo .*escada de incêndio)/i;

export function createStaticBoxBatches(THREE, root, {cellSize=32}={}) {
  const batches = new Map();
  const matrix=new THREE.Matrix4(), pos=new THREE.Vector3(), scale=new THREE.Vector3(), rotation=new THREE.Quaternion();
  function enqueue(name,position,size,material,castShadow) {
    if (!material?.uuid||material.transparent||material.opacity!==1||material.wireframe||
        !size.every(part=>Number.isFinite(part)&&part>0)||Math.max(...size)>cellSize) return false;
    const hallDetail=HALL_DISTANT_FEATURE.test(name);
    const cell=position.map((axis,index)=>index===1?0:Math.floor(axis/cellSize)).join(':');
    const key=[material.uuid,cell,Boolean(castShadow),hallDetail].join('/');
    if(!batches.has(key))batches.set(key,{material,castShadow,hallDetail,cell,entries:[]});
    batches.get(key).entries.push({position,size,name});
    return true;
  }
  function flush() {
    if(!batches.size)return;
    const geometry=new THREE.BoxGeometry(1,1,1);
    for(const {material,castShadow,hallDetail,cell,entries} of batches.values()) {
      const mesh=new THREE.InstancedMesh(geometry,material,entries.length);
      mesh.name='Waterfront decorative boxes '+cell;
      mesh.userData.hallDistantFeature=hallDetail;
      mesh.castShadow=Boolean(castShadow);mesh.receiveShadow=true;
      entries.forEach(({position,size},i)=>{
        matrix.compose(pos.fromArray(position),rotation,scale.fromArray(size));mesh.setMatrixAt(i,matrix);
      });
      mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingSphere();
      mesh.computeBoundingBox();
      root.add(mesh);
    }
    batches.clear();
  }
  return {enqueue,flush};
}
