// One continuous third-floor wing; the hall variant keeps the existing stair flights.
export const BEDROOM_WING=Object.freeze({y:20.625,hallExit:14.94,entry:15.10,halfGate:.64, carterDoorZ:3.25, carterDoorX:18.40});
const w=BEDROOM_WING;
export function bedroomWingProximity(zone,p,touch,shown){
  if(zone!=='hall'||Math.abs(p.y-w.y)>.72||p.x<7.35||Math.abs(p.z)>5)return null;
  const hold=shown==='bedroom' ? .65 : 0;
  return {prepare:'bedroom',secondary:p.x>=(touch?9.2:8.55)-hold&&Math.abs(p.z)<=(touch?2.5:3.2)+hold?'bedroom':null};
}
export function bedroomWingLabel(p){
  if(p.x>=18.39){if(p.z>5.81)return 'QUARTO DE SADIE'; if(p.z< -6.89)return 'QUARTO DE HÓSPEDES 01';return 'QUARTO DE CARTER';}
  return p.x<16.30&&p.z<-12.68?'QUARTO DE HÓSPEDES 02':'ALA DOS QUARTOS';
}
export function buildBedroomWing({THREE,root,stone,wood,brass,plaster,colliders,groundSurfaces,walkablePlatforms,interactables=[],plaque}){
  const y=w.y, ceiling=3.22;
  const solidGeometry=new THREE.BoxGeometry(1,1,1);
  const batches=new Map();
  const linen=new THREE.MeshStandardMaterial({color:0xeee7da,roughness:.94});
  const accents=[0x284951,0x715b70,0x746047].map(color=>new THREE.MeshStandardMaterial({color,roughness:.91}));
  const lid=plaster.clone();lid.color.set(0xc5b496);lid.emissive.set(0x4d381f);lid.emissiveIntensity=.39;
  const amber=new THREE.MeshStandardMaterial({color:0xffe1a7,emissive:0xe5a653,emissiveIntensity:.47});
  function box(n,m,x,dy,z,dx,dySize,dz,solid=false){
    const o={name:n,visible:true,x,y:y+dy,z,dx,dy:dySize,dz};
    if(!batches.has(m))batches.set(m,[]);
    batches.get(m).push(o);
    if(solid)colliders.push({minX:x-dx/2,maxX:x+dx/2,minY:y+dy-dySize/2,maxY:y+dy+dySize/2,minZ:z-dz/2,maxZ:z+dz/2});
    return o;
  }
  const span=(n,m,x0,x1,z0,z1,dy,h,s)=>box(n,m,(x0+x1)/2,dy,(z0+z1)/2,x1-x0,h,z1-z0,s);
  function shell(name,m,x0,x1,z0,z1){
    const floor=new THREE.Mesh(solidGeometry,m);
    floor.name='Piso contínuo · '+name;floor.position.set((x0+x1)/2,y-.095,(z0+z1)/2);
    floor.scale.set(x1-x0,.19,z1-z0);floor.receiveShadow=true;root.add(floor);groundSurfaces.push(floor);
    walkablePlatforms.push({minX:x0,maxX:x1,minZ:z0,maxZ:z1,height:y});
    span('Forro · '+name,lid,x0,x1,z0,z1,ceiling,.15,true);
  }
  const wallX=(x,a,b)=>box('Parede da ala',plaster,x,ceiling/2,(a+b)/2,.16,ceiling,b-a,true);
  const wallZ=(z,a,b)=>box('Parede da ala',plaster,(a+b)/2,ceiling/2,z,b-a,ceiling,.16,true);
  function light(x,z,wide=false){box('Arandela da ala',brass,x,2.22,z,wide?.38:.12,.44,wide?.12:.38);box('Vidro âmbar',amber,x+(wide?0:.073),2.22,z+(wide?.073:0),wide?.31:.04,.36,wide?.04:.31);}
  function roomDoor(name,x,z,face){
    for(const side of [-1,1])box('Ombreira de nogueira',wood,x,1.39,z+side*.93,.24,2.78,.14,true);
    box('Verga de nogueira',wood,x,2.75,z,.24,.24,2.02,true);
    const hinge=new THREE.Group();
    hinge.name='Dobradiça · '+name;hinge.position.set(x,y,z-.86);root.add(hinge);
    const leaf=new THREE.Mesh(solidGeometry,wood);
    leaf.name='Folha de nogueira · '+name;leaf.scale.set(.125,2.62,1.72);leaf.position.set(0,1.33,.86);
    leaf.receiveShadow=true;hinge.add(leaf);
    const handle=new THREE.Mesh(solidGeometry,brass);
    handle.name='Puxador de bronze · '+name;handle.scale.set(.24,.07,.11);handle.position.set(0,1.12,1.44);hinge.add(handle);
    const barrier={minX:x-.089,maxX:x+.089,minY:y,maxY:y+2.65,minZ:z-.88,maxZ:z+.88};
    colliders.push(barrier);
    const openLeaf={minX:x+Math.min(0,face*1.72)-.06,maxX:x+Math.max(0,face*1.72)+.06,minY:y,maxY:y+2.65,minZ:z-.93,maxZ:z-.79};
    let opened=false;
    plaque(name,{x:x-face*.136,y:y+2.85,z,yaw:face>0?-Math.PI/2:Math.PI/2,width:1.70});
    interactables.push({
      name,kind:'door',zone:'bedroom',acousticMaterial:'wood',acousticState:()=>opened,
      position:new THREE.Vector3(x-face*.34,y+.73,z),radius:1.85,
      prompt:'E / INTERAGIR · '+name,isAvailable:()=>root.visible,
      onInteract(player){
        if(opened&&player&&Math.abs(player.x-x)<.62&&Math.abs(player.z-z)<1.15)
          return 'Afaste-se da soleira antes de fechar a porta.';
        opened=!opened;hinge.rotation.y=face*Math.PI/2*Number(opened);
        const from=opened?barrier:openLeaf,to=opened?openLeaf:barrier;
        const index=colliders.indexOf(from);if(index>=0)colliders.splice(index,1);
        if(!colliders.includes(to))colliders.push(to);
        return opened?'A porta abre para '+name.toLowerCase()+'.':'A porta está fechada.';
      }
    });
  }
  function furnish(name,x0,x1,z0,z1,accent,entryEast=false){
    const cx=(x0+x1)/2,cz=(z0+z1)/2;
    const bx=entryEast?x0+1.41:x1-1.41,bz=z0+1.68,facing=entryEast?-1:1;
    box('Estrado de nogueira · '+name,wood,bx,.25,bz,2.14,.46,1.66,true);
    for(const dx of [-.88,.88])for(const dz of [-.66,.66])box('Pé de nogueira · '+name,wood,bx+dx,.068,bz+dz,.16,.136,.16);
    box('Cabeceira · '+name,wood,bx+facing,.65,bz,.16,1.18,1.72);
    box('Colchão · '+name,linen,bx,.58,bz,2.08,.24,1.60);
    box('Colcha · '+name,accent,bx-facing*.27,.72,bz,1.46,.07,1.58);
    for(const dz of [-.43,.43])box('Travesseiro · '+name,linen,bx+facing*.71,.76,bz+dz,.44,.13,.63);
    box('Tapete · '+name,accent,cx,.008,cz,Math.min(2.85,x1-x0-1),1.6/100,2.11);
    const deskZ=z1-.5;
    box('Mesa de nogueira · '+name,wood,x1-2.10,.77,deskZ,1.70,.11,.61);
    for(const c of [-.71,.71])box('Base da mesa · '+name,wood,x1-2.10+c,.35,deskZ,.11,.70,.53);
    box('Colisão da mesa · '+name,wood,x1-2.1,.15,deskZ,1.70,.30,.61,true).visible=false;
    box('Caderno · '+name,accent,x1-2.16,.84,deskZ,.50,.05,.38);
    const chairX=entryEast?x1-2.34:x1-2.10, chairZ=deskZ-(entryEast?.49:.98);
    box('Assento estofado · '+name,accent,chairX,.47,chairZ,.43,.092,.44);
    for(const sideX of [-.15,.15])for(const sideZ of [-.15,.15])
      box('Pé de cadeira · '+name,wood,chairX+sideX,.217,chairZ+sideZ,.054,.434,.054);
    box('Encosto em linho · '+name,linen,chairX,.745,chairZ-.196,.37,.43,.08);
    for(const dx of [-.172,.172])box('Suporte do encosto · '+name,wood,chairX+dx,.69,chairZ-.196,.045,.49,.05);
    box('Cadeira · colisão · '+name,wood,chairX,.23,chairZ,.43,.46,.44,true).visible=false;
    box('Cômoda · '+name,wood,x0+.63,.43,z1-.75,.94,.86,.58,true);
    for(const h of [.23,.49,.72])box('Puxador da cômoda · '+name,brass,x0+.63,h,z1-1.056,.19,.04,.05);
    box('Lamparina de leitura · '+name,amber,x1-1.58,.99,deskZ,.14,.23,.14);
    light(x1-.28,cz);
  }
  shell('entrada',stone,14.43,15.56,-.92,.92);
  shell('cruzamento',stone,15.56,18.40,-1.22,1.22);
  shell('corredor norte',stone,16.15,18.40,-16.49,-1.22);
  shell('corredor sul',stone,16.15,18.40,1.22,11.41);
  box('Soleira nivelada de calcário · entrada do anexo',stone,14.47,-.035,0,.25,.071,1.78);
  box('Verga baixa de nogueira',wood,14.47,2.34,0,.18,.43,1.9,true);
  plaque('ALA DOS QUARTOS',{x:14.373,y:y+2.34,z:0,yaw:-Math.PI/2,width:1.73});
  plaque('GRANDE SALÃO',{x:15.17,y:y+2.65,z:0,yaw:Math.PI/2,width:1.58});
  for(const s of [-1,1]){wallZ(s*1.02,14.47,15.56);wallZ(s*1.22,15.56,16.15);}
  wallX(16.15,-12.70,-1.22);wallX(16.15,1.22,11.49);
  wallZ(-16.52,10.9,18.4);wallZ(11.48,16.15,31.32);
  // The doorway ends at a genuine hall wall. Turn right or left into the
  // long annex; the Carter suite has its own offset, closable side door.
  wallX(w.carterDoorX,-6.99,w.carterDoorZ-.86);
  wallX(w.carterDoorX,w.carterDoorZ+.86,7.36);wallX(18.40,9.14,11.42);
  wallX(18.40,-16.55,-10.33);wallX(18.40,-8.53,-6.94);
  wallX(16.15,-16.52,-15.42);wallX(16.15,-13.62,-12.70);
  roomDoor('QUARTO DE SADIE',18.40,8.25,1);
  roomDoor('HÓSPEDES 01',18.40,-9.43,1);
  roomDoor('HÓSPEDES 02',16.15,-14.52,-1);
  roomDoor('QUARTO DE CARTER',w.carterDoorX,w.carterDoorZ,1);
  box('Painel de nogueira do corredor',wood,18.246,1.14,0,.065,1.78,1.96);
  box('Faixa em bronze do corredor',brass,18.205,1.93,0,.028,.047,1.84);
  plaque('HÓSPEDES  ←  •  QUARTOS  →',{x:18.196,y:y+2.20,z:0,yaw:-Math.PI/2,width:1.93});
  box('Tapete corredor norte',accents[0],17.27,.012,-8.53,1.10,.025,13.2);
  box('Tapete corredor sul',accents[0],17.27,.012,6.22,1.10,.025,9.8);
  box('Tapete junto à entrada',accents[0],16.55,.012,0,1.9,.025,1.12);
  shell('Sadie',wood,18.40,31.32,5.87,11.41);
  wallX(31.32,5.78,11.49);
  furnish('Sadie',18.4,31.32,5.91,11.41,accents[1]);
  // Shared north wall is Carter’s existing south wall, with the original locked interdoor.

  plaque('PORTA PARA CARTER',{x:21.25,y:y+2.72,z:5.90,yaw:0,width:1.70});
  shell('hóspedes 01',wood,18.40,26.64,-16.49,-6.99);
  wallX(26.68,-16.55,-6.93);wallZ(-16.52,18.4,26.7);wallZ(-6.97,18.4,26.7);
  furnish('Hóspedes 01',18.4,26.64,-16.49,-6.99,accents[0]);

  shell('hóspedes 02',wood,10.94,16.15,-16.49,-12.70);
  wallX(10.90,-16.53,-12.64);wallZ(-12.67,10.9,16.15);
  furnish('Hóspedes 02',10.94,16.14,-16.49,-12.70,accents[2],true);

  for(const z of [-15.86,-12.13,-7.64,-4.10,3.05,6.57,10.53]) {
    const x=16.29;light(x,z);
    box('Travessa de nogueira',wood,17.275,3.09,z,2.24,.15,.13);
  }
  const matrix=new THREE.Matrix4(),size=new THREE.Vector3(),point=new THREE.Vector3(),q=new THREE.Quaternion();
  for(const [material,records] of batches){
    const visible=records.filter(row=>row.visible);
    if(!visible.length)continue;
    const mesh=new THREE.InstancedMesh(solidGeometry,material,visible.length);
    mesh.name='Estrutura e mobiliário da ala · '+visible[0].name;
    mesh.userData.components=visible.map(row=>row.name);
    mesh.receiveShadow=true;
    visible.forEach((r,i)=>mesh.setMatrixAt(i,matrix.compose(point.set(r.x,r.y,r.z),q,size.set(r.dx,r.dy,r.dz))));
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
    root.add(mesh);
  }
  return root;
}
