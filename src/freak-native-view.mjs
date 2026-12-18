// Pose-only adapter. The carriage still owns translation, collision, yaw and pitch.
export const FREAK_NATIVE_FILE='freak-native-fullbody-pigeon-smilodon.glb';
const REQUIRED=Object.freeze([
 'Pigeon_StandingIdle','Pigeon_Takeoff','Pigeon_Flapping','Pigeon_Gliding','Pigeon_Landing',
 'Smilodon_Idle','Smilodon_Walk','Smilodon_Run','Smilodon_Jump','Smilodon_Bite','Smilodon_Death'
]);
const AIR_TRANSIENT=new Set(['Pigeon_Takeoff','Pigeon_Landing']);
export function nativeFreakClip(phase,motion){
 if(phase==='takeoff')return 'Pigeon_Takeoff';
 if(phase==='landing')return 'Pigeon_Landing';
 if(phase==='flight'||phase==='preview')return motion==='glide'?'Pigeon_Gliding':'Pigeon_Flapping';
 if(motion==='run')return 'Smilodon_Run';
 if(motion==='walk')return 'Smilodon_Walk';
 return 'Smilodon_Idle';
}
export function createFreakNativeView({THREE:T,root,loader,enabled=false,scale=2.70}){
 let model=null,mixer=null,active=null,selected=null,loading=null,disposed=false;
 let runCopies=[],runIndex=0;
 const actions=new Map();
 const retiring=new Map();
 const info={requested:false,ready:false,error:null,mode:null,runSeamFades:0};
 const url=new URL('../assets/models/'+FREAK_NATIVE_FILE+'?v=freak-native-pigeon-smilodon-fullbody-02',import.meta.url).href;
 function prepare(){
   if(!enabled||loading||info.requested||disposed)return;
   info.requested=true;
   loading=loader.loadAsync(url).then(gltf=>{
      if(disposed)return;
      const clips=new Map(gltf.animations.map(c=>[c.name,c]));
      let skinned=0;gltf.scene.traverse(n=>{if(n.isSkinnedMesh)skinned++;});
      if(!skinned||clips.size!==REQUIRED.length||!REQUIRED.every(n=>clips.get(n)?.tracks.length)
         ||[...clips.values()].some(c=>c.tracks.some(t=>!t.name.endsWith('.quaternion'))))
         throw new Error('Freak: conjunto Pigeon / Smilodon incompleto ou com deslocamento.');
      const wholeBody=['Wing_Arm_L','Wing_Arm_R','Spine','Chest','Head','Tail','Tail4','Leg_FL','Leg_FR','Shin_FL','Shin_FR','Hind_Upper_L','Hind_Upper_R','Hind_Paw_L','Hind_Paw_R'];
      for(const stage of ['Takeoff','Flapping','Gliding','Landing']){
         const tracks=new Set(clips.get('Pigeon_'+stage).tracks.map(t=>t.name.split('.')[0]));
         // The real gliding donor keeps Chest at its neutral angle; Spine and Head animate.
         if(!wholeBody.every(n=>(stage==='Gliding'&&n==='Chest')||tracks.has(n)))throw Error('Freak: fase de corpo inteiro incompleta: '+stage);
      }
      model=gltf.scene;model.name='Freak · Pigeon + Smilodon';model.scale.setScalar(scale);
      model.visible=false;root.add(model);
      model.traverse(n=>{
         if(n.isMesh){n.castShadow=true;n.receiveShadow=false;}
         if(n.isSkinnedMesh)n.frustumCulled=false;
      });
      mixer=new T.AnimationMixer(model);
      for(const name of REQUIRED)actions.set(name,mixer.clipAction(clips.get(name)));
      // Last/first source key in Run differ. Seam uses an overlap of actual
      // frames from two instances of the same source, not modified keys.
      runCopies=[actions.get('Smilodon_Run'),mixer.clipAction(clips.get('Smilodon_Run').clone())];
      info.ready=true;info.clips=REQUIRED.map(n=>({name:n,duration:clips.get(n).duration}));
   }).catch(e=>{info.error=String(e?.message??e);}).finally(()=>{loading=null;});
 }
 function stopLater(action,seconds){
   retiring.set(action,mixer.time+seconds);
   action.fadeOut(seconds);
 }
 function start(action,oneShot,fade){
   if(!action)return;
   retiring.delete(action);
   action.stopFading().reset().setEffectiveWeight(1).setEffectiveTimeScale(1);
   action.setLoop(oneShot?T.LoopOnce:T.LoopRepeat,oneShot?1:Infinity);
   action.clampWhenFinished=oneShot;
   action.enabled=true;
   action.play();
   if(fade)action.fadeIn(fade);
 }
 function play(phase,wingMotion,effort=0,dt=0,visible=true,progress=null){
   if(!model||disposed)return false;
   model.visible=visible;
   if(!visible)return true;
   const mode=nativeFreakClip(phase,wingMotion);
   if(!actions.has(mode))return false;
   const fade=.12;
   if(selected!==mode){
      if(active)stopLater(active,fade);
      if(mode==='Smilodon_Run'){
         // On a fast re-entry prefer the instance not currently fading out.
         runIndex=retiring.has(runCopies[0])?1:0;
         active=runCopies[runIndex];
      }else active=actions.get(mode);
      start(active,AIR_TRANSIENT.has(mode)||mode==='Smilodon_Run',selected?fade:0);
      selected=mode;info.mode=mode;
   }
   const rate=mode==='Pigeon_Flapping'?(.86+.28*T.MathUtils.clamp(effort,0,1)):1;
   if(mode==='Smilodon_Run'&&active.time>=active.getClip().duration-.10){
      // A short fade smooths the non-closed donor seam without switching rigs.
      const overlap=.09;
      stopLater(active,overlap);
      runIndex=1-runIndex;
      active=runCopies[runIndex];
      start(active,true,overlap);
      info.runSeamFades++;
   }
   active.setEffectiveTimeScale(rate);
   const stepped=Math.min(Math.max(0,dt),.12);
   if(AIR_TRANSIENT.has(mode)&&Number.isFinite(progress)){
      const normalized=T.MathUtils.clamp(progress,0,1);
      active.paused=true;
      active.time=normalized*(active.getClip().duration-.0001);
   }
   mixer.update(stepped);
   for(const [action,end] of retiring)if(mixer.time>=end){action.stop();retiring.delete(action);}
   return true;
 }
 function dispose(){disposed=true;mixer?.stopAllAction();if(model){mixer.uncacheRoot(model);root.remove(model);}model=null;}
 return {prepare,play,dispose,hide:()=>{if(model)model.visible=false;},snapshot:()=>({...info,visible:!!model?.visible,time:active?.time??0,bodyOverlay:null,bodyMotion:'baked-pigeon-smilodon-fullbody'}),get ready(){return info.ready&&!disposed;}};
}
