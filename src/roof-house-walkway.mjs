// Ordinary visible industrial stairs lead to the still-concealed mansion.
// Every tread, landing, rail and portal shares the same world coordinates.
// Two in-line flights facing the viewer at the pier, with a full-depth
// midlanding. The upper one is offset toward the river, as in the concept.
const WIDTH=3.18;
const FLIGHTS=Object.freeze([
 {x:24.42,start:23.65,end:15.08,bottom:.295,top:6.70},
 {x:25.12,start:13.07,end:5.76,bottom:6.70,top:13.10}
]);
export const ROOF_HOUSE_PATH=Object.freeze([
 [24.42,.295,30.2],[24.42,.295,24.1],[24.42,.295,23.65],
 [24.42,6.70,15.08],[24.42,6.70,14.0],[25.12,6.70,14.0],[25.12,6.70,13.07],
 [25.12,13.10,5.76],[25.12,13.10,4.90],[21.5,13.10,4.90],[21.5,13.10,12.10],
 [1.05,13.16,12.10],[1.05,13.175,8.8]
].map(Object.freeze));
export function roofHouseProximity(zone,p,touch=false){
 const correctHeight=p&&Math.abs(p.y-13.175)<1.15;
 const show=correctHeight&&Math.abs(p.x)<(touch?1.85:2.25)
   &&p.z>(touch?9.8:8.55)&&p.z<(touch?13.28:14.15);
 if(zone==='dock'&&correctHeight&&p.x<8.8&&p.x>-2.7&&p.z>9.7&&p.z<14.4)
   return {warmHall:true,showHall:show,showExterior:true};
 return {warmHall:false,showHall:false,showExterior:zone==='dock'||zone==='hall'&&show};
}
export function installRoofHouseWalkway({THREE,root,steel,rail,stone,colliders,groundSurfaces,stairRamps,walkablePlatforms,sideLanding=false}){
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
 const treadCount=40,mat=new THREE.Matrix4(),dummy=new THREE.Object3D();
 const treads=new THREE.InstancedMesh(new THREE.BoxGeometry(WIDTH,.18,1),steel,treadCount*FLIGHTS.length);
 treads.name='Degraus retos de aço do galpão';
 const front=new THREE.InstancedMesh(new THREE.BoxGeometry(WIDTH-.14,.032,.033),rail,treadCount*FLIGHTS.length);
 front.name='Perfil escuro das quinas da escada industrial';
 const tint=new THREE.Color();
 for(let i=0;i<FLIGHTS.length;i++){
   const {x,start:startZ,end:endZ,bottom:y0,top:y1}=FLIGHTS[i];
   const run=Math.abs(startZ-endZ);
   stairRamps.push({stair:true,treads:treadCount,treadLevel:.5,centerX:x,width:WIDTH,bottomY:y0,topY:y1,startZ,endZ});
   for(let j=0;j<treadCount;j++){
     const t=(j+.5)/treadCount;
     dummy.position.set(x,y0+(y1-y0)*t-.09,startZ+(endZ-startZ)*t);
     dummy.scale.set(1,1,run/treadCount+.025);dummy.updateMatrix();
     const id=i*treadCount+j;
     treads.setMatrixAt(id,dummy.matrix);
     tint.setScalar(.86+((j*7+i*3)%9)*.014);treads.setColorAt(id,tint);
     mat.makeTranslation(x,y0+(y1-y0)*t-.025,startZ+(endZ-startZ)*t+run/(2*treadCount)-.012);
     front.setMatrixAt(id,mat);
   }
   for(const sign of [-1,1]){
     const edge=x+sign*WIDTH*.5;
     beam('longarina da escada metálica',[edge,y0-.25,startZ],[edge,y1-.25,endZ],rail,.20);
     beam('corrimão da escada metálica',[edge,y0+1.04,startZ],[edge,y1+1.04,endZ],rail,.10);
     beam('travessa da escada metálica',[edge,y0+.46,startZ],[edge,y1+.46,endZ],rail,.052);
     for(let j=0;j<=5;j++){
       const t=j/5,y=y0+(y1-y0)*t,z=startZ+(endZ-startZ)*t;
       beam('montante de aço',[edge,y,z],[edge,y+1.04,z],rail,.085);
     }
     for(let j=1;j<11;j++){
       const t=j/12,z=startZ+(endZ-startZ)*t;
       collider(edge,y0+(y1-y0)*t+.40,z,.13,1.65,run/12+.039);
     }
   }
 }
 treads.computeBoundingSphere();front.computeBoundingSphere();root.add(treads,front);
 slab('Patamar de partida da escada do cais',22.83,26.01,23.57,24.9,.295);
 slab('Patamar intermediário de dois lances',22.83,26.71,12.98,15.16,6.70);
 slab('Terraço iluminado superior',20.52,28.24,3.75,5.82,13.10);
 slab('Ala oeste do terraço',20.52,23.51,5.81,6.84,13.10);
 slab('Ala leste do terraço',26.72,28.24,5.81,6.84,13.10);
 slab('Ligação ao passadiço do telhado',20.52,22.55,6.77,13.53,13.10);
 slab('Pedra contínua sob a porta que sobe',-1.98,1.98,9.43,12.48,13.175,stone);
 for(const x of [23.05,26.51])for(const [z,h] of [[13.3,6.7],[5.1,13.1]])
  beam('Apoio industrial do patamar',[x,.19,z],[x,h-.15,z],rail,.24);
 // Keep the walking edge and its collision together. Only the stair mouths
 // and the crossing onto the west-facing passadiço stay open.
 const guard=(x1,z1,x2,z2,y)=>{
   beam('guarda exterior do patamar',[x1,y+.95,z1],[x2,y+.95,z2],rail,.085);
   beam('travessa baixa do patamar',[x1,y+.40,z1],[x2,y+.40,z2],rail,.055);
   const len=Math.hypot(x2-x1,z2-z1);
   collider((x1+x2)/2,y+.47,(z1+z2)/2,Math.abs(x2-x1)+.09,.94,Math.abs(z2-z1)+.09);
   const count=Math.max(1,Math.ceil(len/2.5));
   for(let i=0;i<=count;i++){
     const t=i/count,x=x1+(x2-x1)*t,z=z1+(z2-z1)*t;
     beam('montante do patamar',[x,y,z],[x,y+.95,z],rail,.065);
   }
 };
 guard(22.83,13.07,22.83,15.08,6.70);
 guard(26.71,13.07,26.71,15.08,6.70);
 guard(22.83,13.07,23.53,13.07,6.70);
 guard(26.01,15.08,26.71,15.08,6.70);
 guard(20.55,3.77,28.20,3.77,13.10);
 guard(20.55,3.77,20.55,10.69,13.10);
 guard(22.52,6.84,23.52,6.84,13.10);
 guard(22.52,6.84,22.52,13.48,13.10);
 guard(20.55,13.48,22.52,13.48,13.10);
 if(!sideLanding)guard(28.20,3.77,28.20,6.83,13.10);
 else guard(28.20,3.77,28.20,5.63,13.10);
 // Existing passadiço rails are rendered by world.js; match their collision,
 // leaving the original wood-door approach clear for the entrance.
 for(const z of [10.76,13.44])collider((2.30+20.51)/2,13.63,z,20.51-2.30,1.0,.12);
 // Two small visible non-powered markers: no extra dynamic scene luminaires.
 const amber=new THREE.MeshBasicMaterial({color:0xffd08b});
 for(const [x,y,z] of [[22.83,1.04,23.75],[26.01,1.04,23.75],[20.56,13.98,7.35]]){
   beam('balizador âmbar do acesso',[x,y-.58,z],[x,y+.04,z],rail,.09);
   beam('placa de luz âmbar da escada',[x,y-.03,z],[x,y+.17,z],amber,.11);
 }
 // Amber stair markers read as a single walking route from the actual pier.
 // One unlit instanced draw; no additional light or shadow uniforms.
 const guide=new THREE.InstancedMesh(new THREE.BoxGeometry(.087,.095,.19),amber,FLIGHTS.length*12);
 guide.name='Luzes rasantes dos dois lances da escada industrial';
 let marker=0;
 for(const {x,start,end,bottom,top} of FLIGHTS){
  for(const sign of [-1,1])for(let j=0;j<6;j++){
   const t=(j+.5)/6,x0=x+sign*(WIDTH*.5-.04),y=bottom+(top-bottom)*t+.16,z=start+(end-start)*t;
   mat.makeTranslation(x0,y,z);guide.setMatrixAt(marker++,mat);
  }
 }
 guide.computeBoundingSphere();root.add(guide);

}
