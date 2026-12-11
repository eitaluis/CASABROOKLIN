// Same screen-space convention as Carter: right drag looks right; drag up looks up.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const finite=n=>Number.isFinite(n)?n:0;
export const wrapYaw=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function adjustFalconView(view,dx,dy,touch=true){
  view.yaw=wrapYaw(view.yaw-finite(dx)*(touch?.006:.0027));
  view.pitch=clamp(view.pitch-finite(dy)*(touch?.004:.0018),-.78,.78);
}
export function getFalconMovement(input,yaw){
  const forward=clamp(finite(input.forward),-1,1);
  const right=clamp(finite(input.right),-1,1);
  const magnitude=Math.min(1,Math.hypot(forward,right));
  if(magnitude<.065)return {yaw,speed:0,lift:0};
  const heading=wrapYaw((Number.isFinite(input.cameraYaw)?input.cameraYaw:yaw)-Math.atan2(right,forward));
  const pitch=clamp(finite(input.cameraPitch),-.78,.78);
  const effectivePitch=Math.abs(pitch)<.015?0:pitch;
  return {yaw:heading,speed:8*magnitude*Math.cos(effectivePitch),lift:4.8*magnitude*Math.sin(effectivePitch)};
}
// Model's native +Z is its beak; in that basis positive X rotation lowers it.
export function peregrineModelEuler({pitch,yaw,bank}){
  return {x:-pitch,y:yaw+Math.PI,z:bank};
}
