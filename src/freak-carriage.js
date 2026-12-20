import { getFalconMovement } from './falcon-view-controls.mjs?v=falcon-camera-steering-20261211a';
import {freakLaunchProfile} from './freak-launch-profile.mjs?v=freak-three-deep-pulls-20261219';
import { getBoatWavePitch, boatWavePeriod } from './freak-boat-wave.mjs?v=rocking-boat-20261219';
// Transport simulation; does not change normal character controls.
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
const TOW_MAX_SEPARATION=5.1;
const TOW_GRAVITY=5.2;
// The hull is suspended, not another character controller. Integrate at the
// existing fixed step: pull toward the path behind Freak, damp momentum, and
// let gravity load the cable. No render-frame-dependent lerps or teleports.
function towStep(previous,target,freak,dt,slack,heading){
 const p=previous??{...target,yaw:heading,vx:0,vy:0,vz:0};
 const next={};
 for(const [k,rate] of [['x',4.2],['y',5.4],['z',4.2]]){
  const v='v'+k;
  const gravity=k==='y'?TOW_GRAVITY*slack:0;
  const acceleration=(target[k]-p[k])*rate*rate-2*rate*p[v]-gravity;
  next[v]=p[v]+acceleration*dt;
  next[k]=p[k]+next[v]*dt;
 }
 // Only the slack is elastic; bound rope length by constraining the maximum
 // lag from the equilibrium hull and removing excess outward velocity.
 const lag=length(next,target);
 if(lag>TOW_MAX_SEPARATION){
  const scale=TOW_MAX_SEPARATION/lag;
  for(const k of coords)next[k]=target[k]+(next[k]-target[k])*scale;
 }
 // Turn toward the actual line of pull, not the player's steer input. The
 // boat turns only after Freak has moved and the rope has changed direction.
 const cableYaw=Math.atan2(next.x-freak.x,next.z-freak.z);
 const follow=slack>.001?cableYaw:heading;
 const error=angle(follow-p.yaw);
 next.yaw=angle(p.yaw+clamp(error*2.35,-1.10,1.10)*dt);
 return next;
}
// Manual flight has a world-space puller. The boat's horizontal momentum
// is resolved around the moving lead in radial and tangential directions.
function pendulumStep(p,freak,beforeFreak,height,heading,lead,dt,slack){
 const dx=p.x-freak.x,dz=p.z-freak.z;
 const radius=Math.hypot(dx,dz), bearing=radius>.001?Math.atan2(dx,dz):heading;
 const ux=Math.sin(bearing),uz=Math.cos(bearing),tx=uz,tz=-ux;
 const radial=p.vx*ux+p.vz*uz,tangent=p.vx*tx+p.vz*tz;
 const radialForce=(lead-radius)*17-radial*6.1;
 const tangentForce=angle(heading-bearing)*5.8*lead-2.55*tangent;
 const ax=radialForce*ux+tangentForce*tx,az=radialForce*uz+tangentForce*tz;
 const vx=p.vx+ax*dt,vz=p.vz+az*dt;
 const vy=p.vy+((height-p.y)*29.16-10.8*p.vy-TOW_GRAVITY*slack)*dt;
 const next={x:p.x+vx*dt,y:p.y+vy*dt,z:p.z+vz*dt,vx,vy,vz};
 const rx=next.x-freak.x,rz=next.z-freak.z,r=Math.hypot(rx,rz);
 const end=clamp(r,lead*.58,lead+3.35);
 if(r>.001&&r!==end){
   const nx=rx/r,nz=rz/r;
   next.x=freak.x+nx*end;next.z=freak.z+nz*end;
   const pvx=(freak.x-beforeFreak.x)/dt,pvz=(freak.z-beforeFreak.z)/dt;
   const relativeRadial=(vx-pvx)*nx+(vz-pvz)*nz;
   if((r>end&&relativeRadial>0)||(r<end&&relativeRadial<0)){
     next.vx-=relativeRadial*nx;next.vz-=relativeRadial*nz;
   }
 }
 const cable=Math.atan2(next.x-freak.x,next.z-freak.z);
 const error=angle(cable-p.yaw);
 next.yaw=angle(p.yaw+clamp(error*2.35,-1.1,1.1)*dt);
 return next;
}
const settle=(current,target,rate,dt)=>mix(current,target,1-Math.exp(-rate*dt));
const zeroAttitude=()=>({pitch:0,bank:0,pullerPitch:0,pullerBank:0,headStart:0,pullerLift:0,tension:0,wavePitch:0,waveGain:0});
const smoothstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};

