import {createQuakeBraceGesture} from './quake-brace-gesture.mjs?v=approved-20261227-01';
import {createElementalQuakeMotion} from './elemental-quake-motion.mjs?v=approved-20261227-01';
import {applyCreatorFieldUniform} from './creator-field-uniform.mjs?v=approved-20261227-01';
import {configureCreatorGlasses,configureCreatorHair} from './custom-character-profile.mjs?v=approved-20261227-01';
import {NATURAL_IDLE_A,NATURAL_IDLE_B,playerIdleId} from './natural-idle-policy.mjs?v=approved-20261227-01';
import {createSoleContact} from './sole-contact.mjs?v=approved-20261227-01';
import {disposeExclusiveCloneSkeletons} from './ios-dormant-actors.mjs?v=approved-20261227-01';
import {compactIOSSkinnedMeshes} from './ios-indexed-skin.mjs?v=approved-20261227-01';
import {loadNativePlayerMotion} from './native-player-motion.mjs?v=approved-20261227-01';
import {STAFF_JAVELIN_ID} from './staff-javelin-motion.mjs?v=approved-20261227-01';
import {trimIOSActorTextures} from './ios-gpu-budget.mjs?v=approved-20261227-01';
import {createGuardianPlaceMotion} from './guardian-place-motion.mjs?v=approved-20261227-01';
import {createHorusFistGuard} from './horus-fist-guard.mjs?v=approved-20261227-01';
import {createStairGait} from './stair-gait.mjs?v=approved-20261227-01';
import {createStaffGrip} from './staff-grip.mjs?v=approved-20261227-01';
import {STAFF_PITCH} from './carter-held-aim.mjs?v=approved-20261227-01';
import {createSwordGrip,NATIVE_BLADE_ID,loadNativeBlade} from './sword-grip.mjs?v=approved-20261227-01';
import {buildResidentImpact,AMAX_BODY_HIT_ID} from './resident-chest-hit.mjs?v=approved-20261227-01';
import {buildHaDiFall,HA_DI_FALL_ID} from './hadi-knockdown.mjs?v=approved-20261227-01';
import {createCarterSpellMotion,loadLmunAir,LMUN_AIR,AMAX_STAB_ID} from './carter-spell-motion.mjs?v=approved-20261227-01';
import { createHorusAvatarMesh, horusCeiling } from './horus-avatar.js?v=approved-20261227-01';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { createCharacter as createAraCharacter, ANIMATIONS, readPack } from 'ara3d';
import { createInjuryLocomotion } from './carter-injury-locomotion.js?v=approved-20261227-01';
import { createCarterAccessories } from './character-accessories.js?v=approved-20261227-01';

const NATURAL_IDLE_PACKS=['carter-idle-neutral','carter-idle-relaxed'].map(name=>new URL('../assets/animations/'+name+'.ara-pack.json?v=natural-idles-dec26',import.meta.url).href);
const FREAK_BOARD_STEP='freak-board/step_up';
const FREAK_BOARD_PACK=new URL('../assets/animations/freak-board.ara-pack.json',import.meta.url).href;

export const FORMAL_CELEBRATION_ID='formal-duel/celebration';
const FORMAL_CELEBRATION_PACK=new URL('../assets/animations/formal-duel-celebration.ara-pack.json?v=official-4s',import.meta.url).href;
const WARD_BASH_ID='carter-ward-bash-preview/shield_bash';
const WARD_BASH_PACK=new URL('../assets/animations/carter-ward-bash.ara-pack.json?v=ward-bash-20261217a',import.meta.url).href;
async function loadWardBashPack(){
  try{
    const r=await fetch(WARD_BASH_PACK,{signal:AbortSignal.timeout(2600)});
    if(!r.ok)return null;
    const text=await r.text();
    const pack=await readPack(text);
    return pack.animations.some(a=>a.id===WARD_BASH_ID&&!a.loop)?text:null;
  }catch{return null;}
}
const STAFF_JAVELIN_PACK_URL=new URL('../assets/animations/carter-0ad-javelin.ara-pack.json?v=20261226',import.meta.url).href;
const AMAX_STAB_PACK_URL=new URL('../assets/animations/carter-kaykit-stab.ara-pack.json?v=kaykit-stab-20261226', import.meta.url).href;
const CARTER_MOVE_PACK_URL = new URL('../assets/animations/carter-movement.ara-pack.json?v=double-jump-20261226', import.meta.url).href;
const CARTER_AIRFLIP_PACK_URL = new URL('../assets/animations/carter-airflip.ara-pack.json?v=airflip-20261226', import.meta.url).href;
const CARTER_INJURY_PACK_URL = new URL('../assets/animations/carter-injury.ara-pack.json?v=carter-injury-limp-20261211a', import.meta.url).href;
const CARTER_INJURY_WALK = 'carter-injury/limp_right';
const CARTER_FALCON_PACK_URL = new URL('../assets/animations/carter-falcon.ara-pack.json?v=carter-falcon-poses-20261211a',import.meta.url).href;
const LMUN_WRAP_CLIP='carter-lmun/wrap_shabti';
const LMUN_WRAP_PACK=new URL('../assets/animations/carter-lmun.ara-pack.json?v=lmun-wrap-20261217a',import.meta.url).href;
function loadLmunWrap(){return fetch(LMUN_WRAP_PACK,{signal:AbortSignal.timeout(4100)}).then(r=>r.ok?r.text():null).catch(()=>null);}
const INCANTATION_CLIPS=['carter-incantations/spell_cast','carter-incantations/spell_end'];
const INCANTATION_PACK_URL=new URL('../assets/animations/carter-incantations.ara-pack.json?v=kinemiq-grimoire-20261217',import.meta.url).href;
function loadIncantations(){return fetch(INCANTATION_PACK_URL,{signal:AbortSignal.timeout(4100)}).then(r=>r.ok?r.text():null).catch(()=>null);}
const CARTER_FALCON_POSES = ['carter-falcon/spell_start','carter-falcon/jump_takeoff','carter-moves/jump_land'];

async function loadFalconPosePack() {
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),4100);
  try {
    const response=await fetch(CARTER_FALCON_PACK_URL,{signal:controller.signal});
    if(!response.ok)return null;
    const text=await response.text();
    const pack=await readPack(text);
    return CARTER_FALCON_POSES.slice(0,2).every(id=>pack.animations.some(a=>a.id===id&&!a.loop))?text:null;
  } catch { return null; }
  finally {clearTimeout(timer);}
}
const WOUNDED_SPEED = 0.56;

async function loadOptionalInjuryPack() {
  const aborter = new AbortController();
  const timeout = setTimeout(() => aborter.abort(), 4500);
  try {
    const response = await fetch(CARTER_INJURY_PACK_URL, { signal:aborter.signal });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const text = await response.text();
    const metadata = await readPack(text);
    if (!metadata.animations.some(clip => clip.id === CARTER_INJURY_WALK && clip.loop)) {
      throw new Error('clipe mancando ausente ou não cíclico');
    }
    return text;
  } catch (error) {
    // A stale/offline copy may not have the new pack. Preserve the existing
    // playable slouch walk instead of making a cosmetic asset block startup.
    console.warn('[Carter injury] O clipe não pôde ser preparado; usando a caminhada inclinada.', error);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
const CARTER_MOVE_CLIPS = Object.freeze({
  sprintUnarmed: 'carter-moves/sprint_loop',
  sprintArmed: 'carter-moves/sprint_shield_loop',
  normalJump: 'carter-airflip/jump_start_normal',
  airFlip: 'carter-airflip/jogtoflip_airborne',
  ninjaJump: 'carter-moves/ninjajump_start',
  ninjaDouble: 'carter-moves/ninjajump_double',
  ninjaLand: 'carter-moves/ninjajump_land',
  protectionBlock: 'carter-moves/protection_block',
  protectionCrouch: 'carter-moves/protection_crouch',
  jumpLand: 'carter-moves/jump_land',
  staffOverhand: 'carter-moves/overhandthrow',
  staffJavelin: STAFF_JAVELIN_ID,
  meleeCombo: 'carter-moves/melee_combo',
  swordHeavyCombo: 'carter-moves/sword_heavy_combo'
});
const CARTER_COMBAT_ANIMATIONS = [
  CARTER_MOVE_CLIPS.meleeCombo,
  CARTER_MOVE_CLIPS.swordHeavyCombo
];

// Link compartilhado do Carter aprovado no Ara 3D Gen.
// A malha humana, o rosto, o cabelo e as proporções permanecem preservados.
const CARTER_SHARE_URL = 'https://ara3dgen.com/app/#c=XVDLboQwDPyVyr2iClbs87ZdqZce-wHImwaIgBg5jlZoxb_XoVTt9pDIM9aMx76Dx8HCCS7IYvnpHb2FDLBRLn_ZbMtyV24O232x_BkMMZh-6ZUZ3KxrWlnByDQSiyMfErNVk5qdQQ-nQuvgUpVnYDCaXxQ6pwVMFH1TrYJqQB2RgZ2sWsGV6eYVtuhYYWh1Sl6sxIV6SuxzsS82-ZuyFKV2Ggo8LasIjQqidzXxUIXWsSh7JREakl10UglTDJaDNhrkwXr5kKlP0-__lEqMKHqplDpQ7z5VY35C6I3OxwvMuteD7aNKW843f3Wv5fG8O8CchC0tWwdvsfuOZJB5SodA0436YP4C';
// Exact approved Ara identity and original brown oxfords; only the garment slots differ.
const CARTER_FIELD_OUTFIT_URL = 'https://ara3dgen.com/app/#c=ZZHNboMwDIBfZfKuaOKfrreWdpcd9wAopSlEQBw5QR2q-u5zENXKdgiyv8ifjXMDLQYJWygFOUkvn0JLCEA0zMK3OEvTPI03WRHN3wCG0db9fJcGcJWqad2SGEKD5BRq60nGkgupWmjYRhxb5aMwgFqM9W9mO8UBTDjqploKqkH0fgg5SVbBifCqOW2FIk5ty13CaAEl9ujpa1REcfjBFEd3UTwUaJx_xaHxVXWL2Fe2VeQYntA5HJiPWl2QhsoRjlaS5btG0CC1-3JT7_vf1rWcG-F4VX7srhWd4pL6MUUZ7_JN9iCxR_v0fV8c4B7877VyWezV-dmVlMk-2axcC2IXfrPq_EehhTHiWZEf0zLJ14pdXERHuLODNzkv-OHyb0M0-ZWLujN84P4D';

const CARTER_TROUSER_URL=new URL('../assets/models/carter-elvaerwyn-graphite-trousers.glb?v=carter-khaki-fitted-sleeves-20261217c',import.meta.url);
async function loadCarterTrouser(){
  try{
    const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
    const response=await fetch(CARTER_TROUSER_URL,{signal:AbortSignal.timeout(6000)});
    if(!response.ok)return null;
    return (await new GLTFLoader().parseAsync(await response.arrayBuffer(),new URL('.',CARTER_TROUSER_URL).href)).scene;
  }catch(error){console.warn('[Carter] Calça de campo indisponível',error);return null;}
}
function applyCarterTrouser(hero,scene){
  let replacement;
  scene?.traverse(mesh=>{if(mesh.isSkinnedMesh)replacement=mesh;});
  if(!replacement)return;
  const backups=[];
  let body;
  hero.scene.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    if(/^Uniform trousers/i.test(mesh.material?.name||''))backups.push(mesh);
    if(!body||mesh.skeleton.bones.length>body.skeleton.bones.length)body=mesh;
  });
  if(!body||!backups.length)return;
  const target=backups[0];
  const bones=new Map(target.skeleton.bones.map((bone,i)=>[bone.name,i]));
  const indices=replacement.skeleton.bones.map(bone=>bones.get(bone.name));
  if(indices.some(i=>i===undefined))return;
  const geo=replacement.geometry.clone(),js=geo.getAttribute('skinIndex');
  const used=new Set();
  for(let i=0;i<js.array.length;i++){
    const index=indices[js.array[i]];
    if(index===undefined)throw new Error('Índice da calça fora do esqueleto');
    js.array[i]=index;used.add(index);
  }
  js.needsUpdate=true;
  const trousers=new THREE.SkinnedMesh(geo,replacement.material);
  trousers.name='Carter · calça reta Elvaerwyn';
  trousers.position.copy(replacement.position);
  trousers.quaternion.copy(replacement.quaternion);
  trousers.scale.copy(replacement.scale);
  trousers.castShadow=target.castShadow;trousers.receiveShadow=target.receiveShadow;
  trousers.frustumCulled=false;
  target.parent.add(trousers);
  trousers.bind(target.skeleton,target.bindMatrix);
  for(const old of backups)old.visible=false;
  trousers.userData={source:'Elvaerwyn · CC BY',bones:used.size};
}

