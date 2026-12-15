// One continuous third-floor wing; the hall variant keeps the existing stair flights.
export const BEDROOM_WING=Object.freeze({y:20.625,hallExit:14.94,entry:15.10,halfGate:.64});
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
export function buildBedroomWing({THREE,root,stone,wood,brass,plaster,colliders,groundSurfaces,walkablePlatforms,plaque}){
  const y=w.y, ceiling=3.22;
  const solidGeometry=new THREE.BoxGeometry(1,1,1);
  const batches=new Map();
  const lid=plaster.clone();lid.color.set(0xc5b496);lid.emissive.set(0x4d381f);lid.emissiveIntensity=.39;
  const amber=new THREE.MeshStandardMaterial({color:0xffe1a7,emissive:0xe5a653,emissiveIntensity:.47});
  const linen=new THREE.MeshStandardMaterial({color:0xeee7da,roughness:.94});
  const accents=[0x284951,0x715b70,0x746047].map(color=>new THREE.MeshStandardMaterial({color,roughness:.91}));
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
  function openBay(name,x,z,face){
    // Both leaves rest against the jambs, leaving 1.67 m clear.
    for(const s of [-1,1]){
      box('Ombreira de nogueira',wood,x,1.39,z+s*.93,.24,2.78,.14);
      box('Folha aberta de nogueira',wood,x+face*.33,1.31,z+s*.895,.68,2.58,.075);
      box('Guarnição de bronze',brass,x+face*.35,1.25,z+s*.853,.57,.06,.028);
    }
    box('Verga de nogueira',wood,x,2.83,z,.25,.18,2.02);
    plaque(name,{x:x-face*.13,y:y+2.83,z,yaw:face>0?-Math.PI/2:Math.PI/2,width:1.78});
  }
  function furnish(name,x0,x1,z0,z1,accent,entryEast=false){
    const cx=(x0+x1)/2,cz=(z0+z1)/2;
    const bx=entryEast?x0+1.41:x1-1.41,bz=z0+1.68,facing=entryEast?-1:1;
    box('Estrado de nogueira · '+name,wood,bx,.25,bz,2.14,.46,1.66,true);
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
    box('Lamparina de leitura · '+name,amber,x1-1.58,.99,deskZ,.14,.23,.14);
    light(x1-.28,cz);
  }
  shell('entrada',stone,14.47,15.56,-.92,.92);
  shell('cruzamento',stone,15.56,18.40,-1.22,1.22);
  shell('corredor norte',stone,16.15,18.40,-16.49,-1.22);
  shell('corredor sul',stone,16.15,18.40,1.22,11.41);
  box('Verga baixa de nogueira',wood,14.47,2.34,0,.18,.43,1.9,true);
  plaque('ALA DOS QUARTOS',{x:14.373,y:y+2.34,z:0,yaw:-Math.PI/2,width:1.73});
  plaque('GRANDE SALÃO',{x:15.17,y:y+2.65,z:0,yaw:Math.PI/2,width:1.58});
  for(const s of [-1,1]){wallZ(s*1.02,14.47,15.56);wallZ(s*1.22,15.56,16.15);}
  wallX(16.15,-12.70,-1.22);wallX(16.15,1.22,11.49);
  wallZ(-16.52,10.9,18.4);wallZ(11.48,16.15,31.32);
  // West walls of Carter belong to his unchanged original suite.
  wallX(18.40,-6.99,-6.70);wallX(18.40,5.67,7.36);wallX(18.40,9.14,11.42);
  wallX(18.40,-16.55,-10.33);wallX(18.40,-8.53,-6.94);
  wallX(16.15,-16.52,-15.42);wallX(16.15,-13.62,-12.70);
  openBay('QUARTO DE SADIE',18.40,8.25,1);
  openBay('HÓSPEDES 01',18.40,-9.43,1);
  openBay('HÓSPEDES 02',16.15,-14.52,-1);
  plaque('QUARTO DE CARTER',{x:18.13,y:y+2.67,z:-.40,yaw:-Math.PI/2,width:1.65});
  shell('Sadie',wood,18.40,31.32,5.87,11.41);
  wallX(31.32,5.78,11.49);
  // Shared north wall is Carter’s existing south wall, with the original locked interdoor.
  furnish('Sadie',18.4,31.32,5.91,11.41,accents[1]);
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
