const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
export function cameraWalkDistance(aspect){return aspect<1?2.75:2.55;}
export function shortestYaw(from,to){return Math.atan2(Math.sin(to-from),Math.cos(to-from));}
export function followDuelYaw(current,target,dt){
 const diff=shortestYaw(current,target);
 // Faster when the opponent crosses behind Carter, without a teleport or a wrap at ±PI.
 const weight=1-Math.exp(-(Math.abs(diff)>.9?16:10)*Math.max(0,dt));
 return current+diff*weight;
}
export function duelCastBraced(pose,dueling){
 if(!pose?.exact)return false;
 // Keep all authored preparation and the actual release, then allow movement in the last recovery beat.
 return !dueling||!['ember','strike'].includes(pose.mode)||pose.elapsed<pose.release+.45;
}
export function duelMotionResponse(dueling,moving){
 return dueling?(moving?13:18):(moving?8.8:10.8);
}
export function duelAnalogSprint(dueling,x,y){
 const push=dueling?Math.hypot(x,y):Math.max(0,-y);
 return clamp((push-.70)/.30,0,1);
}
export function shoulderDuelPose(player,focus,{aspect,zoom,yaw,groundY=player.y}){
 const dx=focus.x-player.x,dz=focus.z-player.z,d=Math.hypot(dx,dz);
 // At contact, use the last valid orbit instead of flipping the camera across the actors.
 if(d<.12&&!Number.isFinite(yaw))return null;
 const portrait=aspect<.85,fx=Number.isFinite(yaw)?-Math.sin(yaw):dx/d,fz=Number.isFinite(yaw)?-Math.cos(yaw):dz/d;
 const spread=ease(clamp((d-1.2)/8,0,1));
 const close=ease(clamp((3.5-d)/3.5,0,1));
 // The opponent, not the midpoint of the arena, owns the screen centre.
 // A wider lateral offset at short range reveals the enemy around Carter's
 // body; at range, a lower, closer three-quarter rear view reads like a duel.
 const jump=Math.max(0,player.y-groundY);
 const back=clamp(mix(2.9,3.4,spread)+Math.max(0,jump-1)*1.8+(portrait?.60:0)+(zoom-cameraWalkDistance(aspect))*.45,2.7,5.55);
 const side=mix(portrait?1.18:2.28,portrait?.98:1.85,spread)+close*(portrait?.18:.34);
 const lift=mix(1.82,1.98,spread)+(portrait?.25:0);
 const cameraY=groundY+lift+jump*.85;
 const focusY=focus.y;
 return {
   camera:{x:player.x-fx*back-fz*side,y:cameraY,z:player.z-fz*back+fx*side},
   focus:{x:focus.x,y:focusY,z:focus.z},
   pivot:{x:player.x,y:player.y+1.30,z:player.z}
 };
}
