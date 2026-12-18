import {CMU_STAIR_SOURCE,CMU_CYCLE_SECONDS,cmuStairCadence,sampleCmuAscent} from './cmu-stair-ascent.mjs?v=cmu-83-34-01';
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
  if(!best||score<best.score)best={grade:limit((by-ay)/length*heading,-.85,.85),height,score,treadDepth:treads?length/treads:null,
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
// CMU supplies the ascending lower-body path; authored treads still own
// foot contact. Descending retains the existing procedural support.
export function createStairGait(T,root,forwardAxis=1){
 const bones=new Map();
 root.traverse(b=>{if(b.isBone)bones.set(canonical(b.name),b);});
 const legs=legNames.map((names,side)=>({side,bones:names.map(keys=>keys.map(k=>bones.get(k)).find(Boolean))})).filter(l=>l.bones.every(Boolean));
 let weight=0,status=null,lastSupport=null,phase=0,lastRate=0;
 const V=()=>new T.Vector3(),Q=()=>new T.Quaternion();
 const base=V(),ahead=V(),hip=V(),knee=V(),foot=V(),aim=V(),axis=V(),pole=V(),solved=V(),old=V(),next=V();
 const rot=Q(),parent=Q(),delta=Q(),saved=new Map(),native=new Float32Array(3);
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
  const climbing=grade>0;
  if(climbing&&target){
   const rate=cmuStairCadence(speed,used.treadDepth);
   lastRate=lastRate?lastRate+(rate-lastRate)*(1-Math.exp(-dt*10)):rate;
   phase=(phase+dt*lastRate/CMU_CYCLE_SECONDS)%1;
  }
  root.getWorldPosition(base);root.getWorldQuaternion(rot);
  ahead.set(0,0,forwardAxis).applyQuaternion(rot).setY(0).normalize();
  for(const {side,bones:[upper,lower,ankle]} of legs){
   upper.getWorldPosition(hip);lower.getWorldPosition(knee);ankle.getWorldPosition(foot);
   axis.subVectors(foot,base);const forward=axis.dot(ahead);
   const lengthA=hip.distanceTo(knee),lengthB=knee.distanceTo(foot);
   const scale=limit((lengthA+lengthB)/.85,.50,1.3);
   const swing=limit((foot.y-base.y-.06*scale)/(.22*scale),0,1);
   const offset=limit(forward*grade,-.22*scale,.23*scale)+(grade>0?.055:.020)*swing*scale;
   let donorHeight=NaN;
   if(climbing){
    sampleCmuAscent(phase,side,native);
    const stride=Number.isFinite(used.treadDepth)?limit(used.treadDepth/.42,.69,1.27):1;
    const along=native[0]*scale*stride*(1+Math.max(0,lastRate-1)*.23);
    foot.addScaledVector(ahead,(along-forward)*weight);
    donorHeight=base.y+(.091+(native[1]-.085)*limit(grade/.40,.56,1.38))*scale;
   }
   const tread=used.floorAt?.(foot.x+ahead.x*.045,foot.z+ahead.z*.045);
   // The controller's support is intentionally a continuous plane; visible
   // stone treads can be as much as one riser higher. Clamp the ankle to
   // the actual top at this foot, then let the leg solver bend the knee.
   const actual=Number.isFinite(tread)?tread+.091*scale:foot.y;
   if(climbing)foot.y+=(Math.max(donorHeight,actual)-foot.y)*weight;
   else foot.y+=Math.max(offset,actual-foot.y)*weight;
   if(grade<0)foot.addScaledVector(ahead,Math.max(0,forward)*.10*weight);
   axis.subVectors(foot,hip);
   if(axis.lengthSq()<1e-6)continue;
   const d=limit(axis.length(),Math.abs(lengthA-lengthB)+.002,lengthA+lengthB-.004);axis.normalize();
   pole.subVectors(knee,hip).addScaledVector(axis,-pole.dot(axis)).normalize();
   if(climbing){
    const inc=aim.copy(ahead).addScaledVector(axis,-ahead.dot(axis)).normalize();
    if(inc.lengthSq()>.8)pole.lerp(inc,weight*limit(.33+native[2],.19,.72)).normalize();
   }
   if(pole.lengthSq()<.8)pole.copy(ahead).addScaledVector(axis,-ahead.dot(axis)).normalize();
   const along=(d*d+lengthA*lengthA-lengthB*lengthB)/(2*d);
   solved.copy(hip).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,lengthA*lengthA-along*along)));
   foot.copy(hip).addScaledVector(axis,d);
   steer(upper,lower,solved);steer(lower,ankle,foot);
  }
  status={direction:used.direction??(grade>0?'up':'down'),weight,grade,legs:legs.length,source:climbing?CMU_STAIR_SOURCE:'procedural-descent',phase:climbing?phase:null,cadence:climbing?lastRate:null};
 }
 return {apply,restore,reset(){restore();weight=0;phase=lastRate=0;lastSupport=status=null;},snapshot:()=>status};
}
