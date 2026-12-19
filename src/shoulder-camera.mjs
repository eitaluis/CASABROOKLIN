const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
export function cameraWalkDistance(aspect){return aspect<1?2.75:2.55;}
export function shoulderDuelPose(player,focus,{aspect,zoom}){
 const dx=focus.x-player.x,dz=focus.z-player.z,d=Math.hypot(dx,dz);
 if(d<.12)return null;
 const portrait=aspect<.85,fx=dx/d,fz=dz/d;
 const back=clamp((portrait?2.52:2.22)+(zoom-cameraWalkDistance(aspect)),1.5,4.25);
 const side=(portrait?.29:.47)*clamp(d/1.7,.15,1);
 // World-space right follows the player→opponent axis, never the old arena side.
 return {
   camera:{x:player.x-fx*back-fz*side,y:player.y+(portrait?1.78:1.69),z:player.z-fz*back+fx*side},
   focus:{x:focus.x,y:focus.y,z:focus.z},
   pivot:{x:player.x,y:player.y+1.30,z:player.z}
 };
}
