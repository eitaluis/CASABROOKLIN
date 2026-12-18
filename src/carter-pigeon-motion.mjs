export const PIGEON_SOURCE=new URL('../assets/animations/carter-peregrine-dudecon.json?v=pigeon-five-01',import.meta.url);
export const PIGEON_FULL_BODY_SOURCE=new URL('../assets/animations/carter-peregrine-dudecon-fullbody.json?v=pigeon-fullbody-tail-01',import.meta.url);
export const PIGEON_MAP=Object.freeze({takeoff:'Takeoff',fly:'Flapping',glide:'Gliding',land:'Landing',idle:'Standing Idle'});
const bones=new Set(['Shoulder_L','Shoulder_R','Elbow_L','Elbow_R','Wrist_L','Wrist_R','Tail']);
const bodyBones=new Set([...bones,'PigeonTorso','PigeonNeck','PigeonHead',...['L','R'].flatMap(side=>['Thigh','Shin','Talons'].map(part=>'Pigeon'+part+'_'+side))]);
export function createDudeconPeregrineClips(T,actor,data,{fullBody=false}={}){
 const required=fullBody?bodyBones:bones;
 return new Map(Object.entries(PIGEON_MAP).map(([stage,name])=>{
   const src=data?.clips?.[name];
   if(!src||!Array.isArray(src.times)||src.times.length<2||src.times[0]!==0||!src.times.every((t,i)=>Number.isFinite(t)&&(!i||t>src.times[i-1])))throw Error('Clipe de pássaro ausente ou incompleto: '+name);
   if(!src.tracks||Object.keys(src.tracks).length!==required.size)throw Error('Rig de asas incompleto: '+name);
   const tracks=Object.entries(src.tracks).map(([joint,values])=>{
     if(!required.has(joint)||!actor.getObjectByName(joint)?.isBone||!Array.isArray(values)||values.length!==src.times.length*4||!values.every(Number.isFinite))throw Error('Junta incompatível: '+joint);
     return new T.QuaternionKeyframeTrack(joint+'.quaternion',src.times,values);
   });
   return [stage,new T.AnimationClip('dudecon · '+name,src.times.at(-1),tracks)];
 }));
}
// Source frame 9 is the top, and frames 10–13 the rapid downstroke.
export const PIGEON_POWER_PHASE_OFFSET=.32;
