import {placeArchitectureContact} from './architecture-contact.mjs?v=approved-20261227-01';
/* Physical entrance plan, materials and industrial furnishings. Sources: docs/DOCK-ARRIVAL-ASSETS.md. */
export const DOCK_SPAWN=Object.freeze([24.22,.295,31.3]);
const deck=(name,minX,maxX,minZ,maxZ,height,kind)=>Object.freeze({name,minX,maxX,minZ,maxZ,height,kind});
export const DOCK_WALK=Object.freeze([
 deck('Corredor de concreto do desembarque',21.55,29.70,19.8,35.3,.295,'concrete'),
 deck('Cais longitudinal de tábuas',29.67,31.71,22.45,35.3,.295,'wood'),
 deck('Píer transversal da embarcação de chegada',29.67,33.35,29.25,31.3,.295,'wood')
]);
export function installDockPlan({THREE:T,scene,groundSurfaces,registerCollider,brickMat,cedarMat,metal,asphalt,addWindow}){
 const mesh=(name,x,y,z,w,h,d,material)=>{
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),material);
  o.name=name;o.position.set(x,y,z);o.receiveShadow=true;scene.add(o);
  return o;
 };
 for(const d of DOCK_WALK){
  const concrete=d.kind==='concrete',thickness=concrete?.58:.28;
  groundSurfaces.push(mesh(d.name,(d.minX+d.maxX)/2,d.height-thickness/2,(d.minZ+d.maxZ)/2,d.maxX-d.minX,thickness,d.maxZ-d.minZ,concrete?asphalt:cedarMat));
 }
 // Service wing adjoining the industrial shell: a continuous left-hand elevation,
 // not an isolated box in the middle of the playable arrival court.
 mesh('Ala ribeirinha de tijolos do galpão',17.72,5.25,22.15,7.66,10.5,15.9,brickMat);
 registerCollider(17.72,5.25,22.15,7.66,10.5,15.9);
 mesh('Coroamento da ala industrial',17.82,10.62,22.10,7.8,.25,16.16,metal);
 for(const z of [18,22,26,28.8]){
  addWindow(21.57,6.7,z,2.6,2.0,'side');
  for(const y of [6.05,6.48])mesh('Painéis de madeira dos vãos industriais',21.72,y,z,.16,.37,2.67,cedarMat);
  mesh('Pilastra de tijolo da ala ribeirinha',21.59,5.16,z-1.42,.23,10.3,.32,brickMat);
 }
 const posts=new T.InstancedMesh(new T.CylinderGeometry(.16,.185,1.96,8),cedarMat,12);
 posts.name='Estacas do embarcadouro e defensas de amarração';
 const m=new T.Matrix4();let i=0;
 for(const x of [29.86,31.48])for(const z of [23.1,25.8,28.4,32.3,34.9])posts.setMatrixAt(i++,m.makeTranslation(x,-.25,z));
 for(const z of [29.46,31.16])posts.setMatrixAt(i++,m.makeTranslation(33.10,-.25,z));
 posts.computeBoundingSphere();scene.add(posts);
 // Open on the water at the gangway only; use real shortened collision guards instead of invisible bounds.
 for(const [a,b] of [[22.47,29.25],[31.3,35.3]]){
  mesh('Defensa de madeira da borda do rio',31.67,.53,(a+b)/2,.17,.14,b-a,cedarMat);
  registerCollider(31.67,.66,(a+b)/2,.17,.86,b-a);
 }
 // A textured apron leaves a clear first-person line of travel alongside the warehouse.
 const contact=placeArchitectureContact(T,scene,'Doca · sombra de contato do galpão e da escada',.295,{
   centerX:25.62,centerZ:27.55,width:8.08,depth:15.40,
   shapes:[[24.40,24.12,2.65,1.85,.28],[29.3,31.4,1.36,2.80,.13]],
   edge:(x,z)=>x<23.4&&z<30.0?.27*Math.max(0,1-(x-21.6)/1.80)**2:0
 });
 contact.renderOrder=0;
 const emit=new T.MeshBasicMaterial({color:0xffc477});
 for(const z of [20.4,25.0,29.4]){
  mesh('Braço da luminária da doca',21.82,3.16,z,.51,.09,.10,metal);
  mesh('Lente âmbar embutida no galpão',22.04,3.11,z,.23,.07,.23,emit);
 }
}
const recipe={
 brick:['red-brick.webp',0xb1a398,1.40,.94,['massa do armazém','parede lateral armazém','Ala ribeirinha de tijolos do galpão','Pilastra de tijolo da ala ribeirinha']],
 paving:['gravel-concrete.webp',0xb5b6b1,2.95,.96,['pátio industrial','Corredor de concreto do desembarque']],
 planks:['weathered-planks.webp',0xb59c82,1.75,.91,['plataforma compacta da doca do Brooklyn','tábua individual da pequena doca','tábua na janela','degrau de madeira da doca','caixote industrial de madeira','longarina sob a doca','travessa do caixote','Painéis de madeira dos vãos industriais','Cais longitudinal de tábuas','Píer transversal da embarcação de chegada','Defensa de madeira da borda do rio']],
 steel:['rusty-metal-sheet.webp',0x9ba8ab,1.9,.85,['portão de carga','ripas do portão','viga vertical industrial','viga de reforço lateral','chapa de metal descartada','caixa de ferramentas','estrutura de guindaste','braço do guindaste','Coroamento da ala industrial']]
};
export function dressDockArrival(T,scene,first){
 const layers=scene.children.slice(first);
 const loading=[];
 for(const [file,color,tile,roughness,names] of Object.values(recipe)){
  const selected=layers.filter(o=>names.includes(o.name)&&o.isMesh&&o.geometry.type==='BoxGeometry');
  if(!selected.length)continue;
  loading.push(new T.TextureLoader().loadAsync(new URL('../assets/textures/dock/'+file,import.meta.url).href).then(map=>{
   map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
   const material=new T.MeshStandardMaterial({map,color,roughness});
   for(const o of selected){
    const {position:p,normal:n,uv}=o.geometry.attributes;
    for(let i=0;i<uv.count;i++){
     const x=p.getX(i)+o.position.x,y=p.getY(i)+o.position.y,z=p.getZ(i)+o.position.z;
     uv.setXY(i,(Math.abs(n.getX(i))>.5?z:x)/tile,(Math.abs(n.getY(i))<.5?y:z)/tile);
    }
    uv.needsUpdate=true;o.material=material;
   }
   return selected.length;
  }).catch(()=>0));
 }
 const forms={paint:[],steel:[],rubber:[],line:[],joints:[]};
 const part=(set,x,y,z,w,h,d,rz=0,ry=0)=>forms[set].push([[x,y,z],[w,h,d],[0,ry,rz]]);
 const x=27.5,z=10;
 for(const o of layers)if(o.isMesh&&['escavadeira abandonada','roda'].includes(o.name)&&Math.abs(o.position.x-x)<3&&Math.abs(o.position.z-z)<2)o.geometry.setDrawRange(0,0);
 for(const side of [-1,1]){
  const tread=z+side*.86;part('rubber',x,.39,tread,3.15,.65,.48);
  for(let i=0;i<9;i++)part('steel',x+(i-4)*.32,.71,tread,.105,.05,.51);
 }
 part('steel',x,.88,z,2.72,.35,1.83);part('paint',x+.39,1.28,z,1.88,.65,1.6);
 part('paint',x-.27,2.03,z-.32,1.06,1.16,.9);part('steel',x-.82,2.12,z-.32,.036,.71,.67);
 part('steel',x-.24,2.13,z+.145,.71,.7,.045);part('paint',x-1.18,1.46,z+.39,1.6,.28,.29,-.48);
 part('paint',x-2.13,1.33,z+.39,.22,1.03,.28,-.56);part('steel',x-2.56,.89,z+.39,.74,.27,.7,-.24);
 for(const ix of [-4.55,4.55])part('steel',ix,4.12,16.02,.12,7.86,.23);
 part('steel',0,8.02,16.04,9.24,.23,.25);
 for(let ix=-4.25;ix<=4.3;ix+=.66)part('steel',ix,7.94,16.18,.12,.09,.08);
 // Expansion joints and the original service boundary give the concrete
 // readable slab scale. Thin flush inserts are visual only.
 for(const z of [21.9,24.3,26.7,29.1,31.5,33.9]){
  part('joints',25.61,.300,z,8.05,.006,.024);
 }
 for(const x of [23.56,27.68])part('joints',x,.300,27.55,.020,.006,15.34);
 for(const z of [22.65,23.45,24.25,25.05,25.85,26.65,27.45,28.25,32.15,32.95,33.75,34.55])
   part('steel',30.70,.304,z,.092,.009,.022);
 // Direction now follows the actual axis of the unveiled first stair flight.
 for(const z of [25.45,27.25,29.05,30.85])for(const side of [-1,1])
  part('line',24.42+side*.12,.306,z,.32,.011,.057,0,-side*.74);

 const box=new T.BoxGeometry(1,1,1),dummy=new T.Object3D();
 const hues={paint:0x98784a,steel:0x41494b,rubber:0x272a2a,line:0xc19e56,joints:0x767670};
 for(const [kind,items] of Object.entries(forms)){
  const mat=new T.MeshStandardMaterial({color:hues[kind],roughness:.88,metalness:kind==='steel'?.2:0});
  const mesh=new T.InstancedMesh(box,mat,items.length);mesh.name='Doca · '+kind;mesh.receiveShadow=true;
  items.forEach(([p,s,r],i)=>{dummy.position.set(...p);dummy.scale.set(...s);dummy.rotation.set(...r);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.computeBoundingSphere();scene.add(mesh);
 }
 return Promise.all(loading);
}
