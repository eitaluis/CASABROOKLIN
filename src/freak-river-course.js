import {FREAK_TOW_ENVELOPE,freakTowAnchorWorld} from './freak-size.mjs?v=approved-20261227-01';
import {EXTERIOR_FLIGHT} from './exterior-flight-altitude.mjs?v=approved-20261227-01';
import { MANHATTAN_QUAY } from './manhattan-flight-sector.mjs?v=approved-20261227-01';
import { createFreakCarriage } from './freak-carriage.js?v=approved-20261227-01';
// Authored first pilot: only the small open reach next to the existing Brooklyn
// boat. It remains between the quay (x≤32.05 here) and Williamsburg Bridge
// (deck near z=112); neither crossing the river nor city overflight is enabled.
export const FREAK_TOW_ALTITUDE=3.1;
export const MOORING=Object.freeze({x:33.4,y:-.58,z:41.1,yaw:Math.PI});
export const WALKING_EXIT=Object.freeze({x:28.15,y:0,z:40.5});
export const RIVER_BOUNDS=Object.freeze({ x:[31.8,74], y:[-.58,EXTERIOR_FLIGHT.carriageRiver], z:[17,83], assemblyCeiling:EXTERIOR_FLIGHT.carriageRiver+EXTERIOR_FLIGHT.assemblyHeadroom });
export const RIVER_ROUTE=Object.freeze([
  {x:33.4,y:3.05,z:46.5,yaw:Math.PI},{x:36.8,y:3.6,z:50},{x:49,y:6.2,z:62},{x:61,y:7,z:61},
  {x:62,y:6.5,z:47},{x:55,y:5.7,z:34},{x:46,y:5,z:27},
  {x:42,y:4.4,z:25},{x:36.8,y:3.9,z:35},
  {x:33.4,y:3.05,z:41.1,yaw:Math.PI}
]);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const mix=(a,b,t)=>a+(b-a)*t;
const intersect=(p,rx,base,top,rz,c)=>p.x+rx>c.minX&&p.x-rx<c.maxX&&p.y+top>c.minY&&p.y+base<c.maxY&&p.z+rz>c.minZ&&p.z-rz<c.maxZ;
const nearMooring=hull=>Math.abs(hull.x-MOORING.x)<.16&&Math.abs(hull.z-MOORING.z)<.16;
export const atDryExit=p=>p.x>=25.3&&p.x<=29.15&&p.z>=38.3&&p.z<=44.5&&Math.abs(p.y)<.22;
// Keep the boarding patch on the solid bank, with room for Carter at the
// outer edge. The original stricter dry dismount anchor stays unchanged.
export const atBoardingBank=p=>p.x>=25.3&&p.x<=29.65&&p.z>=37.7&&p.z<=45.1&&Math.abs(p.y)<.22;
export const atRiverDock=(hull, yaw)=>nearMooring(hull)&&Math.abs(hull.y-MOORING.y)<.05&&Math.cos(yaw)<-.998;
export function reachedWaypoint(pose, p) {
  return dist(pose.hull,p)<.035 && (!Number.isFinite(p.yaw)||Math.cos(pose.yaw-p.yaw)>.999);
}

function clearAssembly(a,candidates,bounds) {
  const sin=Math.sin(a.yaw),cos=Math.cos(a.yaw);
  // Conservatively enclose the 7.4m canoe and the approved griffin's pulling position.
  const hullRX=Math.abs(sin)*3.83+Math.abs(cos)*1.04;
  const hullRZ=Math.abs(cos)*3.83+Math.abs(sin)*1.04;
  const {pitch=0,bank=0,pullerPitch=0,pullerBank=0,tension=1}=a.attitude??{};
  const hullTilt=3.83*Math.abs(Math.sin(pitch))+1.04*Math.abs(Math.sin(bank));
  const rigTilt=FREAK_TOW_ENVELOPE.tiltPitch*Math.abs(Math.sin(pullerPitch))+FREAK_TOW_ENVELOPE.tiltBank*Math.abs(Math.sin(pullerBank));
  const pullerYaw=a.pullerYaw??a.yaw,ps=Math.abs(Math.sin(pullerYaw)),pc=Math.abs(Math.cos(pullerYaw));
  const freakRX=ps*FREAK_TOW_ENVELOPE.longitudinal+pc*FREAK_TOW_ENVELOPE.lateral;
  const freakRZ=pc*FREAK_TOW_ENVELOPE.longitudinal+ps*FREAK_TOW_ENVELOPE.lateral;
  const boxes=[
    [a.hull,hullRX,-hullTilt,1.95+hullTilt,hullRZ],
    [a.freak,freakRX,FREAK_TOW_ENVELOPE.base-rigTilt,FREAK_TOW_ENVELOPE.top+rigTilt,freakRZ]
  ];
  // Sample the full visible tether from prow to front rig for collision, including sweep.
  const reach=3.32*Math.cos(pitch)-.72*Math.sin(pitch);
  const towX=a.hull.x-sin*reach,towZ=a.hull.z-cos*reach;
  const towY=a.hull.y+.72*Math.cos(pitch)+3.32*Math.sin(pitch);
  const towEnd=freakTowAnchorWorld(a.freak,a.pullerYaw??a.yaw);
  for(const t of [0,.25,.5,.75,1]) {
    const sag=(.08+.36*(1-tension))*Math.sin(Math.PI*t);
    boxes.push([{x:mix(towX,towEnd.x,t),y:mix(towY,towEnd.y,t)-sag,z:mix(towZ,towEnd.z,t)},.7,-.40,.40,.7]);
  }
  for (const [p,rx,base,top,rz] of boxes) {
    if (p.z-rz<bounds.z[0]||p.z+rz>bounds.z[1]||p.x+rx>bounds.x[1]||p.y+top>(bounds.assemblyCeiling??13.7)) return false;
    // Bank and stone coping are avoided, not merely standing-character colliders.
    // A short footprint at the mooring stays over water, parallel to the shore.
    if(p.x-rx<32.05&&(p.y+base<2.55||(bounds.waterOnly&&p.z+rz>58))) return false;
    // First Manhattan pilot permits overflight, never a landing beyond the original dock.
    if(bounds.manhattan&&p.x+rx>MANHATTAN_QUAY.edgeX&&p.y+base<MANHATTAN_QUAY.clearanceY)return false;
    if(candidates.some(c=>intersect(p,rx,base,top,rz,c))) return false;
  }
  return true;
}

