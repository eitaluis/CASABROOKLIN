// Reference: the user-supplied Orpheus Collar panel depicts a griffin much
// larger than the seated human beside it. No canonical metre measurement;
// this is an art-direction scale, not a claim of an exact book dimension.
// The normalized native GLB has 0.503 m vertex height; native scale 2.70
// previously made him ~1.36m. A 75% uniform instance scale gives ~2.38m.
export const FREAK_SIZE=1.75;
export const FREAK_GROUND_RADIUS=.48*FREAK_SIZE;
export const FREAK_GROUND_TOP=1.45*FREAK_SIZE;
export const FREAK_TOW_ENVELOPE=Object.freeze({radius:3.30,longitudinal:2.05,lateral:2.55,top:3.05,base:.05,tiltPitch:1.4*FREAK_SIZE,tiltBank:.7*FREAK_SIZE});
export const FREAK_TOW_ANCHOR=Object.freeze({x:0,y:.98,z:.55});
export function freakTowAnchorWorld(p,yaw){
  return {x:p.x-Math.sin(yaw)*FREAK_TOW_ANCHOR.z*FREAK_SIZE,
    y:p.y+FREAK_TOW_ANCHOR.y*FREAK_SIZE,z:p.z-Math.cos(yaw)*FREAK_TOW_ANCHOR.z*FREAK_SIZE};
}
