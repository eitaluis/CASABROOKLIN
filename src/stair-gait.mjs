import {CMU_STAIR_SOURCE,CMU_CYCLE_SECONDS,sampleCmuAscent} from './cmu-stair-ascent.mjs?v=approved-20261227-01';
import {sampleCmuStairBody} from './cmu-stair-body.mjs?v=approved-20261227-01';
import {CMU_DESCENT_SOURCE,CMU_DESCENT_SECONDS,sampleCmuDescent} from './cmu-stair-descent.mjs?v=approved-20261227-01';
// Identify an authored flight at the actual actor position and heading.
// For a curved flight each foot gets its own neighboring tread, rather than
// being projected onto the single short segment under the pelvis.
const limit=(x,min,max)=>Math.max(min,Math.min(max,x));
export function stairBelow(point,direction,ramps=[],curves=[]){
 if(!point||!direction)return null;
 let best=null;
 function offer(ax,ay,az,bx,by,bz,width,treads=0,treadLevel=1,curve=null,index=-1){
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
  if(best&&score>=best.score)return;
  const curvedTread=(px,pz)=>{
    if(curve){
      // Treads are positioned by their end (upper archive) or midpoint
      // (lower library), while the controller deliberately walks a smooth
      // centerline between them. Use the closest horizontal tread at the
      // currently occupied revolution, NOT a different floor at the same XZ.
      let pick=null;
      const points=curve.points;
      for(let j=Math.max(1,index-4);j<=Math.min(points.length-1,index+4);j++){
        const a=points[j-1],b=points[j],cx=b.x-a.x,cz=b.z-a.z,d2=cx*cx+cz*cz;
        if(d2<.0001)continue;
        const s=limit(((px-a.x)*cx+(pz-a.z)*cz)/d2,0,1);
        const d=(px-(a.x+cx*s))**2+(pz-(a.z+cz*s))**2;
        const y=curve.treadMode==='center'?(s<.5?a.y:b.y):Math.abs(a.y-b.y)<.001?a.y:b.y;
        const val=d+Math.abs(j-index)*.00001;
        if(!pick||val<pick.score)pick={score:val,y,a,b,s,d2};
      }
      return pick;
    }
    return null;
  };
  const floorAt=(px,pz)=>{
    if(curve){const p=curvedTread(px,pz);if(p)return p.y;}
    const fraction=((px-ax)*dx+(pz-az)*dz)/(length*length);
    if(fraction<=0)return ay;
    if(fraction>=1)return by;
    const v=treads?limit((Math.floor(fraction*treads)+treadLevel)/treads,0,1):fraction;
    return ay+(by-ay)*v;
  };
  // A real shoe fits inside the tread instead of planting its ankle at the
  // next vertical riser (which would clip the toe into the stone). Keep its
  // lateral stride untouched; shift only along the tread's direction.
  const stepCenterAt=(px,pz)=>{
    if(curve){
      const p=curvedTread(px,pz);if(!p)return null;
      const dx=p.b.x-p.a.x,dz=p.b.z-p.a.z,depth=Math.sqrt(p.d2);
      if(depth<.10)return null;
      let fraction=.5;if(curve.treadMode==='center')fraction=p.s<.50?0:1;
      const offset=(fraction-p.s);
      return {x:px+dx*offset,z:pz+dz*offset,depth,y:p.y};
    }
    if(!treads)return null;
    const fraction=((px-ax)*dx+(pz-az)*dz)/(length*length);
    if(fraction<0||fraction>=1)return null;
    const c=(Math.floor(fraction*treads)+.5)/treads;
    return {x:px+dx*(c-fraction),z:pz+dz*(c-fraction),depth:length/treads,y:floorAt(px,pz)};
  };
  best={grade:limit((by-ay)/length*heading,-.85,.85),height,score,treadDepth:treads?length/treads:curve?length:null,
    id:curve??null,axisX:dx/length,axisZ:dz/length,floorAt,stepCenterAt};
 }
 for(const r of ramps)if(r.stair)offer(r.centerX,r.bottomY,r.startZ,r.centerX,r.topY,r.endZ,r.width,r.treads,r.treadLevel);
 for(const r of curves)if(r.stair)for(let i=1;i<r.points.length;i++){
  const a=r.points[i-1],b=r.points[i];offer(a.x,a.y,a.z,b.x,b.y,b.z,r.width,0,1,r,i);
 }
 return best&&{...best,direction:best.grade>0?'up':'down'};
}
// Native step cadence is measured in real tread lengths, not flat running metres.
export function stairTravelSpeed(support,fast=false){
 const step=Number.isFinite(support?.treadDepth)?limit(support.treadDepth,.22,.74):.39;
 return step*(fast?2.5:support?.grade<0?1.95:1.8);
}
const canonical=s=>s.toLowerCase().replace(/[^a-z]/g,'').replace(/^(mixamorig|bip|armature)+/,'');
const legNames=[
 [['leftupleg','lthigh'],['leftleg','lcalf'],['leftfoot','lfoot'],['lefttoebase','ltoe']],
 [['rightupleg','rthigh'],['rightleg','rcalf'],['rightfoot','rfoot'],['righttoebase','rtoe']]
];
// The CMU donor drives the leg, torso and arm beats. The two-bone solver is
// only a retarget/contact correction to keep the exact captured pose on the
// game's actual scale, stair depth and leg proportions. A planted foot stays
// on one tread while the capsule travels to the next; it does not slide up
// the continuous collision ramp with the root.
export function createStairGait(T,root,forwardAxis=1){
 const bones=new Map();
 root.traverse(b=>{if(b.isBone)bones.set(canonical(b.name),b);});
 const bone=(...names)=>names.map(n=>bones.get(n)).find(Boolean);
 const V=()=>new T.Vector3(),Q=()=>new T.Quaternion();
 root.updateWorldMatrix(true,true);
 const rootBindQ=root.getWorldQuaternion(Q()).invert(),origin=root.getWorldPosition(V());
 const legs=legNames.map((names,side)=>({side,bones:names.map(keys=>bone(...keys)),anchor:null,wasContact:false})).filter(l=>l.bones.slice(0,3).every(Boolean));
 for(const l of legs){
  const [upper,lower,ankle,toe]=l.bones;
  l.lengthA=upper.getWorldPosition(V()).distanceTo(lower.getWorldPosition(V()));
  l.lengthB=lower.getWorldPosition(V()).distanceTo(ankle.getWorldPosition(V()));
  l.restAnkle=limit(ankle.getWorldPosition(V()).y-origin.y,.05,.135);
  l.restFoot=rootBindQ.clone().multiply(ankle.getWorldQuaternion(Q()));
  l.restToe=toe?.quaternion.clone();
  l.target=V();
 }
 const torso=bone('spine','spinebase','back'),chest=bone('spine1','spine','spineupper');
 const arms=[
  [bone('leftarm','lupperarm'),bone('leftforearm','lforearm'),bone('lefthand','lhand')],
  [bone('rightarm','rupperarm'),bone('rightforearm','rforearm'),bone('righthand','rhand')]
 ];
 const pelvis=bone('hips','pelvis');
 let weight=0,status=null,lastSupport=null,phase=0,lastRate=0,lastBase=null,lastDirection='',prevHeading=null;
 const base=V(),ahead=V(),sideAxis=V(),hip=V(),knee=V(),foot=V(),aim=V(),axis=V(),pole=V(),solved=V(),old=V(),next=V(),desired=V(),world=V(),pitchAxis=V();
 const rot=Q(),parent=Q(),delta=Q(),inv=Q(),wantedQ=Q(),pitchQ=Q();
 const saved=new Map(),savedP=new Map(),native=new Float32Array(3),body=new Float32Array(19),descentLegs=new Float32Array(6);
 function restore(){for(const [b,q] of saved)b.quaternion.copy(q);for(const [b,p] of savedP)b.position.copy(p);saved.clear();savedP.clear();}
 function remember(b){if(!saved.has(b))saved.set(b,b.quaternion.clone());}
 function steer(b,child,target,w=1){
  if(!b?.parent||!child)return;
  old.subVectors(child.getWorldPosition(next),b.getWorldPosition(old)).normalize();
  next.copy(target).sub(b.getWorldPosition(aim)).normalize();
  if(old.lengthSq()<.8||next.lengthSq()<.8)return;
  remember(b);
  b.parent.getWorldQuaternion(parent);inv.copy(parent).invert();
  delta.setFromUnitVectors(old,next).multiply(parent).premultiply(inv);
  wantedQ.copy(b.quaternion).premultiply(delta).normalize();
  b.quaternion.slerp(wantedQ,w).normalize();b.updateWorldMatrix(false,true);
 }
 function donorDir(b,child,i,w){
  if(!b||!child||b===child)return;
  desired.copy(sideAxis).multiplyScalar(body[i]).addScaledVector(ahead,body[i+2]);desired.y=body[i+1];
  world.copy(b.getWorldPosition(aim)).add(desired);steer(b,child,world,w);
 }
 function clearAnchors(){for(const l of legs){l.anchor=null;l.wasContact=false;}lastBase=null;prevHeading=null;}
 function orientFoot(l,climbing,contact,phasePitch){
  const [,,ankle,toe]=l.bones;if(!ankle.parent)return;
  remember(ankle);
  ankle.parent.getWorldQuaternion(parent).invert();
  const tilt=limit(phasePitch,-.48,.30)*(1-contact);
  pitchQ.setFromAxisAngle(sideAxis,-tilt);
  wantedQ.copy(rot).multiply(l.restFoot).premultiply(pitchQ).premultiply(parent).normalize();
  ankle.quaternion.slerp(wantedQ,weight*(.5+.5*contact));ankle.updateWorldMatrix(false,true);
  if(toe&&l.restToe){remember(toe);toe.quaternion.slerp(l.restToe,weight*(.65+.35*contact));toe.updateWorldMatrix(false,true);}
 }
 function apply(dt,{support,speed=0,upperBody=true}={}){
  dt=limit(Number(dt)||0,0,.12);
  const target=support?1:0, moving=speed>.105;
  if(target)lastSupport=support;
  weight+=(target-weight)*(1-Math.exp(-dt*17));
  const used=support??lastSupport,grade=used?.grade;
  if(!legs.length||!Number.isFinite(grade)||weight<.015){status=null;lastSupport=null;clearAnchors();return;}
  root.getWorldPosition(base);root.getWorldQuaternion(rot);
  ahead.set(0,0,forwardAxis).applyQuaternion(rot).setY(0).normalize();
  sideAxis.set(ahead.z,0,-ahead.x);
  const climbing=grade>0,dir=climbing?'up':'down';
  if(lastDirection&&lastDirection!==dir)clearAnchors();
  if(prevHeading&&ahead.dot(prevHeading)<.60)clearAnchors();
  lastDirection=dir;
  // Cadence follows actual horizontal distance (not joystick strength or a
  // stale resident default). Each two-step cycle advances about two treads.
  const moved=lastBase?Math.hypot(base.x-lastBase.x,base.z-lastBase.z):speed*dt;
  const travel=limit(moved,0,Math.max(.14,speed*dt*2.2));
  lastBase??=V();lastBase.copy(base);prevHeading??=V();prevHeading.copy(ahead);
  if(target){
   const step=Number.isFinite(used.treadDepth)?limit(used.treadDepth,.28,.64):.42;
   // Cap the correction to avoid flicker during a sprint or released input.
   const advance=moving?Math.min(travel/(2*step),dt*1.35):0;
   lastRate=dt>0?advance*(climbing?CMU_CYCLE_SECONDS:CMU_DESCENT_SECONDS)/dt:0;
   phase=(phase+advance)%1;
   if(climbing)sampleCmuStairBody(phase,body);else sampleCmuDescent(phase,body,descentLegs);
   // A wand may lock the casting arm, but never the native forward lean.
   donorDir(torso,chest,0,weight*(moving?.9:.30));
   if(upperBody){
    // Same native take, counterbalanced arms.
    for(let i=0;i<arms.length;i++){const [a,b,c]=arms[i];donorDir(a,b,3+i*6,weight*(moving?.83:.2));donorDir(b,c,6+i*6,weight*(moving?.83:.2));}
   }
  }
  let lowering=0,contacts=0;
  for(const l of legs){
   const {side,bones:[upper,lower,ankle]}=l;
   upper.getWorldPosition(hip);lower.getWorldPosition(knee);ankle.getWorldPosition(foot);
   const original=foot.clone();axis.subVectors(foot,base);const forward=axis.dot(ahead);
   const lengthA=hip.distanceTo(knee),lengthB=knee.distanceTo(foot);
   const scale=limit((lengthA+lengthB)/.85,.50,1.3);
   let contact=0,pitch=0;
   {
    if(climbing)sampleCmuAscent(phase,side,native);else native.set(descentLegs.subarray(side*3,side*3+3));contact=moving?body[15+side*2]:1;pitch=moving?body[16+side*2]:0;
    const stride=Number.isFinite(used.treadDepth)?limit(used.treadDepth/.42,.72,1.28):1;
    const along=moving?native[0]*scale*stride:0;
    foot.addScaledVector(ahead,along-forward);
    const tread=used.floorAt?.(foot.x,foot.z);
    const solid=Number.isFinite(tread)?tread:base.y;
    // Ground support is exactly the visible step; retain the native measured
    // ankle lift and knee lead for a clear step over its next riser.
    const donorHeight=base.y+(l.restAnkle+(native[1]-.085)*scale*limit(Math.abs(grade)/.40,.68,1.40));
    const stepLift=Math.max(0,native[1]-.12)*scale*.75;
    foot.y=contact>.60?solid+l.restAnkle:Math.max(donorHeight,solid+l.restAnkle+stepLift);
    const planted=contact>.58&&target;
    if(planted&&(!l.wasContact||!l.anchor||(!moving&&Math.abs(l.anchor.y-foot.y)>.12)||hip.distanceTo(l.anchor)>lengthA+lengthB+.045)){
      const center=used.stepCenterAt?.(foot.x,foot.z);
      if(center){
        const back=Math.min(.048,center.depth*.12);
        // The heel occupies the rear half of the footprint; this modest
        // offset leaves room for its toe near the higher riser.
        foot.set(center.x-ahead.x*back,center.y+l.restAnkle,center.z-ahead.z*back);
      }
      l.anchor=foot.clone();
    }
    if(!planted)l.anchor=null;
    if(l.anchor){foot.copy(l.anchor);contacts++;}
    l.wasContact=planted;
    if(planted){
      const reach=lengthA+lengthB-.012,dx=foot.x-hip.x,dz=foot.z-hip.z;
      const need=hip.y-foot.y-Math.sqrt(Math.max(.002,reach*reach-dx*dx-dz*dz));
      lowering=Math.max(lowering,need);
    }
   }
   l.nativeKnee=native[2];l.contact=contact;l.pitch=pitch;
   l.target.copy(original).lerp(foot,weight);
  }
  // Contact correction is applied to the internal pelvis, never to the
  // controller/collision height. Prevent overextended stance legs.
  if(pelvis&&lowering>.004){
    savedP.set(pelvis,pelvis.position.clone());
    const correction=limit(lowering,0,.10)*weight;
    const localY=pelvis.parent?.getWorldScale(aim).y||1;pelvis.position.y-=correction/localY;pelvis.updateWorldMatrix(false,true);
  }
  for(const l of legs){
   const {bones:[upper,lower,ankle]}=l;
   upper.getWorldPosition(hip);lower.getWorldPosition(knee);ankle.getWorldPosition(foot);
   const lengthA=hip.distanceTo(knee),lengthB=knee.distanceTo(foot);foot.copy(l.target);
   axis.subVectors(foot,hip);if(axis.lengthSq()<1e-6)continue;
   const d=limit(axis.length(),Math.abs(lengthA-lengthB)+.002,lengthA+lengthB-.004);axis.normalize();
   pole.subVectors(knee,hip).addScaledVector(axis,-pole.dot(axis)).normalize();
   {
    const inc=aim.copy(ahead).addScaledVector(axis,-ahead.dot(axis)).normalize();
    if(inc.lengthSq()>.8)pole.lerp(inc,limit(.62+l.nativeKnee,.50,.98)).normalize();
   }
   if(pole.lengthSq()<.8)pole.copy(ahead).addScaledVector(axis,-ahead.dot(axis)).normalize();
   const along=(d*d+lengthA*lengthA-lengthB*lengthB)/(2*d);
   solved.copy(hip).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,lengthA*lengthA-along*along)));
   foot.copy(hip).addScaledVector(axis,d);
   steer(upper,lower,solved);steer(lower,ankle,foot);
   orientFoot(l,climbing,l.contact,l.pitch);
  }
  status={direction:used.direction??dir,weight,grade,legs:legs.length,source:climbing?CMU_STAIR_SOURCE:CMU_DESCENT_SOURCE,pose:climbing?'recorded full-body ascent':'recorded full-body descent',phase,cadence:lastRate,contacts,moving};
 }
 return {apply,restore,reset(){restore();weight=0;phase=lastRate=0;lastSupport=status=null;lastDirection='';clearAnchors();},snapshot:()=>status};
}
