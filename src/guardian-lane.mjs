// Clearance for the wax guardian; no exploratory clay-dog behavior.
export function clearGuardianLane(a,b,colliders){
 const start=[a.x,a.y+.17,a.z],end=[b.x,b.y+.17,b.z];
 for(const box of colliders){
  let lo=0,hi=1;
  for(const [i,axis] of ['X','Y','Z'].entries()){
   const size=i===1?.075:.10, l=box['min'+axis]-size,h=box['max'+axis]+size,d=end[i]-start[i];
   if(!Number.isFinite(l)||!Number.isFinite(h)){lo=2;break;}
   if(Math.abs(d)<1e-8){if(start[i]<l||start[i]>h){lo=2;break;}continue;}
   const entry=(l-start[i])/d,exit=(h-start[i])/d;
   lo=Math.max(lo,Math.min(entry,exit));hi=Math.min(hi,Math.max(entry,exit));
   if(lo>hi)break;
  }
  if(lo<=hi)return false;
 }
 return true;
}
