// Presentation-only layer over the exact restore50 model and approved clips.
// Local +Z is nose, local −X is bird-right; independent shoulder/elbow/wrist
// supports a shaped wing instead of tilting the entire model as a rigid form.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const rad=Math.PI/180;
const smooth=t=>t*t*(3-2*t);
const cycle=[
 // time, shoulder-roll, elbow-roll, wrist-roll, shoulder-sweep, elbow-sweep, wrist-sweep, tail-up
 [0, .23, .13, -.08, .02, .04, .12, .02],
 [.20, .77, .28, .26, -.10, .01, .05, -.08],
 [.34, .91, .23, .09, -.07, -.03, -.05, -.12],
 [.55,-.66,-.12,-.22, .11, .16, .24, .17],
 [.67,-.70,-.17,-.20, .14, .23, .33, .19],
 [.83,-.24,.00,-.25, .12, .16, .35, .11],
 [1, .23, .13, -.08, .02, .04, .12, .02],
];
const recoverPose=[.19,.11,-.07,-.11,-.09,.025];
const tuck=[-.10,.13,-.035,.46,.50,.39];
function stroke(phase,out){
 let i=1;
 while(i<cycle.length-1&&phase>cycle[i][0])i++;
 const a=cycle[i-1],b=cycle[i];
 const t=smooth(clamp((phase-a[0])/(b[0]-a[0]),0,1));
 for(let j=0;j<7;j++)out[j]=mix(a[j+1],b[j+1],t);
}
export function createPeregrineVerticalEnvelope(){
 let climb=0,dive=0,recovery=0,clock=0,wasDiving=false;
 const response=(from,to,hz,dt)=>mix(from,to,1-Math.exp(-hz*dt));
 return {
   update(dt,{phase,verticalSpeed,speed}) {
     if(phase!=='flight'){climb=dive=recovery=clock=0;wasDiving=false;return {climb,dive,recovery,clock};}
     const moving=smooth(clamp((speed-.48)/2.25,0,1));
     const desiredUp=smooth(clamp((verticalSpeed-.11)/.91,0,1))*moving;
     const desiredDown=smooth(clamp((-verticalSpeed-.13)/.94,0,1))*moving;
     // Schmitt threshold: brake/floor noise near the seam must not restart a
     // pull-out every frame. Only a full descent opens the recovery latch.
     const diving=desiredDown>(wasDiving?.16:.42);
     if(wasDiving&&!diving&&dive>.29)recovery=Math.max(recovery,.78);
     if(diving)recovery=0;
     wasDiving=diving;
     climb=response(climb,desiredUp,desiredUp>climb?7.7:8.8,dt);
     dive=response(dive,desiredDown,desiredDown>dive?8.3:7.6,dt);
     recovery=Math.max(0,recovery-dt*1.35);
     clock=(clock+dt*mix(1.65,2.16,climb))%1;
     return {climb,dive,recovery,clock};
   }
 };
}
export function bindPeregrineVerticalPose(THREE,actor){
 const wings=['Shoulder','Elbow','Wrist'].map(n=>[actor.getObjectByName(n+'_L'),actor.getObjectByName(n+'_R')]);
 const body=actor.getObjectByName('BirdBody'), tail=actor.getObjectByName('Tail');
 if(!tail||!body||wings.flat().some(node=>!node?.isBone))return null;
 const nodes=[body,tail,...wings.flat()];
 const original=nodes.map(b=>({q:new THREE.Quaternion(),s:new THREE.Vector3(),b}));
 const z=new THREE.Vector3(0,0,1), y=new THREE.Vector3(0,1,0), x=new THREE.Vector3(1,0,0);
 const r=new THREE.Quaternion(),turn=new THREE.Quaternion(),delta=new THREE.Quaternion();
 const identity=new THREE.Quaternion();
 const articulated=new Float32Array(7),power=new Float32Array(7),weighted=new Float32Array(6);
 let applied=false;
 function restore(){
   if(!applied)return;
   for(const {b,q,s} of original){b.quaternion.copy(q);b.scale.copy(s);}
   applied=false;
 }
 function steer(b,desired,amount){
   delta.copy(b.quaternion).invert().multiply(desired);
   b.quaternion.multiply(turn.copy(identity).slerp(delta,amount));
 }
 return {
   restore,
   apply({climb,dive,recovery,clock,boost=0,beatClock=0}){
     if(climb+dive+recovery+boost<.004)return;
     for(const o of original){o.q.copy(o.b.quaternion);o.s.copy(o.b.scale);}
     applied=true;
     stroke(clock,articulated);
     stroke(beatClock,power);
     const drive=boost*.86;
     const weight=climb+dive+recovery+drive,bankAmount=clamp(weight,0,1);
     for(let i=0;i<6;i++){
       const wingGain=i===0?1.18:i===1?1.12:1.05;
       weighted[i]=(articulated[i]*climb+tuck[i]*dive+recoverPose[i]*recovery+power[i]*drive*wingGain)/weight;
     }
     for(let i=0;i<3;i++){
       for(let j=0;j<2;j++){
         const sign=j===0?-1:1;
         r.setFromAxisAngle(z,sign*weighted[i]).multiply(turn.setFromAxisAngle(y,sign*weighted[i+3]));
         steer(wings[i][j],r,bankAmount);
       }
     }
     // Head is baked into BirdBody. Damp the approved flapping clip's tiny
     // torso wobble during the dive rather than invent a neck skeleton.
     steer(body,r.setFromAxisAngle(x,-3*rad*climb+2*rad*dive),bankAmount);
     steer(tail,r.setFromAxisAngle(x,(articulated[6]*climb-.12*dive+.28*recovery+power[6]*drive)/Math.max(.001,bankAmount)),bankAmount);
     tail.scale.x*=1+.12*climb-.09*dive+.13*recovery+.032*drive;
   }
 };
}
