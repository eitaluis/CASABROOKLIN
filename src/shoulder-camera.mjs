const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
export function cameraWalkDistance(aspect){return aspect<1?2.75:2.55;}
export function shoulderDuelPose(player,focus,{aspect,zoom}){
 const dx=focus.x-player.x,dz=focus.z-player.z,d=Math.hypot(dx,dz);
 if(d<.12)return null;
 const portrait=aspect<.85,fx=dx/d,fz=dz/d;
 const back=clamp((portrait?3.44:3.22)+(zoom-cameraWalkDistance(aspect)),2.35,5.00);
 const side=(portrait?.18:.29)*clamp(d/1.7,.15,1);
 const lead=clamp(d*.66,1.28,4.05);
 // World-space right follows the player→opponent axis, never the old arena side.
 return {
   camera:{x:player.x-fx*back-fz*side,y:player.y+(portrait?3.28:3.08),z:player.z-fz*back+fx*side},
   focus:{x:player.x+fx*lead,y:player.y+.82+clamp(focus.y-player.y-1.13,-.35,.55)*.4,z:player.z+fz*lead},
   pivot:{x:player.x,y:player.y+1.30,z:player.z}
 };
}
