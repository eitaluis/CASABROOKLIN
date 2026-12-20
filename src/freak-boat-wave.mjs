// Hull rotation from Rocking Boat by Chase Hasper (LottieFiles).
// Licensed separately; see ../licenses/ROCKING-BOAT-LOTTIE.txt.
// Use the two matching extrema to loop the original keyed rotation.
const keys = [[0, 2, 0.333, 0, 0.667, 1], [120, -2, 0.333, 0, 0.667, 1], [240, 2, 0, 0, 0, 0]];
const fps = 59.9400024414062;
const bez = (a,b,u) => {const v=1-u;return 3*v*v*u*a+3*v*u*u*b+u*u*u;};
export const boatWavePeriod = keys.at(-1)[0]/fps;
export function getBoatWavePitch(seconds) {
  if(!Number.isFinite(seconds))return 0;
  const n=keys.at(-1)[0], raw=seconds*fps;
  const frame=((raw%n)+n)%n;
  const i=frame>=keys[1][0]?1:0;
  const [t,start,x1,y1,x2,y2]=keys[i], [endT,end]=keys[i+1];
  const x=(frame-t)/(endT-t);
  if(x<=0)return start*Math.PI/180;
  let lo=0,hi=1;
  for(let j=0;j<12;j++){const u=(lo+hi)*.5;if(bez(x1,x2,u)<x)lo=u;else hi=u;}
  return (start+(end-start)*bez(y1,y2,(lo+hi)*.5))*Math.PI/180;
}
