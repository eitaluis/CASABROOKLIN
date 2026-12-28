import {stairTravelSpeed} from './stair-gait.mjs?v=approved-20261227-01';
import {HALL_HQ as plan,firstHallStairAnchors} from './hall-hq-plan.mjs?v=approved-20261227-01';
// The route follows the salon's west stair and existing training portal.
// Positions follow the same walkable ramps as the player, without moving Carter.
import { HALL_TRAINING_WALKWAY as corridor } from './hall-training-walkway.mjs?v=approved-20261227-01';
const FLOOR=13.175, COURT=corridor.floorY;
export const WALT_CARVING=[-7.18,FLOOR,8.95];
export const WALT_RINGS={
  carter:{center:{x:-26.05,y:COURT,z:5.1},radius:1.4},
  npc:{center:{x:-26.05,y:COURT,z:-4.9},radius:1.4}
};
const wp=(x,y,z)=>Object.freeze([x,y,z]);
const west=firstHallStairAnchors(-1);
export const WALT_ROUTE=Object.freeze([
  wp(...WALT_CARVING),wp(-7.6,FLOOR,1.05),wp(...west.foot),wp(...west.start),
  wp(...west.top),wp(...west.landing),wp(-8.3,COURT,plan.crossZ),
  wp(-8.3,COURT,corridor.centerZ), wp(...corridor.hallStart), wp(corridor.toTrainingX,COURT,corridor.centerZ),
  wp(corridor.farX,COURT,corridor.centerZ), wp(...corridor.trainingArrival), wp(-19.4,COURT,.35), wp(-23.65,COURT,.35),
  wp(-26.05,COURT,-1.45), wp(-26.05,COURT,-4.9),
]);
const xyz=p=>({x:p[0],y:p[1],z:p[2]});
const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
const lengths=WALT_ROUTE.slice(1).map((b,i)=>length(WALT_ROUTE[i],b));
const total=lengths.reduce((s,v)=>s+v,0);
const stepPace=grade=>stairTravelSpeed({grade,treadDepth:plan.first.depth})*Math.hypot(1,grade);
const near=(p,a)=>p&&Math.hypot(p.x-a.x,p.y-a.y,p.z-a.z);
// Direct accept uses the same radius as the actual incoming offer. Walking
// escorts still require the original close interaction range.
export const WALT_DIRECT_INVITE_RADIUS=4.8;
export const canAcceptDirectWalt=(zone,player,state)=>zone==='hall'&&state?.phase==='crafting'&&Number.isFinite(near(player,state.point))&&near(player,state.point)<=WALT_DIRECT_INVITE_RADIUS;
function sample(s,sign=1){
  let t=Math.min(total,Math.max(0,s));
  for(let i=0;i<lengths.length;i++){
    const d=lengths[i];if(t>d&&i<lengths.length-1){t-=d;continue;}
    const a=WALT_ROUTE[i],b=WALT_ROUTE[i+1],f=Math.min(1,t/d);
    const point=xyz(a.map((v,j)=>v+(b[j]-v)*f));
    const horizontal=Math.hypot(b[0]-a[0],b[2]-a[2]);
    return {point,grade:(b[1]-a[1])*sign/horizontal,yaw:Math.atan2((b[0]-a[0])*sign,(b[2]-a[2])*sign),segment:i,zone:point.x<corridor.toTrainingX?'training':'hall'};
  }
}
export function createWaltEscort({canAdvance=()=>true}={}){
  let phase='crafting', progress=0, gaitSpeed=0, waiting=false, outside=0, obstacle=null;
  let view={...sample(0),phase,waiting,moving:false,progress,obstacle};
  function state(){return {...view,point:{...view.point}};}
  function stamp(moving=false,pace='idle'){
    view={...sample(progress,phase==='returning'?-1:1),phase,waiting,moving,pace,gaitSpeed:moving?gaitSpeed/Math.hypot(1,sample(progress).grade):0,progress,obstacle};
    if(phase==='crafting')view.yaw=.63;
    return state();
  }
  function request(zone,p){
    if(phase!=='crafting'||zone!=='hall'||!(near(p,view.point)<=2.35))return false;
    phase='escorting'; outside=0; stamp(); return true;
  }
  function reset(){phase='crafting';progress=0;gaitSpeed=0;outside=0;waiting=false;obstacle=null;return stamp();}
  function returnHome(){if(phase==='crafting')return;phase='returning';waiting=false;outside=0;obstacle=null;stamp();}
  function update(dt,{zone,position,speed=0}={}){
    dt=Number.isFinite(dt)?Math.max(0,Math.min(.12,dt)):0;
    if(phase==='crafting'||phase==='arrived')return stamp();
    if(phase==='returning'){
      const goal=Math.abs(view.grade)>.12?stepPace(view.grade):1.65;
      gaitSpeed+=(goal-gaitSpeed)*(1-Math.exp(-8*dt));
      const next=Math.max(0,progress-dt*gaitSpeed);
      if(!canAdvance(view.point,sample(next).point)){waiting=true;gaitSpeed=0;obstacle='door';return stamp();}
      waiting=false;obstacle=null;progress=next;
      if(progress<=.001)return reset();
      return stamp(true,'walk');
    }
    if(!['hall','training'].includes(zone)){
      waiting=true;gaitSpeed=0;obstacle=null;outside+=dt;
      if(outside>=8)returnHome();
      return stamp();
    }
    outside=0;
    const d=near(position,view.point);
    const onSharedPortal=Math.abs(view.point.x-corridor.toTrainingX)<=4.6 && Math.abs((position?.x??99)-corridor.toTrainingX)<=5;
    const nearCorrectFloor=zone===view.zone||onSharedPortal;
    if(!Number.isFinite(d)||!nearCorrectFloor||d>(waiting?3.85:5.5)){
      waiting=true;gaitSpeed=0;obstacle=null;return stamp();
    }
    const sprint=Number.isFinite(speed)&&speed>2.65&&d<3.25&&[0,4,6,10,11,12].includes(view.segment);
    const slope=Math.abs(view.grade)>.12;
    const wanted=slope?stepPace(view.grade):sprint?3.15:1.64;
    gaitSpeed+=(wanted-gaitSpeed)*(1-Math.exp(-8*dt));
    const next=Math.min(total,progress+dt*gaitSpeed);
    if(!canAdvance(view.point,sample(next).point)){waiting=true;gaitSpeed=0;obstacle='door';return stamp();}
    waiting=false;obstacle=null;progress=next;
    if(progress>=total-.0001){phase='arrived';return stamp();}
    return stamp(true,!slope&&gaitSpeed>2.45?'run':'walk');
  }
  return {request,update,returnHome,reset,state};
}
