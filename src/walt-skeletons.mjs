import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {createDuatShadowStep} from './duat-shadow-step.mjs?v=approved-20261227-01';
import {createSkeletonRemains} from './walt-skeleton-remains.mjs?v=approved-20261227-01';

export const BONES=Object.freeze({id:'walt-skeletons',cost:32,windup:1.65,recover:2.55,lifetime:12,damage:7,health:2,remainsGrace:8,fade:1.1});
const clips={idle:'Idle_Combat',rise:'Spawn_Ground_Skeletons',walk:'Walking_D_Skeletons',
 jab:'punch_jab',kick:'kick',guard:'sword_block',hit:'hit_chest',fall:'hit_knockback',death:'Death_C_Skeletons'};
export const SHABTI_UNARMED=Object.freeze({jab:{contact:6/30,duration:26/30,reach:1.03},kick:{contact:16/30,duration:33/30,reach:1.15}});
const ROOT=/^(root|armature)\.(?:position|quaternion)$/i;
const asset=new URL('../assets/models/house-npcs/walt-skeleton-duznot.glb?v=duznot-shabti-combat-02',import.meta.url);
// KayKit now supplies only the hidden caster motion, not the visible enemies.
const casterAsset=new URL('../assets/models/house-npcs/walt-skeleton-minion.glb?v=kaykit-duel-bones-01',import.meta.url);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function skeletonSpawns(origin,opponent,canStand,allowed=()=>true){
 const yaw=Math.atan2(opponent.x-origin.x,opponent.z-origin.z);
 const result=[];
 for(const side of [-1,0,1]){
  let chosen=null;
  for(const [depth,width] of [[2.05,1.15],[1.65,1.38],[1.35,.94],[2.5,1.6]]){
   const forward=depth-(side?0:.35),lateral=side*width;
   const q={x:origin.x+Math.sin(yaw)*forward+Math.cos(yaw)*lateral,y:origin.y,
      z:origin.z+Math.cos(yaw)*forward-Math.sin(yaw)*lateral};
   if(canStand(q,.4)&&allowed(q)&&result.every(p=>Math.hypot(q.x-p.x,q.z-p.z)>.70)){chosen=q;break;}
  }
  if(!chosen)return null;
  result.push(chosen);
 }
 return result;
}

