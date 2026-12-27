import {HALL_HQ as plan} from './hall-hq-plan.mjs?v=approved-20261227-01';
// One intentional opening through two real roof layers. Book cedar remains
// around the perimeter; the central glazed lightwell is the approved adaptation.
export const GREAT_HALL_SKYLIGHT=Object.freeze({x:0,z:-.5,w:8.5,d:7.15,soffitY:28.55,roofY:30.45});
const spec=GREAT_HALL_SKYLIGHT;
export function roofRing(width,depth,x=spec.x,z=spec.z){
 return [
  [x-(width+spec.w)/4,z,(width-spec.w)/2,depth],
  [x+(width+spec.w)/4,z,(width-spec.w)/2,depth],
  [x,z-(depth+spec.d)/4,spec.w,(depth-spec.d)/2],
  [x,z+(depth+spec.d)/4,spec.w,(depth-spec.d)/2],
 ];
}
export function installGreatHallSkylight({THREE,roof,soffit,top=soffit,cedar,steel}){
 const box=(parent,mat,name,x,y,z,w,h,d)=>{
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);mesh.name=name;
  mesh.position.set(x,y,z);mesh.receiveShadow=true;parent.add(mesh);return mesh;
 };
 const {x,z,w,d,roofY,soffitY}=spec;
 for(const [u,v,a,b] of roofRing(28.5,20))box(soffit,cedar,'Forro de cedro no perímetro da claraboia',u,soffitY,v,a,.38,b);
 for(const [u,v,a,b] of roofRing(33,24))box(roof,cedar,'Telhado de cedro no perímetro da claraboia',u,roofY,v,a,.8,b);
 const panelY=roofY+.51;
 const well=(panelY+soffitY)*.5,wellHeight=(panelY-soffitY)+.16;
 for(const s of [-1,1]){
  box(soffit,cedar,'Revestimento lateral da claraboia',x+s*(w/2+.065),well,z,.13,wellHeight,d+.18);
  box(soffit,cedar,'Revestimento de topo da claraboia',x,well,z+s*(d/2+.065),w+.21,wellHeight,.13);
  box(top,steel,'Aro lateral de aço',x+s*(w/2+.04),panelY,z,.16,.16,d+.14);
  box(top,steel,'Aro de topo de aço',x,panelY,z+s*(d/2+.04),w+.22,.16,.16);
 }
 // Neutral translucent safety glass; no additional reflections, target or sound.
 const glass=new THREE.MeshBasicMaterial({color:0x98bac7,transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide});
 const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,d),glass);
 panel.name='Vidro da claraboia central';panel.position.set(x,panelY-.035,z);panel.rotation.x=Math.PI/2;
 top.add(panel);
 for(const k of [-.25,0,.25])box(top,steel,'Montante fino da claraboia',x+k*w,panelY,z,.085,.10,d);
 box(top,steel,'Travessa fina da claraboia',x,panelY,z,w,.10,.085);
}
// No rafters run through the opening. Outer cedar beams keep their original run.
export function restoreCedarRafters({THREE,root}){
 const rafters=[];root.traverse(o=>{if(o.name==='viga de cedro do teto')rafters.push(o);});
 for(const beam of rafters){
  if(Math.abs(beam.position.z-spec.z)>spec.d/2+.22)continue;
  const parent=beam.parent,len=(28-spec.w)/2;
  for(const side of [-1,1]){
   const half=new THREE.Mesh(new THREE.BoxGeometry(len,.5,.5),beam.material);
   half.name='Viga de cedro inteira até a claraboia';half.position.set(side*(spec.w+len)*.5,28.12,beam.position.z);
   half.castShadow=beam.castShadow;half.receiveShadow=beam.receiveShadow;parent.add(half);
  }
  beam.visible=false;
 }
}

// The Library / Great Hall book plan has a closed cedar soffit. Training has
// its own longitudinal skylight; this swap leaves the exterior walking surface.
export function installGreatHallCedarRoof({THREE,roof,soffit,cedar}){
 const {x,z,roofY,soffitY}=spec;
 for(const [parent,name,y,w,h,d] of [
   [soffit,'Forro contínuo de cedro do Grande Salão',soffitY,28.5,.38,plan.front-plan.rear],
   [roof,'Cobertura contínua do Grande Salão',roofY,33,.8,plan.roofDepth],
 ]){
   const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),cedar);
   mesh.name=name;mesh.position.set(x,y,plan.roofCenterZ);mesh.receiveShadow=true;parent.add(mesh);
 }
 const glaze=new THREE.MeshStandardMaterial({color:0x193848,metalness:.49,roughness:.44,emissive:0x071b29,emissiveIntensity:.35});
 const brass=new THREE.MeshStandardMaterial({color:0x826451,metalness:.45,roughness:.51});
 for(let i=0;i<8;i++){
   const pane=new THREE.Mesh(new THREE.BoxGeometry(2.35,.10,1.00),glaze);
   pane.name='Painel escuro quadriculado no eixo do forro';pane.position.set(0,soffitY-.232,7.4-i*2.40);soffit.add(pane);
   for(let j=-2;j<=2;j++){
     const m=new THREE.Mesh(new THREE.BoxGeometry(.035,.031,1.02),brass);
     m.position.set(j*.46,soffitY-.291,pane.position.z);soffit.add(m);
   }
   const m=new THREE.Mesh(new THREE.BoxGeometry(2.34,.031,.037),brass);
   m.position.set(0,soffitY-.291,pane.position.z);soffit.add(m);
 }
}
