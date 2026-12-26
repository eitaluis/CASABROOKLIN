// Render-only kick: no change to lock-on, input, aim or collision state.
// One brief white horizontal glitch per impact; reduced-motion users get no flash/shake.
const EFFECTS=Object.freeze({cast:{seconds:.21,kick:.10,shake:.018,flash:0},
 hit:{seconds:.24,kick:.045,shake:.047,flash:.16},
 received:{seconds:.31,kick:.075,shake:.076,flash:.27},
 block:{seconds:.20,kick:.035,shake:.032,flash:.10}});
export function feedbackSample(kind,age,{touch=false,reduced=false}={}){
 const e=EFFECTS[kind];if(!e||age>=e.seconds||reduced)return {right:0,up:0,back:0,flash:0};
 const t=Math.max(0,age)/e.seconds,fade=(1-t)**2,scale=touch?.72:1;
 return {right:Math.sin(t*15)*e.shake*fade*scale,up:Math.sin(t*22+1.2)*e.shake*.43*fade*scale,
  back:e.kick*Math.sin(Math.PI*Math.min(1,t*1.2))*fade*scale,flash:e.flash*Math.max(0,1-age/.105)};
}
export function createDuelCameraFeedback({T,camera,touch=false,reduced=()=>false,overlay}){
 const pos=new T.Vector3(),base=new T.Vector3(),rot=new T.Quaternion();let kind=null,age=Infinity,lastFlash=Infinity;
 const clear=()=>{kind=null;age=Infinity;if(overlay)overlay.style.opacity='0';};
 function trigger(next){
  if(!EFFECTS[next]||reduced())return false;
  if(kind==='received'&&age<.16&&next!=='received')return false;
  kind=next;age=0;
  // Avoid rapid flash accumulation if several events happen together.
  if(next!=='cast'&&lastFlash>.32)lastFlash=0;
  return true;
 }
 function update(dt,active){
  lastFlash+=Math.max(0,dt);if(!active||reduced()){clear();return;}
  age+=Math.max(0,dt);if(!kind||age>=EFFECTS[kind].seconds){clear();return;}
  const s=feedbackSample(kind,age,{touch});if(overlay)overlay.style.opacity=String(lastFlash<.105?s.flash:0);
 }
 function draw(render){
  const s=feedbackSample(kind,age,{touch,reduced:reduced()});
  if(!s.right&&!s.up&&!s.back)return render();
  base.copy(camera.position);rot.copy(camera.quaternion);
  pos.set(s.right,s.up,s.back).applyQuaternion(camera.quaternion);camera.position.add(pos);
  try{return render();}finally{camera.position.copy(base);camera.quaternion.copy(rot);camera.updateMatrixWorld(true);}
 }
 return {trigger,update,draw,clear,status:()=>({kind,age,flash:lastFlash})};
}
