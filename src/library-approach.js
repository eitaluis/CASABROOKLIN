import {HALL_HQ as plan} from './hall-hq-plan.mjs?v=approved-20261227-01';
// The genuine library's circular void continues above its retained lower room.
// The Hall portal opens directly onto the upper landing and down the wall.
const CENTER_Z=-.5,R=15.50,TOP=13.175,LOW=-7,W=2.76;
const door=plan.library,THETA=-Math.PI/2,END=-Math.PI*2,STEPS=120;
const mix=(a,b,t)=>a+(b-a)*t;
export const LIBRARY_UPPER_LANDING=Object.freeze([door.x,TOP,door.landZ]);
export function libraryApproachPoint(t){
 const theta=mix(THETA,END,t),r=mix(Math.abs(door.landZ-CENTER_Z),10.35,t);
 return [Math.cos(theta)*r,mix(TOP,LOW,t),CENTER_Z+Math.sin(theta)*r];
}
export function buildLibraryApproach({THREE,scene,limestone,colliders,groundSurfaces,walkableCurves,walkablePlatforms}) {
 const stone=new THREE.MeshStandardMaterial({color:0xc1b18f,map:limestone??null,roughness:.94});
 const railMat=new THREE.MeshStandardMaterial({color:0x755f42,metalness:.5,roughness:.49});
 const body=new THREE.Group();body.name='Câmara redonda e escada física da Biblioteca';scene.add(body);
 function slab(name,x,y,z,w,d,register=true){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,.24,d),stone);
  m.name=name;m.position.set(x,y-.12,z);m.receiveShadow=true;body.add(m);groundSurfaces.push(m);
  if(register)walkablePlatforms?.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,height:y});
  return m;
 }
 slab('Patamar de entrada da Biblioteca com vista da câmara',door.x,TOP,door.mouthZ,2.84,2.8);
 // Side guards leave the Hall doorway and the westerly stair mouth open.
 for(const [x,z,w,d] of [[1.41,door.mouthZ,.10,2.72],[-1.41,door.mouthZ+.55,.10,1.6],[1.18,door.mouthZ-1.37,.44,.10]]){
  const handrail=new THREE.Mesh(new THREE.BoxGeometry(w,.105,d),railMat);
  handrail.name='Guarda do patamar sobre a Biblioteca';handrail.position.set(x,TOP+1.03,z);body.add(handrail);
  const railBase=new THREE.Mesh(new THREE.BoxGeometry(w,.08,d),railMat);
  railBase.position.set(x,TOP+.22,z);body.add(railBase);
  const n=Math.max(2,Math.ceil(Math.max(w,d)/.52));
  for(let i=0;i<n;i++){
   const post=new THREE.Mesh(new THREE.BoxGeometry(.067,.92,.067),railMat);
   const t=n>1?i/(n-1)-.5:0;
   post.position.set(x+(w>.15?w*t:0),TOP+.51,z+(d>.15?d*t:0));body.add(post);
  }
  colliders.push({minX:x-w/2,maxX:x+w/2,minY:TOP+.04,maxY:TOP+1.08,minZ:z-d/2,maxZ:z+d/2,walkingCollisionClass:'archive',walkingZones:['hall','archive']});
 }
 const lintel=new THREE.Mesh(new THREE.BoxGeometry(3.03,.21,2.75),stone);
 lintel.name='Forro contínuo sobre a entrada da Biblioteca';lintel.position.set(door.x,16.23,-14.48);body.add(lintel);
 const path=[new THREE.Vector3(door.x,TOP,-14.5)],postList=[],mat=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3();
 const vec=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);
 const steps=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),stone,STEPS);
 steps.name='Degraus de pedra da espiral principal';steps.receiveShadow=true;body.add(steps);groundSurfaces.push(steps);
 const points=Array.from({length:STEPS+1},(_,i)=>new THREE.Vector3(...libraryApproachPoint(i/STEPS)));
 path.push(...points);
 const rail=(side)=>{
  const rs=points.map((p,i)=>{
   const radial=new THREE.Vector3(p.x,0,p.z-CENTER_Z).normalize();
   const off=side*(W/2-.065);
   // Close neither the arrival from the Hall nor the handoff to lower stairs.
   return p.clone().addScaledVector(radial,off).add(new THREE.Vector3(0,.98,0));
  }).slice(side>0?6:0,-3);
  const line=new THREE.CatmullRomCurve3(rs);
  const m=new THREE.Mesh(new THREE.TubeGeometry(line,STEPS*3,.062,7,false),railMat);
  m.name='Corrimão contínuo das escadas da Biblioteca';body.add(m);
  for(let j=1;j<rs.length;j++){
   const a=rs[j-1],b=rs[j];
   colliders.push({minX:Math.min(a.x,b.x)-.047,maxX:Math.max(a.x,b.x)+.047,
    minY:Math.min(a.y,b.y)-.95,maxY:Math.max(a.y,b.y)+.05,
    minZ:Math.min(a.z,b.z)-.047,maxZ:Math.max(a.z,b.z)+.047,
    walkingCollisionClass:'archive',walkingZones:['archive','library']});
   if(j%3===0)postList.push([b.x,b.y-.48,b.z]);
  }
 };
 for(let i=0;i<STEPS;i++){
  const a=points[i],b=points[i+1],d=b.clone().sub(a);d.y=0;
  q.setFromAxisAngle(Y,Math.atan2(d.x,d.z));
  vec.copy(a).lerp(b,.5);vec.y=b.y-.13;
  mat.compose(vec,q,s.set(W,.26,d.length()+.115));steps.setMatrixAt(i,mat);
 }
 steps.instanceMatrix.needsUpdate=true;
 rail(-1);rail(1);
 const posts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.045,.059,.93,7),railMat,postList.length);
 for(let i=0;i<postList.length;i++)posts.setMatrixAt(i,mat.makeTranslation(...postList[i]));body.add(posts);
 for(const i of [40,80]){
  const p=points[i];const landing=slab('Descanso de pedra entre pavimentos',p.x,p.y,p.z,2.95,.93,false);
  const d=points[i+1].clone().sub(points[i-1]);landing.rotation.y=Math.atan2(d.x,d.z);
 }
 slab('Ligação com o lance inferior da biblioteca',10.35,LOW,-.45,2.96,1.40);
 const shell=new THREE.Group();shell.name='Alvenaria da câmara circular';body.add(shell);
 const wallMat=stone.clone();wallMat.side=THREE.BackSide;
 const shellWall=(yu,yl,r,theta=0,len=Math.PI*2,bottomRadius=R)=>{
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r,bottomRadius,yu-yl,112,1,true,theta,len),wallMat);
  m.position.set(0,(yu+yl)/2,CENTER_Z);m.name='Parede opaca da câmara da Biblioteca';shell.add(m);return m;
 };
 // The upper ring must stay cylindrical around the actual landing: a taper
 // to the lower radius here intersects Carter and the railing near the top.
 // The only cut is the Library portal at the foot of the Hall threshold.
 shellWall(12.92,LOW,17.05);
 shellWall(16.50,12.88,17.05,Math.PI+.13,Math.PI*2-.26,17.05);
 // The opening behind the upper landing looks onto the Hall only when seen
 // from the Hall. Inside the chamber it is beyond the real threshold and
 // exposes empty sky when looking outward; close just this outer wall sector.
 const interiorWall=shellWall(16.50,12.88,17.05,Math.PI-.13,.26,17.05);
 interiorWall.name='Alvenaria posterior do patamar superior';interiorWall.visible=false;
 const lid=new THREE.Mesh(new THREE.CircleGeometry(17.1,104),wallMat);
 lid.position.set(0,16.48,CENTER_Z);lid.rotation.x=-Math.PI/2;lid.name='Forro opaco da câmara redonda';shell.add(lid);
 const lights=[];
 for(const i of [8,29,50,72,94,115]){
  const p=points[i].clone();p.y+=2;
  const lamp=new THREE.PointLight(0xffd1a1,1.9,8,1.55);lamp.position.copy(p);lamp.visible=false;body.add(lamp);lights.push(lamp);
 }
 // The Hall finish carries up to the real library sill, then gives way
 // to the circular chamber's bronze rail and warm stone. No extra blocker.
 const threshold=new THREE.Mesh(new THREE.PlaneGeometry(2.68,1.56),stone);
 threshold.name='Soleira contínua do Grande Salão à Biblioteca';
 threshold.rotation.x=-Math.PI/2;threshold.position.set(door.x,TOP+.014,-14.1);
 threshold.receiveShadow=true;body.add(threshold);
 const brassSill=new THREE.Mesh(new THREE.BoxGeometry(2.68,.015,.073),railMat);
 brassSill.name='Filete embutido que marca a escadaria da Biblioteca';
 brassSill.position.set(door.x,TOP+.012,-14.88);body.add(brassSill);
 walkableCurves.push({stair:true,treadMode:"end",points:path,width:W,maxSnapHeight:.90,followCenterline:true});
 return {setHallFinish(material){if(material)threshold.material=material;},update(p,zone,camera,openFromHall=false){
  if(zone==='archive'&&camera?.position){
   // The third-person boom cannot cross stone and reveal the exterior behind it.
   const c=camera.position,rz=c.z-CENTER_Z,d=Math.hypot(c.x,rz), limit=16.33;
   if(d>limit){c.x*=limit/d;c.z=CENTER_Z+rz*limit/d;}
   c.y=Math.min(16.13,c.y);
  }
  const interior=zone==='archive'||zone==='library';
  const viewFromHall=openFromHall&&zone==='hall'&&p.y>12.8&&p.z<plan.rear+3&&Math.abs(p.x-door.x)<3.10;
  shell.visible=interior||viewFromHall;
  // The lower chamber is visible through the opened doorway, but its low
  // lid must never draw through the Great Hall's four-storey void.
  lid.visible=interior;
  interiorWall.visible=interior;
  const lit=interior||viewFromHall?new Set(lights.slice().sort((a,b)=>a.position.distanceToSquared(p)-b.position.distanceToSquared(p)).slice(0,2)):null;
  for(const lamp of lights)lamp.visible=Boolean(lit?.has(lamp));
 }};
}
