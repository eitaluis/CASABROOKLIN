// One restrained visible white burst at a confirmed A'MAX explosion. This
// layer is presentation only: it never changes camera input, aiming or combat.
export const AMAX_IMPACT_FEEDBACK=Object.freeze({flashSeconds:.095,refractory:.60,shakeSeconds:.27,lightSeconds:.24,maxVisibleDistance:20});
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function amaxImpactSample(age,{strength=1,touch=false,reduced=false}={}){
 if(reduced||!Number.isFinite(age)||age<0)return {flash:0,right:0,up:0,back:0,light:0};
 const scale=clamp(strength)*(touch?.74:1),t=clamp(age/AMAX_IMPACT_FEEDBACK.shakeSeconds),fade=(1-t)**2;
 // Single monotonic white pulse, no repeated flashing or animated strobe.
 const f=clamp(1-age/AMAX_IMPACT_FEEDBACK.flashSeconds);
 const hot=clamp(1-age/AMAX_IMPACT_FEEDBACK.lightSeconds);
 return {flash:.48*f*scale,right:Math.sin(age*54)*.092*fade*scale,
  up:Math.sin(age*61+1.1)*.045*fade*scale,back:Math.sin(Math.PI*t)*.11*fade*scale,light:28*hot*hot*scale};
}
// Conservative clear line from camera, except for geometry at the impact
// center (the struck actor, floor or wall). No remote or offscreen pulses.
export function impactLineVisible(origin,end,colliders=[]){
 for(const box of colliders){
  if(!['X','Y','Z'].every(k=>Number.isFinite(box['min'+k])&&Number.isFinite(box['max'+k])))continue;
  const inside=(p,margin)=>['x','y','z'].every(k=>p[k]>=box['min'+k.toUpperCase()]-margin&&p[k]<=box['max'+k.toUpperCase()]+margin);
  if(inside(end,.18))continue;
  if(inside(origin,0))continue;
  let lo=.055,hi=.93;
  for(const k of ['x','y','z']){
   const delta=end[k]-origin[k],min=box['min'+k.toUpperCase()],max=box['max'+k.toUpperCase()];
   if(Math.abs(delta)<1e-8){if(origin[k]<min||origin[k]>max){lo=1;break;}continue;}
   const a=(min-origin[k])/delta,b=(max-origin[k])/delta;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(lo>hi)break;
  }
  if(lo<=hi)return false;
 }return true;
}
export function createAmaxImpactFeedback({T,scene,camera,overlay,touch=false,reduced=()=>false,readZone,readVisible=()=>true,colliders=[]}){
 const point=new T.Vector3(),screen=new T.Vector3(),savedPos=new T.Vector3(),offset=new T.Vector3();
 let light=null,flashAnimation=null,age=Infinity,since=Infinity,zone=null,strength=0,disposed=false,pulses=0;
 function hide(){
  age=Infinity;zone=null;strength=0;flashAnimation?.cancel?.();flashAnimation=null;if(overlay){overlay.style.opacity='0';overlay.hidden=true;}if(light){light.visible=false;light.intensity=0;}
 }
 function present(){
  const s=amaxImpactSample(age,{strength,touch,reduced:reduced()});
  if(overlay&&!flashAnimation){overlay.style.opacity=String(s.flash);overlay.hidden=s.flash<=.001;}
  else if(overlay&&age>=AMAX_IMPACT_FEEDBACK.flashSeconds){flashAnimation?.cancel?.();flashAnimation=null;overlay.style.opacity='0';overlay.hidden=true;}
  if(light){light.intensity=s.light;light.visible=s.light>.025;}
 }
 function impact(data){
  if(disposed||reduced()||data?.spell!=='a-max'||!['hit','solid'].includes(data.kind??'hit')||!data.point||data.zone!==readZone?.()||since<AMAX_IMPACT_FEEDBACK.refractory||!readVisible(data.zone))return false;
  point.copy(data.point);if(!Number.isFinite(point.x+point.y+point.z))return false;
  camera.updateMatrixWorld(true);screen.copy(point).project(camera);
  const distance=camera.position.distanceTo(point);
  if(distance>AMAX_IMPACT_FEEDBACK.maxVisibleDistance||screen.z<-1||screen.z>1||Math.abs(screen.x)>1.08||Math.abs(screen.y)>1.08||
     !impactLineVisible(camera.position,point,colliders))return false;
  zone=data.zone;strength=clamp(1-distance/28,.32,1);age=0;since=0;pulses++;
  // Compositor-driven fade also expires in 95ms if the JS update loop
  // momentarily stalls on a slower mobile scene. No keyframe repetition.
  if(overlay&&typeof overlay.animate==='function'){
   overlay.hidden=false;const peak=amaxImpactSample(0,{strength,touch}).flash;
   flashAnimation?.cancel?.();
   flashAnimation=overlay.animate([{opacity:peak},{opacity:0}],{duration:AMAX_IMPACT_FEEDBACK.flashSeconds*1000,easing:'linear',fill:'forwards',iterations:1});
  }
  if(!light){light=new T.PointLight(0xffb25d,0,6.3,2);light.name='A’MAX · iluminação quente do impacto';light.castShadow=false;scene.add(light);}
  light.position.copy(point);light.position.y+=.18;present();return true;
 }
 function update(dt){
  const d=Math.max(0,Number.isFinite(dt)?dt:0);since+=d;
  if(!Number.isFinite(age))return;
  if(disposed||reduced()||zone!==readZone?.()||!readVisible(zone)){hide();return;}
  age+=d;if(age>=AMAX_IMPACT_FEEDBACK.shakeSeconds){hide();return;}present();
 }
 function draw(render){
  const s=amaxImpactSample(age,{strength,touch,reduced:reduced()});
  if(!s.right&&!s.up&&!s.back)return render();
  savedPos.copy(camera.position);offset.set(s.right,s.up,s.back).applyQuaternion(camera.quaternion);camera.position.add(offset);
  try{return render();}finally{camera.position.copy(savedPos);camera.updateMatrixWorld(true);}
 }
 function dispose(){disposed=true;hide();if(light)scene.remove(light);light=null;}
 return {impact,update,draw,dispose,clear:hide,status:()=>({active:Number.isFinite(age),age,zone,pulses,flash:amaxImpactSample(age,{strength,touch,reduced:reduced()}).flash,warmLight:light?.intensity??0})};
}
