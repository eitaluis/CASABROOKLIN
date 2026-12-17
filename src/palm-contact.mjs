// Actual posed left-hand surface, never hit against another limb or wardrobe.
export function createPalmContact(T,root){
 let source,triangles,unique,points;
 const ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0));
 const hit=new T.Vector3(),best=new T.Vector3();
 function prepare(){
  root?.traverse(m=>{if(!source&&m.isSkinnedMesh&&m.material?.name==='Skin')source=m;});
  const g=source?.geometry,a=g?.attributes.skinIndex,w=g?.attributes.skinWeight,idx=g?.index;
  if(!a||!w||!idx)return;
  const ids=new Set(source.skeleton.bones.flatMap((b,i)=>/left(?:hand|thumb|index|middle|ring|pinky)/i.test(b.name)?[i]:[]));
  const candidate=new Set();
  for(let i=0;i<a.count;i++){
   let weight=0;for(let j=0;j<4;j++)if(ids.has(a.getComponent(i,j)))weight+=w.getComponent(i,j);
   if(weight>.52)candidate.add(i);
  }
  triangles=[];const keys=new Set();
  for(let i=0;i<idx.count;i+=3){
   const t=[idx.getX(i),idx.getX(i+1),idx.getX(i+2)];
   if(t.every(i=>candidate.has(i))){triangles.push(t);t.forEach(i=>keys.add(i));}
  }
  unique=[...keys];points=new Map(unique.map(i=>[i,new T.Vector3()]));
 }
 return function support(near,out){
  if(!triangles)prepare();
  out.copy(near);
  if(!triangles?.length)return false;
  source.updateWorldMatrix(true,false);source.skeleton.update();
  for(const i of unique){const v=points.get(i);source.getVertexPosition(i,v);source.localToWorld(v);}
  let contact=false;
  // Central palm is preferred. Tiny offsets only rescue a probe on an open
  // finger seam; don't unintentionally sit the miniature on a distal fingertip.
  for(const [dx,dz] of [[0,0],[.007,0],[-.007,0],[0,.007],[0,-.007],[.010,.010],[-.010,-.010]]){
   ray.origin.set(near.x+dx,near.y+.045,near.z+dz);
   let bestY=-Infinity;
   for(const [ia,ib,ic] of triangles)if(ray.intersectTriangle(points.get(ia),points.get(ib),points.get(ic),false,hit)&&Math.abs(hit.y-near.y)<.040&&hit.y>bestY){
    bestY=hit.y;best.copy(hit);contact=true;
   }
   if(contact)break;
  }
  if(contact){out.copy(best);out.y+=.001;}
  return contact;
 };
}
