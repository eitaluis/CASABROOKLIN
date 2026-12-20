const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const finite=v=>Number.isFinite(v)?v:0;
// Follow altitude actually achieved, not a finger moving or a climb
// command that may be blocked by a roof or the top of the map.
export function followFreakFlightCamera(previous,{yaw,speed,verticalSpeed},dt){
 yaw=finite(yaw);dt=clamp(finite(dt),0,.12);
 const pitch=clamp(Math.atan2(finite(verticalSpeed),Math.max(10,Math.abs(finite(speed))))*.92,-.47,.47);
 const d=yaw-(previous?.yaw??yaw);
 const h=previous?.pitch??0;
 return {yaw:(previous?.yaw??yaw)+Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-5.7*dt)),
  pitch:h+(pitch-h)*(1-Math.exp(-5.35*dt))};
}
export function freakCameraOrbit(pitch){
 const p=clamp(finite(pitch),-.47,.47);
 return {distance:11.4*Math.cos(p*.72),height:4.1-8.65*Math.sin(p),lookHeight:.86+1.3*Math.sin(p)};
}
