import {createFlightAssetBuffer,parseFlightAsset} from './flight-asset-buffer.mjs?v=mobile-flight-prefetch-20261226';
import {createFreakLaunchClip} from './freak-launch-motion.mjs?v=freak-three-pull-20261219';
// Pose-only adapter. The carriage still owns translation, collision, yaw and pitch.
export const FREAK_NATIVE_FILE='freak-native-fullbody-pigeon-smilodon.glb';
const REQUIRED=Object.freeze([
 'Pigeon_StandingIdle','Pigeon_Takeoff','Pigeon_Flapping','Pigeon_Gliding','Pigeon_Landing',
 'Smilodon_Idle','Smilodon_Walk','Smilodon_Run','Smilodon_Jump','Smilodon_Bite','Smilodon_Death'
]);
const LAUNCH='Dragon_ThreePull_Takeoff';
const AIR_TRANSIENT=new Set(['Pigeon_Takeoff','Pigeon_Landing',LAUNCH]);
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
 const eased=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
 const faster=effort=>6.30+.34*T.MathUtils.clamp(effort,0,1);
 const reduce=()=>Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
 let wingTracks=[],trails=[],flapDuration=.433333,phaseSample=0,clock=0,idleAge=0,idleGesture=null,flightStreamline=0,flightHead=[];
 const headAxis=new T.Vector3(),headLocal=new T.Vector3(),headTurn=new T.Quaternion(),parentRotation=new T.Quaternion(),rootRotation=new T.Quaternion();
 const n=7, life=.045, inv=new T.Matrix4(),tip=new T.Vector3(),bend=new T.Vector3(),offset=new T.Vector3(),turn=new T.Quaternion();
 function newTrail(side){
   const arm=model.getObjectByName('Wing_Arm_'+side),fore=model.getObjectByName('Wing_Fore_'+side),hand=model.getObjectByName('Wing_Hand_'+side);
   if(!arm||!fore||!hand)return null;
   const geo=new T.BufferGeometry(),position=new T.BufferAttribute(new Float32Array(n*6),3),alpha=new T.BufferAttribute(new Float32Array(n*2),1);
   const ids=[];for(let i=0;i<n-1;i++){const k=i*2;ids.push(k,k+1,k+2,k+1,k+3,k+2);}
   geo.setAttribute('position',position.setUsage(T.DynamicDrawUsage));geo.setAttribute('trailAlpha',alpha.setUsage(T.DynamicDrawUsage));geo.setIndex(ids);
   const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
    vertexShader:'attribute float trailAlpha; varying float vA; void main(){vA=trailAlpha;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying float vA; void main(){gl_FragColor=vec4(.91,.85,.71,vA);}'});
   const mesh=new T.Mesh(geo,material);mesh.name='Freak · rastro local da asa '+side;mesh.visible=false;mesh.frustumCulled=false;model.add(mesh);
   return {arm,fore,hand,geo,position,alpha,mesh,size:0,pts:Array.from({length:n},()=>new T.Vector3()),ages:new Float32Array(n)};
 }
 function hideTrails(){for(const row of trails){row.size=0;row.mesh.visible=false;}}
 function trailFrame(dt,enabled,t,rate,weight){
   if(!enabled){hideTrails();return;}
   if(dt<=0||!trails.length)return;
   clock+=dt;model.updateWorldMatrix(true,true);inv.copy(model.matrixWorld).invert();
   for(const row of wingTracks)row.saved.copy(row.bone.quaternion);
   for(let j=1;j<=3;j++){
     const lag=Math.min(life,dt)*(1-j/3), time=((t-lag*rate)%flapDuration+flapDuration)%flapDuration;
     for(const {bone,saved,curve} of wingTracks){
       bone.quaternion.copy(saved);
       if(j<3){turn.fromArray(curve.evaluate(time));bone.quaternion.slerp(turn,weight);}
     }
     for(const row of trails){
       row.arm.updateWorldMatrix(false,true);
       tip.setFromMatrixPosition(row.hand.matrixWorld).applyMatrix4(inv);
       bend.setFromMatrixPosition(row.fore.matrixWorld).applyMatrix4(inv);
       tip.addScaledVector(offset.subVectors(tip,bend),.61);
       if(row.size===0||tip.distanceToSquared(row.pts[0])>.000025){
         for(let i=n-1;i>0;i--){row.pts[i].copy(row.pts[i-1]);row.ages[i]=row.ages[i-1];}
         row.pts[0].copy(tip);row.ages[0]=clock-lag;row.size=Math.min(n,row.size+1);
       }
     }
   }
   for(const row of trails){
     while(row.size&&clock-row.ages[row.size-1]>life)row.size--;
     row.mesh.visible=row.size>1;
     if(!row.mesh.visible)continue;
     for(let i=0;i<row.size;i++){
       const p=row.pts[i],a=row.pts[Math.max(0,i-1)],b=row.pts[Math.min(row.size-1,i+1)];
       offset.subVectors(a,b);offset.set(offset.y,-offset.x,.09).normalize();
       const fade=1-T.MathUtils.clamp((clock-row.ages[i])/life,0,1),w=.015+.033*fade;
       offset.multiplyScalar(w);row.position.setXYZ(i*2,p.x-offset.x,p.y-offset.y,p.z-offset.z);
       row.position.setXYZ(i*2+1,p.x+offset.x,p.y+offset.y,p.z+offset.z);
       const a0=i===row.size-1?0:fade*.33*weight;
       row.alpha.setX(i*2,a0*.48);row.alpha.setX(i*2+1,a0);
     }
     row.geo.setDrawRange(0,(row.size-1)*6);row.position.needsUpdate=row.alpha.needsUpdate=true;
   }
 }
 const retiring=new Map();
 const info={requested:false,ready:false,error:null,mode:null,runSeamFades:0};
 const url=new URL('../assets/models/'+FREAK_NATIVE_FILE+'?v=freak-native-pigeon-smilodon-fullbody-02',import.meta.url).href;
 const source=typeof loader.parseAsync==='function'?createFlightAssetBuffer(url,{timeoutMs:90000}):null;
 function prefetchAssets(){
   if(!enabled||disposed)return Promise.resolve(false);
   if(info.ready)return Promise.resolve(true);
   if(loading)return loading;
   return source?source.prefetch():Promise.resolve(false);
 }
 function releaseModel(node){
  if(!node)return;
  const geometries=new Set(),materials=new Set(),textures=new Set();
  node.traverse(child=>{
   if(child.geometry)geometries.add(child.geometry);
   for(const material of (Array.isArray(child.material)?child.material:[child.material])){
    if(!material)continue;materials.add(material);
    for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
   }
  });
  for(const item of [...geometries,...materials,...textures])item.dispose();
 }
 function prepare({retry=false}={}){
   if(!enabled||disposed)return Promise.resolve(false);
   if(loading)return loading;
   if(info.requested&&!(retry&&info.error))return Promise.resolve(info.ready);
   info.requested=true;info.error=null;
   const start=performance.now();let candidate=null;
   const request=source?source.take().then(bytes=>parseFlightAsset(async()=>{
      if(disposed)throw Error('Freak descartado');
      const begin=performance.now();
      const gltf=await loader.parseAsync(bytes,new URL('.',url).href);
      info.parseMs=performance.now()-begin;
      return gltf;
   })):loader.loadAsync(url);
   loading=request.then(gltf=>{
      candidate=gltf.scene;
      if(disposed){releaseModel(candidate);candidate=null;return false;}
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
      const flap=clips.get('Pigeon_Flapping');flapDuration=flap.duration;
      wingTracks=flap.tracks.filter(t=>/^Wing_(Arm|Fore|Hand)_[LR]\.quaternion$/.test(t.name)).flatMap(t=>{
        const bone=model.getObjectByName(t.name.split('.')[0]);
        return bone?[{bone,curve:t.createInterpolant(),saved:new T.Quaternion()}]:[];
      });
      trails=['L','R'].map(newTrail).filter(Boolean);
      flightHead=[['Neck1',.23],['Neck2',.12],['Head',-.13]].flatMap(([name,angle])=>{
       const bone=model.getObjectByName(name);
       return bone?[{bone,angle,saved:new T.Quaternion(),applied:false}]:[];
      });
      const perch=clips.get('Pigeon_StandingIdle');
      const upper=perch.tracks.filter(t=>/^(Chest|Neck1|Neck2|Head)\.quaternion$/.test(t.name));
      if(upper.length){idleGesture=mixer.clipAction(new T.AnimationClip('Freak · espera longa',perch.duration,upper));idleGesture.setEffectiveWeight(0).play();}
      for(const name of REQUIRED)actions.set(name,mixer.clipAction(clips.get(name)));
      const launch=createFreakLaunchClip(T,model);
      if(launch?.tracks.length>=18)actions.set(LAUNCH,mixer.clipAction(launch));
      // Last/first source key in Run differ. Seam uses an overlap of actual
      // frames from two instances of the same source, not modified keys.
      runCopies=[actions.get('Smilodon_Run'),mixer.clipAction(clips.get('Smilodon_Run').clone())];
      info.ready=true;info.prepareMs=performance.now()-start;info.clips=REQUIRED.map(n=>({name:n,duration:clips.get(n).duration}));candidate=null;return true;
   }).catch(e=>{
      if(candidate){root.remove(candidate);releaseModel(candidate);if(candidate===model)model=null;}
      if(!disposed)info.error=String(e?.message??e);return false;
   }).finally(()=>{loading=null;});
   return loading;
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
 function play(phase,wingMotion,effort=0,dt=0,visible=true,progress=null,roofTakeoff=false){
   if(!model||disposed)return false;
   model.visible=visible;
   if(!visible){hideTrails();return true;}
   const mode=phase==='takeoff'&&roofTakeoff&&actions.has(LAUNCH)?LAUNCH:nativeFreakClip(phase,wingMotion);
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
   const reduced=reduce();
   const cruising=phase==='flight'||phase==='preview';
   const wingRate=reduced?1.12:faster(effort);
   // Keep the Pigeon airframe's original body timing, even when wings blur.
   const rate=1;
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
   idleAge=mode==='Smilodon_Idle'?idleAge+stepped:0;
   if(idleGesture){
     const end=idleGesture.getClip().duration,u=Math.max(0,idleAge-3.5)%(end+4.0);
     idleGesture.setEffectiveWeight(idleAge>3.5?eased(0,.45,u)*(1-eased(end-.5,end,u)):0);
     idleGesture.time=Math.min(u,end-.0001);idleGesture.paused=true;
   }
   for(const a of flightHead){if(a.applied){a.bone.quaternion.copy(a.saved);a.applied=false;}}
   mixer.update(stepped);
   const wanted=phase==='flight'?(wingMotion==='glide'?1:.78):0;
   flightStreamline+=(wanted-flightStreamline)*(1-Math.exp(-7.2*stepped));
   if(flightStreamline>.002&&flightHead.length){
     model.getWorldQuaternion(rootRotation);
     headAxis.set(1,0,0).applyQuaternion(rootRotation);
     for(const a of flightHead){
       a.saved.copy(a.bone.quaternion);a.applied=true;
       a.bone.parent.getWorldQuaternion(parentRotation).invert();
       headLocal.copy(headAxis).applyQuaternion(parentRotation);
       headTurn.setFromAxisAngle(headLocal,a.angle*flightStreamline);
       a.bone.quaternion.premultiply(headTurn);
     }
   }
   info.streamline=flightStreamline;
   const launch=mode==='Pigeon_Takeoff'&&Number.isFinite(progress)&&!reduced;
   const blend=cruising?1:launch?eased(.16,.30,progress)*(1-eased(.81,1,progress)):0;
   if(blend>.001){
     phaseSample=cruising?(phaseSample+stepped*wingRate)%flapDuration:(active.time*wingRate)%flapDuration;
     for(const {bone,curve} of wingTracks){turn.fromArray(curve.evaluate(phaseSample));bone.quaternion.slerp(turn,blend);}
   }
   info.wingBeats=blend>.20?wingRate/flapDuration:0;
   trailFrame(stepped,!reduced&&blend>.20,phaseSample,wingRate,blend);
   info.wingTrail=trails.filter(t=>t.mesh.visible).length;
   for(const [action,end] of retiring)if(mixer.time>=end){action.stop();retiring.delete(action);}
   return true;
 }
 function dispose(){disposed=true;source?.dispose();for(const t of trails){t.mesh.removeFromParent();t.geo.dispose();t.mesh.material.dispose();}trails=[];mixer?.stopAllAction();if(model){mixer.uncacheRoot(model);root.remove(model);releaseModel(model);}model=null;}
 return {prepare,prefetchAssets,play,dispose,hide:()=>{hideTrails();if(model)model.visible=false;},snapshot:()=>({...info,transfer:source?.status()??null,visible:!!model?.visible,time:active?.time??0,bodyOverlay:null,bodyMotion:'baked-pigeon-smilodon-fullbody'}),get ready(){return info.ready&&!disposed;}};
}
