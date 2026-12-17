import {EXHIBITION_RINGS} from './resident-court-route.mjs?v=exhibition-20261217a';
// Single display-only practice exchange with pooled geometry; no damage/energy
// to Carter, no combat input, lights or effects that can affect the class.
export function createExhibitionView({THREE,root}){
 const group=new THREE.Group();group.name='Duelo amigável dos moradores';group.visible=false;root.add(group);
 const white=new THREE.MeshBasicMaterial({color:0xe4ede5,transparent:true,opacity:.72,depthWrite:false});
 const ringGeom=new THREE.TorusGeometry(1.42,.023,5,44);
 const colors=[0xffbe88,0x8bd8db],rings=EXHIBITION_RINGS.map(p=>{
   const m=new THREE.Mesh(ringGeom,white);m.rotation.x=-Math.PI/2;m.position.set(p.x,p.y+.028,p.z);group.add(m);return m;
 });
 const spark=new THREE.Mesh(new THREE.SphereGeometry(.13,8,6),new THREE.MeshBasicMaterial({color:colors[0],transparent:true,depthWrite:false}));
 const guard=new THREE.Mesh(new THREE.SphereGeometry(1.15,10,7),new THREE.MeshBasicMaterial({
  color:colors[1],transparent:true,opacity:.2,wireframe:true,depthWrite:false
 }));
 group.add(spark,guard);
 return {update(s,visible){
  group.visible=visible&&s?.phase==='exhibition';if(!group.visible)return;
  const t=s.seconds%3.2,i=Math.floor(s.seconds/3.2)%2;
  const a=EXHIBITION_RINGS[i],b=EXHIBITION_RINGS[1-i],w=Math.min(1,Math.max(0,(t-.82)/.70));
  spark.visible=t>.42&&t<1.52;
  spark.position.set(a.x+(b.x-a.x)*w,a.y+1.24+.38*Math.sin(Math.PI*w),a.z+(b.z-a.z)*w);
  spark.material.color.setHex(colors[i]);spark.scale.setScalar(.72+Math.sin(Math.PI*w)*1.2);
  guard.visible=t>1.38&&t<1.84;
  guard.material.color.setHex(colors[1-i]);guard.material.opacity=guard.visible?.36*(1-(t-1.38)/.46):.0;
  guard.position.set(b.x,b.y+1.02,b.z);rings.forEach(r=>r.visible=true);
 }};
}