export function createWaltSkeletons({THREE:T,root,canStand,allowed,hit,onHit=()=>{},leopard=()=>null,hitLeopard=()=>false,
 summonTargets=()=>[],rival=()=>null,rivalVisible=()=>true,hitRival=()=>false,interceptRival=()=>null,
 intercept=()=>null,lineOfSight=()=>true,loadModel=url=>new GLTFLoader().loadAsync(url),portalFactory=(T,root,size,opt)=>createDuatShadowStep(T,root,size,opt)}){
 let preparation=null,party=[],age=0,maxActive=0,source=null,status='idle',windup=0;
 const shell=new T.Group();shell.name='Invocação do Walt · três esqueletos';shell.visible=false;
 let loaded=null,donor=null;
 const allyRingGeometry=new T.RingGeometry(.33,.40,24),allyRingMaterial=new T.MeshBasicMaterial({color:0xffd486,transparent:true,opacity:.62,depthWrite:false,side:T.DoubleSide});
 const warm=new T.Color(0xffdf9c);
 const healthGeometry=new T.PlaneGeometry(.13,.041),healthBackGeometry=new T.PlaneGeometry(.31,.071);
 const healthFull=new T.MeshBasicMaterial({color:0xf5eee0,transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide}),healthEmpty=new T.MeshBasicMaterial({color:0x62554d,transparent:true,opacity:.85,depthWrite:false,side:T.DoubleSide});
 const healthBack=new T.MeshBasicMaterial({color:0x211d20,transparent:true,opacity:.74,depthWrite:false,side:T.DoubleSide});
 const v0=new T.Vector3(),v1=new T.Vector3(),dir=new T.Vector3(),down=new T.Vector3(0,-1,0),axisY=new T.Vector3(0,1,0);
 const parentQ=new T.Quaternion(),aimQ=new T.Quaternion();
 const key=name=>String(name).toLowerCase().replace(/[^a-z]/g,'');
 function prepare(){
  if(preparation)return preparation;
  status='loading';
  preparation=Promise.all([loadModel(asset.href),loadModel(casterAsset.href).catch(()=>null)]).then(async ([model,casterModel])=>{
   loaded=model;
   const byName=new Map(model.animations.map(c=>[c.name,c]));
   const native=Object.fromEntries(Object.entries(clips).map(([name,id])=>{
    const c=byName.get(id);if(!c?.tracks.length)throw Error('Clipe ausente: '+id);
    // Keep the authored hips/joints; AI alone controls world root travel.
    return [name,new T.AnimationClip(c.name,c.duration,name==='rise'?c.tracks:c.tracks.filter(t=>!ROOT.test(t.name)))];
   }));
   const summonClip=casterModel?.animations?.find(c=>c.name==='Spellcast_Summon');
   if(summonClip?.tracks.length){
    const caster=clone(casterModel.scene),joints=new Map();
    caster.traverse(node=>{if(node.isBone)joints.set(key(node.name),node);});
    caster.updateMatrixWorld(true);
    const foot=joints.get('footl'),toe=joints.get('toesl');
    const f=foot&&toe?toe.getWorldPosition(v1).sub(foot.getWorldPosition(v0)):null;
    const localYaw=f&&f.x*f.x+f.z*f.z>.00001?Math.atan2(f.x,f.z):0;
    const mixer=new T.AnimationMixer(caster),action=mixer.clipAction(summonClip);
    action.play();action.paused=true;
    donor={caster,joints,localYaw,mixer,action};
   }
   for(let i=0;i<3;i++){
    const body=new T.Group(),modelGroup=clone(loaded.scene);
    body.add(modelGroup);shell.add(body);
    body.visible=false;
    const flash={value:0},mats=[];
    modelGroup.traverse(n=>{if(n.isMesh){n.castShadow=false;n.receiveShadow=false;if(n.isSkinnedMesh)n.frustumCulled=false;
      const make=m=>{const copy=m.clone(),old=copy.onBeforeCompile;copy.onBeforeCompile=shader=>{old?.call(copy,shader);shader.uniforms.uBoneFlash=flash;shader.fragmentShader='uniform float uBoneFlash;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.0),uBoneFlash);');};copy.customProgramCacheKey=()=> 'duznot-bone-hit-flash-v1';mats.push({material:copy,emissive:copy.emissive?.clone()});return copy;};
      n.material=Array.isArray(n.material)?n.material.map(make):make(n.material);
    }});
    const allyMark=new T.Mesh(allyRingGeometry,allyRingMaterial);allyMark.rotation.x=-Math.PI/2;allyMark.position.y=.025;allyMark.visible=false;body.add(allyMark);
    const hpBar=new T.Group();hpBar.name='Vida do esqueleto';hpBar.position.y=1.73;hpBar.visible=false;body.add(hpBar);
    const back=new T.Mesh(healthBackGeometry,healthBack);back.renderOrder=20;hpBar.add(back);const hpTicks=[];
    for(let k=0;k<BONES.health;k++){const tick=new T.Mesh(healthGeometry,healthFull);tick.position.set((k-(BONES.health-1)/2)*.145,0,.006);tick.renderOrder=21;hpBar.add(tick);hpTicks.push(tick);}
    const remains=createSkeletonRemains(T,shell,modelGroup,body);
    const mixer=new T.AnimationMixer(modelGroup),actions=Object.fromEntries(Object.entries(native).map(([k,c])=>[k,mixer.clipAction(c)]));
    const portal=portalFactory(T,shell,1.84,{ground:true});
    party.push({body,modelGroup,mixer,actions,portal,portalStarted:false,phase:'idle',clock:0,attackHit:false,strikes:0,index:i,hp:BONES.health,burn:0,by:null,flash,mats,allyMark,hpBar,hpTicks,hpVisible:0,remains,faction:'hostile',version:0,expires:BONES.lifetime});
   }
   if(!(await Promise.all(party.map(a=>a.portal.prepare()))).every(Boolean))throw Error('Shadow Step indisponível');
   root.add(shell);status='ready';return true;
  }).catch(()=>{status='unavailable';return false;});
  return preparation;
 }
 function play(a,phase){
  if(a.phase===phase)return;
  const old=a.actions[a.phase],next=a.actions[phase];
  old?.fadeOut(.10);
  a.phase=phase;a.clock=0;
  if(!next)return;
  const repeat=phase==='idle'||phase==='walk';
  next.reset().setEffectiveWeight(1).setLoop(repeat?T.LoopRepeat:T.LoopOnce,repeat?Infinity:1);
  next.clampWhenFinished=!repeat;
  next.setEffectiveTimeScale(phase==='rise'?2.0:1).fadeIn(.10).play();
 }
 function canSummon(walt,carter){
  return status==='ready'&&Boolean(skeletonSpawns(walt,carter,canStand,allowed));
 }
 function summon(walt,carter,beat=BONES.windup,faction='hostile'){
  if(!canSummon(walt,carter))return false;
  source=skeletonSpawns(walt,carter,canStand,allowed);shell.visible=true;status='active';age=0;windup=beat;
  for(const [i,a] of party.entries()){
   const p=source[i];a.mixer.stopAllAction();a.phase='waiting';a.clock=a.strikes=0;a.attackHit=false;a.hp=BONES.health;a.burn=0;a.frozenUntil=0;a.by=null;a.targetKind=null;
   a.body.visible=false;a.body.position.set(p.x,p.y,p.z);a.modelGroup.position.y=0;
   a.faction=faction==='ally'?'ally':'hostile';a.version++;a.expires=BONES.lifetime;a.flash.value=0;a.allyMark.visible=a.faction==='ally';a.hpBar.visible=false;a.hpVisible=0;a.remains?.hide();a.defeated=false;
   for(const m of a.mats)if(m.emissive)m.material.emissive.copy(m.emissive);
   a.portal.stop();a.portalStarted=false;a.portal.object.position.set(p.x,p.y+.022,p.z);
   a.body.rotation.y=Math.atan2(carter.x-p.x,carter.z-p.z);
  }
  return true;
 }
 function reset(){
  shell.visible=false;source=null;age=0;
  if(status==='active')status='ready';
  for(const a of party){a.body.visible=false;a.portal.stop();a.mixer.stopAllAction();a.phase='waiting';a.remains?.hide();a.allyMark.visible=false;a.hpBar.visible=false;a.hpVisible=0;a.flash.value=0;a.version++;}
 }
 function update(dt,carter,visible){
  if(status!=='active')return;
  age+=dt;
  for(const [i,a] of party.entries()){
   const lift=windup+.40+i*.16,local=age-lift;
   if(a.phase==='gone')continue;
   if(local>=-.43&&!a.portalStarted){a.portalStarted=true;a.portal.play();}
   a.portal.advance(dt);
   if(local<0)continue;
   if(a.phase==='waiting'){play(a,'rise');a.body.visible=true;a.allyMark.visible=a.faction==='ally';}
   a.clock+=dt;
   a.flash.value=Math.max(0,a.flash.value-dt*2.75);
   a.hpVisible=Math.max(0,a.hpVisible-dt);a.hpBar.visible=a.hpVisible>0&&a.hp>0&&a.body.visible;
   if(a.hpBar.visible){a.hpBar.rotation.y=Math.atan2(carter.x-a.body.position.x,carter.z-a.body.position.z)-a.body.rotation.y;for(const [i,tick] of a.hpTicks.entries())tick.material=i<a.hp?healthFull:healthEmpty;}
   if(a.phase==='remains'||a.phase==='collapse'||a.phase==='rebuild'){
    const state=a.remains?.update(dt);
    if(a.phase==='collapse'&&state==='resting'){a.phase='remains';a.clock=0;}
    else if(a.phase==='remains'&&a.clock>=BONES.remainsGrace){
     a.remains?.fade(1-(a.clock-BONES.remainsGrace)/BONES.fade);
     if(a.clock>=BONES.remainsGrace+BONES.fade){a.remains?.hide();a.phase='gone';a.version++;}
    }else if(a.phase==='rebuild'&&state==='rebuilt'){
     a.body.visible=true;a.allyMark.visible=true;a.faction='ally';a.hp=BONES.health;a.expires=age+BONES.lifetime;a.burn=0;a.by=null;a.defeated=false;
     for(const m of a.mats)if(m.emissive)m.material.emissive.copy(m.emissive).lerp(warm,.45);
     a.phase='fall';a.clock=.95;play(a,'guard');
    }
    continue;
   }
   if(a.frozenUntil>age&&a.hp>0&&age<a.expires){a.body.rotation.z=.014*Math.sin(age*40);continue;}
   if(a.frozenUntil){a.frozenUntil=0;a.body.rotation.z=0;if(a.hp>0)play(a,'guard');}
   a.mixer.update(dt);
   if(a.phase==='rise'){
    if(local>=a.actions.rise.getClip().duration/2)play(a,'walk');
    continue;
   }
   if(a.phase==='death'){if(a.clock>1.65){a.body.visible=false;a.phase='gone';}continue;}
   if(a.phase==='fall'&&a.hp===0&&a.defeated&&a.clock>=.24){
    if(a.remains){a.remains.begin();a.body.visible=false;a.phase='collapse';a.clock=0;a.version++;a.allyMark.visible=false;}else play(a,'death');
    continue;
   }
   if(age>=a.expires&&a.hp>0){a.hp=0;a.defeated=false;play(a,'death');continue;}
   if(a.burn>0){a.burn=Math.max(0,a.burn-dt);if(!a.burn&&a.hp>0)hurt(a,'ember',a.by,1);}
   if(a.hp<=0&&a.phase!=='fall'){play(a,'death');continue;}
   if(a.phase==='hit'||a.phase==='fall'){
    if(a.clock<(a.phase==='fall'?.89:.55))continue;
    play(a,a.hp>0?'guard':'death');continue;
   }
   if(a.phase==='guard'){
    if(a.clock<.42)continue;
    play(a,'walk');
   }
   const p=a.body.position,cat=leopard(),dist=q=>q?Math.hypot(q.x-p.x,q.z-p.z):Infinity;
   const closeSummons=(summonTargets()??[]).filter(q=>q?.position&&(!q.chest||Math.abs(q.chest.y-p.y)<=1.38)&&dist(q.position)<5.2).sort((a,b)=>dist(a.position)-dist(b.position));
   const strike=SHABTI_UNARMED[a.phase],fixed=strike?a.targetKind:null;
   const ally=a.faction==='ally',r=ally&&rivalVisible()?rival():null;
   const summon=ally?null:fixed?.startsWith('summon:')?closeSummons.find(q=>'summon:'+q.id===fixed):!fixed&&closeSummons[0]&&(!visible||dist(closeSummons[0].position)+.18<dist(carter))?closeSummons[0]:null;
   const useCat=!ally&&!summon&&(fixed==='leopard'||!fixed&&dist(cat)<5.2&&(!visible||dist(cat)+.18<dist(carter)));
   const target=ally?(r?(interceptRival(p,r)||r):null):summon?summon.position:useCat?cat:visible&&(!fixed||fixed==='carter')?(intercept(p,carter)||carter):null;
   const dx=(target?.x??p.x)-p.x,dz=(target?.z??p.z)-p.z,d=Math.hypot(dx,dz);
   if(strike){
    if(!a.attackHit&&a.clock>=strike.contact){
     a.attackHit=true;
     const facing=d<.05||(Math.sin(a.body.rotation.y)*dx+Math.cos(a.body.rotation.y)*dz)/d>.54;
     if(target&&facing&&d<=strike.reach+.10&&lineOfSight(p,target)){
      if(ally)hitRival(p,a.phase);
      else if(summon)summon.receiveHit?.({attacker:p.clone(),reach:strike.reach+.10,zone:'training',kind:'melee'});
      else if(useCat)hitLeopard(p,strike.reach+.10);
      else hit(p,a.phase);
     }
    }
    if(a.clock>=strike.duration){a.strikes++;play(a,'guard');}
    continue;
   }
   if(!target||d<.05){play(a,'idle');continue;}
   a.body.rotation.y=Math.atan2(dx,dz);
   const next=(a.index+a.strikes)%2?'kick':'jab';
   const reach=SHABTI_UNARMED[next].reach;
   if(d<=reach-.08){play(a,next);a.attackHit=false;a.targetKind=ally?'rival':summon?'summon:'+summon.id:useCat?'leopard':'carter';continue;}
   const move=Math.min(d-(reach-.16),dt*2.05);
   const q={x:p.x+dx*move/d,y:p.y,z:p.z+dz*move/d};
   if(canStand(q,.18)&&party.every(b=>b===a||!live(b)||dist(b.body.position)>.52||Math.hypot(q.x-b.body.position.x,q.z-b.body.position.z)>dist(b.body.position))){
    play(a,'walk');p.set(q.x,q.y,q.z);
   }else play(a,'idle');
  }
  maxActive=Math.max(maxActive,party.filter(x=>x.body.visible).length);
  if(party.every(a=>a.phase==='gone'))reset();
 }
 const live=a=>status==='active'&&a.body.visible&&a.hp>0&&!['rise','waiting','death'].includes(a.phase);
 const get=id=>party.find(a=>a.index===Number(id));
 const chest=a=>a.body.position.clone().add(new T.Vector3(0,.97,0));
 function hurt(a,kind,from,amount=1){
  if(!a||!live(a)||!Number.isFinite(amount)||amount<=0)return null;
  const p=a.body.position, delta=from?v1.subVectors(p,from).setY(0):v1.set(0,0,0);
  if(delta.lengthSq()>.01)a.body.rotation.y=Math.atan2(-delta.x,-delta.z);
  a.attackHit=true;
  if(kind==='fire'){a.burn=2.15;a.by=from?{x:from.x,y:from.y,z:from.z}:null;}
  a.flash.value=.38;a.hpVisible=1.4;
  a.hp=Math.max(0,a.hp-amount);
  if(kind==='ha-di'&&delta.lengthSq()>.01){
   delta.normalize();const q=p.clone();
   for(let i=0;i<9;i++){
    q.addScaledVector(delta,.13);
    if(!canStand(q,.25))break;
    p.copy(q);
   }
  }
  if(a.hp<=0){a.defeated=a.faction==='hostile';a.frozenUntil=0;}
  if(kind==='ice'&&a.hp>0){a.frozenUntil=age+1.75;}
  if(kind==='ember'&&a.hp>0){onHit(chest(a),kind);return {remaining:a.hp,kind};}
  const next=a.hp<=0||kind==='ha-di'?'fall':'hit';if(a.phase===next){a.clock=0;a.actions[next]?.reset().play();}else play(a,next);
  onHit(chest(a),kind);
  return {remaining:a.hp,kind,freezeDuration:kind==='ice'&&a.hp>0?Math.max(0,a.frozenUntil-age):0};
 }
 const targets=()=>party.filter(a=>live(a)&&a.faction==='hostile').map(a=>({id:a.index,position:a.body.position,
   chest:()=>chest(a),alive:()=>live(a),crown:a.body.position.clone().add(new T.Vector3(0,1.52,0)),
   health:a.hp,maxHealth:BONES.health,recoiling:a.phase==='hit'||a.phase==='fall',grip:.41}));
 function targetAlong(position,forward,{minRange=0,maxRange=11,minFacing=.79,radius=.45,limit=Infinity}={}){
  const d=Math.hypot(forward.x,forward.z);
  if(!d)return null;
  const fx=forward.x/d,fz=forward.z/d;
  return targets().map(a=>{
   const x=a.position.x-position.x,z=a.position.z-position.z,len=Math.hypot(x,z);
   return {a,len,along:fx*x+fz*z,offset:Math.abs(fz*x-fx*z)};
  }).filter(k=>k.len>=minRange&&k.len<=maxRange&&k.along>0&&k.along<limit+.01&&k.along/k.len>=minFacing&&k.offset<=radius&&
   Math.abs(k.a.position.y-position.y)<.65&&lineOfSight(position,k.a.position)).sort((a,b)=>a.along-b.along)[0]?.a??null;
 }
 function affect(id,kind,from,amount){const a=get(id);return a?.faction==='hostile'?hurt(a,kind,from,amount??1):null;}
 function alliedTargets(){return party.filter(a=>live(a)&&a.faction==='ally').map(a=>({id:'ally-skeleton-'+a.index,position:a.body.position,chest:chest(a),health:a.hp,maxHealth:BONES.health,radius:.45,receiveHit:spec=>Boolean(hurt(a,spec.kind==='melee'?'fist':spec.kind==='hadi'?'ha-di':spec.kind==='projectile'?'strike':spec.kind??'strike',spec.attacker,1))}));}
 function remainsTargets(){return party.filter(a=>a.faction==='hostile'&&a.phase==='remains'&&a.hp===0&&a.defeated&&a.clock<BONES.remainsGrace).map(a=>({id:a.index,version:a.version,position:a.body.position.clone()}));}
 function repair(id,version){const a=get(id);if(!a||!remainsTargets().some(t=>t.id===Number(id)&&t.version===version)||!a.remains?.reconstruct())return false;
  a.phase='rebuild';a.clock=0;a.version++;a.faction='ally-pending';return true;
 }
 function blast(mark,source,contains){
  const impacts=[];
  for(const a of party)if(live(a)&&a.faction==='hostile'&&contains(a.body.position,mark)&&lineOfSight(source,a.body.position)){
   const from=Math.hypot(a.body.position.x-mark.x,a.body.position.z-mark.z)>.12?mark:source;
   const hit=hurt(a,'ha-di',from,1);if(hit)impacts.push(a.index);
  }
  return impacts;
 }
 function sampleCaster(visual){
  if(!donor||status!=='active'||age>windup)return false;
  const {caster,joints,localYaw,mixer,action}=donor;
  action.time=Math.min(.999,age/windup)*action.getClip().duration;
  mixer.update(0);caster.updateMatrixWorld(true);
  visual.avatar.updateMatrixWorld(true);
  const facing=visual.avatar.rotation.y - localYaw;
  for(const [side,arm] of [['r',visual.arms[0]],['l',visual.arms[1]]]){
   for(const [from,to,part] of [['upperarm','lowerarm',arm],['lowerarm','hand',arm.userData.lower]]){
    const a=joints.get(from+side),b=joints.get(to+side);if(!a||!b||!part)return false;
    dir.subVectors(b.getWorldPosition(v1),a.getWorldPosition(v0)).normalize().applyAxisAngle(axisY,facing);
    part.parent.getWorldQuaternion(parentQ).invert();dir.applyQuaternion(parentQ);
    part.quaternion.slerp(aimQ.setFromUnitVectors(down,dir),.96);part.updateWorldMatrix(false,true);
   }
  }
  return true;
 }
 return {prepare,canSummon,summon,reset,update,sampleCaster,targets,targetAlong,affect,blast,remainsTargets,repair,alliedTargets, snapshot:()=>({status,age,winding:status==='active'&&age<windup,
  maxActive,poses:party.map(a=>a.phase),health:party.map(a=>a.hp),factions:party.map(a=>a.faction),remains:party.map(a=>a.remains?.snapshot()??null),flash:party.map(a=>a.flash.value),visible:party.filter(a=>a.body.visible).length})};
}
