/* A lightweight coat on the existing route. Sources: docs/DOCK-ARRIVAL-ASSETS.md. */
export const DOCK_SPAWN=Object.freeze([24.52,.30,29.45]);
export const DOCK_WALK=Object.freeze([
 Object.freeze({minX:21,maxX:31,minZ:25,maxZ:33,height:.295}),
 Object.freeze({minX:21.475,maxX:24.525,minZ:24.42,maxZ:25.02,height:.12})
]);
const recipe={
 brick:['red-brick.webp',0xb1a398,1.40,.94,['massa do armazém','parede lateral armazém']],
 paving:['gravel-concrete.webp',0x9a9387,2.10,.97,['pátio industrial']],
 planks:['weathered-planks.webp',0xb59c82,1.75,.91,['plataforma compacta da doca do Brooklyn','tábua individual da pequena doca','tábua na janela','degrau de madeira da doca','caixote industrial de madeira','longarina sob a doca','travessa do caixote']],
 steel:['rusty-metal-sheet.webp',0x9fa8a4,1.6,.86,['portão de carga','ripas do portão','viga vertical industrial','viga de reforço lateral','chapa de metal descartada','caixa de ferramentas','estrutura de guindaste','braço do guindaste']]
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
 const forms={paint:[],steel:[],rubber:[],line:[]};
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
 // Lead around the toolbox and onto the true bottom landing (x≈23.63,
 // z≈19.3); do not paint on top of the earlier inactive spiral staircase.
 const wayfinding=[[23.72,28.0,.306],[22.68,26.6,.306],[22.04,25.1,.020],
  [21.77,23.69,.020],[21.68,22.42,.020],[21.93,21.14,.020],[22.95,20.22,.020]];
 for(let i=0;i<wayfinding.length;i++){
  const [x,z,y]=wayfinding[i],q=wayfinding[i+1]??[23.63,19.31],yaw=Math.atan2(q[0]-x,q[1]-z);
  for(const sign of [-1,1])part('line',x+sign*.12*Math.cos(yaw),y,z-sign*.12*Math.sin(yaw),.32,.01,.057,0,yaw+sign*.74);
 }

 const box=new T.BoxGeometry(1,1,1),dummy=new T.Object3D();
 const hues={paint:0x98784a,steel:0x41494b,rubber:0x272a2a,line:0xb39347};
 for(const [kind,items] of Object.entries(forms)){
  const mat=new T.MeshStandardMaterial({color:hues[kind],roughness:.88,metalness:kind==='steel'?.2:0});
  const mesh=new T.InstancedMesh(box,mat,items.length);mesh.name='Doca · '+kind;mesh.receiveShadow=true;
  items.forEach(([p,s,r],i)=>{dummy.position.set(...p);dummy.scale.set(...s);dummy.rotation.set(...r);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.computeBoundingSphere();scene.add(mesh);
 }
 return Promise.all(loading);
}
