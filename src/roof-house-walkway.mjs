// Ordinary visible industrial stairs lead to the still-concealed mansion.
// Every tread, landing, rail and portal shares the same world coordinates.
const A=23.63,B=27.26,Z0=18.6,Z1=7.15;
const HEIGHTS=[.16,4.47,8.79,13.10];
const WIDTH=2;
export const ROOF_HOUSE_PATH=Object.freeze([
 [23.63,.16,19.3], [A,.16,Z0], [A,4.47,Z1], [A,4.47,6.24],
 [B,4.47,6.24], [B,4.47,Z1], [B,8.79,Z0], [B,8.79,19.52],
 [A,8.79,19.52], [A,8.79,Z0], [A,13.10,Z1], [A,13.10,6.24],
 [26.10,13.10,6.24], [26.10,13.10,12.36], [1.05,13.16,12.36], [1.05,13.175,8.80]
].map(Object.freeze));
export function roofHouseProximity(zone,p,touch=false){
 const correctHeight=p&&Math.abs(p.y-13.175)<1.15;
 const show=correctHeight&&Math.abs(p.x)<(touch?1.85:2.25)
   &&p.z>(touch?9.8:8.55)&&p.z<(touch?13.28:14.15);
 if(zone==='dock'&&correctHeight&&p.x<8.8&&p.x>-2.7&&p.z>9.7&&p.z<14.4)
   return {warmHall:true,showHall:show,showExterior:true};
 return {warmHall:false,showHall:false,showExterior:zone==='dock'||zone==='hall'&&show};
}
export function installRoofHouseWalkway({THREE,root,steel,rail,stone,colliders,groundSurfaces,stairRamps,walkablePlatforms}){
 const collider=(x,y,z,w,h,d)=>colliders.push({minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2,minZ:z-d/2,maxZ:z+d/2});
 const beam=(name,a,b,material,thickness=.065)=>{
   const start=new THREE.Vector3(...a),delta=new THREE.Vector3(...b).sub(start);
   const mesh=new THREE.Mesh(new THREE.BoxGeometry(thickness,delta.length(),thickness),material);
   mesh.name=name;mesh.position.copy(start).addScaledVector(delta,.5);
   mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
   root.add(mesh);
 };
 const slab=(name,minX,maxX,minZ,maxZ,y,material=steel)=>{
   const mesh=new THREE.Mesh(new THREE.BoxGeometry(maxX-minX,.16,maxZ-minZ),material);
   mesh.position.set((minX+maxX)/2,y-.08,(minZ+maxZ)/2);mesh.name=name;mesh.receiveShadow=true;
   root.add(mesh);groundSurfaces.push(mesh);walkablePlatforms.push({minX,maxX,minZ,maxZ,height:y});
 };
 const treadCount=24;
 const treads=new THREE.InstancedMesh(new THREE.BoxGeometry(WIDTH,.15,Math.abs(Z0-Z1)/treadCount+.035),steel,treadCount*3);
 treads.name='Degraus aparentes de aço do galpão';
 const mat=new THREE.Matrix4();
 for(let i=0;i<3;i++){
   const x=i===1?B:A,ascendingNorth=i!==1,startZ=ascendingNorth?Z0:Z1,endZ=ascendingNorth?Z1:Z0;
   const y0=HEIGHTS[i],y1=HEIGHTS[i+1];
   stairRamps.push({centerX:x,width:WIDTH,bottomY:y0,topY:y1,startZ,endZ});
   for(let j=0;j<treadCount;j++){
     const t=(j+.5)/treadCount;
     mat.makeTranslation(x,y0+(y1-y0)*t-.075,startZ+(endZ-startZ)*t);
     treads.setMatrixAt(i*treadCount+j,mat);
   }
   for(const sign of [-1,1]){
     const edge=x+sign*1.02;
     beam('longarina da escada metálica',[edge,y0-.24,startZ],[edge,y1-.24,endZ],rail,.14);
     beam('corrimão da escada metálica',[edge,y0+.94,startZ],[edge,y1+.94,endZ],rail,.085);
     for(let j=0;j<=6;j++){
       const t=j/6,y=y0+(y1-y0)*t,z=startZ+(endZ-startZ)*t;
       beam('montante de aço',[edge,y,z],[edge,y+.95,z],rail,.065);
     }
     // Segment the collision envelope so someone beneath an upper flight
     // isn't stopped by a floating wall.
     for(let j=0;j<8;j++){
       const t=(j+.5)/8,z=startZ+(endZ-startZ)*t;
       const run=Math.abs(endZ-startZ)/8;
       if(j===0||j===7)continue; // clear landings through their full width
       collider(edge,y0+(y1-y0)*t+.40,z,.12,1.62,run+.035);
     }
   }
 }
 root.add(treads);treads.instanceMatrix.needsUpdate=true;
 slab('Patamar iluminado da entrada da escada',22.5,24.77,18.55,20.1,HEIGHTS[0]);
 slab('Patamar da volta norte',22.5,28.42,5.61,7.26,HEIGHTS[1]);
 slab('Patamar da volta sul',22.5,28.42,18.48,20.15,HEIGHTS[2]);
 slab('Patamar superior aberto',22.5,27.1,5.61,7.26,HEIGHTS[3]);
 slab('Ligação ao passadiço do telhado',25.12,27.1,7.20,9.05,HEIGHTS[3]);
 slab('Pedra contínua sob a porta que sobe',-1.98,1.98,9.43,12.48,13.175,stone);
 for(const [z,y,maxX] of [[5.63,4.47,28.38],[20.13,8.79,28.38],[5.63,13.10,27.075]]){
   beam('guarda exterior do patamar',[22.55,y+.95,z],[maxX,y+.95,z],rail,.085);
   const mid=(22.55+maxX)/2;
   collider(mid,y+.47,z,maxX-22.55,.94,.11);
   for(const x of [22.57,mid,maxX])beam('montante do patamar',[x,y,z],[x,y+.95,z],rail,.065);
 }
 // Two small visible non-powered markers: no extra dynamic scene luminaires.
 const amber=new THREE.MeshBasicMaterial({color:0xffd08b});
 for(const [x,y,z] of [[22.54,.82,19.86],[24.71,.82,19.86],[25.11,13.98,7.35]]){
   beam('balizador âmbar do acesso',[x,y-.58,z],[x,y+.04,z],rail,.09);
   beam('placa de luz âmbar da escada',[x,y-.03,z],[x,y+.17,z],amber,.11);
 }
}
