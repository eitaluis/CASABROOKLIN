export const KHUFU_WALK=.49,KHUFU_TROT=1.08;
const clip=(v,min,max)=>Math.min(max,Math.max(min,v));
const layoutSafe=(p,z)=> z==='training'?p.x<-19.8&&p.x>-29.7&&p.z>1.2&&p.z<9:
 z==='hall'&&Math.abs(p.y-13.175)<.045&&p.x>2.1&&p.x<9.3&&p.z>13.8&&p.z<15.8;
export function createKhufuMotion({onSound=()=>{}}={}){
 let clock=0, pace=KHUFU_WALK, look=0, hopAt=-Infinity, greetingUntil=-Infinity;
 let nextSprint=2.3,sprintUntil=0,nextGreeting=1.5,nextStep=0,last=null,runCount=0;
 const yawDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 return {update(dt,s,{player,visible,clear=true,quiet=false}={}){
   dt=clip(Number.isFinite(dt)?dt:0,0,.10);clock+=dt;
   const p=s.point,dx=(player?.x??Infinity)-p.x,dz=(player?.z??Infinity)-p.z,
    d=Math.hypot(dx,dz),near=Number.isFinite(d)&&Math.abs(player.y-p.y)<.8;
   const toward=near?yawDelta(Math.atan2(dx,dz),s.heading):0;
   const flat=last&&Math.abs(p.y-last.point.y)<.18*Math.max(.01,Math.hypot(p.x-last.point.x,p.z-last.point.z));
   const straight=last&&Math.abs(yawDelta(s.heading,last.heading))<.13;
   const canTrot=!!(visible&&s.moving&&!s.waiting&&flat&&straight&&layoutSafe(p,s.zone)&&(!near||d>2.7)&&!quiet);
   if(canTrot&&clock>=nextSprint){
     runCount++;sprintUntil=clock+1.55+(runCount%3)*.37;nextSprint=clock+7.7+(runCount%3)*2.25;
   }
   pace+=( (canTrot&&clock<sprintUntil?KHUFU_TROT:KHUFU_WALK)-pace)*(1-Math.exp(-dt*5.8));
   if(!canTrot)pace=Math.min(pace,KHUFU_WALK+.012);
   if(visible&&!s.moving&&!s.waiting&&near&&d>1.35&&d<3.8&&Math.abs(toward)<1.35&&clock>=nextGreeting&&!quiet){
    nextGreeting=clock+13;greetingUntil=clock+1.9;
    onSound('khufu-greet',p,.66);
    if(clear)hopAt=clock+.24;
   }
   const excited=clock<greetingUntil;
   look+=((excited?1:0)-look)*(1-Math.exp(-dt*6.4));
   if(s.moving||quiet||!visible||!clear)hopAt=-Infinity;
   const h=clock-hopAt;
   const hop=h>=0&&h<.46?.19*Math.sin(h/.46*Math.PI):0;
   const anticipation=h>=-.22&&h<0?.032*Math.sin((h+.22)/.22*Math.PI):0;
   if(last&&visible&&hop===0&&last.hop>0)onSound('khufu-land',p,.27);
   const travel=last?Math.hypot(p.x-last.point.x,p.z-last.point.z):0;
   if(visible&&s.moving&&travel>1e-6){
    nextStep+=travel;const stride=pace>.76?.205:.174;
    if(nextStep>stride){nextStep%=stride; if(near&&d<9)onSound('khufu-land',p,pace>.76?.20:.13);}
   }
   const result={pace,look,lookYaw:clip(toward,-.74,.74),hop,anticipation,
    mode:hop>.001?'hop':look>.25?'notice':s.moving?(pace>.77?'trot':'walk'):'idle'};
   last={point:{...p},heading:s.heading,hop};return result;
 }};
}