export function createFreakCarriage({
  isReady, canBoard, sweep, canDock, canExit, leadDistance=7.5, freakAltitude=0, roofDeparture=null
} = {}) {
  const lead=Number.isFinite(leadDistance)&&leadDistance>=5?leadDistance:7.5;
  let phase='idle', pose=null, origin=null, bounds=null, zone=null, landing=null, speed=0, rise=0;
  const events=[];
  let wingMotion='flap', effort=.38, departureAge=0, waveAge=0;
  function departurePose(time){
    const {birdX,birdY,boatX,boatY}=freakLaunchProfile(time/roofDeparture.duration);
    const sx=Math.sin(origin.yaw),sz=Math.cos(origin.yaw);
    return {...origin,x:origin.x-sx*boatX,y:origin.y+boatY,z:origin.z-sz*boatX,
      leader:{x:origin.x-sx*(lead+birdX),y:origin.y-.035+birdY,z:origin.z-sz*(lead+birdX)}};
  }
  const assembly = p=>{
    const attitude=p.attitude??zeroAttitude();
    const distance=lead+attitude.headStart;
    const roofOrigin=origin??p;
    const roofClear=Math.max(p.y-roofOrigin.y,Math.hypot(p.x-roofOrigin.x,p.z-roofOrigin.z)*.6);
    const clear=roofDeparture?smoothstep(.04,roofDeparture.rise,roofClear):1;
    const altitude=roofDeparture?mix(-.035,freakAltitude,clear):freakAltitude;
    const pull=attitude.pullerLift*clear+(p.launchLeap??0);
    const freak=p.leader??{x:p.x-Math.sin(p.yaw)*distance,
      y:p.y+altitude+pull,z:p.z-Math.cos(p.yaw)*distance};
    return {hull:copy(p.tow??p),freak:copy(freak),yaw:p.tow?.yaw??p.yaw,pullerYaw:p.yaw,attitude:{...attitude,pitch:attitude.pitch+attitude.wavePitch}};
  };
  const snapshot = ()=>({
    phase, controls:phase==='idle'?'character':'carriage', occupied:phase!=='idle',
    moored:phase==='idle'||phase==='boarded', camera:phase==='idle'?'third-person':'carriage-chase',
    zone, pose:pose&&assembly(pose), speed, verticalSpeed:rise,
    wingMotion:phase==='idle'||phase==='boarded'?null:wingMotion, wingEffort:effort,
    launchProgress:phase==='takeoff'&&roofDeparture?departureAge/roofDeparture.duration:null,
  });
  const inside = p=>coords.every(k=>p[k]>=bounds[k][0]&&p[k]<=bounds[k][1]);
  function check(a,b) {
    const from=assembly(a), to=assembly(b);
    // Its puller sits above the hull; the published hull cap must not become
    // a second cap on Freak's center. Both shapes still pass the full swept
    // assembly envelope. Preserve the legacy shared cap for custom sectors.
    const pullerY=(bounds.assemblyCeiling??bounds.y[1]);
    const pullerInside=to.freak.x>=bounds.x[0]&&to.freak.x<=bounds.x[1]&&
      to.freak.z>=bounds.z[0]&&to.freak.z<=bounds.z[1]&&
      to.freak.y>=bounds.y[0]&&to.freak.y<=pullerY;
    return inside(to.hull)&&pullerInside&&sweep?.(from,to,zone,phase)===true;
  }
  function accept(q,nextSpeed,dt,towEnabled=phase==='flight',slack=1,manualLead=false){
    const previousFreak=manualLead?assembly(pose).freak:null;
    const previous=pose.attitude??zeroAttitude();
    const v=(q.y-pose.y)/dt;
    const engine=phase==='takeoff'||phase==='landing';
    const accel=clamp((nextSpeed-speed)/dt,-7,7);
    const turn=angle(q.yaw-pose.yaw)/dt;
    // The puller pitches and banks first; the payload responds more slowly. The
    // boat only rotates while airborne and remains level over its original mooring.
    const clearance=smoothstep(.03,.85,q.y-origin.y);
    const cruise=clamp(nextSpeed/9,0,1);
    const pitch=clamp(v*.101+accel*.011,-.235,.235);
    const bank=clamp(-turn*(.13+.15*cruise),-.29,.29);
    const pullerPitch=clamp(v*.12+accel*.014+(phase==='takeoff'?.08:0),-.34,.40);
    const waveEnabled=phase==='flight'&&slack>0?smoothstep(.6,2.3,q.y-origin.y):0;
    const waveGain=settle(previous.waveGain,waveEnabled,3.8,dt);
    const nextWaveAge=(waveAge+dt)%boatWavePeriod;
    const attitude={
      wavePitch:getBoatWavePitch(nextWaveAge)*waveGain, waveGain,
      pitch:settle(previous.pitch,pitch,4.3,dt)*clearance,
      bank:settle(previous.bank,bank,4.8,dt)*clearance,
      pullerPitch:settle(previous.pullerPitch,pullerPitch,10,dt),
      pullerBank:settle(previous.pullerBank,bank*1.22,10,dt),
      headStart:settle(previous.headStart,clamp(accel*.055,-.42,.48),4.4,dt),
      pullerLift:settle(previous.pullerLift,clamp(v*.14+(phase==='takeoff'?.24:0),-.46,.54),8,dt),
      tension:settle(previous.tension,clamp(.3+nextSpeed*.06+Math.max(0,accel)*.043+(engine?.24:0),0,1),5,dt)
    };
    const evolve=(a,limitTurn=false)=>{
      const candidate={...q,attitude:a};
      if(!manualLead&&phase!=='takeoff')delete candidate.leader;
      delete candidate.tow;
      if(towEnabled){
        const rig=assembly(candidate);
        const previousTow=pose.tow??{...pose,yaw:pose.yaw,vx:0,vy:0,vz:0};
        const free=slack*smoothstep(.03,2.9,q.y-origin.y);
        const tow=manualLead?pendulumStep(previousTow,rig.freak,previousFreak,q.y,q.yaw,lead,dt,free):
          towStep(previousTow,q,rig.freak,dt,free,q.yaw);
        if(limitTurn){
          tow.yaw=previousTow.yaw;
          // Outside the free arc, keep the last safe footprint while lifting.
          if(manualLead){
            tow.x=previousTow.x;tow.z=previousTow.z;
            tow.vx=settle(previousTow.vx,0,9,dt);
            tow.vz=settle(previousTow.vz,0,9,dt);
          }
        }
        // Preserve water/roof clearance and the physical world ceiling.
        if(tow.y<bounds.y[0]||tow.y>bounds.y[1]){tow.y=clamp(tow.y,...bounds.y);tow.vy=0;}
        candidate.tow=tow;
      }
      return candidate;
    };
    let candidate=evolve(attitude);
    if(!check(pose,candidate)){
      // When clearance is tight, constrain the secondary motion as part of
      // the same swept assembly; never let visual motion cross a collider.
      const a={...previous};
      for(const k of Object.keys(a))a[k]=settle(a[k],0,9,dt);
      candidate=evolve(a,true);
      if(!check(pose,candidate)){
        // At an X/Z edge even a small visual tow extension is disallowed.
        // Keep the last clean rig shape while allowing a clear vertical move.
        const vertical=phase==='flight'&&q.x===pose.x&&q.z===pose.z&&q.yaw===pose.yaw;
        if(!vertical)return false;
        candidate=evolve({...previous},true);
        if(!check(pose,candidate))return false;
      }
    }
    speed=nextSpeed;rise=v;pose=candidate;waveAge=nextWaveAge;
    effort=settle(effort,clamp(.34+Math.max(v,0)*.13+Math.abs(turn)*.14+(engine?.30:0)+(nextSpeed<2?.15:0),.25,1),5,dt);
    if(engine||v>.53||nextSpeed<2.6||Math.abs(turn)>.88)wingMotion='flap';
    else if(nextSpeed>3.35&&v<.28&&Math.abs(turn)<.62)wingMotion='glide';
    return true;
  }
  function board(c={}) {
    if(phase!=='idle'||isReady?.()!==true||!pt(c.hull)||!pt(c.rider)||!c.grounded||c.zone==null||
      !coords.every(k=>Array.isArray(c.bounds?.[k])&&c.bounds[k].length===2&&c.bounds[k].every(Number.isFinite)&&c.bounds[k][1]>c.bounds[k][0]))
      return false;
    const p={...copy(c.hull),yaw:angle(Number.isFinite(c.yaw)?c.yaw:0)};
    if(canBoard?.(copy(c.rider),assembly(p),c.zone)!==true)return false;
    bounds=Object.fromEntries(coords.map(k=>[k,[...c.bounds[k]]]));
    bounds.eastCruiseReference=Number.isFinite(c.bounds.eastCruiseReference)?c.bounds.eastCruiseReference:bounds.x[1];
    bounds.assemblyCeiling=Number.isFinite(c.bounds.assemblyCeiling)?Math.max(bounds.y[1],c.bounds.assemblyCeiling):bounds.y[1];
    zone=c.zone;
    if(!check(p,p)){bounds=null;zone=null;return false;}
    pose=p;origin={...p};waveAge=0;phase='boarded';events.push('board');return true;
  }
  function takeoff() {
    if(phase!=='boarded'||isReady?.()!==true)return false;
    if(roofDeparture){
      let previous=pose;
      for(let i=1;i<=28;i++){
        const next=departurePose(roofDeparture.duration*i/28);
        if(!check(previous,next))return false;previous=next;
      }
      departureAge=0;
    }else{
      const overhead={...pose,y:pose.y+1.25};
      if(!check(pose,overhead))return false;
    }
    phase='takeoff';events.push('takeoff');return true;
  }
  function land(q, yaw=pose?.yaw) {
    if(phase!=='flight'||!pt(q)||length(pose,q)>13||q.y>pose.y+.05)return false;
    const p={...copy(q),yaw:angle(yaw)};
    if(!check(pose,p)||canDock?.(assembly(p),zone)!==true)return false;
    // Assisted approach settles the flexible flight rig before landing owns it.
    // Snap only at sub-frame tolerance; no visible boat realignment on docking.
    const settled=assembly(pose),reference=assembly({...pose,tow:null});
    if(length(settled.hull,reference.hull)>.06||Math.abs(angle(settled.yaw-reference.yaw))>.045)return false;
    if(pose.tow){const {tow,...rigid}=pose;pose=rigid;}
    landing=p;phase='landing';events.push('landing');return true;
  }
  function leave(exit) {
    if(phase!=='boarded'||!pt(exit)||canExit?.(copy(exit),assembly(pose),zone)!==true)return false;
    events.push({type:'leave',position:copy(exit)});phase='idle';speed=rise=0;landing=null;return true;
  }
  function manualTarget(yaw, travel, y){
    const p=assembly(pose).freak, oldY=pose.y;
    const leader={x:p.x-Math.sin(yaw)*travel,y:p.y+y-oldY,z:p.z-Math.cos(yaw)*travel};
    return {leader,yaw,y,x:leader.x+Math.sin(yaw)*lead,z:leader.z+Math.cos(yaw)*lead};
  }
  const acceptManual=(q,v,dt)=>accept(q,v,dt,true,1,true);
  const openReach=()=>bounds.x[1]>150?smoothstep(79,155,pose.x)*smoothstep(58,130,bounds.eastCruiseReference-pose.x):0;
  function tick(dt,input){
    if(phase==='takeoff') {
      if(roofDeparture){
        const next=Math.min(roofDeparture.duration,departureAge+dt),q=departurePose(next);
        if(!accept(q,Math.hypot(q.x-pose.x,q.z-pose.z)/dt,dt)){
          // Controls cannot release the rider after the hull has risen.
          phase=pose.y>origin.y+.001?'flight':'boarded';events.push('takeoff-obstructed');return;
        }
        departureAge=next;
        if(next===roofDeparture.duration){phase='flight';rise=0;events.push('flight');}
        return;
      }
      const h=pose.y-origin.y;
      const lift=1.02+1.55*smoothstep(0,.42,h)-1.38*smoothstep(.8,1.25,h);
      const y=Math.min(origin.y+1.25,pose.y+lift*dt), q={...pose,y};
      if(!accept(q,0,dt)){
        // Already airborne: do not return the rider to human controls midair.
        phase=pose.y>origin.y+.001?'flight':'boarded';events.push('takeoff-obstructed');return;
      }
      if(pose.y===origin.y+1.25){phase='flight';rise=0;events.push('flight');}
      return;
    }
    if(phase==='landing') {
      if(!check(pose,landing)||canDock?.(assembly(landing),zone)!==true){
        landing=null;phase='flight';speed=rise=0;events.push('landing-obstructed');return;
      }
      const d=length(pose,landing), step=Math.min(d,(.32+2.72*smoothstep(0,2.35,d))*dt);
      if(d<step+.0001){pose=landing;origin={...pose};landing=null;phase='boarded';speed=rise=0;events.push('docked');return;}
      const q={...toward(pose,landing,step/d),yaw:landing.yaw};
      accept(q,Math.hypot(q.x-pose.x,q.z-pose.z)/dt,dt);return;
    }
    if(phase!=='flight')return;
    if(input.hold){accept(pose,0,dt,true,0);return;}
    if (pt(input.waypoint)) {
      const target=input.waypoint, dx=target.x-pose.x, dz=target.z-pose.z;
      const distance=length(pose,target);
      const crossingSpeed=8.8+12.2*openReach();
      const easedSpeed=1.2+(crossingSpeed-1.2)*smoothstep(.1,Math.min(9,crossingSpeed*.65),distance);
      const step=Math.min(1,easedSpeed*dt/Math.max(distance,1e-6));
      const targetYaw=Number.isFinite(target.yaw)?target.yaw:Math.atan2(-dx,-dz);
      const error=angle(targetYaw-pose.yaw);
      const yaw=angle(pose.yaw+clamp(error,-2.25*dt,2.25*dt));
      const q={...toward(pose,target,step),yaw};
      if(!accept(q,Math.hypot(q.x-pose.x,q.z-pose.z)/dt,dt,true,0))accept(pose,0,dt,true,0);
      return;
    }
    if(input.manual&&input.cameraRelative){
      // These are Freak's commands, not the hull's. A pivot with no input
      // travel holds his world anchor, but the hull's momentum keeps running.
      const aim=getFalconMovement(input.continuousCruise?{...input,forward:1}:input,pose.yaw,dt);
      const error=angle(aim.yaw-pose.yaw);
      const yaw=angle(pose.yaw+clamp(error,-1.28*dt,1.28*dt));
      const liningUp=Math.max(0,Math.cos(error));
      // Near shore use handling speed; an extended map can open up a faster
      // crossing without making the small original river envelope too twitchy.
      const speedScale=aim.speed>0?1.78+1.46*openReach():1.16+.94*openReach();
      const target=aim.speed*speedScale*(input.continuousCruise?1:liningUp);
      const nextSpeed=settle(speed,target,target<speed?2.65:1.95,dt);
      const nextRise=settle(rise,aim.lift*.76,3.25,dt);
      const floor=Math.max(bounds.y[0],Math.min(pose.y,2.65));
      const ceiling=bounds.y[1];
      const y=clamp(pose.y+nextRise*dt,floor,ceiling);
      if(acceptManual(manualTarget(yaw,nextSpeed*dt,y),nextSpeed,dt)
        ||acceptManual(manualTarget(yaw,0,y),0,dt)
        ||acceptManual(manualTarget(pose.yaw,0,y),0,dt))return;
      acceptManual(manualTarget(pose.yaw,0,pose.y),0,dt);return;
    }
    const forward=norm(input.throttle), steer=norm(input.steer), lift=norm(input.lift);
    const desiredSpeed=input.manual ? Math.max(0,forward)*12.8 : 5+forward*5;
    const nextSpeed=settle(speed,desiredSpeed,1.9,dt);
    const nextRise=settle(rise,lift*3.1,3,dt);
    const yaw=angle(pose.yaw-steer*1.05*dt);
    const floor=input.manual ? Math.max(bounds.y[0],Math.min(pose.y,2.65)) : bounds.y[0];
    const ceiling=bounds.y[1];
    const q={
      x:pose.x-Math.sin(yaw)*nextSpeed*dt,y:clamp(pose.y+nextRise*dt,floor,ceiling),
      z:pose.z-Math.cos(yaw)*nextSpeed*dt,yaw,
    };
    if(input.manual){
      if(acceptManual(manualTarget(yaw,nextSpeed*dt,q.y),nextSpeed,dt)
        ||acceptManual(manualTarget(yaw,0,q.y),0,dt)
        ||acceptManual(manualTarget(pose.yaw,0,q.y),0,dt))return;
      acceptManual(manualTarget(pose.yaw,0,pose.y),0,dt);return;
    }
    if(accept(q,nextSpeed,dt)||accept({...pose,y:q.y,yaw},0,dt))return;
    accept(pose,0,dt);
  }
  function update(dt,input={}){
    let left=clamp(Number.isFinite(dt)?dt:0,0,.12);
    while(left>1e-6){const step=Math.min(STEP,left);tick(step,input||{});left-=step;}
    return snapshot();
  }
  function reset(){phase='idle';pose=origin=bounds=zone=landing=null;speed=rise=departureAge=0;wingMotion='flap';effort=.38;events.length=0;}
  return {board,takeoff,land,leave,update,snapshot,drainEvents:()=>events.splice(0),reset};
}
