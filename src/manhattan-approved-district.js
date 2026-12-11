import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const freeze=Object.freeze;
export const APPROVED_BUILDINGS=freeze({
  brick:freeze({title:'Brick Building With Water Tower',slug:'brick-building-with-water-tower',
    halfX:12.952,halfZ:11.952,height:36.961,triangles:2230}),
  limestone:freeze({title:'Limestone Office Building',slug:'limestone-office-building',
    halfX:14.952,halfZ:14.952,height:60.665,triangles:362})
});
// Front façades face the East River. Keep the low flight lane between the
// blocks and retain the current transverse street and shoreline untouched.
const lots=freeze([
  freeze({kind:'brick',x:620,z:31,scale:.98}),
  freeze({kind:'limestone',x:674,z:99,scale:.91}),
  freeze({kind:'brick',x:652,z:25,scale:.94}),
  freeze({kind:'limestone',x:683,z:24,scale:.90}),
  freeze({kind:'brick',x:633,z:98,scale:.96}),
  freeze({kind:'brick',x:714,z:36,scale:.91}),
]);
const GROUND_Y=-.048, PADDING=.04;

export const MANHATTAN_CITY_SOLIDS=freeze(lots.map(l=>{
  const config=APPROVED_BUILDINGS[l.kind], wx=config.halfX*l.scale+PADDING, wz=config.halfZ*l.scale+PADDING;
  return freeze({minX:l.x-wx,maxX:l.x+wx,minY:GROUND_Y-.01,
    maxY:GROUND_Y+config.height*l.scale+PADDING,minZ:l.z-wz,maxZ:l.z+wz});
}));

const shareable=new Set(['paving','paving_normal','earth','earth_normal','concrete',
  'concrete_normal','roofm','roofm_normal']);
function shareTextures(scene,cache) {
  const handled=new Set();
  scene.traverse(node=>{
    if(!node.isMesh)return;
    for(const mat of Array.isArray(node.material)?node.material:[node.material]){
      if(handled.has(mat))continue;
      handled.add(mat);
      for(const prop of ['map','normalMap']){
        const t=mat[prop];
        if(!t||!shareable.has(t.name))continue;
        // The named eight JPEG pairs were verified byte-for-byte identical;
        // don't share if the GLB requests a different color/sampler/UV setting.
        const key=[t.name,prop,t.colorSpace,t.mapping,t.channel,t.flipY,t.wrapS,t.wrapT,
          t.magFilter,t.minFilter,t.repeat.x,t.repeat.y,t.offset.x,t.offset.y,t.rotation].join('|');
        if(cache.has(key))mat[prop]=cache.get(key);
        else cache.set(key,t);
      }
    }
  });
}

export function createApprovedManhattanDistrict({THREE,waterfront}) {
  const group=new THREE.Group();
  group.name='Orla de Manhattan · primeiros quarteirões';
  group.visible=false;
  waterfront.add(group);
  const box=new THREE.Box3(),pivot=new THREE.Object3D();
  const localBounds=new THREE.Box3();
  let pending=false,ready=false,failed=false,batches=0;
  function buildPrototype(source,kind) {
    const meshes=[], world=new Map();
    source.updateMatrixWorld(true);
    box.setFromObject(source,true);
    const center=box.getCenter(new THREE.Vector3());
    const base=new THREE.Matrix4().makeTranslation(-center.x,-box.min.y,-center.z);
    source.traverse(node=>{
      if(!node.isMesh)return;
      if(node.isSkinnedMesh||node.isInstancedMesh||Array.isArray(node.material))throw Error('malha fora do GLB aprovado');
      meshes.push(node);world.set(node,new THREE.Matrix4().multiplyMatrices(base,node.matrixWorld));
    });
    const selected=lots.map((l,index)=>({...l,index})).filter(l=>l.kind===kind);
    const contains=(r,b)=>b.min.x>=r.minX&&b.max.x<=r.maxX&&b.min.y>=r.minY&&b.max.y<=r.maxY&&b.min.z>=r.minZ&&b.max.z<=r.maxZ;
    const matrices=selected.map(l=>{
      pivot.position.set(l.x,GROUND_Y,l.z);
      pivot.rotation.y=-Math.PI/2;
      pivot.scale.setScalar(l.scale);
      pivot.updateMatrix();
      const assembled=pivot.matrix.clone().multiply(base);
      localBounds.copy(box).applyMatrix4(assembled);
      if(!contains(MANHATTAN_CITY_SOLIDS[l.index],localBounds))throw Error('GLB mudou de tamanho em Manhattan');
      return pivot.matrix.clone();
    });
    return meshes.map(node=>{
      const mesh=new THREE.InstancedMesh(node.geometry,node.material,matrices.length);
      mesh.name=kind+' · '+(node.name||'fachada');
      for(let i=0;i<matrices.length;i++)mesh.setMatrixAt(i,matrices[i].clone().multiply(world.get(node)));
      mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingBox();mesh.computeBoundingSphere();
      // Keep the existing shadow budget; originals remain unchanged.
      mesh.castShadow=false;mesh.receiveShadow=false;
      return mesh;
    });
  }
  let requested=false;
  async function load() {
    requested=true;pending=true;
    try {
      const loader=new GLTFLoader();
      const cache=new Map(), all=[];
      for(const [kind,spec] of Object.entries(APPROVED_BUILDINGS)){
        const src=new URL('../assets/models/manhattan/'+spec.slug+'.glb',import.meta.url).href;
        const {scene}=await loader.loadAsync(src);
        shareTextures(scene,cache);
        all.push(...buildPrototype(scene,kind));
      }
      for(const mesh of all)group.add(mesh);
      batches=all.length;
      ready=true;
    } catch(error) {
      failed=true;
      console.warn('[Brooklyn] Não foi possível carregar os quarteirões aprovados de Manhattan.',error);
    } finally {pending=false;}
  }
  return {
    update(hull){
      const x=hull?.x??-Infinity;
      if(!requested&&x>360)void load();
      group.visible=ready&&(x>410||(group.visible&&x>365));
    },
    status:()=>({requested,pending,ready,failed,batches,visible:group.visible})
  };
}
