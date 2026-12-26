// Carter's thrown staff and animal share one ballistic point. Distances are metres.
// No model-specific animation changes the world trajectory.
export const STAFF_THROW_VERTICAL_SPEED=4.1;
export function staffThrowForwardSpeed(zone){return zone==='dock'?7.4:5.2;}
export function staffThrowPitch(zone){return Math.atan2(STAFF_THROW_VERTICAL_SPEED,staffThrowForwardSpeed(zone));}
export function createStaffThrowArc(startY,floorY,{launchY=STAFF_THROW_VERTICAL_SPEED,gravity=9.81}={}){
  const y0=Math.max(floorY,startY),apexTime=launchY/gravity;
  const travelTime=(launchY+Math.sqrt(launchY*launchY+2*gravity*(y0-floorY)))/gravity;
  return {y0,floorY,launchY,gravity,apexTime,travelTime,apexY:y0+.5*launchY*apexTime};
}
export function sampleStaffThrowArc(arc,time){
  const t=Math.min(arc.travelTime,Math.max(0,time));
  const landed=t>=arc.travelTime;
  return {t,landed,y:landed?arc.floorY:arc.y0+arc.launchY*t-.5*arc.gravity*t*t,vy:arc.launchY-arc.gravity*t};
}
export function crossedStaffThrowApex(arc,prev,next){
  return prev<arc.apexTime&&next>=arc.apexTime;
}