function easeFit(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);}
function fitCarterShirt(hero){
  const upper=[],arms=[];
  hero.scene.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const mat=mesh.material?.name||'';
    if(/^Fitted uniform (loose short sleeves|open sleeve hems)$/i.test(mat))arms.push(mesh);
    else if(/^Fitted uniform (shirt|buttons)$|^Uniform (chest pockets|pocket flaps)$/i.test(mat))upper.push(mesh);
  });
  const torso=upper.find(m=>m.material.name==='Fitted uniform shirt');
  const sleeves=arms.find(m=>/loose short sleeves/i.test(m.material.name));
  if(!torso||!sleeves)return;
  const used=m=>new Set(m.geometry.index?.array||Array.from({length:m.geometry.attributes.position.count},(_,i)=>i));
  const t=torso.geometry.attributes.position;
  const yLo=Math.min(...[...used(torso)].map(i=>t.getY(i)));
  const raw=sleeves.geometry.attributes.position,point=new THREE.Vector3();
  hero.scene.updateMatrixWorld(true);
  const fits=['Right','Left'].map(side=>{
    const upper=hero.scene.getObjectByName(side+'Arm');
    const elbow=hero.scene.getObjectByName(side+'ForeArm');
    if(!upper||!elbow)return null;
    const origin=sleeves.worldToLocal(upper.getWorldPosition(new THREE.Vector3()));
    const delta=sleeves.worldToLocal(elbow.getWorldPosition(new THREE.Vector3())).sub(origin);
    const length=delta.length(),axis=delta.normalize(),sign=Math.sign(origin.x);
    const ids=[...used(sleeves)].filter(i=>Math.sign(raw.getX(i))===sign);
    const end=Math.max(...ids.map(i=>point.fromBufferAttribute(raw,i).sub(origin).dot(axis)));
    return {origin,axis,end,extension:Math.min(.047,Math.max(.015,length*.91-end)),sign};
  });
  const radial=new THREE.Vector3();
  for(const mesh of [...upper,...arms]){
    const geo=mesh.geometry.clone(),p=geo.attributes.position;
    const sleeved=arms.includes(mesh);
    for(const j of used(mesh)){
      let x=p.getX(j),y=p.getY(j),z=p.getZ(j);
      if(sleeved){
        const fit=fits.find(c=>c?.sign===Math.sign(x));
        if(fit&&Number.isFinite(fit.end)){
          point.set(x,y,z).sub(fit.origin);
          const axial=point.dot(fit.axis);
          const amp=easeFit((axial-fit.end+.105)/.100);
          radial.copy(point).addScaledVector(fit.axis,-axial);
          const radius=radial.length(), closer=Math.max(.034, radius*(1-.39*amp));
          if(radius>.0001)radial.multiplyScalar(THREE.MathUtils.lerp(radius,closer,amp)/radius);
          point.copy(fit.origin).addScaledVector(fit.axis,axial+fit.extension*amp).add(radial);
          x=point.x;y=point.y;z=point.z;
        }
      }else{
        const waist=1-easeFit((y-yLo)/.255);
        y-=.066*waist;
        x*=1-.095*waist;
        z=.037+(z-.037)*(1-.055*waist);

      }
      p.setXYZ(j,x,y,z);
    }
    p.needsUpdate=true;
    geo.computeVertexNormals();
    mesh.geometry=geo;
  }
}
// Same approved body/outfit path for active player and the named resident.
function applyCarterFieldWardrobe(hero,fittedTrouser){
    applyCarterTrouser(hero,fittedTrouser);
    if(fittedTrouser)fitCarterShirt(hero);
    hero.scene.traverse(mesh => {
      if (!mesh.isSkinnedMesh || !/^Fitted uniform open sleeve hems$/i.test(mesh.material?.name || '')) return;
      mesh.material=mesh.material.clone();
      mesh.material.color.multiplyScalar(0.88);
      mesh.material.name='Carter · punho bege';
    });
}
// The exact approved Carter Ara body is instantiated only while another
// character is being played, and only on demand when nearby. No new mesh,
// copied/share-derived binary export, Horus, player-controls or duel mixer.
// Ambient motions remain the house's existing resident motion engine.
export async function bakeCarterResidentSource({lowMemory=true,omitAccessories=false}={}){
  const [hero,trouser]=await Promise.all([createAraCharacter(CARTER_FIELD_OUTFIT_URL,{carry:'none',rootMotion:false,animations:['idle','walk'],detail:'medium'}),loadCarterTrouser()]);
  try{
    if(!trouser)throw Error('Roupa oficial de Carter indisponível');
    const indexedSkinBudget=compactIOSSkinnedMeshes(THREE,hero.scene,{includeHidden:true});
    const textureBudget=lowMemory?trimIOSActorTextures(hero.scene):null;
    applyCarterFieldWardrobe(hero,trouser);
    const accessories=omitAccessories?null:createCarterAccessories({characterRoot:hero.scene,height:hero.height,lowMemory});
    return {scene:hero.scene,animations:[hero.clip('idle'),hero.clip('walk')].filter(Boolean),height:hero.height,indexedSkinBudget,textureBudget,
      update:(dt,speed)=>{hero.update(dt);accessories?.update(dt,speed);},dispose:()=>accessories?.dispose()};
  }catch(error){hero.dispose();throw error;}
}
// Lazy exact snapshot avoids the 624,225-vertex temporary Ara conversion
// competing with the active player and a freshly entered room. Accessories
// are the same dynamic fit as the active Carter, never baked static.
export async function loadCarterResidentSource({lowMemory=true}={}){
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const {scene}=await new GLTFLoader().loadAsync(new URL('../assets/models/carter/carter-approved-resident.glb?v=carter-resident-native-01',import.meta.url).href);
  const height=1.5116261005401612;
  const accessories=createCarterAccessories({characterRoot:scene,height,lowMemory});
  return {scene,animations:[],height,update:(dt,speed)=>accessories.update(dt,speed),dispose:()=>accessories.dispose()};
}
const CORE_ANIMATIONS = [
  'idle',
  'walk',
  'run',
  'jump_start',
  'jump_air',
  'jump_land',
  'walk_slouch',
  'crouch',
  'hit_front',
  'hit_back',
  'hit_left',
  'hit_right'
];

// A lista pública do Ara é consultada antes do carregamento:
// somente IDs existentes entram no pedido de clips cinematográficos.
const CINEMATIC_ANIMATIONS = [
  'use_press',
  'look_around',
  'talk_gestures',
  'wave',
  'fight_idle',
  'punch',
  'point',
  'bow',
  'sit_down',
  'sit_idle',
  'throw_grenade'
];

const ARA_ANIMATION_IDS = new Set(ANIMATIONS.map((animation) => animation.id));
const AVAILABLE_CINEMATIC_ANIMATIONS = CINEMATIC_ANIMATIONS.filter((id) => ARA_ANIMATION_IDS.has(id));
const REACTION_ANIMATIONS = ['hit_front', 'hit_back', 'hit_left', 'hit_right'];
const AVAILABLE_ACTION_ANIMATIONS = [...AVAILABLE_CINEMATIC_ANIMATIONS, ...REACTION_ANIMATIONS]
  .filter((id) => ARA_ANIMATION_IDS.has(id));
const PACK_ACTION_ANIMATIONS = [FREAK_BOARD_STEP,LMUN_WRAP_CLIP,FORMAL_CELEBRATION_ID,HA_DI_FALL_ID,AMAX_BODY_HIT_ID,WARD_BASH_ID,...CARTER_COMBAT_ANIMATIONS, CARTER_MOVE_CLIPS.protectionBlock, CARTER_MOVE_CLIPS.protectionCrouch, CARTER_MOVE_CLIPS.staffOverhand,CARTER_MOVE_CLIPS.staffJavelin, ...CARTER_FALCON_POSES];

