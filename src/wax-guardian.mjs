import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {makeWaxSaGlyph} from './wax-sa-glyph.mjs';
import {createGuardianCombat} from './wax-guardian-combat.mjs?v=perched-guardian-03';
const animatedAsset=new URL('../assets/guardians/wax-guardian-animated.glb',import.meta.url).href;
const SIZE=.20,WRAP=.667,LOWER=.32;
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const names={sprint:'Sprint',enter:'Entrada de escalada',climb:'Escalada',strike:'Golpe'};
export function createWaxGuardian({THREE,scene,read,ground,clear,targets,hit,canSummon,craft,notify=()=>{}}){
 let root=null,kit=null,status=null,template=null,loading=null;
 const floor=(x,z,y)=>ground(x,z,y);
 function preload(){
  if(template)return Promise.resolve(template);
  if(!loading)loading=new GLTFLoader().loadAsync(animatedAsset).then(gltf=>{
   const actions=Object.fromEntries(Object.entries(names).map(([id,name])=>[id,gltf.animations.find(a=>a.name===name)]));
   if(!Object.values(actions).every(Boolean))throw new Error('Guardian animation tracks are incomplete');
   return template={model:gltf.scene,actions};
  }).catch(()=>null).finally(()=>loading=null);
  return loading;
 }
 void preload();
 function dismiss(){
  if(!root)return false;
  kit.mixer.stopAllAction();kit.mixer.uncacheRoot(kit.model);kit.glyph.dispose();
  scene.remove(root);root=null;kit=null;status=null;return true;
 }
 function play(which,speed=1){
  if(kit.action===which)return;
  const old=kit.action&&kit.actions[kit.action];const next=kit.actions[which];
  if(old)old.fadeOut(.13);
  if(next){next.reset().setEffectiveTimeScale(speed).setEffectiveWeight(1);next.fadeIn(.13).play();}
  // Fade towards the model's preserved bind silhouette when waiting.
  kit.action=which;
 }
 return {
  use(){
   if(root){dismiss();notify('O guardião voltou à cera.');return true;}
   if(!canSummon()){notify('Fique de pé e termine a ação atual para chamar o guardião.');return false;}
   if(!template){void preload();notify('O guardião está sendo preparado. Tente novamente.');return false;}
   const {position:origin,forward:f,palm}=read();
   if(!palm)return false;
   for(const[ahead,side] of [[1.05,0],[.7,.55],[.7,-.55],[.53,0]]){
    const x=origin.x+ahead*f.x+side*f.z,z=origin.z+ahead*f.z-side*f.x,y=floor(x,z,origin.y);
    if(!Number.isFinite(y)||!clear(origin,{x,y,z}))continue;
    if(!craft()){notify('A animação de moldar ainda não está disponível.');return false;}
    root=new THREE.Group();root.name='WaxGuardianAnimado';
    const model=clone(template.model);model.scale.setScalar(.67);
    model.traverse(m=>{if(m.isMesh){m.castShadow=true;m.frustumCulled=false;}});
    const glyph=makeWaxSaGlyph(THREE,model);glyph.mesh.scale.setScalar(SIZE/.67);model.scale.setScalar(SIZE);root.add(model,glyph.mesh);
    const mixer=new THREE.AnimationMixer(model),actions={};
    for(const[id,clip] of Object.entries(template.actions)){
     const act=mixer.clipAction(clip);
     act.setLoop(id==='sprint'?THREE.LoopRepeat:THREE.LoopOnce,id==='sprint'?Infinity:1);
     act.clampWhenFinished=id!=='sprint';actions[id]=act;
    }
    const hand=model.getObjectByName('RightHand'),hitPoint=new THREE.Vector3();
    const arm=model.getObjectByName('RightUpperArm'),elbow=model.getObjectByName('RightLowerArm'),chest=model.getObjectByName('Spine');
    const saved=new Map();
    function restore(){for(const [bone,q] of saved)bone.quaternion.copy(q);saved.clear();}
    function aim(bone,child,weight,goal){
     if(!bone||!child)return;
     root.updateMatrixWorld(true);
     const a=bone.getWorldPosition(new THREE.Vector3()),b=child.getWorldPosition(new THREE.Vector3()).sub(a);
     const d=goal.clone().sub(a);if(d.lengthSq()<1e-7||b.lengthSq()<1e-7)return;
     const change=new THREE.Quaternion().setFromUnitVectors(b.normalize(),d.normalize());
     const out=bone.getWorldQuaternion(new THREE.Quaternion());
     const parent=bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
     saved.set(bone,bone.quaternion.clone());bone.quaternion.slerp(parent.multiply(change.multiply(out)),weight);
    }
    function adapt(step){
     if(!step.over||!['perch','strike'].includes(step.phase))return;
     const a=step.phase==='strike'?ease(step.time/.13)*(1-ease((step.time-.18)/.51)):0;
     if(chest){saved.set(chest,chest.quaternion.clone());chest.rotateX(.31+.55*a);}
     if(a>.02){
      const goal=new THREE.Vector3(step.over.x,step.over.y+.024,step.over.z);
      aim(arm,elbow,.9*a,goal);aim(elbow,hand,.95*a,goal);
     }
    }
    const strike=(target,source)=>{
      if(!hand)return null;
      hand.getWorldPosition(hitPoint);
      return hit(target,source,hitPoint);
    };
    const combat=createGuardianCombat({floor,clear,targets,hit:strike,clips:Object.fromEntries(Object.entries(template.actions).map(([key,a])=>[key,a.duration]))});
    kit={mixer,model,glyph,actions,combat,action:null,adapt,restore,stage:'shaping',timer:0,
      floor:new THREE.Vector3(x,y,z),lastHand:palm.clone(),frozenOrigin:origin.clone()};
    root.position.copy(palm).add(new THREE.Vector3(0,-.086,0));root.rotation.y=Math.atan2(-f.x,-f.z);
    scene.add(root);notify('Carter começou a moldar o guardião de cera.');return true;
   }
   notify('Não há espaço livre no chão para o guardião.');return false;
  },
  tick(dt){
   if(!root||!Number.isFinite(dt)||dt<=0)return;
   const ctx=read();
   if(!ctx.available){dismiss();return;}
   if(kit.stage!=='ground'){
    kit.timer+=Math.min(dt,.05);
    if(ctx.position.distanceTo(kit.frozenOrigin)>.9||!clear(ctx.position,kit.floor)){dismiss();notify('A modelagem foi interrompida.');return;}
    if(kit.stage==='shaping'){
     kit.lastHand.copy(ctx.palm).y-=.086;root.position.copy(kit.lastHand);
     kit.glyph.fade(.15+kit.timer);
     if(kit.timer>=WRAP){kit.stage='placing';kit.timer=0;}
    }else{
     root.position.lerpVectors(kit.lastHand,kit.floor,ease(kit.timer/LOWER));
     kit.glyph.fade(.82+kit.timer*2);
     if(kit.timer>=LOWER){kit.stage='ground';root.position.copy(kit.floor);kit.glyph.fade(2);notify('O guardião despertou no chão.');}
    }
    return;
   }
   const step=kit.combat.step(dt,ctx,root.position);
   if(step.dismiss){dismiss();return;}
   status=kit.combat.status();
   root.position.copy(step.position);
   if(step.facing){
    const angle=Math.atan2(step.facing.x-root.position.x,step.facing.z-root.position.z);
    const error=Math.atan2(Math.sin(angle-root.rotation.y),Math.cos(angle-root.rotation.y));
    root.rotation.y+=error*Math.min(1,dt*18);
   }
   kit.restore();
   const mode=step.moving?'sprint':{enter:'enter',climb:'climb',strike:'strike'}[step.phase]??null;
   play(mode,step.phase==='follow'?.82:1);
   kit.mixer.update(Math.min(dt,.05));kit.adapt(step);
  },
  dismiss,
  status:()=>({ready:!!template,active:!!root,animation:kit?.action??null,...status,...(kit&&kit.stage!=='ground'?{phase:kit.stage,hits:0,lift:0}:{}),height:root?SIZE:null}),
  get active(){return Boolean(root);}
 };
}
