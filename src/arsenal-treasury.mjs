import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
/**
 * Arsenal composition: a work zone off the arrival axis, collections by
 * height and a lit destination. Historic scribal toolkit reference:
 * https://www.metmuseum.org/art/collection/search/550397
 * Existing house palette and native geometry only.
 */
export function mountArsenalTreasury(T,room,y,material,colliders){
 const root=new T.Group();root.name='Arsenal · oficina e tesouraria de calcário';room.add(root);
 const {cedar,wood,stone,brass}=material;
 const mat=(color,roughness=.93,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const trim=mat(0x9b7856),recess=mat(0x554537),lime=mat(0xc9ad83),tile=mat(0x3a5550);
 const papyrus=mat(0xe0c389),ink=mat(0x413024),clay=mat(0xaa6848),iron=mat(0x775a3e,.55,.28);
 const warm=new T.MeshBasicMaterial({color:0xffc170});
 const back=room.getObjectByName('Arsenal • parede posterior');
 const wallUrl=new URL('../assets/textures/arsenal/sandstone_blocks_05_diff_1k.jpg',import.meta.url);
 if(back?.isMesh){
   // Preserve every existing wall collider/mesh; the texture only affects this room's back face.
   new T.TextureLoader().load(wallUrl.href,map=>{
     map.colorSpace=T.SRGBColorSpace;
     map.wrapS=map.wrapT=T.RepeatWrapping;
     map.repeat.set(3.05,1.20);
     map.anisotropy=4;
     const material=back.material.clone();
     material.map=map;material.color.setHex(0xf9ebd4);material.roughness=.98;
     material.needsUpdate=true;
     back.material=material;back.userData.stoneSource='Poly Haven Sandstone Blocks 05 · CC0';
   },undefined,error=>console.warn('[arenito do Arsenal]',error));
 }
 const boxG=new T.BoxGeometry(),pinG=new T.CylinderGeometry(1,1,1,8),bowlG=new T.CylinderGeometry(1,.76,1,16);
 const rockG=new T.IcosahedronGeometry(1,2);
 const p=rockG.attributes.position;
 for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i),g=1+.11*Math.cos(a*8+b*6)*Math.sin(c*4);
    p.setXYZ(i,a*g,Math.max(-.65,b*g),c*g);}
 const mesh=(n,g,m,x,h,z,w,d,l)=>{
   const o=new T.Mesh(g,m);o.name=n;o.position.set(x,y+h,z);o.scale.set(w,d,l);o.receiveShadow=true;root.add(o);return o;
 };
 const box=(n,m,x,h,z,w,d,l)=>mesh(n,boxG,m,x,h,z,w,d,l);
 const cylinder=(n,m,x,h,z,r,d,g=pinG)=>mesh(n,g,m,x,h,z,r,d,r);
 const solid=(x,h,z,w,height,d)=>colliders.push({minX:x-w/2,maxX:x+w/2,minY:y+h-height/2,maxY:y+h+height/2,minZ:z-d/2,maxZ:z+d/2});
 const wx=-21.79,wz=20.23;
 // No piece enters x[-20.49,-17.89], the continuous 2.60 m aisle.
 box('Bancada de cedro e calcário · tampo',lime,wx,.97,wz,1.32,.12,2.36);
 box('Bancada · faixa de cedro',cedar,wx,.79,wz,1.23,.24,2.19);
 for(const dz of [-.84,.84]){
   box('Cavalete maciço da oficina',wood,wx,.40,wz+dz,.83,.80,.20);
   box('Sapatas da oficina',trim,wx,.075,wz+dz,.98,.15,.36);
 }
 box('Travessa baixa do cavalete',wood,wx,.38,wz,.21,.12,1.60);
 solid(wx,.51,wz,1.32,1.02,2.36);
 // Actual tray, roll, reed, shallow bowls and handwork, not empty decorative surface.
 box('Pano para amassar argila',tile,wx-.06,1.031,wz-.52,.72,.012,.59).rotation.y=-.08;
 mesh('Argila marcada para modelagem',rockG,clay,wx-.16,1.115,wz-.54,.132,.117,.18).rotation.y=.53;
 mesh('Argila separada · porção menor',rockG,clay,wx+.07,1.078,wz-.40,.077,.059,.065).rotation.y=.83;
 cylinder('Tigela baixa de cerâmica',clay,wx+.35,1.07,wz-.89,.108,.092,bowlG);
 cylinder('Nível de água para amassar',tile,wx+.35,1.116,wz-.89,.094,.009);
 const page=box('Folha aberta de papiro',papyrus,wx+.04,1.035,wz+.43,.54,.010,.66);
 page.rotation.y=.14;
 for(let i=0;i<6;i++)box('Marcas de tinta no papiro',ink,wx+.04,1.043,wz+.21+i*.075,.29+(i%3)*.023,.002,.009).rotation.y=.13;
 const rolled=cylinder('Rolo de papiro em uso',papyrus,wx-.39,1.102,wz+.80,.058,.50);
 rolled.rotation.x=Math.PI/2;
 box('Paleta com fendas de tinta',cedar,wx+.44,1.048,wz+.49,.10,.044,.43);
 for(const [dz,c] of [[.36,ink],[.46,clay]])cylinder('Pigmento da paleta',c,wx+.44,1.073,wz+dz,.030,.012);
 box('Pena de junco',trim,wx+.31,1.052,wz+.73,.016,.021,.30).rotation.y=-.24;
 // Freestanding low/high rack after the east wall collection, never in the main aisle.
 const rx=-16.77,rz=23.15;
 for(const dy of [.22,.94,1.61])box('Estante livre · níveis de exposição',cedar,rx,dy,rz,1.34,.10,.60);
 for(const dx of [-.60,.60])box('Montante livre de cedro',wood,rx+dx,.91,rz,.082,1.83,.54);
 for(const [x,h,r] of [[rx-.31,.27,.15],[rx+.15,.27,.20],[rx+.33,.99,.12]]){
  cylinder('Jarro de cerâmica para pigmentos',clay,x,h+.19,rz,r,.37,bowlG);
  cylinder('Borda escura do jarro',ink,x,h+.386,rz,r*.77,.027);
 }
 for(const dx of [-.32,.01]){
  const r=cylinder('Papiros de reserva',papyrus,rx+dx,1.03,rz,.042,.39);r.rotation.x=Math.PI/2;
 }
 solid(rx,.91,rz,1.34,1.82,.60);
 // Applied limestone frames create real shadow reveals inside the old back wall.
 for(const x of [-22.67,-19.19,-16.86]){
  const hero=x===-19.19,w=hero?2.30:1.28,h=hero?2.33:1.74,base=hero?.64:.86;
  const z=24.14,depth=.35;
  const crownY=base+h;
  box('Nicho · fundo de calcário sombreado',recess,x,base+h*.5,24.34,w,h,.10);
  for(const side of [-1,1]){
   box('Nicho · ombreira',lime,x+side*(w/2+.095),base+h*.5,z,.19,h+.18,depth);
   box('Nicho · junta interna',trim,x+side*(w/2-.025),base+h*.50,24.16,.05,h,.09);
  }
  box('Nicho · prateleira de calcário',lime,x,base-.05,z,w+.42,.15,.48);
  box('Nicho · vergadura profunda',lime,x,crownY+.03,z,w+.43,.23,.48);
  box('Nicho · cornija de calcário',trim,x,crownY+.19,z-.027,w+.54,.11,.54);
  for(const side of [-1,1]){
   const px=x+side*(w*.5+.21);
   cylinder('Coluna baixa · plinto',trim,px,base+.06,z-.19,.116,.13,bowlG);
   cylinder('Coluna · fuste egípcio',lime,px,base+h*.50,z-.194,.088,h-.20,bowlG);
   cylinder('Coluna · anel de faiança',tile,px,crownY-.19,z-.194,.099,.047);
   cylinder('Coluna · capitel em gola',lime,px,crownY-.093,z-.194,.127,.13,bowlG);
  }
  box('Nicho · faixa de faiança',tile,x,crownY+.06,z-.251,w+.18,.125,.032);
  for(const dx of [-.38,.38])box('Nicho · fixação discreta de bronze',brass,x+dx,crownY-.16,24.245,.15,.07,.17);
  box('Nicho · luz âmbar oculta',warm,x,crownY-.17,24.15,w-.25,.02,.015);
  const light=new T.PointLight(0xffac57,hero?5.1:2.75,hero?4.0:2.2,2);
  light.name='Luz de nicho sem sombra dinâmica';light.position.set(x,y+crownY-.28,23.86);root.add(light);
  solid(x,base+h*.5,24.19,w+.44,h+.3,.48);
  if(hero){
    box('Placa central · vitrine de materiais',tile,x,base+1.05,24.20,.92,1.37,.13);
    box('Placa central · topo bronze',brass,x,base+1.75,24.135,1.13,.10,.06);
    box('Placa central · base bronze',brass,x,base+.34,24.135,1.13,.10,.06);
    // Reuse the existing in-game eye emblem, not a new external texture.
    const label=new T.Mesh(new T.PlaneGeometry(.71,.78),new T.MeshBasicMaterial({transparent:true,color:0xead09a,opacity:.83,depthWrite:false}));
    label.name='Olho de Hórus · emblema do acervo';label.position.set(x,y+base+1.03,24.098);label.rotation.y=Math.PI;
    label.visible=false;root.add(label);
    new T.TextureLoader().load(new URL('../assets/decor/game-icons/eye-of-horus.svg',import.meta.url).href,
      map=>{map.colorSpace=T.SRGBColorSpace;label.material.map=map;label.material.needsUpdate=true;label.visible=true;},
      undefined,()=>{});
  }else{
    const vessel=cylinder('Ânfora baixa de armazenagem',clay,x,base+.31,z,.23,.54,bowlG);vessel.rotation.y=.09;
    cylinder('Pescoço da ânfora',iron,x,base+.60,z,.112,.15,bowlG);
    cylinder('Boca da ânfora',clay,x,base+.69,z,.14,.045);
  }
 }
 const packingAt=root.children.length;
 // Nested transport sleeves keep backup papyrus dry; rest them on the actual
 // lower/upper cedar levels instead of suspending props at an inferred height.
 for(const [dy,offset] of [[.43,-.77],[1.52,.49]]){
   box('Berço em U para papiros de treino · base',cedar,-23.99,dy+.022,20.39+offset,.45,.044,.83);
   for(const side of [-1,1])box('Berço em U para papiros · batente',iron,-23.99,dy+.085,20.39+offset+side*.397,.43,.126,.035);
   for(const [j,dz] of [-.245,-.085,.075,.235].entries()){
     const roll=cylinder('Papiro armazenado no berço',papyrus,-23.99,dy+.105,20.39+offset+dz,.051+j*.004,.37+j*.010);
     roll.rotation.z=Math.PI/2+.035*(j%2?1:-1);
     const tie=cylinder('Cinta de couro do papiro',iron,-23.98,dy+.105,20.39+offset+dz,.054+j*.004,.028);
     tie.quaternion.copy(roll.quaternion);
   }
 }
 // Lower east rack holds a removable tray of shaped wax and seal rings.
 box('Caixa de porções de cera · base encaixada na prateleira',cedar,-16.36,.451,20.56,.45,.042,.92);
 for(const side of [-1,1]){
   box('Caixa de porções de cera · parede longa',wood,-16.36+side*.202,.488,20.56,.042,.07,.92);
   box('Caixa de porções de cera · parede curta',wood,-16.36,.488,20.56+side*.438,.37,.07,.042);
 }
 for(let i=0;i<3;i++){
   const wax=mesh('Cera separada para shabti · porção pronta',rockG,papyrus,-16.35,.517,20.56+(i-1)*.245,.084,.054,.091);
   wax.rotation.y=i*.63;
   cylinder('Selo de bronze sobressalente',iron,-16.46,.515,20.67+(i-1)*.245,.033,.045);
 }
 // Draw each packing material once, while individual prop names remain inspectable.
 const packing=root.children.slice(packingAt);
 const packingMaterials=new Map();
 for(const obj of packing){
   obj.updateMatrix();
   if(!packingMaterials.has(obj.material))packingMaterials.set(obj.material,[]);
   packingMaterials.get(obj.material).push(obj);
 }
 for(const [mat,propMeshes] of packingMaterials){
   const parts=propMeshes.map(o=>(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrix));
   const merged=mergeGeometries(parts);parts.forEach(g=>g.dispose());
   if(!merged)continue;
   const bundle=new T.Mesh(merged,mat);bundle.name='Acervo embalado · lote de material';
   bundle.userData.props=propMeshes.map(m=>m.name);bundle.receiveShadow=true;
   root.remove(...propMeshes);root.add(bundle);
 }
 // Two high angled wall mounts reuse the approved Vinish displays.
 const loader=new GLTFLoader();
 for(const side of [-1,1]){
   const x=side<0?-24.40:-16.08,z=side<0?21.85:19.60;
   const w=box('Rampa alta de exposição · cedro',wood,x,2.75,z,.12,.49,1.24);
   w.rotation.x=side*.31;
   for(const dx of [-1,1]){
     const rail=box('Trilho alto de exposição · friso de bronze',brass,x-side*.071,2.75+dx*.149,z,.045,.036,1.04);
     rail.rotation.x=side*.31;
   }
   const file=side<0?'khopesh-vinish.glb':'rune-staff-vinish.glb';
   void loader.loadAsync(new URL('../assets/models/'+file,import.meta.url).href).then(({scene:object})=>{
     if(!root.parent)return;
     const holder=new T.Group();holder.name=side<0?'Arsenal · khopesh no expositor alto':'Arsenal · cajado no expositor alto';
     holder.add(object);holder.updateMatrixWorld(true);
     const size=new T.Box3().setFromObject(holder).getSize(new T.Vector3());
     const major=size.y>=size.x&&size.y>=size.z?new T.Vector3(0,1,0):size.x>=size.z?new T.Vector3(1,0,0):new T.Vector3(0,0,1);
     const axis=new T.Vector3(0,side*.36,1).normalize();
     holder.quaternion.setFromUnitVectors(major,axis);
     if(side<0)holder.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,Math.PI*.58));
     holder.scale.setScalar((side<0?.79:1.04)/Math.max(size.x,size.y,size.z));
     holder.updateMatrixWorld(true);
     const center=new T.Box3().setFromObject(holder).getCenter(new T.Vector3());
     holder.position.set(x-side*.12-center.x,y+2.75-center.y,z-center.z);
     holder.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
     root.add(holder);
     if(side>0){
       // Reuse the exact already loaded Vinish staff, not a new download or repeated texture.
       // This working rack is against the east wall, behind the main aisle.
       const cradleX=-16.39,cradleZ=21.98;
       box('Cajados de reserva · base perfurada de cedro',cedar,cradleX,.445,cradleZ,.47,.028,.71);
       box('Cajados de reserva · apoio superior de cedro',wood,cradleX,1.52,cradleZ,.13,.066,.72);
       for(const [i,slot] of [-.22,.203].entries()){
         const spare=new T.Group();spare.name='Cajado reserva Vinish · assentado no suporte';
         spare.add(object.clone(true));spare.updateMatrixWorld(true);
         spare.quaternion.setFromUnitVectors(major,new T.Vector3(.13,1,i===0?-.04:.07).normalize());
         spare.scale.setScalar((i===0?1.39:1.19)/Math.max(size.x,size.y,size.z));
         spare.updateMatrixWorld(true);
         const fit=new T.Box3().setFromObject(spare),mid=fit.getCenter(new T.Vector3());
         spare.position.set(cradleX-mid.x,y+.466-fit.min.y,cradleZ+slot-mid.z);
         root.add(spare);
       }
     }
   }).catch(error=>console.warn('[acervo inclinado]',error));
 }
 void loader.loadAsync(new URL('../assets/models/arsenal/quaternius-chest-closed.glb',import.meta.url).href).then(({scene:source})=>{
   if(!root.parent)return;
   for(const [x,z,width,direction] of [[-23.50,23.50,.72,Math.PI*.06],[-17.54,23.61,.70,Math.PI*.11]]){
     const chest=source.clone(true);chest.name='Baú de madeira · Quaternius CC0';chest.rotation.y=direction;
     chest.updateMatrixWorld(true);
     const dim=new T.Box3().setFromObject(chest).getSize(new T.Vector3());
     chest.scale.setScalar(width/dim.x);chest.updateMatrixWorld(true);
     const b=new T.Box3().setFromObject(chest),c=b.getCenter(new T.Vector3());
     chest.position.set(x-c.x,y-b.min.y,z-c.z);
     chest.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=false;}});
     root.add(chest);
     const fit=b.getSize(new T.Vector3());solid(x,fit.y*.5,z,fit.x,fit.y,fit.z);
   }
 }).catch(error=>console.warn('[baús do Arsenal]',error));
 return root;
}
