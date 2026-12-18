import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const file=new URL('../assets/models/arsenal/quaternius-shield-round.glb',import.meta.url);
let source;
export function mountArsenalShield(THREE,arsenal,floorY){
  // Fits completely inside the existing east rack collision envelope.
  // Does not create a collider, interaction, inventory item, or new doorway.
  const mount=new THREE.Group();
  mount.name='Arsenal · escudo redondo decorativo de Quaternius';
  mount.position.set(-16.52,floorY+1.84,21.18);
  mount.rotation.y=-Math.PI/2;
  arsenal.add(mount);
  if(file.protocol==='file:')return mount;
  source??=new GLTFLoader().loadAsync(file.href).catch(err=>{source=null;console.warn('[escudo decorativo]',err);return null;});
  source.then(gltf=>{
    if(!gltf||!mount.parent)return;
    const shield=gltf.scene.clone(true);
    shield.scale.setScalar(.32);
    shield.traverse(node=>{
      if(!node.isMesh)return;
      node.receiveShadow=true;
      const tune=base=>{
        if(!/steel/i.test(base.name))return base;
        const mat=base.clone();
        mat.color.lerp(new THREE.Color(0x947961),.27);
        mat.roughness=.62;mat.metalness=.22;return mat;
      };
      node.material=Array.isArray(node.material)?node.material.map(tune):tune(node.material);
    });
    mount.add(shield);
  });
  return mount;
}