export async function createCharacter({
  scene,
  characterSource = CARTER_SHARE_URL,
  characterName = 'Carter Kane',
  attachCarterAccessories = true,
  sharedPlayerMotion = false,
  preserveNativeAppearance = false,
  allowHorusAvatar = true,
  lowMemory = false,
  limitActorTextures = false,
  characterDetail = 'medium',
  creatorAppearance = null,
  allowDoubleJump = true,
  allowCombatCombo = true,
  extraMotionPacks = [],
  extraMotionIds = [],
  onModeChange = () => {},
  onActionChange = () => {}
}) {
  const loading = document.getElementById('loadingMessage');
  const isCarter = characterSource === CARTER_SHARE_URL;
  const useSharedMotion=isCarter||sharedPlayerMotion;
  const nativeMotion=Boolean(preserveNativeAppearance&&characterSource?.model);
  const [injuryPack,falconPosePack,wardBashPack,incantations,lmunWrap,nativeBlade,lmunAir] = nativeMotion
    ? [true,true,true,true,true,true,loadLmunAir(THREE)] : useSharedMotion
    ? await Promise.all([loadOptionalInjuryPack(),loadFalconPosePack(),loadWardBashPack(),loadIncantations(),loadLmunWrap(),loadNativeBlade(),Promise.resolve(loadLmunAir(THREE))]) : [null,null,null,null,null,null,null];
  const trouserAsset=isCarter?loadCarterTrouser():null;
  const hero = nativeMotion?await loadNativePlayerMotion(THREE,characterSource.model,{bankUrl:characterSource.motionBank,extraBankUrls:characterSource.extraMotionBanks}):await createAraCharacter(isCarter ? CARTER_FIELD_OUTFIT_URL : characterSource, {
    // The saved Ara share originally included a backpack. Remove that built-in
    // carried prop; Carter now uses only the custom side satchel below.
    carry: 'none',
    rootMotion: false,
    packs: [FORMAL_CELEBRATION_PACK,wardBashPack,CARTER_MOVE_PACK_URL,CARTER_AIRFLIP_PACK_URL,AMAX_STAB_PACK_URL,STAFF_JAVELIN_PACK_URL, injuryPack, falconPosePack,incantations,lmunWrap,nativeBlade,useSharedMotion?FREAK_BOARD_PACK:null,...(useSharedMotion?NATURAL_IDLE_PACKS:[]),...extraMotionPacks].filter(Boolean),
    animations: [...new Set([
      ...CORE_ANIMATIONS,
      FORMAL_CELEBRATION_ID,
      ...extraMotionIds,
      ...(useSharedMotion?[NATURAL_IDLE_A,NATURAL_IDLE_B]:[]),
      ...(useSharedMotion?[FREAK_BOARD_STEP]:[]),
      ...AVAILABLE_CINEMATIC_ANIMATIONS,
      ...Object.values(CARTER_MOVE_CLIPS),AMAX_STAB_ID,
      ...(wardBashPack?[WARD_BASH_ID]:[]),
      ...(injuryPack ? [CARTER_INJURY_WALK] : []),
      ...(falconPosePack ? CARTER_FALCON_POSES : []),
      ...(lmunWrap?[LMUN_WRAP_CLIP]:[]),
      ...(incantations?INCANTATION_CLIPS:[]),...(nativeBlade?[NATIVE_BLADE_ID]:[])
    ])],
    detail: ['low','medium','high'].includes(characterDetail) ? characterDetail : 'medium',
    onProgress: (label, fraction) => {
      if (!loading || loading.closest('#loading')?.classList.contains('done')) return;
      const percent = Number.isFinite(fraction) ? Math.round(fraction * 100) : null;
      loading.textContent = percent === null
        ? 'BROOKLYN HOUSE — CARREGANDO '+characterName.toUpperCase()
        : 'BROOKLYN HOUSE — CARREGANDO '+characterName.toUpperCase()+' · ' + percent + '%';
    }
  });

  if(creatorAppearance){configureCreatorHair(hero.scene,creatorAppearance);if(creatorAppearance.glasses)configureCreatorGlasses(hero.scene,true);}
  const nativeAppearance=hero.nativeAppearance??null;
  const textureBudget=limitActorTextures?trimIOSActorTextures(hero.scene):null;
  // Ara's garment primitives share a large global vertex/morph buffer. Compact
  // even hidden kit slots BEFORE per-garment clone and fitting, avoiding a
  // transient copy of all unused vertices in each fitted uniform primitive.
  const indexedSkinBudget=(limitActorTextures||creatorAppearance)?compactIOSSkinnedMeshes(THREE,hero.scene,{includeHidden:true}):null;
  const creatorUniform=creatorAppearance?await applyCreatorFieldUniform(THREE,hero.scene):null;
  const haDiFall = await buildHaDiFall(THREE,hero.scene);
  // Same exact CC0 donor as the visible resident reaction: rotation tracks only.
  const amaxBodyHit = buildResidentImpact(THREE,hero.scene,'hit-stomach');
  if (isCarter) applyCarterFieldWardrobe(hero,await trouserAsset);

  const mixer = new THREE.AnimationMixer(hero.scene);
  const limpClip = injuryPack ? hero.clip(CARTER_INJURY_WALK) : null;
  let injured = false;
  let sitting = false;
  let actionInterruptOnMovement = true;
  let actionInterruptDelay = 0;
  let actionElapsed = 0;
  let sprintArmed = false,heldCombatItem=null,duelReady=false,activeIdleId='idle',idleTransition=null;
  // Keep three distinct Ara clips in the blend. Reusing walk_slouch as both
  // walk and run creates two actions for the same clip and can stall the gait.
  // The existing slouch walk is a fallback only; the approved limp uses an
  // idle/walk pair so no run clip or defensive crouch can leak into the gait.
  const chooseIdle=()=>playerIdleId({has:id=>Boolean(hero.clip(id)),duel:duelReady,held:heldCombatItem,injured,isCarter});
  const locomotionOptions = () => injured
    ? { idle: 'idle', walk: 'walk_slouch', run: 'run', smoothing: 0.18 }
    : {
        idle:(activeIdleId=chooseIdle()),
        run: hero.clip(sprintArmed ? CARTER_MOVE_CLIPS.sprintArmed : CARTER_MOVE_CLIPS.sprintUnarmed)
          ? (sprintArmed ? CARTER_MOVE_CLIPS.sprintArmed : CARTER_MOVE_CLIPS.sprintUnarmed)
          : 'run',
        smoothing: 0.18
      };
  let locomotion = hero.locomotion(mixer, locomotionOptions());
  let jumping = false;
  let movementSpeed = 0;
  let disposed = false;
  let jumpSequence = null;
  let previousJumpAction = null;
  let landingBlendRemaining = 0;
  let jumpPhase = null;
  let jumpStage=0;
  let actionSequence = null;
  let finishJump = null;
  let finishAction = null;
  let currentAction = null;
  let protectionPoseActive = false;
  let castingHandPose = false;
  let castingBodyPose = false;
  let castingBodyWeight = 0;
  let castingGuardPoseActive = false;
  const castingGuardPose = [];
  const castingOffsets = [];
  let state = null;

  // O pivô separa a orientação de navegação da rotação interna do rig Ara.
  const root = new THREE.Group();
  root.name = 'CarterMovementRoot';
  root.add(hero.scene);
  scene.add(root);
  hero.scene.rotation.y = Math.PI;
  // Save the bind transforms once. NPC donors share the existing clips and
  // GPU assets, but each gets independent bones and animation mixers.
  const motionRest=new Map();
  hero.scene.traverse(node=>{
    if(node.isBone)motionRest.set(node.name,{position:node.position.clone(),quaternion:node.quaternion.clone(),scale:node.scale.clone()});
  });
  const motionRootRest={position:hero.scene.position.clone(),quaternion:hero.scene.quaternion.clone(),scale:hero.scene.scale.clone()};
  function createSharedMotionDonor(scene){
    const model=new THREE.Group(),rig=cloneSkeleton(hero.scene);
    model.visible=false;model.add(rig);scene.add(model);
    rig.position.copy(motionRootRest.position);rig.quaternion.copy(motionRootRest.quaternion);rig.scale.copy(motionRootRest.scale);
    rig.traverse(node=>{
      const rest=node.isBone?motionRest.get(node.name):null;
      if(rest){node.position.copy(rest.position);node.quaternion.copy(rest.quaternion);node.scale.copy(rest.scale);}
    });
    // Ara stores expression-track targets outside the Three scene schema.
    // SkeletonUtils clones the bones, but not this custom array.
    if(Array.isArray(hero.scene.araFace))rig.araFace=hero.scene.araFace.map(()=>0);
    const donorMixer=new THREE.AnimationMixer(rig);
    return {model,mixer:donorMixer,ara:{scene:rig,clip:id=>hero.clip(id),locomotion:(mix,opts)=>hero.locomotion(mix,opts)},
      haDiFallClip:haDiFall,amaxBodyHitClip:amaxBodyHit,formalCelebrationClip:hero.clip(FORMAL_CELEBRATION_ID),
      dispose(){donorMixer.stopAllAction();disposeExclusiveCloneSkeletons(rig);model.removeFromParent();}};
  }


  function normalizedBoneName(name) {
    return String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  }
  function findRigBone(aliases) {
    const wanted = aliases.map(normalizedBoneName);
    let found = null;
    hero.scene.traverse((object) => {
      if (found) return;
      const name = normalizedBoneName(object.name);
      if (wanted.some(alias => name === alias || name.endsWith(alias))) found = object;
    });
    return found;
  }

  // Avatar de Hórus: corpo falconídeo independente, construído sobre um rig
  // espelhado do Carter. A malha humana duplicada é removida; só a hierarquia
  // óssea é reaproveitada para sincronizar a pose sem duplicar a aparência humana.
  const horusAvatarRoot = new THREE.Group();
  horusAvatarRoot.name = 'Avatar de Combate de Hórus · guerreiro-falcão dourado';
  horusAvatarRoot.visible = false;
  if(allowHorusAvatar)root.add(horusAvatarRoot);
  const horusVisual=allowHorusAvatar?createHorusAvatarMesh({THREE,root,hero:hero.scene}):{ready:false,ensureReady:async()=>false,diagnostic:{ready:false}};
  let reviewHeight=0,reviewReveal=0;

  const horusAvatarScene = allowHorusAvatar?cloneSkeleton(hero.scene):new THREE.Group();
  horusAvatarScene.name = 'Rig independente do guerreiro-falcão';
  horusAvatarScene.position.set(0, 0, 0);
  horusAvatarScene.rotation.copy(hero.scene.rotation);
  horusAvatarScene.scale.copy(hero.scene.scale);
  horusAvatarRoot.add(horusAvatarScene);

  const horusAvatarBodyMaterial = new THREE.MeshStandardMaterial({
    color: 0xe8ad45, emissive: 0xffa51e, emissiveIntensity: 1.25,
    roughness: 0.38, metalness: 0.04, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false,
    side: THREE.DoubleSide, toneMapped: false
  });
  const horusAvatarHeadMaterial = new THREE.MeshStandardMaterial({
    color: 0xffd27a, emissive: 0xffb43d, emissiveIntensity: 1.65,
    roughness: 0.32, metalness: 0.02, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false,
    side: THREE.DoubleSide, toneMapped: false
  });
  const horusAvatarEyeMaterial = new THREE.MeshBasicMaterial({
    color: 0xfff4cf, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
  });

  const horusAvatarBoneLookup = new Map();
  const horusAvatarMeshes = [];
  horusAvatarScene.traverse((object) => {
    if (object.isBone) {
      const key = normalizedBoneName(object.name);
      if (key && !horusAvatarBoneLookup.has(key)) horusAvatarBoneLookup.set(key, object);
    }
    if (object.isMesh) {
      object.visible = false;
      object.castShadow = false;
      object.receiveShadow = false;
    }
  });
  const horusAvatarBonePairs = [];
  hero.scene.traverse((object) => {
    if (!object.isBone) return;
    const clone = horusAvatarBoneLookup.get(normalizedBoneName(object.name));
    if (clone) horusAvatarBonePairs.push({ source: object, clone });
  });

  const horusHeight = Math.max(1.45, hero.height || 1.75);
  const horusUnit = horusHeight / 1.75;
  const horusSphere = new THREE.SphereGeometry(1, 20, 14);
  const horusJointGeometry = new THREE.SphereGeometry(1, 14, 10);
  function addHorusVolume(parent, name, position, scale, material = horusAvatarBodyMaterial, rotation = null) {
    const mesh = new THREE.Mesh(horusSphere, material);
    mesh.name = name;
    mesh.position.copy(position);
    mesh.scale.set(scale.x, scale.y, scale.z);
    if (rotation) mesh.rotation.copy(rotation);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    parent.add(mesh);
    horusAvatarMeshes.push(mesh);
    return mesh;
  }
  function addHorusLimb(boneName, radius, taper = 0.82) {
    const normalized = normalizedBoneName(boneName);
    const bone = horusAvatarBoneLookup.get(normalized)
      || horusAvatarBoneLookup.get(normalizedBoneName('mixamorig' + boneName))
      || [...horusAvatarBoneLookup.entries()].find(([key]) => key.endsWith(normalized))?.[1];
    if (!bone) return;
    const child = bone.children.find(item => item.isBone);
    if (!child) return;
    const direction = child.position.clone();
    const length = direction.length();
    if (length < 0.025) return;
    const geometry = new THREE.CylinderGeometry(
      radius * taper, radius, length, 14, 1, false
    );
    const mesh = new THREE.Mesh(geometry, horusAvatarBodyMaterial);
    mesh.name = 'Volume anatômico · ' + boneName;
    mesh.position.copy(direction.multiplyScalar(0.5));
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), child.position.clone().normalize());
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    bone.add(mesh);
    horusAvatarMeshes.push(mesh);
    addHorusVolume(bone, 'Articulação · ' + boneName, new THREE.Vector3(), new THREE.Vector3(radius * 1.04, radius * 1.04, radius * 1.04));
  }

  // Torso, cintura escapular e pelve: volumes anatômicos contínuos, sem placas.
  const horusSpine = horusAvatarBoneLookup.get('spine2')
    || horusAvatarBoneLookup.get('spine1')
    || horusAvatarBoneLookup.get('spine')
    || horusAvatarBoneLookup.get('mixamorigspine2')
    || horusAvatarBoneLookup.get('mixamorigspine1')
    || horusAvatarBoneLookup.get('mixamorigspine');
  const horusHips = horusAvatarBoneLookup.get('hips') || horusAvatarBoneLookup.get('mixamorighips');
  const horusNeck = horusAvatarBoneLookup.get('neck') || horusAvatarBoneLookup.get('mixamorigneck');
  const horusHead = horusAvatarBoneLookup.get('head') || horusAvatarBoneLookup.get('mixamorighead');
  if (horusSpine) {
    addHorusVolume(horusSpine, 'Peitoral do guerreiro-falcão', new THREE.Vector3(0, 0.055 * horusUnit, 0), new THREE.Vector3(0.245 * horusUnit, 0.30 * horusUnit, 0.145 * horusUnit));
    addHorusVolume(horusSpine, 'Linha abdominal do guerreiro-falcão', new THREE.Vector3(0, -0.20 * horusUnit, 0), new THREE.Vector3(0.17 * horusUnit, 0.20 * horusUnit, 0.12 * horusUnit));
  }
  if (horusHips) {
    addHorusVolume(horusHips, 'Pelve do guerreiro-falcão', new THREE.Vector3(0, -0.015 * horusUnit, 0), new THREE.Vector3(0.19 * horusUnit, 0.13 * horusUnit, 0.13 * horusUnit));
  }
  if (horusNeck) {
    addHorusVolume(horusNeck, 'Pescoço alongado de falcão', new THREE.Vector3(0, 0.045 * horusUnit, 0), new THREE.Vector3(0.095 * horusUnit, 0.16 * horusUnit, 0.10 * horusUnit));
  }

  // Segmentos cônicos acompanham diretamente os ossos do rig Ara.
  [
    ['leftarm', 0.082], ['rightarm', 0.082],
    ['leftforearm', 0.067], ['rightforearm', 0.067],
    ['lefthand', 0.052], ['righthand', 0.052],
    ['leftupleg', 0.112], ['rightupleg', 0.112],
    ['leftleg', 0.082], ['rightleg', 0.082],
    ['leftfoot', 0.070], ['rightfoot', 0.070]
  ].forEach(([name, radius]) => addHorusLimb(name, radius * horusUnit));

  // Cabeça falconídea própria: crânio, bico curvo, olhos e crista curta.
  if (horusHead) {
    addHorusVolume(horusHead, 'Crânio falconídeo', new THREE.Vector3(0, 0.025 * horusUnit, 0.015 * horusUnit),
      new THREE.Vector3(0.135 * horusUnit, 0.155 * horusUnit, 0.13 * horusUnit), horusAvatarHeadMaterial);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.067 * horusUnit, 0.19 * horusUnit, 18, 3), horusAvatarHeadMaterial);
    beak.name = 'Bico curvo do guerreiro-falcão';
    beak.position.set(0, -0.005 * horusUnit, 0.145 * horusUnit);
    beak.rotation.x = Math.PI / 2;
    beak.scale.set(0.82, 1.0, 1.18);
    horusHead.add(beak);
    horusAvatarMeshes.push(beak);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.019 * horusUnit, 14, 10), horusAvatarEyeMaterial);
      eye.name = 'Olho luminoso do falcão';
      eye.position.set(side * 0.105 * horusUnit, 0.045 * horusUnit, 0.102 * horusUnit);
      horusHead.add(eye);
      horusAvatarMeshes.push(eye);
    }
    for (let i = -1; i <= 1; i++) {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.022 * horusUnit, 0.115 * horusUnit, 10, 2), horusAvatarHeadMaterial);
      crest.name = 'Pena da crista';
      crest.position.set(i * 0.038 * horusUnit, 0.165 * horusUnit, -0.045 * horusUnit);
      crest.rotation.z = -i * 0.18;
      crest.rotation.x = -0.18;
      horusHead.add(crest);
      horusAvatarMeshes.push(crest);
    }
  } else {
    console.warn('Avatar de Hórus: osso Head não encontrado no rig Ara.');
  }

  // Garras de falcão discretas, como prolongamento dos pés — sem joias ou armadura.
  for (const side of [-1, 1]) {
    const foot = horusAvatarBoneLookup.get(side < 0 ? 'leftfoot' : 'rightfoot')
      || horusAvatarBoneLookup.get(side < 0 ? 'mixamorigleftfoot' : 'mixamorigrightfoot');
    if (!foot) continue;
    for (let toe = -1; toe <= 1; toe++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.018 * horusUnit, 0.105 * horusUnit, 9, 2), horusAvatarHeadMaterial);
      claw.name = 'Garra de falcão';
      claw.position.set(toe * 0.045 * horusUnit, -0.018 * horusUnit, 0.075 * horusUnit);
      claw.rotation.x = Math.PI / 2;
      foot.add(claw);
      horusAvatarMeshes.push(claw);
    }
  }

  let horusAvatarActive = false;
  let horusAvatarWeight = 0;
  let horusAvatarElapsed = 0;
  const horusAvatarBasePositionY = hero.scene.position.y;
  const horusAvatarHeightScale = 3.0;
  const horusFloatHeight = horusHeight * 1.0;

  function setHorusAvatarActive(enabled) {
    horusAvatarActive = Boolean(allowHorusAvatar&&enabled);
    if (horusAvatarActive) horusAvatarRoot.visible = true;
    return horusAvatarActive;
  }

  function updateHorusAvatar(dt, zone, walkablePlatforms=[]) {
    if(!allowHorusAvatar)return;
    horusAvatarElapsed += dt;
    const target = horusAvatarActive ? 1 : 0;
    horusAvatarWeight = THREE.MathUtils.damp(horusAvatarWeight, target, horusAvatarActive ? 2.4 : 4.2, dt);

    if(horusVisual.ready){
      horusAvatarRoot.visible=false;
      const pos=root.position, ceiling=horusCeiling(zone,pos.x,pos.y,pos.z,walkablePlatforms);
      const maxHeight=Math.max(0,ceiling-pos.y-.45);
      reviewHeight=Math.min(horusHeight*(zone==='dock'?4.16:3.60),maxHeight);
      const float=THREE.MathUtils.smoothstep(horusAvatarWeight,0,.61);
      reviewReveal=THREE.MathUtils.smoothstep(horusAvatarWeight,.19,.93);
      hero.scene.position.y=horusAvatarBasePositionY+Math.max(0,reviewHeight*.695-horusHeight*.52)*float;
      horusVisual.update({active:reviewHeight>1.42&&(horusAvatarActive||horusAvatarWeight>.004),size:reviewHeight,reveal:reviewReveal});
      return;
    }
    // Primeiro Carter sobe. Só depois a forma de Hórus cresce do chão para cima.
    const floatPhase = THREE.MathUtils.smoothstep(horusAvatarWeight, 0.0, 0.48);
    const formationPhase = THREE.MathUtils.smoothstep(horusAvatarWeight, 0.28, 0.92);
    const hover = (horusFloatHeight * floatPhase) + Math.sin(horusAvatarElapsed * 2.2) * 0.025 * floatPhase;
    hero.scene.position.y = horusAvatarBasePositionY + hover;

    horusAvatarScene.position.set(0, 0, 0);
    horusAvatarScene.quaternion.copy(hero.scene.quaternion);
    horusAvatarScene.scale.copy(hero.scene.scale);
    for (const pair of horusAvatarBonePairs) {
      pair.clone.position.copy(pair.source.position);
      pair.clone.quaternion.copy(pair.source.quaternion);
      pair.clone.scale.copy(pair.source.scale);
    }

    // O avatar mede três alturas de Carter e permanece ancorado no piso.
    horusAvatarRoot.position.set(0, 0, 0);
    horusAvatarRoot.scale.set(
      horusAvatarHeightScale * formationPhase,
      horusAvatarHeightScale * formationPhase,
      horusAvatarHeightScale * formationPhase
    );
    const pulse = 0.95 + Math.sin(horusAvatarElapsed * 3.7) * 0.05;
    horusAvatarBodyMaterial.opacity = 0.24 * formationPhase * pulse;
    horusAvatarHeadMaterial.opacity = 0.39 * formationPhase * pulse;
    horusAvatarEyeMaterial.opacity = 0.86 * formationPhase;
    horusAvatarRoot.visible = horusAvatarActive || horusAvatarWeight > 0.004;
    horusAvatarScene.updateMatrixWorld(true);
    horusAvatarRoot.updateMatrixWorld(true);

    if (!horusAvatarActive && horusAvatarWeight < 0.001) {
      horusAvatarRoot.visible = false;
      hero.scene.position.y = horusAvatarBasePositionY;
    }
  }

  const headBones = [
    findRigBone(['Neck', 'mixamorigNeck']),
    findRigBone(['Head', 'mixamorigHead'])
  ].filter(Boolean);
  root.updateMatrixWorld(true);
  const neutralHeadWorldPose = new Map(headBones.map(bone => [
    bone, bone.getWorldQuaternion(new THREE.Quaternion())
  ]));
  const rootWorldQuaternion = new THREE.Quaternion();
  const parentWorldQuaternion = new THREE.Quaternion();
  const desiredHeadWorldQuaternion = new THREE.Quaternion();
  const castingBones = {
    hips: findRigBone(['Hips', 'mixamorigHips']),
    leftUpLeg: findRigBone(['LeftUpLeg', 'mixamorigLeftUpLeg']),
    rightUpLeg: findRigBone(['RightUpLeg', 'mixamorigRightUpLeg']),
    leftLeg: findRigBone(['LeftLeg', 'mixamorigLeftLeg']),
    rightLeg: findRigBone(['RightLeg', 'mixamorigRightLeg']),
    leftFoot: findRigBone(['LeftFoot', 'mixamorigLeftFoot']),
    rightFoot: findRigBone(['RightFoot', 'mixamorigRightFoot']),
    spine: findRigBone(['Spine', 'mixamorigSpine']),
    spine1: findRigBone(['Spine1', 'mixamorigSpine1']),
    leftArm: findRigBone(['LeftArm', 'mixamorigLeftArm']),
    leftForeArm: findRigBone(['LeftForeArm', 'mixamorigLeftForeArm'])
  };

  // Acessórios originais: bolsa no quadril direito, alça cruzada e medalhão.
  const accessories = attachCarterAccessories ? createCarterAccessories({
    characterRoot: hero.scene,
    height: hero.height || 1.75, lowMemory
  }) : null;

  function clearJumpListener() {
    if (finishJump) mixer.removeEventListener('finished', finishJump);
    finishJump = null;
  }

  function clearActionListener() {
    if (finishAction) mixer.removeEventListener('finished', finishAction);
    finishAction = null;
  }

  function restoreLocomotion() {
    if (disposed || jumping) return false;
    // Stop the previous Ara locomotion controller before creating another one.
    // This matters after teleport/room transitions and when changing injury state:
    // otherwise two controllers can keep writing to the same mixer actions.
    locomotion?.stop();
    if(injured)activeIdleId='idle';
    locomotion = injured && limpClip
      ? createInjuryLocomotion({ THREE, mixer, idleClip:hero.clip('idle'), limpClip })
      : hero.locomotion(mixer, locomotionOptions());
    locomotion.speed = movementSpeed;
    if (state) state.locomotion = locomotion;
    return true;
  }

  function cancelAction() {
    clearActionListener();
    actionSequence?.stop();
    actionSequence = null;
    currentAction = null;
    actionInterruptOnMovement = true;
    actionInterruptDelay = 0;
    actionElapsed = 0;
    onActionChange(null);
  }

  function stopAction() {
    if (disposed || jumping) return;
    cancelAction();
    restoreLocomotion();
  }

  const meleeClips=new Map(),fullMeleeClips=new Map();
  const attackHips=findRigBone(['Hips','mixamorigHips']);
  const attackHipRest=attackHips?.position.clone();
  function stationaryStrikeClip(source,full=false){
    const cache=full?fullMeleeClips:meleeClips;
    if(cache.has(source))return cache.get(source);
    const clip=source.clone();
    // The heavy combo has authored pelvis and root translations. Strip travel
    // but keep vertical weight shifts and the licensed arm/body rotation.
    clip.tracks=clip.tracks.filter(track=>!/(?:^|[.\[/])(?:root|armature)(?:\]|)\.(?:position|quaternion)$/i.test(track.name));
    for(const track of clip.tracks)if(/hips(?:\]|)\.position$/i.test(track.name)){
      // The imported clip's *first* Hips key itself is offset from Carter by
      // more than two metres, so freezing to that key would still visibly warp.
      const x=attackHipRest?.x??0,z=attackHipRest?.z??0;
      for(let i=0;i+2<track.values.length;i+=3){track.values[i]=x;track.values[i+2]=z;}
    }
    const initial=source.name.includes('sword_heavy_combo')||source.duration>2.65;
    // F with khopesh: preserve every authored attack and recovery key.
    // Keep the existing short variants for fists and staff fallback.
    const action=full?clip:THREE.AnimationUtils.subclip(clip,source.name+'-anchored-first-strike',0,Math.min(Math.round(source.duration*30)+1,initial?34:31),30);
    cache.set(source,action);return action;
  }
  const rawCelebration=hero.clip(FORMAL_CELEBRATION_ID);
  let formalCelebration=null;
  if(rawCelebration){
    formalCelebration=rawCelebration.clone();
    formalCelebration.tracks=formalCelebration.tracks.filter(track=>!/(?:^|[.\[/])(?:root|armature)(?:\]|)\.(?:position|quaternion)$/i.test(track.name));
    for(const track of formalCelebration.tracks)if(/hips(?:\]|)\.position$/i.test(track.name)){
      for(let i=0;i+2<track.values.length;i+=3){track.values[i]=attackHipRest?.x??0;track.values[i+2]=attackHipRest?.z??0;}
    }
  }
  const ELEMENTAL_H='elemental-verified/storm_summon_h',ELEMENTAL_PALM='elemental-verified/pickup_kneeling',ELEMENTAL_LIGHTNING='elemental-lightning-sequence',ELEMENTAL_BALANCE='brooklyn-quake-brace/z5_upper';
  const elementalClips=['elemental-verified/spell_double_enter','elemental-verified/spell_double_shoot_loop','elemental-verified/spell_double_exit'].map(id=>hero.clip(id));
  function concatenateElementalClips(clips){
    if(!clips.every(Boolean))return null;const byName=new Map();let offset=0;
    for(const clip of clips){for(const track of clip.tracks){let record=byName.get(track.name);if(!record){record={base:track,times:[],values:[]};byName.set(track.name,record);}const stride=track.getValueSize();
      for(let i=0;i<track.times.length;i++){const t=track.times[i]+offset;if(record.times.length&&t<=record.times.at(-1)+1e-6){if(Math.abs(t-record.times.at(-1))<1e-5){record.values.splice(record.values.length-stride,stride,...track.values.slice(i*stride,(i+1)*stride));}continue;}record.times.push(t);record.values.push(...track.values.slice(i*stride,(i+1)*stride));}
    }offset+=clip.duration;}
    const tracks=[...byName.values()].map(r=>new r.base.constructor(r.base.name,r.times,r.values,r.base.getInterpolation()));
    return new THREE.AnimationClip('Descarga elétrica — duas mãos',offset,tracks);
  }
  const elementalLightningClip=concatenateElementalClips(elementalClips);
  let elementalMotion=null,elementalQuake=null,elementalLift=0,elementalLiftBase=null,elementalBalancing=false,elementalBraceAge=0,elementalBrace=null;
  function restoreElementalLift(){if(elementalLiftBase!==null){hero.scene.position.y=elementalLiftBase;elementalLiftBase=null;}}
  function stopElementalMotion(){
    const previous=elementalMotion;elementalMotion=null;elementalQuake?.stop();
    if(previous?.action&&currentAction===previous.action){cancelAction();restoreLocomotion();}
  }
  function beginElementalMotion(spec,onRelease){
    if(disposed||elementalMotion||elementalBalancing||jumping||sitting||currentAction||protectionPoseActive||amaxMotion.active||guardianPlace.active)return false;
    const motion={id:spec.id,age:0,released:false,action:null,onRelease};elementalMotion=motion;
    if(spec.motion==='earth-quake'){
      elementalQuake??=createElementalQuakeMotion({THREE,findBone:name=>findRigBone([name,`mixamorig${name}`]),hClip:hero.clip(ELEMENTAL_H),palmClip:hero.clip(ELEMENTAL_PALM),
        onContact:p=>{if(elementalMotion?.id==='alyssa-quake'&&!elementalMotion.released){elementalMotion.released=true;elementalMotion.onRelease({position:getCastPalm('Right',new THREE.Vector3())??p});}}});
      if(!elementalQuake.start()){elementalMotion=null;return false;}return true;
    }
    const plan=spec.motion==='fire-prison'?['brooklyn-fire-wall/raise_hand',.92]:['earth-palm','ice-trail'].includes(spec.motion)?[ELEMENTAL_PALM,.8667]:spec.motion==='storm-charge'?[ELEMENTAL_H,3.05]:['lightning-cast','water-wave'].includes(spec.motion)?[ELEMENTAL_LIGHTNING,.7667]:null;
    if(!plan||!playAction(plan[0],{fade:.085,interruptOnMovement:false})){elementalMotion=null;return false;}
    motion.action=plan[0];motion.release=plan[1];return true;
  }
  function applyElementalMotion(dt){
    const state=elementalMotion;if(!state)return;
    if(jumping||sitting||protectionPoseActive||currentAction===HA_DI_FALL_ID){stopElementalMotion();return;}
    if(state.id==='alyssa-quake'){if(!elementalQuake.apply(dt)&&elementalMotion===state)elementalMotion=null;return;}
    if(currentAction!==state.action){elementalMotion=null;return;}
    state.age+=dt;
    if(!state.released&&state.age>=state.release){
      state.released=true;
      const hand=getCastPalm('Right',new THREE.Vector3());
      state.onRelease({position:hand});
    }
  }
  function setElementalBalance(active){
    active=Boolean(active);
    if(active===elementalBalancing)return true;elementalBalancing=active;
    if(active){
      stopElementalMotion();if(currentAction&&currentAction!==HA_DI_FALL_ID){cancelAction();restoreLocomotion();}
      elementalBraceAge=0;
      elementalBrace??=createQuakeBraceGesture(THREE,{findBone:name=>findRigBone([name,`mixamorig${name}`]),bodyForward:()=>new THREE.Vector3(0,0,-1).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion())),upperClip:hero.clip(ELEMENTAL_BALANCE)});
      return true;
    }
    elementalBrace?.restore();elementalBraceAge=0;return true;
  }
  function playAction(id, options = {}) {
    if (disposed || jumping || (elementalBalancing&&id!==HA_DI_FALL_ID&&id!==WARD_BASH_ID&&id!==AMAX_BODY_HIT_ID) || (
      !AVAILABLE_ACTION_ANIMATIONS.includes(id) &&
      !PACK_ACTION_ANIMATIONS.includes(id)&&!extraMotionIds.includes(id)&&id!==ELEMENTAL_LIGHTNING
    )) return false;
    const sourceClip = id===ELEMENTAL_LIGHTNING?elementalLightningClip:id===FORMAL_CELEBRATION_ID?formalCelebration:id===HA_DI_FALL_ID?haDiFall:id===AMAX_BODY_HIT_ID?amaxBodyHit:hero.clip(id);
    if (!sourceClip) return false;
    const clip=options.inPlaceFirstStrike||options.inPlaceFullStrike?stationaryStrikeClip(sourceClip,options.inPlaceFullStrike===true):sourceClip;

    if(id===STAFF_JAVELIN_ID&&!stabSoles)stabSoles=createSoleContact(THREE,hero.scene);
    cancelAction();
    locomotion.stop();
    currentAction = id;
    actionInterruptOnMovement = options.interruptOnMovement !== false;
    actionInterruptDelay = Number.isFinite(options.interruptDelay) ? Math.max(0, options.interruptDelay) : 0;
    actionElapsed = 0;
    if (options.reverse === true) {
      // Ara defines Stand up as Sit down played in reverse; start at the clip's
      // final timestamp and let the same grounded motion return to standing.
      const reverseAction = mixer.clipAction(clip);
      reverseAction.reset();
      reverseAction.enabled = true;
      reverseAction.setLoop(THREE.LoopOnce, 1);
      reverseAction.clampWhenFinished = true;
      reverseAction.time = clip.duration;
      reverseAction.setEffectiveTimeScale(-1);
      reverseAction.setEffectiveWeight(1);
      const fade = Number.isFinite(options.fade) ? options.fade : 0.38;
      if (fade > 0) reverseAction.fadeIn(fade);
      reverseAction.play();
      actionSequence = { stop: () => reverseAction.stop() };
    } else if(id===ELEMENTAL_BALANCE&&options.loop===true){
      const continuous=mixer.clipAction(clip);continuous.reset().setLoop(THREE.LoopRepeat,Infinity).setEffectiveWeight(1).fadeIn(Number.isFinite(options.fade)?options.fade:.12).play();actionSequence={stop:()=>continuous.stop(),action:continuous};
    } else if ((PACK_ACTION_ANIMATIONS.includes(id)||extraMotionIds.includes(id)||id===ELEMENTAL_LIGHTNING) && options.loop !== true) {
      // Ara's playSequence loop table only contains built-in catalog IDs. Pack clips
      // are unknown there and default to looping forever, so play our combat pack
      // actions directly as a genuine Three.js one-shot.
      mixer.stopAllAction();
      actionSequence = createClampedAction(
        clip,
        Number.isFinite(options.fade) ? options.fade : 0.38
      );
    } else {
      actionSequence = hero.playSequence(mixer, id, {
        repeat: options.loop === true,
        fade: Number.isFinite(options.fade) ? options.fade : 0.38
      });
    }
    onActionChange(id);

    if (options.loop !== true) {
      finishAction = (event) => {
        if (event.action.getClip() !== clip || disposed) return;
        clearActionListener();
        actionSequence?.stop();
        actionSequence = null;
        currentAction = null;
        onActionChange(null);
        const handled = typeof options.onFinish === 'function' ? options.onFinish() : undefined;
        if (handled !== false) restoreLocomotion();
      };
      mixer.addEventListener('finished', finishAction);
    }
    return true;
  }

  // Sample only the approved Ara-compatible Spell Start right arm. Keep the
  // normal locomotion mixer running; no hips, root or leg tracks can get in.
  let horusFistGuardOn=false;
  const horusFistGuard=createHorusFistGuard(THREE,name=>findRigBone([name,`mixamorig${name}`]),hero.clip('fight_idle'));
  const stairGait=createStairGait(THREE,root,-1);
  function getCastPalm(side,target){
      const hand=handBone(side),knuckle=findRigBone([`${side}HandIndex1`,`mixamorig${side}HandIndex1`]);
      if(!hand)return root.localToWorld(target.set(side === 'Right' ? 0.34 : -0.34, 1.34, 0.22));
      hand.getWorldPosition(target);
      if(knuckle)target.lerp(knuckle.getWorldPosition(new THREE.Vector3()),.72);
      return target;
  }
  const guardianPlace=createGuardianPlaceMotion(THREE,{
    findBone:name=>findRigBone([name,`mixamorig${name}`]),
    bodyForward:()=>new THREE.Vector3(0,0,-1).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion())),
    bodyOrigin:()=>root.getWorldPosition(new THREE.Vector3()),height:()=>hero.height,
    palm:side=>getCastPalm(side,new THREE.Vector3())
  });
  const amaxMotion=createCarterSpellMotion({staffHeld:()=>heldCombatItem==='staff',centerAmaxRelease:useSharedMotion,bodyOrigin:()=>root.getWorldPosition(new THREE.Vector3()),THREE,findClip:id=>id===LMUN_AIR?lmunAir:hero.clip(id),findBone:name=>findRigBone([name,`mixamorig${name}`]),bodyForward:()=>new THREE.Vector3(0,0,-1).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion()))});
  const swordGrip=createSwordGrip(THREE,{root,clip:hero.clip(NATIVE_BLADE_ID),findBone:name=>findRigBone([name,`mixamorig${name}`]),socket:()=>root.getObjectByName('DuatRightHandSocket')});
  let stabSoles=null,stabGroundBase=null;
  function clearStabGround(){if(stabGroundBase!==null){hero.scene.position.y=stabGroundBase;stabGroundBase=null;}}
  const staffGrip=createStaffGrip(THREE,{findBone:name=>findRigBone([name,`mixamorig${name}`]),forward:()=>new THREE.Vector3(0,0,-1).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion())),staffPitch:STAFF_PITCH});
  function clearKhopeshPose(){staffGrip.restore();swordGrip.restore();}
  function setKhopeshIdleGrip(speed,dt){
    const casting=amaxMotion.status();
    if(heldCombatItem==='staff'&&currentAction===CARTER_MOVE_CLIPS.swordHeavyCombo&&!jumping&&!sitting&&!protectionPoseActive){
      // Close the fingers only; the existing authored arm/torso swing remains.
      swordGrip.apply({equipped:true,dt:0,armWeight:0});return;
    }
    if(heldCombatItem==='staff'&&casting?.staff&&!jumping&&!sitting&&!protectionPoseActive){
      // The native grip supplies closed fingers; preserve the approved Spell Cast
      // arm and torso. Rotate only the wrist so the closed-fist axis surrounds the shaft.
      swordGrip.apply({equipped:true,dt:0,armWeight:0});
      const t=casting.elapsed,r=casting.release;
      const weight=THREE.MathUtils.smoothstep(t,r*.18,r*.65)*(1-THREE.MathUtils.smoothstep(t,r+.19,r+.44));
      staffGrip.apply(weight);return;
    }
    const allowed=heldCombatItem==='khopesh'&&!jumping&&!sitting&&!protectionPoseActive&&!amaxMotion.active;
    if(currentAction&&currentAction!==CARTER_MOVE_CLIPS.swordHeavyCombo&&allowed)return;
    swordGrip.apply({equipped:allowed,dt,armWeight:currentAction?0:1-THREE.MathUtils.smoothstep(speed,.35,1.85)});
  }
  const wardClip=hero.clip('carter-falcon/spell_start');
  let wardElapsed=0;
  let protectionPoseWeight=0;
  const wardUpper=findRigBone(['RightArm','mixamorigRightArm']);
  const wardFore=findRigBone(['RightForeArm','mixamorigRightForeArm']);
  const wardHand=handBone('Right');
  const wardOriginalUpper=new THREE.Quaternion(),wardOriginalFore=new THREE.Quaternion();
  const wardOriginalHand=new THREE.Quaternion(),wardSample=new THREE.Quaternion();
  function wardTrack(bone) {
    if(!bone)return null;
    const track=wardClip?.tracks.find(track=>{
      const binding=THREE.PropertyBinding.parseTrackName(track.name);
      return binding.propertyName==='quaternion'&&(binding.nodeName===bone?.name||binding.objectIndex===bone?.name);
    });
    return track?.createInterpolant(new Float32Array(4));
  }
  const wardUpperTrack=wardTrack(wardUpper),wardForeTrack=wardTrack(wardFore),wardHandTrack=wardTrack(wardHand);
  function sampleWardTrack(bone,track,time,weight){
    if(track&&weight>.001)bone.quaternion.slerp(wardSample.fromArray(track.evaluate(time)),weight);
  }
  const wardWorldRoot=new THREE.Quaternion(),wardParentInverse=new THREE.Quaternion();
  const wardLocalAim=new THREE.Vector3(),wardLocalFrom=new THREE.Vector3();
  const wardDelta=new THREE.Quaternion(),wardTarget=new THREE.Quaternion();
  const wardWorldUpper=new THREE.Vector3(.37,-.49,-.79).normalize();
  const wardWorldFore=new THREE.Vector3(-.14,.76,-.64).normalize();
  const wardSegmentUpper=wardFore?.position.clone().normalize();
  const wardSegmentFore=wardHand?.position.clone().normalize();
  let wardArmApplied=false;
  function clearProtectionArm() {
    if(!wardArmApplied)return;
    wardUpper.quaternion.copy(wardOriginalUpper);
    wardFore.quaternion.copy(wardOriginalFore);
    wardHand?.quaternion.copy(wardOriginalHand);
    wardArmApplied=false;
  }
  function aimProtectionArm(bone,segment,aim) {
    bone.parent.getWorldQuaternion(wardParentInverse).invert();
    wardLocalAim.copy(aim).applyQuaternion(wardWorldRoot).applyQuaternion(wardParentInverse);
    wardLocalFrom.copy(segment).applyQuaternion(bone.quaternion).normalize();
    wardDelta.setFromUnitVectors(wardLocalFrom,wardLocalAim);
    wardTarget.copy(wardDelta).multiply(bone.quaternion);
    bone.quaternion.slerp(wardTarget,protectionPoseWeight*(.59+.41*THREE.MathUtils.smoothstep(wardElapsed,125,355)));
    bone.updateWorldMatrix(false,true);
  }
  function updateProtectionArm() {
    if(!protectionPoseActive||protectionPoseWeight<.002||!wardUpper||!wardFore||
      !wardSegmentUpper?.lengthSq()||!wardSegmentFore?.lengthSq()||jumping||sitting||currentAction)return;
    wardOriginalUpper.copy(wardUpper.quaternion);
    wardOriginalFore.copy(wardFore.quaternion);
    if(wardHand)wardOriginalHand.copy(wardHand.quaternion);
    const authoredWeight=protectionPoseWeight*(1-THREE.MathUtils.smoothstep(wardElapsed,145,360))*.82;
    const authoredTime=(wardClip?.duration||0)*THREE.MathUtils.smoothstep(wardElapsed,0,310);
    sampleWardTrack(wardUpper,wardUpperTrack,authoredTime,authoredWeight);
    sampleWardTrack(wardFore,wardForeTrack,authoredTime,authoredWeight);
    sampleWardTrack(wardHand,wardHandTrack,authoredTime,authoredWeight*.65);
    root.getWorldQuaternion(wardWorldRoot);
    root.updateMatrixWorld(true);
    aimProtectionArm(wardUpper,wardSegmentUpper,wardWorldUpper);
    aimProtectionArm(wardFore,wardSegmentFore,wardWorldFore);
    wardArmApplied=true;
  }
  function setProtectionPose(enabled) {
    if(disposed)return false;
    protectionPoseActive=Boolean(enabled);
    if(!enabled){protectionPoseWeight=0;clearProtectionArm();}
    return true;
  }

  const castingFingerRest = new Map();
  function applyCastingHandPose() {
    // O clip Point já projeta o braço e estende o indicador. Espelhamos a cadeia
    // do indicador para o dedo médio, formando os dois dedos do gesto descrito no livro.
    for (let joint = 1; joint <= 3; joint++) {
      const indexFinger = hero.scene.getObjectByName('RightHandIndex' + joint);
      const middleFinger = hero.scene.getObjectByName('RightHandMiddle' + joint);
      if (indexFinger && middleFinger) {
        if (!castingFingerRest.has(middleFinger)) castingFingerRest.set(middleFinger, middleFinger.quaternion.clone());
        middleFinger.quaternion.copy(indexFinger.quaternion);
      }
    }
  }
  function setCastingHandPose(enabled) {
    castingHandPose = Boolean(enabled);
    if (castingHandPose) {
      applyCastingHandPose();
    } else {
      for (const [bone, quaternion] of castingFingerRest) bone.quaternion.copy(quaternion);
      castingFingerRest.clear();
    }
  }

  function setCastingBodyPose(enabled) {
    castingBodyPose = Boolean(enabled);
  }

  function removeCastingBodyOffsets() {
    for (let i = castingOffsets.length - 1; i >= 0; i--) {
      const entry = castingOffsets[i];
      if (entry.quaternion) entry.bone.quaternion.multiply(entry.quaternion.clone().invert());
      if (entry.position) entry.bone.position.copy(entry.position);
    }
    castingOffsets.length = 0;
  }

  function addCastingRotation(bone, axis, angle) {
    if (!bone || Math.abs(angle) < 0.0001) return;
    const offset = new THREE.Quaternion().setFromAxisAngle(axis, angle);
    bone.quaternion.multiply(offset);
    castingOffsets.push({ bone, quaternion: offset });
  }

  function updateCastingBodyPose(dt) {
    castingBodyWeight = THREE.MathUtils.damp(castingBodyWeight, castingBodyPose ? 1 : 0, castingBodyPose ? 12 : 7, dt);
    if (castingBodyWeight < 0.001) {
      castingBodyWeight = 0;
      return;
    }

    // A cabeça permanece ereta no eixo mundial, mesmo com o tronco em ataque.
    if (neutralHeadWorldPose.size) {
      root.updateMatrixWorld(true);
      root.getWorldQuaternion(rootWorldQuaternion);
      for (const [bone, neutralWorldQuaternion] of neutralHeadWorldPose) {
        if (!bone.parent) continue;
        bone.parent.getWorldQuaternion(parentWorldQuaternion);
        desiredHeadWorldQuaternion.copy(rootWorldQuaternion).multiply(neutralWorldQuaternion);
        bone.quaternion.copy(parentWorldQuaternion.invert().multiply(desiredHeadWorldQuaternion));
        root.updateMatrixWorld(true);
      }
    }

    const w = castingBodyWeight;
    const radians = Math.PI / 180;
    const X = new THREE.Vector3(1, 0, 0);
    const Y = new THREE.Vector3(0, 1, 0);
    const Z = new THREE.Vector3(0, 0, 1);

    // Base bladed stance transposta do Ara fight_idle:
    // pé esquerdo à frente, pé direito atrás e os dois joelhos flexionados.
    // O Point do Ara fornece o braço direito; a guarda esquerda é capturada
    // diretamente do fight_idle antes da transição para não cair ao lado do corpo.
    const hips = castingBones.hips;
    if (hips) {
      const position = hips.position.clone();
      hips.position.y -= 0.055 * w;
      hips.position.z -= 0.025 * w;
      castingOffsets.push({ bone: hips, position });
    }

    addCastingRotation(castingBones.leftUpLeg, X, 16 * radians * w);
    addCastingRotation(castingBones.leftUpLeg, Z, 4 * radians * w);
    addCastingRotation(castingBones.rightUpLeg, X, -12 * radians * w);
    addCastingRotation(castingBones.rightUpLeg, Z, -6 * radians * w);
    addCastingRotation(castingBones.leftLeg, X, -24 * radians * w);
    addCastingRotation(castingBones.rightLeg, X, -14 * radians * w);
    addCastingRotation(castingBones.leftFoot, X, 8 * radians * w);
    addCastingRotation(castingBones.rightFoot, X, 4 * radians * w);

    // Peito e cintura acompanham o ataque sem dobrar a cabeça para baixo.
    addCastingRotation(castingBones.spine, X, 6 * radians * w);
    addCastingRotation(castingBones.spine1, X, 4 * radians * w);
    addCastingRotation(castingBones.spine1, Y, -10 * radians * w);
  }

  function captureCastingGuardPose() {
    castingGuardPose.length = 0;
    hero.scene.traverse((object) => {
      if (!object.isBone) return;
      const name = normalizedBoneName(object.name);
      if (!/left(shoulder|arm|forearm|hand)/.test(name)) return;
      castingGuardPose.push({
        bone: object,
        quaternion: object.quaternion.clone(),
        position: object.position.clone()
      });
    });
    castingGuardPoseActive = castingGuardPose.length > 0;
    return castingGuardPoseActive;
  }

  function setCastingGuardPose(enabled) {
    castingGuardPoseActive = Boolean(enabled) && castingGuardPose.length > 0;
    if (!castingGuardPoseActive) castingGuardPose.length = 0;
  }

  function handBone(side = 'Right') {
    return hero.scene.getObjectByName(side + 'Hand')
      || hero.scene.getObjectByName(side === 'Right' ? 'wrist.R' : 'wrist.L')
      || null;
  }

  function sitDown() {
    if (disposed || jumping || sitting) return false;
    if (!AVAILABLE_ACTION_ANIMATIONS.includes('sit_down') ||
        !AVAILABLE_ACTION_ANIMATIONS.includes('sit_idle')) {
      console.warn('As animações de sentar/levantar não estão disponíveis no rig Ara carregado.');
      return false;
    }
    sitting = true;
    const started = playAction('sit_down', {
      fade: 0.24,
      interruptOnMovement: false,
      onFinish: () => {
        if (!sitting) return true;
        const loopStarted = playAction('sit_idle', {
          loop: true, fade: 0.2, interruptOnMovement: false
        });
        if (loopStarted) return false;
        sitting = false;
        return true;
      }
    });
    if (!started) sitting = false;
    return started;
  }

  function standFromSeat(onComplete) {
    if (disposed || jumping || !sitting) return false;
    sitting = false;
    const started = playAction('sit_down', {
      reverse: true,
      fade: 0.22,
      interruptOnMovement: false,
      onFinish: () => { onComplete?.(); }
    });
    if (!started) {
      restoreLocomotion();
      return false;
    }
    return true;
  }

  function createClampedAction(clip, fade = 0.16, rate = 1) {
    if (!clip) return null;
    const action = mixer.clipAction(clip);
    action.reset();
    action.enabled = true;
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    action.setEffectiveTimeScale(rate);
    action.setEffectiveWeight(1);
    if (fade > 0) action.fadeIn(fade);
    action.play();
    return { stop: () => action.stop(), action };
  }

  const normalTakeoff = hero.clip(CARTER_MOVE_CLIPS.normalJump) || hero.clip('jump_start') || hero.clip(CARTER_MOVE_CLIPS.ninjaJump);
  const airFlip=hero.clip(CARTER_MOVE_CLIPS.airFlip) || hero.clip(CARTER_MOVE_CLIPS.ninjaDouble);
  const jumpLanding = hero.clip(CARTER_MOVE_CLIPS.ninjaLand) || hero.clip(CARTER_MOVE_CLIPS.jumpLand) || hero.clip('jump_land');
  function stopJumpTracks(){
    clearJumpListener();
    jumpSequence?.stop();
    previousJumpAction?.stop();
    jumpSequence = previousJumpAction = null;
    landingBlendRemaining = 0;
    jumpPhase = null;
    jumpStage=0;
  }

  function land() {
    if (disposed || jumpPhase !== 'airborne') return false;
    if (!jumpLanding) {
      stopJumpTracks();
      jumping = false;
      restoreLocomotion();
      return false;
    }
    // The physics controller decides when the feet meet the floor. Ease out
    // the authored tuck as the original landing starts, never on a timer.
    jumpPhase = 'landing';
    previousJumpAction?.stop();
    previousJumpAction = jumpSequence;
    landingBlendRemaining = 0.09;
    previousJumpAction?.action.fadeOut(landingBlendRemaining);
    jumpSequence = createClampedAction(jumpLanding, landingBlendRemaining, 1.65);
    finishJump = (event) => {
      if (event.action !== jumpSequence?.action || disposed) return;
      stopJumpTracks();
      jumping = false;
      restoreLocomotion();
    };
    mixer.addEventListener('finished', finishJump);
    return true;
  }

  function jump({ nominalAirtime = 1, second=false } = {}) {
    if(disposed||sitting||protectionPoseActive)return false;
    if(second){
      if(!allowDoubleJump||jumpPhase!=='airborne'||jumpStage!==1||!airFlip)return false;
      // A real new impulse clip, blended out of the takeoff pose mid-flight.
      previousJumpAction?.stop();
      previousJumpAction=jumpSequence;
      landingBlendRemaining=.10;
      previousJumpAction?.action.fadeOut(landingBlendRemaining);
      jumpSequence=createClampedAction(airFlip,landingBlendRemaining,THREE.MathUtils.clamp(airFlip.duration/(nominalAirtime*.78),1,1.8));
      jumpStage=2;
      return true;
    }
    if (jumpPhase === 'airborne' ||
        (jumpPhase === 'landing' && (jumpSequence?.action.time ?? 0) < 0.32)) return false;
    const clip = normalTakeoff;
    if (!clip) return false;

    stopJumpTracks();
    cancelAction();
    amaxMotion.stop();
    guardianPlace.stop();
    jumping = true;
    jumpPhase = 'airborne';
    jumpStage=1;
    locomotion.stop();
    // Play the normal KinemIQ take-off early and hold it until contact. Do not let
    // a long walk fade or a short hop into a step swallow the authored pose.
    const rate = normalTakeoff ? THREE.MathUtils.clamp(clip.duration / (nominalAirtime * 0.70), 1, 2) : 1;
    jumpSequence = createClampedAction(clip, 0.04, rate);
    return true;
  }

  function attack(armed = false) {
    // Não reinicia nem empilha outro combo enquanto uma sequência de combate
    // personalizada ainda está tocando.
    if (currentAction && PACK_ACTION_ANIMATIONS.includes(currentAction)) return false;
    if(!allowCombatCombo&&heldCombatItem==='khopesh')return false;
    const id = !allowCombatCombo&&!armed?'punch':armed ? CARTER_MOVE_CLIPS.swordHeavyCombo : CARTER_MOVE_CLIPS.meleeCombo;
    if(currentAction||amaxMotion.active||protectionPoseActive||sitting)return false;
    const khopesh=armed&&heldCombatItem==='khopesh';
    return playAction(id,{fade:.075,interruptOnMovement:false,inPlaceFirstStrike:!khopesh,inPlaceFullStrike:khopesh});
  }

  function attackStaffHawi(){
    if(heldCombatItem!=='staff'||currentAction||amaxMotion.active||protectionPoseActive||sitting||jumping)return false;
    return playAction(CARTER_MOVE_CLIPS.swordHeavyCombo,{fade:.075,interruptOnMovement:false,inPlaceFullStrike:true});
  }
  function setSprintArmed(value) {
    const next = Boolean(value);
    if (next === sprintArmed) return;
    sprintArmed = next;
    if (!jumping && !actionSequence) restoreLocomotion();
  }

  state = {
    model: root, textureBudget, indexedSkinBudget, nativeAppearance,
    human: null,
    ara: hero,
    createSharedMotionDonor,
    mixer,
    locomotion,
    jump,
    land,
    attack,attackStaffHawi,
    setSprintArmed,
    setHeldCombatItem(item){heldCombatItem=item;},
    get idleMotion(){return activeIdleId;},
    get isSprintArmed() { return sprintArmed; },
    playAction,
    playProtectionBash(){
      if(!wardBashPack||sitting||disposed||jumping)return false;
      return playAction(WARD_BASH_ID,{fade:.07,interruptOnMovement:false});
    },
    startAmaxMotion(){return !disposed&&!sitting&&!guardianPlace.active&&!currentAction&&amaxMotion.start('ember');},
    startGrimoireMotion(mode,options){return !disposed&&!sitting&&!guardianPlace.active&&!currentAction&&amaxMotion.start(mode,options);},
    stopAmaxMotion(){amaxMotion.stop();},
    get amaxMotionStatus(){return amaxMotion.status();},
    hasFalconPoses() { return CARTER_FALCON_POSES.every(id=>Boolean(hero.clip(id))); },
    startGuardianPlace(options){return !disposed&&!sitting&&!jumping&&!protectionPoseActive&&!currentAction&&!amaxMotion.active&&guardianPlace.start(options);},
    stopGuardianPlace(){guardianPlace.stop();},
    get guardianPlaceMotion(){return guardianPlace.snapshot();},
    get activeActionId() { return currentAction??(guardianPlace.active?'guardian-place':null); },
    get activeActionElapsed() { return actionElapsed; },
    setProtectionPose,
    setProtectionPoseWeight(weight,elapsedMs=0) {
      protectionPoseWeight=THREE.MathUtils.clamp(weight,0,1);
      wardElapsed=elapsedMs;
    },
    get protectionArmClipReady() { return Boolean(wardUpperTrack&&wardForeTrack); },
    get isProtectionPoseActive() { return protectionPoseActive; },
    sitDown,
    standFromSeat,
    get isSitting() { return sitting; },
    getBoatPoseDebug(){
      const v=new THREE.Vector3();
      return Object.fromEntries(['hips','leftFoot','rightFoot','leftLeg','rightLeg'].map(k=>[k,castingBones[k]?root.worldToLocal(castingBones[k].getWorldPosition(v)).toArray():null]));
    },
    stopAction,
    get freakBoardStepDuration(){return hero.clip(FREAK_BOARD_STEP)?.duration??0;},
    startFreakBoardStep(onFinish){
      return !disposed&&!sitting&&!jumping&&!currentAction&&playAction(FREAK_BOARD_STEP,{
        fade:.09,interruptOnMovement:false,inPlaceFullStrike:true,onFinish
      });
    },
    resumeLocomotion() {
      if (disposed || jumping) return false;
      if (actionSequence) cancelAction();
      return restoreLocomotion();
    },
    formalCelebrationClip:formalCelebration,
    playFormalCelebration(){return playAction(FORMAL_CELEBRATION_ID,{fade:.17,interruptOnMovement:false});},
    haDiFallClip:haDiFall,
    get isHaDiDown(){return currentAction===HA_DI_FALL_ID;},
    playHaDiFall(){return currentAction===HA_DI_FALL_ID||playAction(HA_DI_FALL_ID,{fade:.11,interruptOnMovement:false});},
    amaxBodyHitClip:amaxBodyHit,
    playAmaxHit(){
      // A valid hurt event preserves a jump/air-flip or landing already under physics.
      if(disposed||jumping||sitting||currentAction===AMAX_BODY_HIT_ID)return false;
      return playAction(AMAX_BODY_HIT_ID,{fade:.06,interruptOnMovement:true,interruptDelay:.25});
    },
    playReaction(direction = 'front') {
      // Do not restart a reaction that is already playing: hits can arrive at
      // shorter intervals than a full reaction clip and otherwise starve gait.
      if (actionSequence && String(currentAction || '').startsWith('hit_')) return false;
      const id = REACTION_ANIMATIONS.includes('hit_' + direction) ? 'hit_' + direction : 'hit_front';
      // Show a brief impact, then let movement reclaim the mixer even if the
      // authored reaction clip is longer than the player's invulnerability gap.
      return playAction(id, { fade: 0.08, interruptOnMovement: true, interruptDelay: 0.24 });
    },
    setHorusAvatarActive,
    updateHorusAvatar,
    get isHorusAvatarActive() { return horusAvatarActive; },
    canFitHorusReview(zone,platforms){const p=root.position; return allowHorusAvatar&&horusCeiling(zone,p.x,p.y,p.z,platforms)-p.y>=1.90;},
    ensureHorusVisual:horusVisual.ensureReady,
    get horusVisual(){return {...horusVisual.diagnostic,fit:THREE.MathUtils.smoothstep(horusAvatarWeight,0,.86),reveal:reviewReveal,height:reviewHeight}},
    setInjured(value) {
      const next = Boolean(value);
      if (next === injured) return;
      injured = next;
      if (!jumping && !actionSequence) restoreLocomotion();
    },
    get isInjured() { return injured; },
    get movementMultiplier() { return injured ? (limpClip ? WOUNDED_SPEED : 0.76) : 1; },
    setCastingHandPose,
    setCastingBodyPose,
    captureCastingGuardPose,
    setCastingGuardPose,
    getHandWorldPosition(side = 'Right', target = new THREE.Vector3()) {
      const hand = handBone(side);
      hero.scene.updateMatrixWorld(true);
      if (hand) return hand.getWorldPosition(target);
      return root.localToWorld(target.set(side === 'Right' ? 0.34 : -0.34, 1.34, 0.22));
    },
    beginElementalMotion,stopElementalMotion,setElementalBalance,
    get isElementalBalancing(){return elementalBalancing;},
    get elementalMotionStatus(){return elementalMotion?{id:elementalMotion.id,released:elementalMotion.released,age:elementalQuake?.status().running?elementalQuake.status().age:elementalMotion.age}:null;},
    setElementalVisualLift(value){elementalLift=Number.isFinite(value)?Math.max(0,Math.min(.5,value)):0;},
    getCastPalmPosition(side = 'Right', target = new THREE.Vector3()){return getCastPalm(side,target);},
    getStaffGripPosition(target = new THREE.Vector3()){return staffGrip.center(target);},
    getHandWorldQuaternion(side = 'Right', target = new THREE.Quaternion()) {
      const hand = handBone(side);
      hero.scene.updateMatrixWorld(true);
      if (hand) return hand.getWorldQuaternion(target);
      return root.getWorldQuaternion(target);
    },
    faceTarget(target) {
      if (!target || disposed) return;
      const direction = target.clone().sub(root.position).setY(0);
      if (direction.lengthSq() < 0.0001) return;
      root.rotation.y = Math.atan2(-direction.x, -direction.z);
      root.rotation.x = 0;
      root.rotation.z = 0;
    },
    getForward(target = new THREE.Vector3()) {
      return target.set(0, 0, -1).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion())).normalize();
    },
    lookAt(target, options) {
      if (!disposed && typeof hero.lookAt === 'function') hero.lookAt(target, options);
    },
    setExpression(expression, amount) {
      if (!disposed && typeof hero.setExpression === 'function') hero.setExpression(expression, amount);
    },
    height: hero.height || 1.75,
    characterName,
    locomotionName: characterName + ' · Ara 3D · Cinematic',
    availableActions: [...AVAILABLE_CINEMATIC_ANIMATIONS, ...PACK_ACTION_ANIMATIONS],
    get action() { return currentAction; },
    accessoryAttachment: accessories?.attachment || 'none',
    setHorusFistGuard(on){horusFistGuardOn=!!on;},
    get stairMotion(){return stairGait.snapshot();},
    get jumpMotion(){const a=jumpSequence?.action;return {jumping,phase:jumpPhase,stage:jumpStage,doubleReady:!!airFlip,clip:a?.getClip()?.name,t:a?.time,duration:a?.getClip()?.duration,native:!!normalTakeoff,y:root.position.y};},
    updateFallback(dt, speed, stair,{duelActive=false}={}) {
      restoreElementalLift();elementalQuake?.restore();elementalBrace?.restore();
      guardianPlace.restore();stairGait.restore();horusFistGuard.restore();
      if (disposed) return;
      clearStabGround();clearKhopeshPose();amaxMotion.restore();
      movementSpeed = speed;duelReady=Boolean(duelActive);
      // Only change ordinary grounded idle. Cross-fade the visible bone pose
      // while leaving every authored action, stair pose and equipped grip alone.
      if(!jumping&&!sitting&&!actionSequence&&!currentAction&&!stair&&speed<.15&&!protectionPoseActive&&!castingGuardPoseActive&&!amaxMotion.active&&!guardianPlace.active&&!elementalMotion&&activeIdleId!==chooseIdle()){
        const bones=[];hero.scene.traverse(b=>{if(b.isBone)bones.push([b,b.quaternion.clone(),b.position.clone()]);});
        idleTransition=heldCombatItem?null:{bones,age:0};restoreLocomotion();
      }
      if(jumping||sitting||actionSequence||currentAction||stair||speed>.25||protectionPoseActive||amaxMotion.active||guardianPlace.active)idleTransition=null;
      // Reactions and gestures have a short authored grace period, then movement
      // can cancel them so repeated incoming hits never lock the locomotion.
      if (actionSequence) {
        actionElapsed += dt;
        // Preserve the four authored swing peaks at native speed, then gently
        // accelerate only their long closing recovery. No key is truncated.
        if(heldCombatItem==='staff'&&currentAction===CARTER_MOVE_CLIPS.swordHeavyCombo&&actionSequence.action)
          actionSequence.action.setEffectiveTimeScale(1+.35*THREE.MathUtils.smoothstep(actionElapsed,2.76,3.02));
      }
      if (actionSequence && speed > 0.25 && actionInterruptOnMovement && actionElapsed >= actionInterruptDelay) {
        cancelAction();
        restoreLocomotion();
      }
      if (!jumping && !actionSequence) locomotion.speed = speed;
      removeCastingBodyOffsets();
      clearProtectionArm();
      mixer.update(dt);
      if(idleTransition){
        idleTransition.age+=dt;const weight=1-THREE.MathUtils.smoothstep(idleTransition.age,0,.24);
        for(const [bone,q,p] of idleTransition.bones){bone.quaternion.slerp(q,weight);bone.position.lerp(p,weight);}
        if(weight<.001)idleTransition=null;
      }
      if (previousJumpAction && (landingBlendRemaining -= dt) <= 0){
        previousJumpAction.stop();
        previousJumpAction = null;
      }
      hero.update(dt);
      if (castingGuardPoseActive) {
        for (const entry of castingGuardPose) {
          entry.bone.quaternion.copy(entry.quaternion);
          entry.bone.position.copy(entry.position);
        }
      }
      // The movement root is yaw-only; no animation or camera-relative turn may
      // leave a residual pitch/roll after strafing or sprinting.
      root.rotation.x = 0;
      root.rotation.z = 0;
      updateCastingBodyPose(dt);
      if (castingHandPose) applyCastingHandPose();
      updateProtectionArm();
      const beforeStab=amaxMotion.status();
      if(!stabSoles&&!jumping&&!sitting&&beforeStab?.mode==='ember'&&beforeStab.staff)stabSoles=createSoleContact(THREE,hero.scene);
      if(sitting||currentAction||protectionPoseActive)amaxMotion.stop();else amaxMotion.apply(dt,{recoverIntoMovement:duelActive&&speed>.15});
      // Original stance rotations remain intact; correct only visible sole height on the real ground.
      const stab=amaxMotion.status();
      const nativeIdleGround=(nativeMotion||Boolean(creatorAppearance))&&!jumping&&!sitting&&!actionSequence&&!currentAction&&!stair&&speed<.1&&!protectionPoseActive&&!amaxMotion.active&&!guardianPlace.active&&!castingGuardPoseActive&&!castingBodyPose&&!castingHandPose&&[NATURAL_IDLE_A,NATURAL_IDLE_B].includes(activeIdleId);
      if(nativeIdleGround&&!stabSoles)stabSoles=createSoleContact(THREE,hero.scene);
      if(stabSoles&&!jumping&&!sitting&&(nativeIdleGround||(stab?.mode==='ember'&&stab.staff)||currentAction===STAFF_JAVELIN_ID)){stabGroundBase=hero.scene.position.y;hero.scene.position.y+=stabSoles.correction(.35);hero.scene.updateWorldMatrix(true,true);}
      if(!actionSequence&&!jumping&&!sitting)stairGait.apply(dt,{support:stair,speed,upperBody:!heldCombatItem});else stairGait.reset();
      horusFistGuard.apply(horusFistGuardOn,dt,speed,!actionSequence&&!jumping&&!sitting&&!protectionPoseActive&&!amaxMotion.active);
      setKhopeshIdleGrip(speed,dt);
      if(guardianPlace.active){if(sitting||jumping||currentAction||protectionPoseActive)guardianPlace.stop();else guardianPlace.apply(dt);}
      applyElementalMotion(dt);
      if(elementalBalancing&&!jumping&&!sitting&&!currentAction&&!protectionPoseActive){elementalBraceAge+=dt;elementalBrace?.apply(elementalBraceAge);}
      if(elementalLift>0&&!jumping&&!sitting&&!elementalMotion){elementalLiftBase=hero.scene.position.y;hero.scene.position.y+=elementalLift;hero.scene.updateWorldMatrix(true,true);}
      accessories?.update(dt, movementSpeed);
    },
    resetFallback() {
      stopElementalMotion();restoreElementalLift();elementalBrace?.restore();elementalLift=0;elementalBalancing=false;elementalBraceAge=0;
      guardianPlace.stop();
      idleTransition=null;stairGait.reset();clearStabGround();
      if (disposed) return;
      amaxMotion.stop();
      if (jumping) {
        stopJumpTracks();
        jumping = false;
      }
      cancelAction();
      castingBodyPose = false;
      castingBodyWeight = 0;
      protectionPoseActive = false;
      protectionPoseWeight=0;
      clearProtectionArm();
      setCastingGuardPose(false);
      removeCastingBodyOffsets();
      movementSpeed = 0;
      locomotion.speed = 0;
      root.rotation.set(0, 0, 0);
      restoreLocomotion();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      stopElementalMotion();restoreElementalLift();
      castingHandPose = false;
      castingBodyPose = false;
      protectionPoseActive = false;
      protectionPoseWeight=0;
      clearProtectionArm();
      setCastingGuardPose(false);
      setHorusAvatarActive(false);
      horusAvatarRoot.visible = false;
      horusAvatarBodyMaterial.dispose();
      horusAvatarHeadMaterial.dispose();
      horusAvatarEyeMaterial.dispose();
      removeCastingBodyOffsets();
      stopJumpTracks();
      clearActionListener();
      actionSequence?.stop();
      jumpSequence = null;
      actionSequence = null;
      mixer.stopAllAction();
      accessories?.dispose();
      creatorUniform?.dispose();
      hero.dispose();
      root.removeFromParent();
    }
  };

  onModeChange(state.locomotionName);
  return state;
}
