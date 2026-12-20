import { getFalconMovement } from './falcon-view-controls.mjs?v=falcon-body-flight-20261217w';
// Model-neutral staging module. No renderer, asset, DOM, or pre-existing character imports.
// Game axes: y up, yaw 0 -> -Z, positive yaw -> -X, as in third-person.js.
// Host must supply approved-rig readiness, a swept volume query and a dynamic safe-landing query.
// Button adapters (T / touch toggle) call toggle once per press. Movement is normalized.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (frequency, dt) => 1 - Math.exp(-frequency * dt);
const finite = (v, value = 0) => Number.isFinite(v) ? v : value;
const point = (v) => v && ['x', 'y', 'z'].every(k => Number.isFinite(v[k]));
const xyz = (v) => ({x: v.x, y: v.y, z: v.z});
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const DURATION = {concentrating:.58, takeoff:.42, reverting:.44};
const STEP = 1/60;

export function createCarterFalconFlight({isReady, sweptClear, safeLanding} = {}) {
  let phase='human', p=null, home=null, volume=null, zone=null, landing=null;
  let t=0, yaw=0, vx=0, vy=0, vz=0, bank=0, pitch=0, airborne=false;
  let boost=0,beatClock=0,beatPush=0;
  const events = [];
  const emit = type => events.push(type);
  const go = state => { phase=state;t=0; };
  const ready = () => isReady?.() === true;
  function validVolume(v) {
    return v && ['minX','maxX','minY','maxY','minZ','maxZ'].every(k=>Number.isFinite(v[k])) &&
      v.maxX-v.minX>2 && v.maxY-v.minY>1.5 && v.maxZ-v.minZ>2;
  }
  const inside = (q) => q.x>=volume.minX&&q.x<=volume.maxX&&q.y>=volume.minY&&q.y<=volume.maxY&&q.z>=volume.minZ&&q.z<=volume.maxZ;
  const clear = (a,b) => inside(b) && sweptClear?.(xyz(a),xyz(b),zone,phase)===true;
  const supported = q => point(q)&&inside(q)&&safeLanding?.(xyz(q),zone,phase)===true;
  const snapshot = () => ({
    phase, position:p&&xyz(p), zone, yaw, bank, pitch,
    speed:Math.hypot(vx,vz), verticalSpeed:vy,
    landingDistance:phase==='landing'&&landing?dist(p,landing):null,
    humanVisible:!airborne, falconVisible:airborne,
    camera:airborne?'chase':'third-person',
    boost,beatClock,beatPush,
    wingMotion:!airborne?null:phase==='landing'||boost>.04||vy>.3||Math.hypot(vx,vz)<3.8?'flap':'glide',
  });
  const drainEvents = () => events.splice(0);
  function human() {
    airborne=false;vx=vy=vz=bank=pitch=0;boost=beatClock=beatPush=0;landing=null;
    go('human');
  }
  function toggle(context={}) {
    if (phase==='human') {
      if (!ready()||!context.grounded||context.zone==null||!point(context.position)||!validVolume(context.volume)) return false;
      p=xyz(context.position);home=xyz(p);volume={...context.volume};zone=context.zone;yaw=angle(finite(context.yaw));
      const overhead={...p,y:p.y+.95};
      if(!supported(home)||!clear(p,overhead)){p=null;home=null;volume=null;zone=null;return false;}
      go('concentrating');emit('spell-start');return true;
    }
    if(phase==='concentrating') { human();emit('cancelled');return true; }
    if(phase==='takeoff') { human();emit('cancelled');return true; }
    if(phase==='flight') {
      // No snap toward a distant point. The host may supply a reachable nearby floor location.
      const q=context.landingPoint;
      if(!supported(q)||Math.hypot(q.x-p.x,q.z-p.z)>5.5||q.y>p.y+.025||!clear(p,q)){
        emit('landing-unavailable');return false;
      }
      landing=xyz(q);boost=beatPush=0;go('landing');return true;
    }
    return false;
  }
  // Host calls this on respawn/zone change after placing Carter safely itself.
  function reset(){human();p=home=volume=zone=null;events.length=0;}
  function tick(dt,input) {
    t+=dt;
    if(phase==='concentrating'){
      if(!ready()||!supported(home)||!clear(home,{...home,y:home.y+.95})){human();emit('cancelled');return;}
      if(t>=DURATION.concentrating){go('takeoff');emit('takeoff');}
      return;
    }
    if(phase==='takeoff'){
      const q={...home,y:home.y+.95};
      if(!ready()||!supported(home)||!clear(home,q)){human();emit('cancelled');return;}
      if(t>=DURATION.takeoff){p=q;airborne=true;go('flight');emit('falcon-reveal');}
      return;
    }
    if(phase==='reverting'){
      if(!supported(p)){
        airborne=true;go('flight');emit('landing-unavailable');return;
      }
      if(t>=DURATION.reverting){human();emit('human-reveal');}
      return;
    }
    if(phase==='landing'){
      if(!supported(landing)||!clear(p,landing)){landing=null;go('flight');emit('landing-unavailable');return;}
      const d=dist(p,landing), step=Math.min(d,3.1*dt);
      if(d<=step+.0001){
        p=xyz(landing); landing=null; vx=vy=vz=bank=pitch=0;
        go('reverting');emit('jump-landing');return;
      }
      const height=landing.y-p.y;
      p={x:lerp(p.x,landing.x,step/d),y:lerp(p.y,landing.y,step/d),z:lerp(p.z,landing.z,step/d)};
      vy=height*step/(d*dt);bank=lerp(bank,0,ease(9,dt));pitch=lerp(pitch,-.13,ease(7,dt));return;
    }
    if(phase!=='flight')return;
    const target=getFalconMovement(input,yaw,dt);
    // Boost is forward intent, not a second control axis or a launch from idle.
    const pushForward=input.boost===true&&finite(input.forward)>.17&&target.speed>1.3;
    boost=lerp(boost,Number(pushForward),ease(pushForward?4.7:8.5,dt));
    if(boost>=.003)beatClock=(beatClock+dt*lerp(1.8,2.95,boost))%1;
    else boost=beatClock=0;
    const drive=1-.24*clamp(Math.abs(target.turn)/1.72,0,1);
    // The strongest thrust spans the center of the same downstroke seen on the
    // real wing rig. It is velocity, not position, so every pulse is swept.
    const downstroke=beatClock>=.35&&beatClock<=.63?Math.sin((beatClock-.35)*Math.PI/.28)**2:0;
    beatPush=2.60*boost*downstroke*drive;
    const forwardCruise=target.speed>0?target.speed*1.54:target.speed;
    const targetSpeed=forwardCruise*(1+1.36*boost*drive)+beatPush*clamp(target.speed/5,0,1);
    yaw=target.yaw;
    vx=lerp(vx,-Math.sin(target.yaw)*targetSpeed,ease(5.6,dt));
    vz=lerp(vz,-Math.cos(target.yaw)*targetSpeed,ease(5.6,dt));
    vy=lerp(vy,target.lift,ease(5.6,dt));
    // Allow a deliberate low pass, but only the checked landing phase may
    // reach the real ground. No free joystick dive through the surface.
    const flightFloor=Math.max(volume.minY,home.y+.54);
    let q={x:clamp(p.x+vx*dt,volume.minX,volume.maxX),y:clamp(p.y+vy*dt,flightFloor,volume.maxY),z:clamp(p.z+vz*dt,volume.minZ,volume.maxZ)};
    // Avoid sticking the controls when pressing forward into an edge. First
    // try the full sweep, then vertical/horizontal separately, never tunnel.
    if(!clear(p,q)){
      const h={...q,y:p.y},v={...p,y:q.y};
      q=clear(p,h)?h:clear(p,v)?v:p;
    }
    vx=(q.x-p.x)/dt;vy=(q.y-p.y)/dt;vz=(q.z-p.z)/dt;p=q;
    bank=lerp(bank,clamp(-target.turn*.36,-.65,.65),ease(12,dt));
    pitch=lerp(pitch,clamp(vy/16,-.54,.64),ease(5,dt));
  }
  function update(dt,input={}) {
    let remaining=clamp(finite(dt),0,.12);
    while(remaining>1e-6) {const step=Math.min(STEP,remaining);tick(step,input||{});remaining-=step;}
    return snapshot();
  }
  return {toggle,update,snapshot,drainEvents,reset};
}
