// Original animation layer for the approved Freak rig.
// A traveling flex, not synchronized root bobbing. Phases run from beak to tail.
const SEGMENTS=Object.freeze([
 ['Head',0,9],['Neck2',.085,12],['Neck1',.17,15],
 ['Chest',.29,14],['Spine',.40,16],['Hips',.51,10],
 ['Tail',.61,13],['Tail2',.71,17],['Tail3',.81,20],['Tail4',.91,22]
].map(([name,delay,degrees])=>Object.freeze({name,delay,degrees})));
// Authored asymmetric key poses: rounded lift, brief extension and relaxed recovery.
// Periodic Catmull-Rom creates continuous velocity through the last/first pose.
const WAVE=Object.freeze([0,.69,1,.63,-.10,-.78,-.91,-.50]);
function loopCurve(phase){
 const u=((phase%1+1)%1)*WAVE.length,i=Math.floor(u),t=u-i;
 const a=WAVE[(i+WAVE.length-1)%WAVE.length],b=WAVE[i%WAVE.length],c=WAVE[(i+1)%WAVE.length],d=WAVE[(i+2)%WAVE.length];
 return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
}
export function freakWavePose(phase,weight=1){
 return Object.fromEntries(SEGMENTS.map(({name,delay,degrees})=>[name,loopCurve(phase-delay)*degrees*Math.PI/180*weight]));
}
export function createFreakFlightWave(T,model){
 const byName=new Map(SEGMENTS.flatMap(segment=>{
  const bone=model.getObjectByName(segment.name);
  return bone?[[segment.name,{...segment,bone,saved:new T.Quaternion(),applied:false,angle:0,parent:null}]]:[];
 }));
 for(const segment of byName.values()){
  for(let parent=segment.bone.parent;parent;parent=parent.parent){
   if(byName.has(parent.name)&&byName.get(parent.name).bone===parent){segment.parent=byName.get(parent.name);break;}
  }
 }
 const ordered=[...byName.values()].sort((a,b)=>{
  const depth=n=>{let d=0;for(;n.parent;n=n.parent)d++;return d;};
  return depth(a.bone)-depth(b.bone);
 });
 const axis=new T.Vector3(),localAxis=new T.Vector3(),modelRotation=new T.Quaternion(),parentRotation=new T.Quaternion(),rotation=new T.Quaternion();
 let phase=0,weight=0;
 function restore(){
  for(const part of ordered)if(part.applied){part.bone.quaternion.copy(part.saved);part.applied=false;}
 }
 function update(dt,{active=false,glide=false,landing=false,effort=0,reduced=false}={}){
  const wanted=active?(glide ? .78 : 1)*(reduced ? .65 : 1):0;
  // No additive motion on the ground or during the dedicated three-pull takeoff.
  if(!active&&!landing){weight=0;phase=0;return;}
  const step=Math.max(0,Math.min(dt,.12));
  weight+=(wanted-weight)*(1-Math.exp(-8.5*step));
  if(weight<.001&&!active){weight=0;phase=0;return;}
  phase=(phase+step*(.92+.22*T.MathUtils.clamp(effort,0,1)))%1;
  model.getWorldQuaternion(modelRotation);axis.set(1,0,0).applyQuaternion(modelRotation);
  for(const part of ordered)part.angle=loopCurve(phase-part.delay)*part.degrees*Math.PI/180*weight;
  for(const part of ordered){
   part.saved.copy(part.bone.quaternion);part.applied=true;
   // Desired TOTAL angle relative to the untouched animation. Compensate for
   // the ancestor's flex so the wave does not stack into an exaggerated bend.
   if(part.bone.parent)part.bone.parent.getWorldQuaternion(parentRotation).invert();
   else parentRotation.identity();
   localAxis.copy(axis).applyQuaternion(parentRotation);
   rotation.setFromAxisAngle(localAxis,part.angle-(part.parent?.angle??0));
   part.bone.quaternion.premultiply(rotation).normalize();
  }
 }
 return {restore,update,snapshot:()=>({weight,phase,segments:ordered.length})};
}
