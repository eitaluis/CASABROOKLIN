// Quaternius Sword Heavy Combo (CC0), Carter-approved KinemIQ clip.
// Torso-relative shoulder and forearm measurements (1.086–1.380s).
// Animation pose only: no source root motion, humanoid skin or runtime downloads.
export const CARTER_STRIKE_SOURCE=Object.freeze({start:1.086,end:1.380,speed:.70});
export const SHABTI_STRIKE_SECONDS=.42;
const TRACK=[
  [0.0000, 0.0000, 0.0000, 0.0000, 0.0000],
  [0.0000, -0.0303, -0.0198, 0.0599, -0.0040],
  [0.0000, -0.1122, -0.0898, 0.1587, -0.0125],
  [0.0000, -0.2259, -0.2200, 0.2290, -0.0331],
  [0.2256, -0.2745, -0.3210, 0.2797, -0.0586],
  [0.5508, -0.2594, -0.3500, 0.3151, -0.0785],
  [0.7922, -0.2142, -0.3500, 0.3370, -0.0890],
  [0.9268, -0.1687, -0.3394, 0.3453, -0.0954],
  [0.9875, -0.1381, -0.3214, 0.3490, -0.0988],
  [1.0000, -0.1291, -0.3163, 0.3373, -0.1003],
  [0.9668, -0.1467, -0.3296, 0.2899, -0.0989],
  [0.8964, -0.1775, -0.3468, 0.1831, -0.0928],
  [0.8004, -0.2078, -0.3483, 0.0582, -0.0838],
];
const clamp=t=>Math.max(0,Math.min(1,t));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
export function shabtiCarterStrike(phase){
 const t=clamp(phase), f=t*(TRACK.length-1), a=Math.floor(f),b=Math.min(a+1,TRACK.length-1);
 const [drive,lateral,twist,extension,lean]=TRACK[a].map((v,i)=>lerp(v,TRACK[b][i],f-a));
 const settle=smooth(Math.max(0,(t-.74)/.26));
 return {
  shoulder:[-1.40+2.09*drive-.12*settle,.12+lateral,-.30+.65*twist+.24*drive],
  elbow:[-.97+.38*drive+.24*extension,0,.06-.34*twist],
  guard:[.75-.28*drive,0,.12],
  guardElbow:[.46-.16*drive,0,0],
  torsoPitch:-.185+.14*drive+.28*lean,
  torsoYaw:-.18*lateral,
 };
}
const final=shabtiCarterStrike(1);
export function shabtiCarterRecover(progress){
 const t=smooth(clamp(progress)),arm=(pose,idle)=>pose.map((v,i)=>lerp(v,idle[i],t));
 return {
  shoulder:arm(final.shoulder,[-.18,0,0]),
  elbow:arm(final.elbow,[0,0,0]),
  guard:arm(final.guard,[.20,0,0]),
  guardElbow:arm(final.guardElbow,[0,0,0]),
  torsoPitch:lerp(final.torsoPitch,0,t),
 };
}
