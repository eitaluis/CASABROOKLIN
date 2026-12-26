// Approved compact GLB and offline retargeted clip bank; never run the Ara
// geometry converter on the visible player at startup.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {FACE_SHAPES} from 'ara3d';
const url=new URL('../assets/models/sadie/sadie-motion-bank.bin?v=sadie-motion-bank-02',import.meta.url);
// This derived animation remains a separate CC BY-SA 3.0 asset;
// unrelated character/motion bank content keeps its own licenses.
const naturalIdleUrl=new URL('../assets/animations/sadie-natural-idles.bin?v=natural-idles-dec26',import.meta.url);
const javelinUrl=new URL('../assets/animations/sadie-0ad-javelin.bin?v=20261226',import.meta.url);
export async function loadNativePlayerMotion(THREE,src){
 const [gltf,raw,javelin,naturalIdles]=await Promise.all([new GLTFLoader().loadAsync(src),fetch(url).then(r=>{if(!r.ok)throw Error('Banco de movimento nativo indisponível');return r.arrayBuffer();}),fetch(javelinUrl).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null),fetch(naturalIdleUrl).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)]);
 const n=new DataView(raw).getUint32(0,true),meta=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,n))),scene=gltf.scene;
 const clipMap=new Map(),constructors={quaternion:THREE.QuaternionKeyframeTrack,vector:THREE.VectorKeyframeTrack,number:THREE.NumberKeyframeTrack};
 function addBank(buffer){
 const n=new DataView(buffer).getUint32(0,true),bank=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,n))),floats=new Float32Array(buffer,4+n);
 for(const [id,[name,duration,metadata]] of Object.entries(bank.clips)){
  const tracks=metadata.map(([target,type,ti,nt,vi,interpolation])=>new constructors[type](target,floats.subarray(ti,ti+nt),floats.subarray(vi,vi+nt*({quaternion:4,vector:3,number:1}[type])),interpolation??undefined));
  clipMap.set(id,new THREE.AnimationClip(name,duration,tracks));
 }
 }
 addBank(raw);if(javelin)addBank(javelin);if(naturalIdles)addBank(naturalIdles);
 for(const id of ['idle','walk','run','carter-moves/melee_combo','carter-airflip/jogtoflip_airborne','carter-falcon/spell_start','carter-falcon/jump_takeoff','carter-kaykit-stab/one_hand_stab'])if(!clipMap.has(id))throw Error('Clipe nativo obrigatório ausente: '+id);
 const height=meta.height,clip=id=>clipMap.get(id),meshes=[],bones=[];
 scene.araFace=FACE_SHAPES.map(()=>0);scene.traverse(n=>{if(n.isBone)bones.push(n);if(n.isSkinnedMesh){n.frustumCulled=false;meshes.push(n);}});
 const nativeAppearance={meshes:meshes.length,vertices:meshes.reduce((sum,n)=>sum+n.geometry.attributes.position.count,0),nativeBones:bones.length,morphs:Math.max(...meshes.map(n=>n.morphTargetInfluences?.length??0)),motionBank:clipMap.size,bytes:raw.byteLength+(javelin?.byteLength??0)+(naturalIdles?.byteLength??0)};
 function locomotion(mixer,{idle='idle',walk='walk',run='run',smoothing=.18}={}){
  mixer.stopAllAction();const [i,w,r]=[idle,walk,run].map(id=>mixer.clipAction(clip(id)));
  for(const a of [i,w,r]){a.reset().setLoop(THREE.LoopRepeat,Infinity).setEffectiveWeight(0).play();}i.setEffectiveWeight(1);
  const walkSpeed=1.5*height/1.78,runSpeed=3.7*height/1.78;
  const original=mixer.update;let speed=0,stopped=false;
  const control={speed:0,walkSpeed,runSpeed,stop(){if(stopped)return;stopped=true;if(mixer.update===update)mixer.update=original;}};
  function update(dt){
   if(stopped)return original.call(mixer,dt);
   speed+=(Math.max(0,control.speed||0)-speed)*(1-Math.exp(-dt/Math.max(.001,smoothing)));
   const motion=THREE.MathUtils.clamp(speed/(walkSpeed*.5),0,1),fast=THREE.MathUtils.clamp((speed-walkSpeed)/(runSpeed-walkSpeed),0,1);
   i.setEffectiveWeight(1-motion);w.setEffectiveWeight(motion*(1-fast));r.setEffectiveWeight(motion*fast);
   const wd=w.getClip().duration,rd=r.getClip().duration,stride=THREE.MathUtils.lerp(walkSpeed*wd,runSpeed*rd,fast);
   w.setEffectiveTimeScale(Math.max(speed,walkSpeed*.45)*wd/stride);r.setEffectiveTimeScale(Math.max(speed,walkSpeed*.45)*rd/stride);
   const result=original.call(mixer,dt);r.time=w.time/wd*rd;return result;
  }
  mixer.update=update;return control;
 }
 function playSequence(mixer,id,{repeat=false,fade=.38}={}){
  const a=mixer.clipAction(clip(id));mixer.stopAllAction();a.reset().setLoop(repeat?THREE.LoopRepeat:THREE.LoopOnce,repeat?Infinity:1).setEffectiveWeight(1).setEffectiveTimeScale(1);a.clampWhenFinished=!repeat;if(fade)a.fadeIn(fade);a.play();
  return {action:a,stop:()=>a.stop()};
 }
 let blinkClock=0,blinkAt=2.4,lookTarget=null,lookAmount=0,lookWeight=0;
 const head=scene.getObjectByName('Head'),tmp=new THREE.Vector3(),position=new THREE.Vector3(),q=new THREE.Quaternion(),rot=new THREE.Quaternion(),euler=new THREE.Euler(0,0,0,'YXZ');
 function update(dt){
  blinkClock+=dt;let blink=0;
  if(blinkClock>=blinkAt){const phase=(blinkClock-blinkAt)/.17;if(phase>=1){blinkClock=0;blinkAt=2.4+Math.random()*2.7;}else blink=Math.sin(phase*Math.PI);}
  for(const mesh of meshes){for(let i=0;i<FACE_SHAPES.length;i++){const name=FACE_SHAPES[i],slot=mesh.morphTargetDictionary?.[name];if(slot!==undefined)mesh.morphTargetInfluences[slot]=THREE.MathUtils.clamp(/^eyeBlink/.test(name)?Math.max(blink,scene.araFace[i]??0):scene.araFace[i]??0,0,1);}}
  lookWeight+=(lookAmount-lookWeight)*(1-Math.exp(-dt*8));
  if(head&&lookTarget&&lookWeight>.01){scene.updateWorldMatrix(true,true);head.parent.getWorldQuaternion(q).invert();head.getWorldPosition(position);if(lookTarget.isObject3D)lookTarget.getWorldPosition(tmp);else tmp.copy(lookTarget);tmp.sub(position).normalize().applyQuaternion(q);const yaw=THREE.MathUtils.clamp(Math.atan2(tmp.x,tmp.z),-.55,.55),pitch=THREE.MathUtils.clamp(-Math.asin(tmp.y),-.26,.26);rot.setFromEuler(euler.set(pitch*lookWeight*.5,yaw*lookWeight*.65,0));head.quaternion.multiply(rot);}
 }
 function dispose(){const all=new Set();scene.traverse(o=>{if(o.geometry)all.add(o.geometry);for(const m of [o.material].flat())if(m){all.add(m);for(const x of Object.values(m))if(x?.isTexture)all.add(x);}});for(const x of all)x.dispose?.();}
 return {scene,height,clip,animations:[...clipMap.values()],nativeAppearance,locomotion,playSequence,update,dispose,lookAt(target,{amount=1}={}){lookTarget=target;lookAmount=target?amount:0;}};
}
