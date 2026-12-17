export const HA_DI=Object.freeze({cost:30,minRange:.75,maxRange:5.60,minFacing:.83,release:.47,impact:.82,recover:1.5,push:1.48,offset:.40,hitRadius:.95});
const gap=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
export function makeHaDiMark(source,target){
 const d=gap(source,target);
 if(d<HA_DI.minRange||d>HA_DI.maxRange)return null;
 return {x:target.x-(target.x-source.x)*HA_DI.offset/d,y:target.y,z:target.z-(target.z-source.z)*HA_DI.offset/d};
}
export const haDiTargetInMark=(target,mark)=>!!mark&&gap(target,mark)<=HA_DI.hitRadius&&Math.abs(target.y-mark.y)<=.85;
