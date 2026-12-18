// Front edge of the Great Hall. The timber roof entrance remains a separate
// opening on the same floor; the glazed door is an in-game adaptation.
export const HALL_TERRACE_GLAZING=Object.freeze({
  floor:13.175,ceil:28.36,z:10.54,min:-14.20,max:14.20,
  timberHalf:2.08,glazingTop:18.15,doorCentre:8.325,doorWidth:2.72,doorHeight:2.91,
});
const s=HALL_TERRACE_GLAZING;
const xa=s.doorCentre-s.doorWidth*.5,xb=s.doorCentre+s.doorWidth*.5;
const glazingHeight=s.glazingTop-s.floor;

export function installHallTerraceGlazing({THREE,scene,stone,colliders,interactables,groundSurfaces,walkablePlatforms}){
  const group=new THREE.Group();
  group.name='Parede do Grande Salão voltada para o terraço';
  scene.add(group);
  const frame=new THREE.MeshStandardMaterial({color:0x655e52,metalness:.60,roughness:.35});
  const line=new THREE.MeshStandardMaterial({color:0x97846a,metalness:.58,roughness:.31});
  const glass=(opacity)=>new THREE.MeshStandardMaterial({
    color:0xb8d9e1,roughness:.28,metalness:.06,transparent:true,opacity,
    side:THREE.DoubleSide,depthWrite:false,forceSinglePass:true
  });
  const fixedGlass=glass(.19),leafGlass=glass(.26);
  function bounds(x1,x2,y1,y2,z,depth=.19) {
    return {minX:x1,maxX:x2,minY:y1,maxY:y2,minZ:z-depth*.5,maxZ:z+depth*.5};
  }
  // Legacy exterior masonry remained solid even when its scene root was
  // hidden. Replace only those two original front-wing colliders.
  for(let i=colliders.length-1;i>=0;i--){
    const c=colliders[i],cx=(c.minX+c.maxX)*.5,cy=(c.minY+c.maxY)*.5,cz=(c.minZ+c.maxZ)*.5;
    if(Math.abs(Math.abs(cx)-9)<.08&&Math.abs(cy-21.45)<.08&&Math.abs(cz-11)<.08
      &&Math.abs((c.maxX-c.minX)-14)<.10&&Math.abs((c.maxY-c.minY)-17.6)<.10)
      colliders.splice(i,1);
  }
  const box=(parent,name,x,y,z,w,h,d,material)=>{
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    m.name=name;m.position.set(x,y,z);m.receiveShadow=true;parent.add(m);return m;
  };
  function pane(parent,name,x,y,z,w,h,material){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
    m.name=name;m.position.set(x,y,z);m.renderOrder=2;parent.add(m);
  }
  const z=s.z, ys=[s.floor+.055,s.floor+s.doorHeight,s.glazingTop];
  const bays=[[s.timberHalf,xa],[xa,xb],[xb,s.max]];
  // The opposite wing fronts the industrial approach, not the main terrace.
  // Opaque limestone there redirects the first sight line toward dining and pool.
  box(group,'Ala maciça voltada para a chegada',(s.min-s.timberHalf)*.5,s.floor+glazingHeight*.5,z,-s.timberHalf-s.min,glazingHeight,.38,stone);
  for(const [a,b] of [[s.min,-s.timberHalf],[s.timberHalf,s.max]]){
    // The stone under the whole glazing is a real floor, not a facade decal.
    const floor=box(group,'Piso contínuo entre salão e terraço',(a+b)*.5,s.floor-.14,10.815,b-a,.28,2.77,stone);
    groundSurfaces.push(floor);
    walkablePlatforms.push({minX:a,maxX:b,minZ:9.43,maxZ:12.20,height:s.floor});
    box(group,'Trilho rente ao piso do terraço',(a+b)*.5,s.floor+.013,z,b-a,.026,.29,line);
    // Keep the terrace in view from the hall floor; the galleries above
    // face an opaque limestone wall, not a four-storey viewing façade.
    const h=s.ceil-s.glazingTop;
    box(group,'Parede de calcário acima do terraço',(a+b)*.5,s.glazingTop+h*.5,z,b-a,h,.38,stone);
    box(group,'Cornija do caixilho voltado ao terraço',(a+b)*.5,s.glazingTop,z,b-a,.20,.49,stone);
    if(a>0)for(let i=1;i<ys.length;i++)box(group,'Travessa de bronze da fachada',(a+b)*.5,ys[i],z,b-a,i===1?.094:.105,.14,frame);
  }
  const verticals=new Set();
  bays.forEach(([a,b],index)=>{
    const div=index===1?1:Math.ceil((b-a)/2.63);
    for(let i=0;i<=div;i++)verticals.add(a+(b-a)*i/div);
    for(let i=0;i<div;i++){
      const l=a+(b-a)*i/div,r=a+(b-a)*(i+1)/div;
      for(let row=index===1?1:0;row<ys.length-1;row++)
        pane(group,'Vidro voltado para o terraço',(l+r)*.5,(ys[row]+ys[row+1])*.5,z,r-l-.073,ys[row+1]-ys[row]-.08,fixedGlass);
    }
  });
  // Fixed colliders follow the bay widths, with only the door's top fixed.
  for(const [a,b] of [[s.min,-s.timberHalf],[s.timberHalf,xa],[xb,s.max]])
    colliders.push(bounds(a,b,s.floor,s.ceil,z));
  colliders.push(bounds(xa,xb,s.floor+s.doorHeight,s.ceil,z));
  for(const x of verticals)box(group,'Montante de bronze da parede de vidro',x,s.floor+glazingHeight*.5,z,.083,glazingHeight,.147,frame);

  const leaves=[];
  for(const side of [-1,1]){
    const leaf=new THREE.Group();
    const leafW=s.doorWidth/2;
    leaf.name='Folha deslizante de vidro do terraço';
    leaf.position.set(s.doorCentre+side*leafW*.5,s.floor,z+.052);
    group.add(leaf);
    pane(leaf,'Vidro da porta deslizante',0,s.doorHeight*.5,0,leafW-.073,s.doorHeight-.15,leafGlass);
    for(const x of [-leafW*.5+.03,leafW*.5-.03])
      box(leaf,'Aro vertical da porta',x,s.doorHeight*.5,0,.06,s.doorHeight-.05,.067,frame);
    for(const y of [.069,s.doorHeight-.069])
      box(leaf,'Aro horizontal da porta',0,y,0,leafW,.072,.075,frame);
    // Two pulls remain visible and usable from both sides of the pane.
    for(const offset of [-.073,.073])
      box(leaf,'Puxador de bronze',-side*(leafW*.5-.18),1.10,offset,.039,.43,.06,line);
    leaves.push({leaf,side,x:leaf.position.x});
  }
  const doorCollider=bounds(xa,xb,s.floor,s.floor+s.doorHeight,z,.22);
  colliders.push(doorCollider);
  let t=0,target=0;
  const setClosed=closed=>{
    const i=colliders.indexOf(doorCollider);
    if(closed&&i<0)colliders.push(doorCollider);
    else if(!closed&&i>=0)colliders.splice(i,1);
  };
  const door={
    name:'Porta de vidro frontal do terraço',
    kind:'hall-terrace-door',
    acousticMaterial:'slide',acousticState:()=>Boolean(target),
    wordCollider:doorCollider,
    label:'Porta de vidro · terraço',
    position:new THREE.Vector3(s.doorCentre,s.floor+.8,z),
    radius:2.05,
    prompt:()=>target?'Fechar a porta de vidro':'Abrir a porta de vidro',
    onInteract(player){
      if(target&&player&&Math.abs(player.z-z)<.62&&Math.abs(player.x-s.doorCentre)<s.doorWidth*.5+.34)
        return 'Afaste-se do trilho antes de fechar a porta.';
      target=target?0:1;
      if(!target)setClosed(true);
      return target?'A porta de vidro desliza.':'A porta de vidro se fecha.';
    }
  };
  interactables.push(door);
  return {group,door,
    update(dt){
      if(!Number.isFinite(dt)||dt<=0||t===target)return;
      const amount=Math.min(1,dt/.69);
      t=target?Math.min(1,t+amount):Math.max(0,t-amount);
      const eased=t*t*(3-2*t);
      for(const {leaf,side,x} of leaves)leaf.position.x=x+side*(s.doorWidth*.5+.035)*eased;
      setClosed(!target||t<.96);
    },
    status:()=>({progress:t,open:!!target,passable:!colliders.includes(doorCollider)})
  };
}
