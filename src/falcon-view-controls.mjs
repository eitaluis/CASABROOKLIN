// Same screen-space convention as Carter: right drag looks right; drag up looks up.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const finite=n=>Number.isFinite(n)?n:0;
export const wrapYaw=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function adjustFalconView(view,dx,dy,touch=true){
  view.yaw=wrapYaw(view.yaw-finite(dx)*(touch?.006:.0027));
  view.pitch=clamp(view.pitch-finite(dy)*(touch?.004:.0018),-.78,.78);
}
// View input is deliberately absent: W/S move on the bird's axis, A/D steer
// the body, and altitude is independently available from a hover.
export function getFalconMovement(input,yaw,dt=1/60){
  const forward=clamp(finite(input.forward),-1,1);
  const right=clamp(finite(input.right),-1,1);
  const vertical=clamp(finite(input.vertical),-1,1);
  const turn=-right*(Math.abs(forward)>.12?1.72:2.38);
  return {
    yaw:wrapYaw(yaw+turn*dt), turn,
    speed:Math.abs(forward)<.065?0:forward*(forward>0?11.2:5.7),
    lift:vertical*(vertical>=0?12.5:8.7)
  };
}
// Model's native +Z is its beak; in that basis positive X rotation lowers it.
export function peregrineModelEuler({pitch,yaw,bank}){
  return {x:-pitch,y:yaw+Math.PI,z:bank};
}
