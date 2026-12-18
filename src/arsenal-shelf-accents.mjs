import {loadTerracottaMini,placeTerracottaMini} from './terracotta-mini-family.mjs?v=terracotta-family-01';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// Shelf-only reuse of the existing approved Vinish weapons and mini L'MUN.
// Native rolls follow library.js; clay reuses the wax-lump visual grammar
// from inventory.js, not its item logic. All objects remain decorative.
const paths={
  staff:'rune-staff-vinish.glb',blade:'khopesh-vinish.glb'
};
const sourceCache=new Map();

export function mountArsenalShelfAccents(THREE,arsenal,y,materials){
  const group=new THREE.Group();
  group.name='Arsenal · acervo e bancada de argila (somente visual)';
  arsenal.add(group);const loader=new GLTFLoader();
  const matte=(color,roughness=.9)=>new THREE.MeshStandardMaterial({color,roughness});
  const paper=matte(0xd9bd84),rolledEdge=matte(0x9f754b),cord=matte(0x694334);
  const clay=matte(0xa75f43,.95),innerClay=matte(0x88503c,.97),slate=matte(0x565248);
  const shape={
    roll:new THREE.CylinderGeometry(.051,.051,1,10),
    edge:new THREE.CylinderGeometry(.055,.055,.015,10),
    knot:new THREE.CylinderGeometry(.054,.054,.014,8),
    plank:new THREE.BoxGeometry(1,1,1),
    clay:new THREE.IcosahedronGeometry(1,2),chip:new THREE.IcosahedronGeometry(1,1),
    dish:new THREE.CylinderGeometry(.13,.10,.058,12),
  };
  const verts=shape.clay.attributes.position;
  for(let i=0;i<verts.count;i++){
    const x=verts.getX(i),h=verts.getY(i),z=verts.getZ(i);
    const r=1+.08*Math.sin(7*x+4*z)*Math.cos(7*h-2*x);
    verts.setXYZ(i,x*r,Math.max(-.72,h*r),z*r);
  }
  // Keep the smooth vertex normals of the rounded donor geometry.
  function put(name,geometry,mat,x,h,z,parent=group){
    const mesh=new THREE.Mesh(geometry,mat);mesh.name=name;
    mesh.position.set(x,h,z);mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  function box(name,mat,x,h,z,w,th,d){
    const m=put(name,shape.plank,mat,x,h,z);m.scale.set(w,th,d);return m;
  }
  function scroll(x,h,z,length,angle){
    const roll=new THREE.Group();roll.name='Papiro enrolado · amarração de couro';
    roll.position.set(x,h+.056,z);roll.rotation.set(Math.PI/2,0,angle);group.add(roll);
    put('Papiro',shape.roll,paper,0,0,0,roll).scale.y=length;
    for(const dir of [-1,1])put('Borda enrolada',shape.edge,rolledEdge,0,dir*length*.5,0,roll);
    for(const dir of [-1,1])put('Atadura',shape.knot,cord,0,dir*.018,0,roll);
  }
  const west=-24.15,east=-16.39,rackLow=y+.43,rackMid=y+1.52,rackHigh=y+2.40;
  for(const spec of [[west+.06,rackMid,18.98,.55,.06],[west-.12,rackMid,19.40,.61,-.14],
    [west+.08,rackMid,19.73,.46,.08],[west-.09,rackLow,21.73,.63,.16],[west+.13,rackLow,21.77,.49,-.06],
    [east+.08,rackHigh,21.91,.51,.06]])scroll(...spec);
  for(const [floor,z,height] of [[rackHigh,19.81,.105],[rackHigh,20.73,.315],[rackMid,21.07,.126],[rackMid,21.84,.301]]){
    box('Apoio de cedro sob a peça',materials.wood,west-.01,floor+height*.5,z,.086,height,.090);
    box('Berço de metal do acervo',materials.brass,west-.01,floor+height,z,.165,.025,.091);
  }
  box('Bandeja de cedro · base de trabalho',materials.wood,east-.01,rackMid+.032,19.37,.56,.064,.94);
  box('Laje de modelagem levemente encharcada',slate,east-.09,rackMid+.083,19.23,.31,.04,.42);
  const lump=put('Argila úmida para fabricar shabtis',shape.clay,clay,east-.10,rackMid+.173,19.21);
  lump.scale.set(.143,.102,.169);lump.rotation.y=.63;
  for(const [dx,dz,s] of [[.07,.11,.04],[-.07,.09,.045],[-.03,-.12,.030]]){
    const chip=put('Retalho de argila',shape.chip,innerClay,east-.10+dx,rackMid+.112,19.21+dz);
    chip.scale.set(s,.44*s,s*.9);
  }
  const cup=put('Tigela rasa · água para modelagem',shape.dish,innerClay,east+.05,rackMid+.096,19.54);
  cup.rotation.z=-.02;
  const water=put('Água na tigela',new THREE.CylinderGeometry(.115,.115,.009,12),matte(0x475e58,.27),east+.05,rackMid+.127,19.54);
  water.rotation.z=-.02;
  box('Estilete de junco',paper,east-.15,rackMid+.114,19.51,.018,.022,.26).rotation.y=.28;
  for(const [h,z] of [[rackMid,21.85],[rackMid,22.18],[rackLow,20.19]]){
    box('Calço de ânfora reaproveitado para miniatura',materials.wood,east-.04,h+.021,z,.19,.042,.177);
  }

  const donors=Object.entries(paths).map(([key,path])=>{
    if(!sourceCache.has(key)){
      const url=new URL('../assets/models/'+path,import.meta.url);
      sourceCache.set(key,loader.loadAsync(url.href).catch(err=>{sourceCache.delete(key);console.warn('[Arsenal acervo]',path,err);return null;}));
    }
    return sourceCache.get(key);
  });
  function fit(source,{name,x,h,z,long,length,yaw=0,tilt=0,twist=0}){
    if(!source)return;
    const model=source.scene.clone(true);

    const fixed=new THREE.Group();fixed.add(model);
    fixed.updateMatrixWorld(true);
    const raw=new THREE.Box3().setFromObject(model),size=raw.getSize(new THREE.Vector3());
    if(raw.isEmpty()||!Number.isFinite(size.length()))return;
    if(long){
      const major=size.y>=size.x&&size.y>=size.z?new THREE.Vector3(0,1,0):
        size.x>=size.z?new THREE.Vector3(1,0,0):new THREE.Vector3(0,0,1);
      const axis=new THREE.Vector3(0,Math.cos(tilt),Math.sin(tilt));
      fixed.quaternion.setFromUnitVectors(major,axis);
      if(twist)fixed.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis,twist));
    }else fixed.rotation.y=yaw;
    const scale=length/(long?Math.max(size.x,size.y,size.z):size.y);fixed.scale.setScalar(scale);
    fixed.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(fixed),center=box.getCenter(new THREE.Vector3());
    fixed.position.set(x-center.x,h-box.min.y,z-center.z);
    fixed.name=name;
    fixed.traverse(node=>{if(node.isMesh){node.receiveShadow=true;node.castShadow=false;}});
    group.add(fixed);return fixed;
  }
  group.userData.shelfReady=false;
  void Promise.all([...donors,loadTerracottaMini().catch(err=>{console.warn('[Arsenal terracota]',err);return null;})]).then(([staff,blade,mini])=>{
    if(!group.parent)return;
    fit(staff,{name:'Cajado egípcio de pedra azul · exposição A',x:west,h:rackHigh,z:20.34,long:true,length:1.40,tilt:1.29,twist:.35});
    fit(staff,{name:'Cajado egípcio de pedra azul · exposição B',x:west-.02,h:rackLow,z:19.94,long:true,length:1.36,tilt:1.48,twist:-.35});
    fit(blade,{name:'Khopesh egípcio · lâmina em repouso',x:west,h:rackMid+.025,z:21.50,long:true,length:1.09,tilt:1.16,twist:1.32});
    for(const [h,z,yaw,length] of [[rackMid,21.85,-1.22,.266],[rackMid,22.18,-1.54,.238],[rackLow,20.19,-1.40,.218]]){
      if(mini){
        const figure=placeTerracottaMini(THREE,mini,length);
        const stand=new THREE.Group();stand.name='Shabti de terracota em miniatura';
        stand.position.set(east-.04,h+.042,z);
        stand.rotation.y=yaw;stand.add(figure);group.add(stand);
      }
    }
    group.userData.shelfReady=Boolean(staff&&blade&&mini);
  });
  return group;
}
