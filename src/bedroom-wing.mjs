// One continuous third-floor wing; the hall variant keeps the existing stair flights.
export const BEDROOM_WING=Object.freeze({y:20.625,hallExit:14.94,entry:15.10,halfGate:.64, carterDoorZ:3.25, carterDoorX:18.40});
const w=BEDROOM_WING;
export function bedroomWingProximity(zone,p,touch,shown){
  if(zone!=='hall'||Math.abs(p.y-w.y)>.72||p.x<7.35||Math.abs(p.z)>5)return null;
  const hold=shown==='bedroom' ? .65 : 0;
  return {prepare:'bedroom',secondary:p.x>=(touch?9.2:8.55)-hold&&Math.abs(p.z)<=(touch?2.5:3.2)+hold?'bedroom':null};
}
export function bedroomWingLabel(p){
  if(p.x>=18.39){if(p.z>5.81)return p.x>31.40?'VARANDA PRIVATIVA DE SADIE':'QUARTO DE SADIE'; if(p.z< -6.89)return 'QUARTO DE HÓSPEDES 01';return 'QUARTO DE CARTER';}
  return p.x<16.30&&p.z<-12.68?'QUARTO DE HÓSPEDES 02':'ALA DOS QUARTOS';
}
export function buildBedroomWing({THREE,root,stone,wood,brass,plaster,colliders,groundSurfaces,walkablePlatforms,interactables=[],plaque}){
  const y=w.y, ceiling=3.22;
  const solidGeometry=new THREE.BoxGeometry(1,1,1);
  const batches=new Map();
  const linen=new THREE.MeshStandardMaterial({color:0xeee7da,roughness:.94});
  const accents=[0x284951,0x536a81,0x746047].map(color=>new THREE.MeshStandardMaterial({color,roughness:.91}));
  const lid=plaster.clone();lid.color.set(0xc5b496);lid.emissive.set(0x4d381f);lid.emissiveIntensity=.39;
  const millwork=wood.clone();millwork.color.set(0xcfaa87);millwork.roughness=.66;
  const chalk=plaster.clone();chalk.color.set(0xbab1a5);
  const trim=brass.clone();trim.color.set(0xb4a17b);trim.metalness=.24;trim.roughness=.67;
  const curtain=accents[1].clone();curtain.color.set(0x354a63);
  const warmFabric=linen.clone();warmFabric.color.set(0xefcfa1);
  warmFabric.emissive.set(0xb9692c);warmFabric.emissiveIntensity=.20;
  root.userData.loadBedroomFinish=()=>{
    if(root.userData.bedroomFinishRequested||typeof document?.createElement!=='function')return;
    root.userData.bedroomFinishRequested=true;
    const loader=new THREE.TextureLoader();
    for(const [material,path] of [[millwork,'wood-walnut'],[chalk,'plaster-smooth-beige']])
      loader.load(new URL('../assets/textures/'+path+'/color.webp',import.meta.url).href,t=>{
        t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=2;material.map=t;material.needsUpdate=true;
      },undefined,()=>{});
  };
  const clothCrease=linen.clone();clothCrease.color.set(0xcab99d);
  const oxblood=accents[2].clone();oxblood.color.set(0x814e41);
  const ink=chalk.clone();ink.color.set(0x3f4c52);
  const amber=new THREE.MeshStandardMaterial({color:0xffe1a7,emissive:0xe5a653,emissiveIntensity:.47});
  function box(n,m,x,dy,z,dx,dySize,dz,solid=false){
    const o={name:n,visible:true,x,y:y+dy,z,dx,dy:dySize,dz};
    if(!batches.has(m))batches.set(m,[]);
    batches.get(m).push(o);
    if(solid)colliders.push({minX:x-dx/2,maxX:x+dx/2,minY:y+dy-dySize/2,maxY:y+dy+dySize/2,minZ:z-dz/2,maxZ:z+dz/2});
    return o;
  }
  const span=(n,m,x0,x1,z0,z1,dy,h,s)=>box(n,m,(x0+x1)/2,dy,(z0+z1)/2,x1-x0,h,z1-z0,s);
  function shell(name,m,x0,x1,z0,z1,covered=true){
    const floor=new THREE.Mesh(solidGeometry,m);
    floor.name='Piso contínuo · '+name;floor.position.set((x0+x1)/2,y-.095,(z0+z1)/2);
    floor.scale.set(x1-x0,.19,z1-z0);floor.receiveShadow=true;root.add(floor);groundSurfaces.push(floor);
    walkablePlatforms.push({minX:x0,maxX:x1,minZ:z0,maxZ:z1,height:y});
    if(covered)span('Forro · '+name,lid,x0,x1,z0,z1,ceiling,.15,true);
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
  function booksAt(x,z,h,n,paint){
    for(let j=0;j<n;j++){
      const dy=.18+(j%3)*.025;
      box('Livro usado · lombada',j%2?paint:ink,x+j*.075,h+dy/2,z,.064,dy,.21);
      box('Livro usado · miolo de papel',clothCrease,x+.004+j*.075,h+dy/2,z+.106,.046,dy-.034,.012);
    }
  }
  function preparedRoom(name,x,z,fabric,small=false){
    const foot=small?1:-1;
    const isSadie=name==='Sadie', width=.50, depth=1.61, top=isSadie?.742:.789;
    const geo=new THREE.PlaneGeometry(width,depth,8,18),p=geo.attributes.position,colors=[];
    for(let k=0;k<p.count;k++){
      const u=p.getX(k),v=p.getY(k);
      const edge=Math.pow(Math.max(0,(Math.abs(v)-.67)/.135),1.65);
      const fold=.009*Math.sin(v*26+u*9)+.008*Math.sin(u*31);
      p.setXYZ(k,u,top+fold-edge*.085,v);
      const seam=(Math.abs(v)>.63&&Math.abs(v)<.69)?1.09:1;
      const tone=(.89+fold*3.0-edge*.12)*seam;colors.push(tone,tone,tone);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
    const textile=fabric.clone();textile.side=THREE.DoubleSide;textile.vertexColors=true;
    const m=new THREE.Mesh(geo,textile);m.name='Manta de algodão drapeada · '+name;
    m.position.set(x+foot*.56,y,z);root.add(m);
    if(!isSadie)box('Filete de linho sobre a colcha · '+name,clothCrease,x,.760,z-.74,1.20,.008,.020);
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
  for(const [z0,z1] of [[-12.58,-1.30],[1.30,11.36]]){
    span('Dado de nogueira · corredor',millwork,16.231,16.282,z0,z1,.43,.84);
    span('Friso fosco · corredor',trim,16.281,16.296,z0,z1,.859,.028);
  }
  for(const [x,z,d] of [[18.254,3.25,-1],[18.254,8.25,-1],[18.254,-9.43,-1],[16.296,-14.52,1]]){
    for(const side of [-1,1]){
      box('Moldura de ombreira · corredor',millwork,x,1.35,z+side*.92,.052,2.62,.075);
      box('Friso de canto · corredor',trim,x+d*.031,1.37,z+side*.91,.014,2.52,.014);
    }
  }
  box('Painel de nogueira do corredor',wood,18.246,1.14,0,.065,1.78,1.96);
  box('Faixa em bronze do corredor',brass,18.205,1.93,0,.028,.047,1.84);
  plaque('HÓSPEDES  ←  •  QUARTOS  →',{x:18.196,y:y+2.20,z:0,yaw:-Math.PI/2,width:1.93});
  box('Tapete corredor norte',accents[0],17.27,.012,-8.53,1.10,.025,13.2);
  box('Tapete corredor sul',accents[0],17.27,.012,6.22,1.10,.025,9.8);
  box('Tapete junto à entrada',accents[0],16.55,.012,0,1.9,.025,1.12);
  // HQ2 PDF p.20: low lamp, ajar wardrobe, photographs and blue-grey duvet.
  shell('Sadie',wood,18.40,31.32,5.70,11.41);
  wallX(31.32,5.70,7.79);wallX(31.32,9.51,11.49);
  roomDoor('VARANDA PRIVATIVA DE SADIE',31.32,8.65,1);
  box('Estrado baixo · Sadie',wood,25.5,.23,6.91,2.24,.45,1.73,true);
  box('Colchão · Sadie',linen,25.5,.55,6.91,2.17,.20,1.66);
  box('Cabeceira · Sadie',wood,26.60,.58,6.91,.16,1.14,1.77);
  box('Colcha azul-cinza · Sadie',accents[1],25.28,.67,6.91,1.65,.06,1.65);
  for(const z of [6.54,7.24])box('Travesseiro · Sadie',linen,26.20,.70,z,.46,.13,.52);
  box('Mesa de cabeceira baixa · Sadie',wood,27.08,.28,6.39,.72,.55,.62,true);
  const lamp=new THREE.Group();lamp.name='Abajur baixo de tecido · Sadie';lamp.position.set(27.09,y+.555,6.40);
  for(const [name,r1,r2,h,dy,m] of [
    ['Base torneada de latão',.12,.14,.032,.016,trim],['Haste',.023,.039,.18,.103,trim],['Cúpula de linho',.105,.195,.22,.258,warmFabric],
  ]){
    const piece=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,10),m);
    piece.name=name;piece.position.y=dy;lamp.add(piece);
  }
  root.add(lamp);
  box('Tapete · Sadie',accents[1],24.0,.012,9.25,2.7,.021,1.75);
  box('Costas do armário · Sadie',millwork,28.05,1.24,11.29,1.72,2.48,.12);
  for(const x of [27.24,28.86])box('Laterais do armário · Sadie',millwork,x,1.24,10.96,.10,2.48,.78);
  for(const h of [.08,.40,1.35,2.13,2.44])box('Prateleira do armário',millwork,28.05,h,10.96,1.54,.08,.76);
  box('Volume de colisão do armário',millwork,28.05,1.24,10.96,1.72,2.48,.78,true).visible=false;
  for(const [x,z,h,m] of [[27.77,10.85,.53,curtain],[28.09,10.89,.47,linen],[27.72,10.92,1.47,linen],[28.02,10.83,1.46,accents[2]]])
    box('Roupa dobrada · Sadie',m,x,h,z,.37,.15,.49);
  const wardrobeLeaf=new THREE.Group();wardrobeLeaf.name='Folha entreaberta do armário · Sadie';
  wardrobeLeaf.position.set(28.54,y+1.24,10.31);wardrobeLeaf.rotation.y=.58;
  const wardrobePanel=new THREE.Mesh(solidGeometry,millwork);
  wardrobePanel.scale.set(.78,2.36,.096);wardrobeLeaf.add(wardrobePanel);
  const wardrobeField=new THREE.Mesh(solidGeometry,chalk);
  wardrobeField.scale.set(.58,1.98,.036);wardrobeField.position.z=-.047;wardrobeLeaf.add(wardrobeField);
  root.add(wardrobeLeaf);
  colliders.push({minX:28.14,maxX:28.96,minY:y,maxY:y+2.43,minZ:10.04,maxZ:10.58});
  box('Puxador do armário · Sadie',trim,28.23,1.18,10.06,.04,.18,.05);
  box('Mesa de lembranças · Sadie',millwork,22.75,.42,10.85,1.75,.83,.69,true);
  for(const [dx,w,h] of [[-.49,.24,.20],[-.12,.32,.09],[.31,.22,.27]])
    box('Lembrança pessoal · Sadie',dx<0?trim:accents[2],22.75+dx,.85+h*.5,10.84,w,h,.18);
  box('Revestimento mineral · Sadie',chalk,24.86,1.97,11.335,12.65,2.24,.023);
  box('Lambril de nogueira · Sadie',millwork,24.86,.43,11.305,12.61,.84,.06);
  box('Friso de madeira · Sadie',millwork,24.86,.85,11.267,12.61,.055,.11);
  for(let x=18.75;x<31.20;x+=.96)box('Filete de lambril',millwork,x,.46,11.258,.024,.72,.034);
  box('Varão de latão da varanda',trim,31.16,2.93,8.65,.075,.045,2.37);
  for(const z of [7.50,9.80])for(let i=0;i<6;i++)box('Prega de cortina da varanda',curtain,31.12+(i%2)*.046,1.65,z+(i-2.5)*.05,.052,2.49,.067);
  // Original snapshots share a tiny atlas; no book panels or likenesses are copied.
  const canvas=globalThis.document?.createElement?.('canvas');
  let snapshots=null;
  if(canvas){
    canvas.width=256;canvas.height=64;const g=canvas.getContext?.('2d');
    if(g){
      for(let i=0;i<4;i++){
        const x=64*i;g.fillStyle='#e8d8bb';g.fillRect(x,0,64,64);
        g.fillStyle=['#847260','#637875','#987d64','#707377'][i];g.fillRect(x+4,4,56,47);
        g.fillStyle='#b2a187';g.beginPath();g.arc(x+44,16,7,0,Math.PI*2);g.fill();
        g.fillStyle='#3c302a';g.fillRect(x+4,40,56,11);
        for(const [dx,dy,k] of [[14,22,1],[30,26,.74],[38,20,1.10]]){
          const cx=x+dx+(i+dx)%5;g.fillStyle=i%2?'#353d3a':'#46382d';
          g.beginPath();g.arc(cx,dy,4.3*k,0,Math.PI*2);g.fill();
          g.beginPath();g.ellipse(cx,dy+12,5.3*k,10*k,0,0,Math.PI*2);g.fill();
        }
      }
      const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
      snapshots=new THREE.MeshStandardMaterial({map,roughness:.95,side:THREE.DoubleSide});
    }
  }
  for(const [i,dx,h] of [[0,-.60,1.78],[1,-.16,2.04],[2,.25,1.87],[3,.66,2.15]]){
    box('Moldura de fotografia · Sadie',millwork,22.75+dx,h,11.302,.34,.42,.04);
    if(!snapshots)continue;
    const photoGeometry=new THREE.PlaneGeometry(.276,.34);const uv=photoGeometry.getAttribute('uv');
    for(let u=0;u<uv.count;u++)uv.setX(u,(i+.016+uv.getX(u)*.968)/4);
    const photo=new THREE.Mesh(photoGeometry,snapshots);photo.name='Retrato de lembrança · Sadie';
    photo.position.set(22.75+dx,y+h,11.28);photo.rotation.y=Math.PI;root.add(photo);
  }
  booksAt(22.27,10.82,.84,3,oxblood);
  box('Papel com anotações e dobra · Sadie',clothCrease,23.14,.854,10.61,.35,.025,.18);
  preparedRoom('Sadie',25.50,6.91,curtain);
  light(31.03,7.37);
  // Game interpretation; not canon and distinct from the common pool terrace.
  shell('varanda privativa de Sadie',wood,31.32,35.14,5.87,11.41,false);
  for(const z of [5.94,11.34]){
    box('Parapeito lateral · Sadie',stone,33.23,.40,z,3.82,.80,.17,true);
    box('Corrimão lateral · Sadie',brass,33.23,.86,z,3.82,.12,.13);
  }
  box('Parapeito sobre o rio · Sadie',stone,35.06,.41,8.64,.16,.82,5.48,true);
  box('Corrimão sobre o rio · Sadie',brass,35.06,.86,8.64,.17,.12,5.48);

  plaque('PORTA PARA CARTER',{x:21.25,y:y+2.72,z:5.90,yaw:0,width:1.70});
  shell('hóspedes 01',wood,18.40,26.64,-16.49,-6.99);
  wallX(26.68,-16.55,-6.93);wallZ(-16.52,18.4,26.7);wallZ(-6.97,18.4,26.7);
  furnish('Hóspedes 01',18.4,26.64,-16.49,-6.99,accents[0]);
  preparedRoom('Hóspedes 01',25.23,-14.81,accents[1]);
  booksAt(24.81,-7.51,.831,4,accents[0]);
  box('Marcador de papel à mesa',clothCrease,24.34,.835,-7.68,.22,.012,.097);
  box('Rodapé escuro · Hóspedes 01',millwork,22.52,.12,-16.40,8.12,.21,.09);

  shell('hóspedes 02',wood,10.94,16.15,-16.49,-12.70);
  wallX(10.90,-16.53,-12.64);wallZ(-12.67,10.9,16.15);
  furnish('Hóspedes 02',10.94,16.14,-16.49,-12.70,accents[2],true);
  preparedRoom('Hóspedes 02',12.35,-14.81,oxblood,true);
  booksAt(14.40,-13.22,.831,3,oxblood);
  box('Caderno de bolso · Hóspedes 02',clothCrease,14.54,.841,-13.40,.29,.026,.20);
  box('Rodapé escuro · Hóspedes 02',millwork,13.42,.12,-16.40,4.98,.21,.09);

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
