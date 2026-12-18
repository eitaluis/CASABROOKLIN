// Only miniatures get a wider silhouette. Height, depth, and grip anchors stay fixed.
export const SHABTI_MINI_WIDTH=1.16;

export function widenMiniShabti(scale){
  scale.x*=SHABTI_MINI_WIDTH;
  return scale;
}

export function setTrainingShabtiScale(group,current,mini,full){
  const progress=Math.max(0,Math.min(1,(current-mini)/(full-mini)));
  group.scale.set(current*(1+(SHABTI_MINI_WIDTH-1)*(1-progress)),current,current);
}
