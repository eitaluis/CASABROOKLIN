// Published Vinish Rune Staff: grip midpoint y=.91; iron/crystal apex y=1.707484.
// Both are in model metres. The object stays in the carrier hand during a spell.
export const STAFF_TIP_FROM_GRIP=.797484;
export const STAFF_PITCH=Math.PI/45;
const PROJECTILE_MODES=new Set(['ember','strike','fist','hawi']);
export const staffChannels=mode=>PROJECTILE_MODES.has(mode);
export function bodyAim(T,forward,pitch=0){
 const x=forward.clone().setY(0);if(x.lengthSq()<1e-6)x.set(0,0,-1);
 return x.normalize().multiplyScalar(Math.cos(pitch)).add(new T.Vector3(0,Math.sin(pitch),0));
}
export function staffAimQuaternion(T,direction,target=new T.Quaternion()){
 return target.setFromUnitVectors(new T.Vector3(0,1,0),direction);
}
export function bladeAimQuaternion(T,direction,target=new T.Quaternion()){
 const side=direction.clone().cross(new T.Vector3(0,1,0)).normalize();
 const up=side.clone().cross(direction).normalize();
 return target.setFromRotationMatrix(new T.Matrix4().makeBasis(direction,up,side));
}