export function sweepRiverAssembly(from,to,colliders,bounds=RIVER_BOUNDS,spatialSolids=null) {
  // Fetch only overlapping loaded/out-of-view city tiles (flight shape's max radius + margin).
  if(spatialSolids){
    const points=[from.hull,to.hull,from.freak,to.freak],x=points.map(p=>p.x),z=points.map(p=>p.z);
    colliders=[...colliders,...spatialSolids({minX:Math.min(...x)-4.6,maxX:Math.max(...x)+4.6,minZ:Math.min(...z)-4.6,maxZ:Math.max(...z)+4.6})];
  }
  const yaw=Math.atan2(Math.sin(to.yaw-from.yaw),Math.cos(to.yaw-from.yaw));
  const fromPuller=from.pullerYaw??from.yaw,toPuller=to.pullerYaw??to.yaw;
  const pullYaw=Math.atan2(Math.sin(toPuller-fromPuller),Math.cos(toPuller-fromPuller));
  const n=Math.max(1,Math.ceil(Math.max(dist(from.hull,to.hull),dist(from.freak,to.freak),Math.abs(yaw)*7.5,Math.abs(pullYaw)*FREAK_TOW_ENVELOPE.radius)/.37));
  for(let i=0;i<=n;i++){
    const t=i/n, a={};
    for(const part of ['hull','freak'])a[part]={x:mix(from[part].x,to[part].x,t),y:mix(from[part].y,to[part].y,t),z:mix(from[part].z,to[part].z,t)};
    a.yaw=from.yaw+yaw*t;
    a.pullerYaw=fromPuller+pullYaw*t;
    a.attitude={};
    for(const k of ['pitch','bank','pullerPitch','pullerBank','tension'])
      a.attitude[k]=mix(from.attitude?.[k]??0,to.attitude?.[k]??0,t);
    if(!clearAssembly(a,colliders,bounds))return false;
  }
  return true;
}

// A home command first rises in place, then crosses open water, aligns over
// the river before approaching the original slip. No hard repositioning.
export function riverReturnWaypoints(pose,bounds=RIVER_BOUNDS) {
  const { x,y,z }=pose.hull;
  const wideReturn=bounds.wideSky&&(x>470||x<30||z<17||z>83);
  const clearance=wideReturn?Math.min(bounds.y[1]-.25,Math.max(y,bounds.returnCruiseY)):
    Math.max(y,bounds.realNYC&&x>587?66:4.5);
  return [
    {x,y:clearance,z,yaw:pose.yaw},
    ...(x>590?[{x:560,y:clearance,z,yaw:pose.yaw}]:[]),
    {x:46,y:clearance,z:43,yaw:pose.yaw},
    {x:46,y:4.8,z:37,yaw:Math.PI},
    {x:39,y:4.2,z:36,yaw:Math.PI},
    {x:33.4,y:3.05,z:41.1,yaw:Math.PI}
  ];
}

const clearFooting=(point,colliders)=>!colliders.some(c=>intersect(point,.32,.06,1.72,.32,c));
export function clearWalkingExit(point, colliders) {
  return atDryExit(point)&&clearFooting(point,colliders);
}
export function clearBoardingBank(point,colliders) {
  return atBoardingBank(point)&&clearFooting(point,colliders);
}

// Validate the exact integrator and every turn before boarding; don't discover
// a recurring obstruction for the first time with Carter already airborne.
export function validateRiverCourse(colliders, bounds=RIVER_BOUNDS) {
  const core=createFreakCarriage({
    isReady:()=>true,
    canBoard:()=>true,
    sweep:(a,b)=>sweepRiverAssembly(a,b,colliders,bounds),
    canDock:({hull,yaw})=>atRiverDock(hull,yaw),
    freakAltitude:FREAK_TOW_ALTITUDE
  });
  const launch={hull:MOORING,rider:WALKING_EXIT,yaw:MOORING.yaw,bounds,zone:'dock',grounded:true};
  if(!core.board(launch)||!core.takeoff())return false;
  const dt=1/30;
  for(let i=0;i<80&&core.snapshot().phase==='takeoff';i++)core.update(dt);
  if(core.snapshot().phase!=='flight')return false;
  for(const waypoint of RIVER_ROUTE) {
    let steps=0;
    while(!reachedWaypoint(core.snapshot().pose,waypoint)&&steps++<180)core.update(dt,{waypoint});
    if(steps>180)return false;
  }
  if(!core.land(MOORING,MOORING.yaw))return false;
  for(let i=0;i<100&&core.snapshot().phase==='landing';i++)core.update(dt);
  return core.snapshot().phase==='boarded';
}
