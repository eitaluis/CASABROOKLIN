import {createSummonHitVisual} from './summon-hit-visual.mjs?v=approved-20261227-01';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {makeWaxSaGlyph} from './wax-sa-glyph.mjs?v=approved-20261227-01';
import {createGuardianCombat,GUARDIAN_CLIMB_RATE} from './wax-guardian-combat.mjs?v=approved-20261227-01';
const animatedAsset=new URL('../assets/guardians/wax-guardian-animated.glb',import.meta.url).href;
const restAsset=new URL('../assets/guardians/wax-guardian-rest-motion.glb',import.meta.url).href;
const SIZE=.20,WRAP=.667,REST=2.45,TRANSFORM=.45,MAX_HEALTH=3;
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const names={sprint:'Sprint',enter:'Entrada de escalada',climb:'Escalada',strike:'Golpe',lie:'Deitar',idle:'Espera'};
export function createWaxGuardian({THREE,scene,read,ground,clear,targets,hit,canSummon,craft,place,markHand,steerFacing,interactables,deferAssets=false,notify=()=>{}}){
 let root=null,kit=null,status=null,template=null,loading=null,serial=0;
 const floor=(x,z,y)=>ground(x,z,y);
 function preload(){
  if(template)return Promise.resolve(template);
  if(!loading){const loader=new GLTFLoader();loading=Promise.all([loader.loadAsync(animatedAsset),loader.loadAsync(restAsset)]).then(([gltf,rest])=>{
   const actions=Object.fromEntries(Object.entries(names).map(([id,name])=>[id,[...gltf.animations,...rest.animations].find(a=>a.name===name)]));
   if(!Object.values(actions).every(Boolean))throw new Error('Guardian animation tracks are incomplete');
   return template={model:gltf.scene,actions};
  }).catch(()=>null).finally(()=>loading=null);}
  return loading;
 }
 if(!deferAssets)void preload();
 function dismiss(){
  if(!root)return false;
  kit.feedback?.dispose();kit.mixer.stopAllAction();kit.mixer.uncacheRoot(kit.model);kit.glyph.dispose();
  kit.wax.geometry.dispose();kit.wax.material.dispose();scene.remove(root);root=null;kit=null;status=null;return true;
 }
 function play(which,speed=1){
  if(kit.action===which)return;
  const old=kit.action&&kit.actions[kit.action];const next=kit.actions[which];
  const fade=['enter','climb','strike'].includes(which)?.065:.13;
  if(old)old.fadeOut(fade);
  if(next){next.reset().setEffectiveTimeScale(speed).setEffectiveWeight(1);next.fadeIn(fade).play();}
  // Fade towards the model's preserved bind silhouette when waiting.
  kit.action=which;
 }
 function beginRest(){
  kit.restore();kit.stage='resting';kit.timer=0;play('lie');
 }
 function requestRecall(){
  if(!root||!['ground','resting','wax-on-floor'].includes(kit.stage)||root.position.distanceTo(read().position)>1.38)
   return 'Chegue mais perto do guardião para recolher.';
  if(!canSummon())return 'Fique de pé e termine a ação atual para recolher.';
  const saved=root.position.clone(),prior=kit.stage,priorTime=kit.timer,fromWax=prior==='wax-on-floor';
  steerFacing?.(saved);
  if(!place?.(({position})=>{if(!kit||kit.stage!=='recalling')return;kit.picked=true;kit.timer=0;kit.lastHand.copy(position);kit.frozenOrigin.copy(saved);})){return 'Não consegui iniciar o gesto de recolher.';}
  kit.stage='recalling';kit.timer=0;kit.picked=false;kit.fromWax=fromWax;kit.prior=prior;kit.priorTime=priorTime;
  return 'Carter vai recolher o guardião.';
 }
 function receiveHit({attacker,zone,reach,kind='melee'}={}){
  if(!root||!kit||kit.stage!=='ground'||kit.health<=0||kit.hitGrace>0||zone!=='training'||read().zone!==zone||!attacker||!Number.isFinite(reach))return false;
  const p=root.position;
  if(Math.hypot(attacker.x-p.x,attacker.z-p.z)>reach||(kind==='melee'&&Math.abs(attacker.y-p.y)>1.38))return false;
  kit.health--;kit.hitGrace=.55;kit.feedback?.trigger(attacker);kit.recoilTimer=.38;kit.restore();
  if(kit.health<=0){
   // Defeat leaves the same recoverable wax object, even if struck while on a rival's crown.
   kit.stage='defeated';kit.timer=0;kit.defeatFrom=root.position.clone();kit.defeatFloor=(kit.lastFloor??kit.floor).clone();play('lie');
   notify('Guardião derrotado. A cera permanece no chão para recolher.');
  }else notify('Guardião atingido · vitalidade '+kit.health+'/'+MAX_HEALTH);
  return true;
 }
 function combatTarget(where){
  if(!root||!kit||kit.stage!=='ground'||kit.health<=0||where!=='training'||read().zone!==where)return null;
  const chest=kit.chest?.getWorldPosition(new THREE.Vector3())??root.position.clone().add(new THREE.Vector3(0,.11,0));
  return {id:'wax-'+serial,kind:'wax',position:root.position.clone(),chest,radius:.12,health:kit.health,maxHealth:MAX_HEALTH,
   engaged:status?.target==='duel-rival'&&['approach','enter','climb','perch','strike'].includes(status?.phase),receiveHit};
 }
 const item={kind:'wax-guardian',label:'Recolher o guardião de cera',radius:1.38,name:'Guardião de cera',
   get position(){return root?.position??new THREE.Vector3(0,-9999,0)},
   isAvailable:()=>Boolean(root&&['ground','resting','wax-on-floor'].includes(kit.stage)),
   onInteract:requestRecall};
 interactables?.push(item);
 return {
  prepare:preload,
  use(){
   if(root){notify(requestRecall());return true;}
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
    const wax=new THREE.Mesh(new THREE.IcosahedronGeometry(.065,2),new THREE.MeshStandardMaterial({color:0xf0ce89,roughness:.88}));
    wax.name='Cera em transformação';wax.position.y=.057;wax.castShadow=true;root.add(wax);model.visible=false;
    const glyph=makeWaxSaGlyph(THREE,model);glyph.mesh.scale.setScalar(SIZE/.67);model.scale.setScalar(SIZE);root.add(model,glyph.mesh);
    const mixer=new THREE.AnimationMixer(model),actions={};
    for(const[id,clip] of Object.entries(template.actions)){
     const act=mixer.clipAction(clip);
     const loop=id==='sprint'||id==='idle';
     act.setLoop(loop?THREE.LoopRepeat:THREE.LoopOnce,loop?Infinity:1);
     act.clampWhenFinished=!loop;actions[id]=act;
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
     const a=step.phase==='strike'?ease((step.time-.075)/.14)*(1-ease((step.time-.255)/.28)):0;
     if(chest){saved.set(chest,chest.quaternion.clone());chest.rotateX(.31+.55*a);}
     if(a>.02){
      const goal=new THREE.Vector3(step.over.x,step.over.y+.017,step.over.z);
      aim(arm,elbow,.9*a,goal);aim(elbow,hand,.95*a,goal);
     }
    }
    const strike=(target,source,pose)=>{
      if(!hand)return null;
      // Sample the native punch and downward aim on this contact frame, not
      // the previous tick's skeleton (which can still be winding up).
      restore();root.position.copy(source);
      actions.strike.time=pose.time;mixer.update(0);adapt(pose);
      hand.getWorldPosition(hitPoint);kit.sampledStrike=true;
      return hit(target,source,hitPoint);
    };
    const combat=createGuardianCombat({floor,clear,targets,hit:strike,clips:Object.fromEntries(Object.entries(template.actions).map(([key,a])=>[key,a.duration]))});
    serial++;const feedback=createSummonHitVisual(THREE,{root,model,height:.30,width:.28,scale:.045,maxHealth:MAX_HEALTH});
    kit={mixer,model,wax,glyph,actions,combat,action:null,adapt,restore,feedback,chest,health:MAX_HEALTH,hitGrace:0,recoilTimer:0,stage:'shaping',timer:0,
      floor:new THREE.Vector3(x,y,z),lastHand:palm.clone(),frozenOrigin:origin.clone()};
    kit.lastFloor=kit.floor.clone();root.position.copy(palm).add(new THREE.Vector3(0,-.086,0));root.rotation.y=Math.atan2(-f.x,-f.z);
    scene.add(root);notify('Carter começou a moldar o guardião de cera.');return true;
   }
   notify('Não há espaço livre no chão para o guardião.');return false;
  },
  tick(dt){
   if(!root||!Number.isFinite(dt)||dt<=0)return;
   const ctx=read();
   const delta=Math.min(dt,.05);
   kit.hitGrace=Math.max(0,kit.hitGrace-delta);kit.recoilTimer=Math.max(0,kit.recoilTimer-delta);
   kit.feedback?.update(delta,kit.health,Boolean(ctx.duel&&kit.stage==='ground'));
   if(kit.stage==='defeated'){
    kit.timer+=delta;kit.mixer.update(delta);
    const land=ease(kit.timer/.45);root.position.lerpVectors(kit.defeatFrom,kit.defeatFloor,land);
    const morph=ease((kit.timer-.44)/.42);kit.model.visible=morph<1;kit.model.scale.setScalar(SIZE*(1-.87*morph));
    kit.wax.visible=morph>0;kit.wax.scale.setScalar(Math.max(.01,morph));kit.glyph.fade(1-morph);
    if(morph>=1){kit.stage='wax-on-floor';root.position.copy(kit.defeatFloor);kit.wax.visible=true;kit.wax.scale.setScalar(1);}
    return;
   }
   if(!ctx.available&&['shaping','settling','placing','recalling'].includes(kit.stage)){dismiss();return;}
   if(kit.stage==='resting'){
    kit.timer+=delta;kit.mixer.update(delta);
    const start=kit.actions.lie.getClip().duration+REST;
    if(kit.timer>=start){
     const t=ease((kit.timer-start)/TRANSFORM);
     kit.model.visible=t<1;kit.model.scale.setScalar(SIZE*(1-.87*t));
     kit.wax.visible=true;kit.wax.scale.setScalar(Math.max(.01,t));kit.wax.material.color.lerp(new THREE.Color(0xf0ce89),t*.12);
     kit.glyph.fade(1-t);
     if(t>=1){kit.stage='wax-on-floor';notify('O guardião voltou à cera.');}
    }
    return;
   }
   if(kit.stage==='wax-on-floor')return;
   if(kit.stage==='recalling'){
    kit.timer+=delta;
    if(!kit.picked){if(!ctx.action&&kit.timer>.40){kit.stage=kit.prior;kit.timer=kit.priorTime;}return;}
    const t=ease(kit.timer/.32),hand=markHand?.()??kit.lastHand;
    root.position.lerpVectors(kit.frozenOrigin,hand,t);
    kit.wax.visible=true;kit.wax.scale.setScalar(kit.fromWax?1:Math.max(t,.01));
    kit.model.visible=!kit.fromWax&&t<1;kit.model.scale.setScalar(SIZE*(1-.87*t));kit.glyph.fade(1-t);
    if(kit.timer>.40){dismiss();notify('Carter recolheu a cera.');}
    return;
   }
   if(kit.stage!=='ground'){
    kit.timer+=delta;
    if(ctx.position.distanceTo(kit.frozenOrigin)>.78){dismiss();notify('A modelagem foi interrompida.');return;}
    if(kit.stage==='shaping'||kit.stage==='settling'){
     const blend=ease((kit.timer-.19)/TRANSFORM);
     root.position.copy(ctx.palm).y-=.075;
     kit.model.visible=blend>.01;kit.model.scale.setScalar(SIZE*Math.max(.06,blend));
     kit.wax.visible=blend<.99;kit.wax.scale.setScalar(Math.max(.01,1-blend));
     kit.glyph.fade(blend);
     if(kit.timer>=WRAP){kit.stage='settling';
      if(!ctx.action&&place?.(({position})=>{
       if(!kit||kit.stage!=='placing')return;
       const floorY=floor(position.x,position.z,kit.frozenOrigin.y);
       if(Number.isFinite(floorY)&&Math.abs(floorY-kit.frozenOrigin.y)<.25&&clear(kit.frozenOrigin,{x:position.x,y:floorY,z:position.z}))kit.floor.set(position.x,floorY,position.z);
       kit.lastHand.copy(position).y-=.08;kit.released=true;kit.timer=0;
      })){
       kit.stage='placing';kit.timer=0;kit.released=false;
      }else if(kit.timer>3.5){dismiss();notify('O guardião não pôde ser colocado no chão.');}
     }
    }else{
     if(!kit.released){
      const hand=markHand?.();if(hand)root.position.copy(hand).y-=.08;
      if(!ctx.action&&kit.timer>.44)dismiss();
     }else{
      root.position.lerpVectors(kit.lastHand,kit.floor,ease(kit.timer/.43));
      if(kit.timer>=.43){kit.stage='ground';root.position.copy(kit.floor);kit.glyph.fade(2);notify('O guardião despertou no chão.');}
     }
    }
    return;
   }
   if(kit.recoilTimer>0){kit.restore();kit.mixer.update(delta);return;}
   kit.sampledStrike=false;
   const step=kit.combat.step(dt,ctx,root.position);
   if(step.expire){root.position.copy(step.position);beginRest();return;}
   if(step.dismiss){dismiss();return;}
   status=kit.combat.status();
   root.position.copy(step.position);
   if(step.lift<=.025)kit.lastFloor=root.position.clone();
   if(step.facing){
    const angle=Math.atan2(step.facing.x-root.position.x,step.facing.z-root.position.z);
    const error=Math.atan2(Math.sin(angle-root.rotation.y),Math.cos(angle-root.rotation.y));
    root.rotation.y+=error*Math.min(1,dt*18);
   }
   kit.restore();
   const mode=step.moving?'sprint':{enter:'enter',climb:'climb',strike:'strike'}[step.phase]??'idle';
   play(mode,step.phase==='follow'?.82:['enter','climb'].includes(mode)?GUARDIAN_CLIMB_RATE:1);
   if(!kit.sampledStrike)kit.mixer.update(Math.min(dt,.05));
   kit.adapt(step);
  },
  dismiss,receiveHit,combatTarget,
  status:()=>({health:kit?.health??0,maxHealth:MAX_HEALTH,ready:!!template,active:!!root,animation:kit?.action??null,...status,...(kit&&kit.stage!=='ground'?{phase:kit.stage,hits:0,lift:0}:{}),height:root?SIZE:null}),
  get active(){return Boolean(root);}
 };
}
