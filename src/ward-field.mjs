import {createDuelBoundaryRipple} from './ward-boundary-ripple.mjs?v=brooklyn-ward-ripple-20261217';
import {createGoldHexFrontWard,frontWardSurface} from './ward-front-hex.mjs?v=ward-surface-20261226';
// Transparent Fresnel edge principle: MinusZero, Simple Energy Shield (CC0 1.0).
// Curved panels, edge reveal, local contact pulse and pooled boundary panels are original game work.
export const FRONT_WARD_HALF_ANGLE=53*Math.PI/180;
const FRONT_THRESHOLD=Math.cos(FRONT_WARD_HALF_ANGLE);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function angleFromSource(pos,forward,source){
 if(![pos?.x,pos?.z,forward?.x,forward?.z,source?.x,source?.z].every(Number.isFinite))return null;
 const dx=source.x-pos.x,dz=source.z-pos.z, d=Math.hypot(dx,dz),f=Math.hypot(forward.x,forward.z);
 if(d<.001||f<.001)return null;
 const dot=clamp((dx*forward.x+dz*forward.z)/(d*f),-1,1);
 const cross=(dx*forward.z-dz*forward.x)/(d*f);
 return {dot,angle:Math.atan2(cross,dot)};
}
export function isWithinFrontWard(pos,forward,source){
 const hit=angleFromSource(pos,forward,source);
 return !!hit&&hit.dot>=FRONT_THRESHOLD-1e-7;
}
export function createFrontWardVisual(options){
 return createGoldHexFrontWard({...options,halfAngle:FRONT_WARD_HALF_ANGLE});
}

export function createDuelBoundaryImpact(options){
 const mobile=options.mobile??(typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches);
 return createDuelBoundaryRipple({...options,mobile});
}

export const frontWardImpact=(pos,yaw,source,heightScale=1)=>frontWardSurface(pos,yaw,source,FRONT_WARD_HALF_ANGLE,heightScale);
