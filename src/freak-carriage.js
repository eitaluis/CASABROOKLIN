import { getFalconMovement } from './falcon-view-controls.mjs?v=falcon-camera-steering-20261211a';
// Dormant transport staging. No assets, DOM, or changes to normal character controls.
// Positions are cart/hull origin coordinates; forward yaw=0 points along -Z.
// Adapter supplies actual swept checks for the hull, Freak and the tow corridor.
const coords = ['x','y','z'];
const pt = p=>p&&coords.every(k=>Number.isFinite(p[k]));
const copy = p=>({x:p.x,y:p.y,z:p.z});
const clamp = (x,a,b)=>Math.max(a,Math.min(b,x));
const norm = x=>clamp(Number.isFinite(x)?x:0,-1,1);
const length = (p,q)=>Math.hypot(...coords.map(k=>p[k]-q[k]));
const angle = x=>Math.atan2(Math.sin(x),Math.cos(x));
const mix = (a,b,k)=>a+(b-a)*k;
const toward = (p,q,k)=>Object.fromEntries(coords.map(c=>[c,mix(p[c],q[c],k)]));
const STEP=1/60;

export function createFreakCarriage({
  isReady, canBoard, sweep, canDock, canExit, leadDistance=7.5, freakAltitude=0
} = {}) {
  const lead=Number.isFinite(leadDistance)&&leadDistance>=5?leadDistance:7.5;
  let phase='idle', pose=null, origin=null, bounds=null, zone=null, landing=null, speed=0, rise=0;
  const events=[];
  const assembly = p=>({
    hull:copy(p), freak:{x:p.x-Math.sin(p.yaw)*lead,y:p.y+freakAltitude,z:p.z-Math.cos(p.yaw)*lead}, yaw:p.yaw,
  });
  const snapshot = ()=>({
    phase, controls:phase==='idle'?'character':'carriage', occupied:phase!=='idle',
    moored:phase==='idle'||phase==='boarded', camera:phase==='idle'?'third-person':'carriage-chase',
    zone, pose:pose&&assembly(pose), speed, verticalSpeed:rise,
    wingMotion:phase==='idle'||phase==='boarded'?null:phase==='landing'||rise>.3||speed<3?'flap':'glide',
  });
  const inside = p=>coords.every(k=>p[k]>=bounds[k][0]&&p[k]<=bounds[k][1]);
  function check(a,b) {
    const from=assembly(a), to=assembly(b);
    return inside(to.hull)&&inside(to.freak)&&sweep?.(from,to,zone,phase)===true;
  }
  function board(c={}) {
    if(phase!=='idle'||isReady?.()!==true||!pt(c.hull)||!pt(c.rider)||!c.grounded||c.zone==null||
      !coords.every(k=>Array.isArray(c.bounds?.[k])&&c.bounds[k].length===2&&c.bounds[k].every(Number.isFinite)&&c.bounds[k][1]>c.bounds[k][0]))
      return false;
    const p={...copy(c.hull),yaw:angle(Number.isFinite(c.yaw)?c.yaw:0)};
    if(canBoard?.(copy(c.rider),assembly(p),c.zone)!==true)return false;
    bounds=Object.fromEntries(coords.map(k=>[k,[...c.bounds[k]]]));zone=c.zone;
    if(!check(p,p)){bounds=null;zone=null;return false;}
    pose=p;origin={...p};phase='boarded';events.push('board');return true;
  }
  function takeoff() {
    if(phase!=='boarded'||isReady?.()!==true)return false;
    const overhead={...pose,y:pose.y+1.25};
    if(!check(pose,overhead))return false;
    phase='takeoff';events.push('takeoff');return true;
  }
  function land(q, yaw=pose?.yaw) {
    if(phase!=='flight'||!pt(q)||length(pose,q)>13||q.y>pose.y+.05)return false;
    const p={...copy(q),yaw:angle(yaw)};
    if(!check(pose,p)||canDock?.(assembly(p),zone)!==true)return false;
    landing=p;phase='landing';events.push('landing');return true;
  }
  function leave(exit) {
    if(phase!=='boarded'||!pt(exit)||canExit?.(copy(exit),assembly(pose),zone)!==true)return false;
    events.push({type:'leave',position:copy(exit)});phase='idle';speed=rise=0;landing=null;return true;
  }
  function tick(dt,input){
    if(phase==='takeoff') {
      const y=Math.min(origin.y+1.25,pose.y+2.6*dt), q={...pose,y};
      if(!check(pose,q)){
        // Already airborne: do not return the rider to human controls midair.
        phase=pose.y>origin.y+.001?'flight':'boarded';events.push('takeoff-obstructed');return;
      }
      pose=q;
      if(pose.y===origin.y+1.25){phase='flight';events.push('flight');}
      return;
    }
    if(phase==='landing') {
      if(!check(pose,landing)||canDock?.(assembly(landing),zone)!==true){
        landing=null;phase='flight';speed=rise=0;events.push('landing-obstructed');return;
      }
      const d=length(pose,landing), step=Math.min(d,3.4*dt);
      if(d<step+.0001){pose=landing;origin={...pose};landing=null;phase='boarded';speed=rise=0;events.push('docked');return;}
      const q={...toward(pose,landing,step/d),yaw:landing.yaw};
      rise=(q.y-pose.y)/dt;pose=q;return;
    }
    if(phase!=='flight')return;
    if(input.hold){speed=rise=0;return;}
    if (pt(input.waypoint)) {
      const target=input.waypoint, dx=target.x-pose.x, dz=target.z-pose.z;
      const distance=length(pose,target);
      const step=Math.min(1,6.2*dt/Math.max(distance,1e-6));
      const targetYaw=Number.isFinite(target.yaw)?target.yaw:Math.atan2(-dx,-dz);
      const error=angle(targetYaw-pose.yaw);
      const yaw=angle(pose.yaw+clamp(error,-2.25*dt,2.25*dt));
      const q={...toward(pose,target,step),yaw};
      if(check(pose,q)){speed=Math.min(6.2,distance/dt);rise=(q.y-pose.y)/dt;pose=q;}
      else speed=rise=0;
      return;
    }
    if(input.manual&&input.cameraRelative){
      // Same input view as Carter. An articulated hull must turn into it
      // instead of sliding sideways across the river.
      const aim=getFalconMovement(input,pose.yaw);
      const error=angle(aim.yaw-pose.yaw);
      const yaw=angle(pose.yaw+clamp(error,-1.28*dt,1.28*dt));
      const liningUp=Math.max(0,Math.cos(error));
      const target=aim.speed*.86*liningUp;
      const nextSpeed=mix(speed,target,1-Math.exp(-(target<speed?3.8:2.15)*dt));
      const nextRise=mix(rise,aim.lift*.63,1-Math.exp(-3.8*dt));
      const floor=Math.max(bounds.y[0],Math.min(pose.y,2.65));
      const ceiling=Math.min(bounds.y[1],7.8);
      const y=clamp(pose.y+nextRise*dt,floor,ceiling);
      const candidate=(h)=>({x:pose.x-Math.sin(h)*nextSpeed*dt,y,z:pose.z-Math.cos(h)*nextSpeed*dt,yaw:h});
      const advance=candidate(yaw);
      const turnOnly={...pose,y,yaw};
      const liftOnly={...pose,y};
      if(check(pose,advance)){speed=nextSpeed;rise=(y-pose.y)/dt;pose=advance;return;}
      if(check(pose,turnOnly)){speed=0;rise=(y-pose.y)/dt;pose=turnOnly;return;}
      if(check(pose,liftOnly)){speed=0;rise=(y-pose.y)/dt;pose=liftOnly;return;}
      speed=rise=0;return;
    }
    const forward=norm(input.throttle), steer=norm(input.steer), lift=norm(input.lift);
    const desiredSpeed=input.manual ? Math.max(0,forward)*8.5 : 5+forward*5;
    speed=mix(speed,desiredSpeed,1-Math.exp(-1.9*dt));
    rise=mix(rise,lift*3.1,1-Math.exp(-3*dt));
    const yaw=angle(pose.yaw-steer*1.05*dt);
    const floor=input.manual ? Math.max(bounds.y[0],Math.min(pose.y,2.65)) : bounds.y[0];
    const ceiling=input.manual ? Math.min(bounds.y[1],7.8) : bounds.y[1];
    const q={
      x:pose.x-Math.sin(yaw)*speed*dt,y:clamp(pose.y+rise*dt,floor,ceiling),
      z:pose.z-Math.cos(yaw)*speed*dt,yaw,
    };
    if(check(pose,q)){rise=(q.y-pose.y)/dt;pose=q;return;}
    const turnOnly={...pose,y:q.y,yaw};
    if(check(pose,turnOnly)){rise=(turnOnly.y-pose.y)/dt;pose=turnOnly;speed=0;}
    else {
      const climbOnly={...pose,y:q.y};
      if(input.manual&&check(pose,climbOnly)){rise=(climbOnly.y-pose.y)/dt;pose=climbOnly;speed=0;}
      else {speed=rise=0;}
    }
  }
  function update(dt,input={}){
    let left=clamp(Number.isFinite(dt)?dt:0,0,.12);
    while(left>1e-6){const step=Math.min(STEP,left);tick(step,input||{});left-=step;}
    return snapshot();
  }
  function reset(){phase='idle';pose=origin=bounds=zone=landing=null;speed=rise=0;events.length=0;}
  return {board,takeoff,land,leave,update,snapshot,drainEvents:()=>events.splice(0),reset};
}
