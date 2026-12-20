const f=Object.freeze,S=13.10;
export const FREAK_ROOF_BERTH=f({
 x:38.4,y:S+.035,z:10.85,yaw:-Math.PI/2,
 exit:f({x:36.65,y:S,z:12.70}),puller:f([45.9,S,10.85]),
 board:f({minX:34.45,maxX:40.0,minZ:12.03,maxZ:13.74}),
 deck:f({minX:33.30,maxX:48.58,minZ:7.70,maxZ:14.05}),approachY:19.0
});
export const FREAK_ROOF_LAUNCH=f({duration:1.88,delay:.35,rise:14.6,advance:10.84});
export function atRoofBerth(p,yaw){
 const b=FREAK_ROOF_BERTH;
 return Math.hypot(p.x-b.x,p.z-b.z)<.16&&Math.abs(p.y-b.y)<.06&&Math.cos(yaw-b.yaw)>.998;
}
export function onRoofBoardingLane(p){
 const b=FREAK_ROOF_BERTH;
 return p.x>=b.board.minX&&p.x<=b.board.maxX&&p.z>=b.board.minZ&&p.z<=b.board.maxZ&&Math.abs(p.y-S)<.23;
}
export function roofFlightBounds(base){return {...base,z:[Math.min(base.z[0],4.75),base.z[1]]};}
export function roofReturnWaypoints(pose,bounds){
 const {x,y,z}=pose.hull,b=FREAK_ROOF_BERTH;
 if(bounds.wideSky&&(x>470||x<30||z<17||z>83)){
   const clearance=Math.min(bounds.y[1]-.25,Math.max(y,bounds.returnCruiseY));
   return [{x,y:clearance,z,yaw:pose.yaw},{x:54,y:clearance,z:39},
     {x:54,y:24,z:b.z,yaw:b.yaw},{x:b.x,y:b.approachY,z:b.z,yaw:b.yaw}];
 }
 const clearance=Math.min(bounds.y[1]-.25,Math.max(y,x>470?66:21));
 return [
  {x,y:clearance,z,yaw:pose.yaw},
  ...(x>590?[{x:560,y:clearance,z,yaw:pose.yaw}]:[]),
  {x:54,y:clearance,z:39,yaw:pose.yaw},
  {x:54,y:Math.max(b.approachY+2,Math.min(clearance,24)),z:b.z,yaw:b.yaw},
  {x:b.x,y:b.approachY,z:b.z,yaw:b.yaw}
 ];
}
