import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {loadShabtiWarriorSource} from './training-shabti-terracotta.mjs?v=approved-20261227-01';

/** The recovery controller owns the patient. This is a strictly decorative rig. */
export function createWardShabtiAide({THREE:T,getRoom,load=loadShabtiWarriorSource}){
 let model=null,pending=null,bones,rest,bedReady=false,retryAt=0;
 const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const wq=new T.Quaternion(),inv=new T.Quaternion(),turn=new T.Quaternion();
 const pos=v(),from=v(),to=v(),axis=v(),elbow=v(),handTarget=v();
 const clamp=T.MathUtils.clamp;
 const smooth=u=>{const t=clamp(u,0,1);return t*t*(3-2*t);};
 const worldPos=(b,out)=>b.getWorldPosition(out);
 function reserve(){
  if(pending||model||Date.now()<retryAt)return;
  pending=load().then(source=>{
    model=clone(source.scene);model.name='Shabti auxiliar · enfermaria';model.visible=false;
    model.scale.setScalar(1.48);
    bones={};rest={};
    model.traverse(n=>{
      if(n.isBone){bones[n.name]=n;rest[n.name]=n.quaternion.clone();}
      if(n.isMesh){n.castShadow=false;n.receiveShadow=true;}
    });
  }).catch(()=>{retryAt=Date.now()+15000;}).finally(()=>{pending=null;});
 }
 // Rotate in world space, converted back into the actual bone parent frame.
 function swingBone(b,fromDirection,toDirection,amount=1){
   if(!b||!fromDirection.lengthSq()||!toDirection.lengthSq())return;
   turn.setFromUnitVectors(fromDirection.normalize(),toDirection.normalize());
   turn.slerp(inv.identity(),1-amount);
   b.getWorldQuaternion(wq);wq.premultiply(turn);
   b.parent.getWorldQuaternion(inv).invert();b.quaternion.copy(inv.multiply(wq));
   b.updateWorldMatrix(true,true);
 }
 function orientTo(b,child,point,amount=1){
   worldPos(b,pos);worldPos(child,from).sub(pos);to.copy(point).sub(pos);
   swingBone(b,from,to,amount);
 }
 function reach(side,point,weight){
   const a=bones['upperarm_'+side],b=bones['lowerarm_'+side],c=bones['hand_'+side];
   if(!a||!b||!c)return;
   const aw=worldPos(a,v()),bw=worldPos(b,v()),cw=worldPos(c,v());
   const l1=aw.distanceTo(bw),l2=bw.distanceTo(cw);
   const dir=axis.copy(point).sub(aw),dist=clamp(dir.length(),.05,l1+l2-.004);
   dir.normalize();
   const along=(dist*dist+l1*l1-l2*l2)/(2*dist),bend=Math.sqrt(Math.max(.0001,l1*l1-along*along));
   // Elbows stay underneath and toward the aisle, never buried in the bed.
   const pole=v(.23,-1,side==='l'?-.22:.22);pole.addScaledVector(dir,-pole.dot(dir)).normalize();
   elbow.copy(aw).addScaledVector(dir,along).addScaledVector(pole,bend);
   orientTo(a,b,elbow,weight);orientTo(b,c,point,weight);
 }
 function update(state,visible){
   const room=getRoom?.();
   const phase=state?.phase;
   if((phase==='waiting'||phase==='waking'||(visible&&room))&&!bedReady){reserve();bedReady=Boolean(model);}
   if(!model)return;
   const patient=state?.ward?.bed;
   const active=Boolean(room&&visible&&patient&&(phase==='waking'||phase==='rising'));
   model.visible=active;
   if(!active)return;
   if(model.parent!==room)room.add(model);
   const [x,y,z]=patient,t=state.elapsed??0;
   const assist=(phase==='waking'?smooth(t/.24):1-smooth(t/.37));
   model.position.set(x+.825+.12*(1-assist),y,z-.34+.09*(1-assist));
   model.rotation.y=-Math.PI/2;
   for(const [name,b] of Object.entries(bones))b.quaternion.copy(rest[name]);
   model.updateWorldMatrix(true,true);
   if(bones.spine_01&&bones.spine_03){
     const spine=worldPos(bones.spine_01,v()),neck=worldPos(bones.spine_03,v());
     neck.x-=.09*assist;neck.y-=.065*assist;neck.z+=.018*assist;
     orientTo(bones.spine_01,bones.spine_03,neck);
   }
   const work=.5-.5*Math.cos(t*Math.PI*2.2);
   reach('r',handTarget.set(x+.32,y+.825+.04*work,z-.18+.064*work),.94*assist);
   reach('l',handTarget.set(x+.38,y+.83,z+.035-.042*work),.85*assist);
   if(bones.neck_01&&bones.Head)orientTo(bones.neck_01,bones.Head,v(x+.49,y+1.03,z-.27),.28*assist);
 }
 return {prepare:reserve,update,snapshot:()=>({loaded:!!model,visible:!!model?.visible,position:model?.position.toArray()??null})};
}
