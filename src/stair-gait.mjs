// Stair classification is based on explicitly authored step surfaces, never
// inferred merely from vertical change on walkable floors, roofs or ramps.
const limit=(x,min,max)=>Math.max(min,Math.min(max,x));
export function stairBelow(point,direction,ramps=[],curves=[]){
 if(!point||!direction)return null;
 let best=null;
 function offer(ax,ay,az,bx,by,bz,width,treads=0,treadLevel=1){
  const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
  if(length<.001||Math.abs(by-ay)/length<.09)return;
  const t=((point.x-ax)*dx+(point.z-az)*dz)/(length*length);
  if(t<-.055||t>1.055)return;
  const u=limit(t,0,1),distance=Math.hypot(point.x-(ax+dx*u),point.z-(az+dz*u));
  const height=ay+(by-ay)*u,vertical=Math.abs(height-point.y);
  if(distance>width*.5+.05||vertical>.40)return;
  const heading=(direction.x*dx+direction.z*dz)/length;
  if(Math.abs(heading)<.28)return;
  const score=vertical*2+distance;
  if(!best||score<best.score)best={grade:limit((by-ay)/length*heading,-.85,.85),height,score,
   floorAt(px,pz){
     const progress=limit(((px-ax)*dx+(pz-az)*dz)/(length*length),0,1);
     const t=treads?limit((Math.min(treads-1,Math.floor(progress*treads))+treadLevel)/treads,0,1):progress;
     return ay+(by-ay)*t;
   }};
 }
 for(const r of ramps)if(r.stair)offer(r.centerX,r.bottomY,r.startZ,r.centerX,r.topY,r.endZ,r.width,r.treads,r.treadLevel);
 for(const r of curves)if(r.stair)for(let i=1;i<r.points.length;i++){
  const a=r.points[i-1],b=r.points[i];offer(a.x,a.y,a.z,b.x,b.y,b.z,r.width);
 }
 return best&&{...best,direction:best.grade>0?'up':'down'};
}
const canonical=s=>s.toLowerCase().replace(/[^a-z]/g,'').replace(/^(mixamorig|bip|armature)+/,'');
const legNames=[
 [['leftupleg','lthigh'],['leftleg','lcalf'],['leftfoot','lfoot']],
 [['rightupleg','rthigh'],['rightleg','rcalf'],['rightfoot','rfoot']]
];
// Small two-bone foot adaptation atop the already-approved walk; this is
// procedural, not a mislabeled KinemIQ staircase asset.
export function createStairGait(T,root,forwardAxis=1){
 const bones=new Map();
 root.traverse(b=>{if(b.isBone)bones.set(canonical(b.name),b);});
 const legs=legNames.map(names=>names.map(keys=>keys.map(k=>bones.get(k)).find(Boolean))).filter(l=>l.every(Boolean));
 let weight=0,status=null,lastSupport=null;
 const V=()=>new T.Vector3(),Q=()=>new T.Quaternion();
 const base=V(),ahead=V(),hip=V(),knee=V(),foot=V(),aim=V(),axis=V(),pole=V(),solved=V(),old=V(),next=V();
 const rot=Q(),parent=Q(),delta=Q(),saved=new Map();
 function restore(){
  for(const [b,q] of saved)b.quaternion.copy(q);
  saved.clear();
 }
 function steer(b,child,target){
  if(!b.parent)return;
  old.subVectors(child.getWorldPosition(next),b.getWorldPosition(old)).normalize();
  next.copy(target).sub(b.getWorldPosition(aim)).normalize();
  if(old.lengthSq()<.8||next.lengthSq()<.8)return;
  saved.set(b,b.quaternion.clone());
  b.parent.getWorldQuaternion(parent);
  delta.setFromUnitVectors(old,next).multiply(parent).premultiply(parent.clone().invert());
  b.quaternion.premultiply(delta).normalize();b.updateWorldMatrix(false,true);
 }
 function apply(dt,{support,speed=0}={}){
  const target=support&&speed>.13?1:0;
  if(target)lastSupport=support;
  weight+=(target-weight)*(1-Math.exp(-Math.max(0,dt)*15));
  const used=support??lastSupport,grade=used?.grade;
  if(!legs.length||!Number.isFinite(grade)||weight<.015){status=null;lastSupport=null;return;}
  root.getWorldPosition(base);root.getWorldQuaternion(rot);
  ahead.set(0,0,forwardAxis).applyQuaternion(rot).setY(0).normalize();
  for(const [upper,lower,ankle] of legs){
   upper.getWorldPosition(hip);lower.getWorldPosition(knee);ankle.getWorldPosition(foot);
   axis.subVectors(foot,base);const forward=axis.dot(ahead);
   const lengthA=hip.distanceTo(knee),lengthB=knee.distanceTo(foot);
   const scale=limit((lengthA+lengthB)/.85,.50,1.3);
   const swing=limit((foot.y-base.y-.06*scale)/(.22*scale),0,1);
   const offset=limit(forward*grade,-.22*scale,.23*scale)+(grade>0?.055:.020)*swing*scale;
   const tread=used.floorAt?.(foot.x+ahead.x*.045,foot.z+ahead.z*.045);
   // The controller's support is intentionally a continuous plane; visible
   // stone treads can be as much as one riser higher. Clamp the ankle to
   // the actual top at this foot, then let the leg solver bend the knee.
   const actual=Number.isFinite(tread)?tread+.091*scale:foot.y;
   foot.y+=Math.max(offset,actual-foot.y)*weight;
   if(grade<0)foot.addScaledVector(ahead,Math.max(0,forward)*.10*weight);
   axis.subVectors(foot,hip);
   if(axis.lengthSq()<1e-6)continue;
   const d=limit(axis.length(),Math.abs(lengthA-lengthB)+.002,lengthA+lengthB-.004);axis.normalize();
   pole.subVectors(knee,hip).addScaledVector(axis,-pole.dot(axis)).normalize();
   if(pole.lengthSq()<.8)pole.copy(ahead).addScaledVector(axis,-ahead.dot(axis)).normalize();
   const along=(d*d+lengthA*lengthA-lengthB*lengthB)/(2*d);
   solved.copy(hip).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,lengthA*lengthA-along*along)));
   foot.copy(hip).addScaledVector(axis,d);
   steer(upper,lower,solved);steer(lower,ankle,foot);
  }
  status={direction:used.direction??(grade>0?'up':'down'),weight,grade,legs:legs.length};
 }
 return {apply,restore,reset(){restore();weight=0;lastSupport=status=null;},snapshot:()=>status};
}
