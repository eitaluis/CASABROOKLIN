// Cethiel / Fireball Effect (CC0). Native frames face screen-right.
// Flight, collision and ignition are independent of this visual helper.
export const CETHIEL_FRAMES=28;
export const CETHIEL_ATLAS=Object.freeze({columns:7,rows:4,w:176,h:112});
const clamp=x=>Math.max(0,Math.min(1,x));
export function cethielCell(phase) {
  const k=Math.min(CETHIEL_FRAMES-1,Math.floor(clamp(phase)*CETHIEL_FRAMES));
  const {columns,rows,w,h}=CETHIEL_ATLAS;
  return {frame:k,x:((k%columns)*w+1.5)/(columns*w),y:((rows-1-Math.floor(k/columns))*h+1.5)/(rows*h),
    w:(w-3)/(columns*w),h:(h-3)/(rows*h)};
}
export function cethielProjection(x,y,last=0) {
  const span=Math.hypot(x,y);
  return {angle:span>.12?Math.atan2(y,x):last,width:.57+.43*clamp(span)};
}
