import {createTrainingHawi} from './training-hawi.mjs?v=solo-recovery-dec28';
import {createQuakeCameraTremor} from './quake-camera-tremor.mjs?v=approved-20261227-01';
import {FIRE_SPECIALS,createFireSpecials} from './fire-specials.mjs?v=solo-recovery-dec28';
import {createFireSpecialVfx} from './fire-special-vfx.mjs?v=solo-recovery-dec28';
import {ELEMENTAL_SPELLS,createElementalSpecials} from './elemental-specials.mjs?v=solo-recovery-dec28';
import {createWaterSpecialVfx,isWaterSpell} from './water-special-vfx.mjs?v=solo-recovery-dec28';
import {createElementalSpecialVfx} from './elemental-special-vfx.mjs?v=solo-recovery-dec28';
import {classAllowsEquipment} from './custom-player-save.mjs?v=solo-recovery-dec28';
import {selectedPlayer,profileCanCast,profileItemAction} from './player-profiles.mjs?v=solo-recovery-dec28';
import {installIOSSharedTextureSources} from './ios-shared-texture-sources.mjs?v=approved-20261227-01';
import {createIOSDormantActorReclaimer} from './ios-dormant-actors.mjs?v=approved-20261227-01';
import {reclaimOpenVfxSpellAtlases,openVfxAtlasStatus} from './openvfx-charge-embers.mjs?v=approved-20261227-01';
import {createSpellImpactResidue,amaxExposure} from './spell-impact-residue.mjs?v=approved-20261227-01';
import {createTrainingFractures} from './training-fracture.mjs?v=approved-20261227-01';
import {createAmaxImpactFeedback} from './amax-impact-feedback.mjs?v=approved-20261227-01';
import {createHawiPulseVfx} from './hawi-pulse-vfx.mjs?v=solo-recovery-dec28';
import {createDuelCameraFeedback} from './duel-camera-feedback.mjs?v=approved-20261227-01';
import {createExplorationHud} from './exploration-hud.mjs?v=approved-20261227-01';
import {mobileRoomCandidates,roomReadyForEntry,createIOSRoomReclaimer} from './ios-room-budget.mjs?v=approved-20261227-01';
import {createDuelHud} from './duel-hud.mjs?v=solo-recovery-dec28';
import {createLivedInDressing} from './house-lived-in-props.mjs?v=approved-20261227-01';
import {HALL_HQ as plan} from './hall-hq-plan.mjs?v=approved-20261227-01';
import {freakLaunchProfile} from './freak-launch-profile.mjs?v=approved-20261227-01';
import {createStableRenderLights} from './stable-render-lights.mjs?v=solo-recovery-dec28';
import {createSpellGpuWarmup} from './spell-gpu-warmup.mjs?v=solo-recovery-dec28';
import {collectIOSDrawables,collectIOSSkinnedTextures,createIOSDockWarmup,withIOSLocalLights} from './ios-dock-warmup.mjs?v=approved-20261227-01';
import {iosVisibleDistance,simplifyIOSTransmission} from './ios-gpu-budget.mjs?v=approved-20261227-01';
import {createIOSMobileQuality,iosQualityRatio,iosQualityCeiling} from './ios-mobile-quality.mjs?v=approved-20261227-01';
import {createIOSFrameGate,createIOSEntryGate} from './ios-entry.mjs?v=approved-20261227-01';
import {clearGuardianLane} from './guardian-lane.mjs?v=approved-20261227-01';
import {FREAK_ROOF_BERTH} from './freak-roof-berth.mjs?v=approved-20261227-01';
import {stairBelow} from './stair-gait.mjs?v=approved-20261227-01';
import {createVoicePreview} from './voice-preview.mjs?v=approved-20261227-01';
import {grimoireEntries} from './grimoire-layout.mjs?v=solo-recovery-dec28';
import {createHorusFists,FIST_RANGE} from './horus-fists.mjs?v=approved-20261227-01';
import {createWardShabtiAide} from './ward-shabti-aide.mjs?v=solo-recovery-dec28';
import {createWaxGuardian} from './wax-guardian.mjs?v=approved-20261227-01';
import {createDuelRecovery} from './duel-recovery.mjs?v=approved-20261227-01';
import { installPhysicalHouseAdditions, TRAINING_NEW_OPENINGS, FREAK_SHELTER, INFIRMARY_RECOVERY } from './physical-house-additions.mjs?v=approved-20261227-01';
import {formalVictoryShot} from './formal-duel-camera.mjs?v=approved-20261227-01';
import {createFormalDuel} from './formal-duel.mjs?v=solo-recovery-dec28';
import {knownDuelClass} from './duel-versus-class.mjs?v=approved-20261227-01';
import {createFormalDuelView} from './formal-duel-view.mjs?v=direct-vs-fix-dec28c';
import {createExhibitionView} from './resident-exhibition-view.mjs?v=approved-20261227-01';
import {drawHouseRouteMap} from './house-route-map.mjs?v=approved-20261227-01';
import {createInteriorLightContinuity} from './interior-light-continuity.mjs?v=approved-20261227-01';
import {createVeilStealth} from './veil-stealth.mjs?v=approved-20261227-01';
import {createVeilRefraction} from './veil-refraction.mjs?v=approved-20261227-01';
import {mountKhufuMarker} from './khufu-marker.mjs?v=approved-20261227-01';
import {exteriorFlightFog} from './exterior-flight-altitude.mjs?v=approved-20261227-01';
import {NYC_LIMITS,NYC_FALCON_LIMITS,NYC_COLLISIONS,clearNYCFalcon,collectFalconWaterfrontSolids,createNYCFlyover,clampNYCCamera} from './nyc-flyover.mjs?v=approved-20261227-01';
import { createDivineWords, DIVINE_WORDS } from './divine-words.mjs?v=solo-recovery-dec28';
import {BEDROOM_WING,bedroomWingLabel,buildBedroomWing} from './bedroom-wing.mjs?v=approved-20261227-01';
import { installRoofHouseWalkway, roofHouseProximity } from './roof-house-walkway.mjs?v=approved-20261227-01';
import { HALL_TRAINING_WALKWAY, installHallTrainingWalkway, matchTrainingThreshold } from './hall-training-walkway.mjs?v=approved-20261227-01';
import { manhattanFlightMapPoint,prepareManhattanFlightSector } from './manhattan-flight-sector.mjs?v=approved-20261227-01';
import * as THREE from 'three';
import {createApprovedManhattanDistrict,MANHATTAN_CITY_SOLIDS} from './manhattan-approved-district.js?v=approved-20261227-01';
import { createTrainingLook } from './training-look.mjs?v=approved-20261227-01';
import { repairLineClear } from './hi-nehm-demo.js?v=approved-20261227-01';
import { attachRoomRetry, createRoomEntryJournal } from './room-entry-journal.js?v=approved-20261227-01';
import {createCarterFalconSpell} from './carter-falcon-spell.js?v=approved-20261227-01';
import {createSadieKiteSpell} from './sadie-kite-spell.js?v=approved-20261227-01';
import {createStaffGiantKite} from './staff-giant-kite.js?v=approved-20261227-01';
import { renderWithOccludedBridge } from './training-view-culling.js?v=approved-20261227-01';
import { applyRenderPixelRatio, CONTEXT_RECOVERY_PIXEL_RATIO, createAdaptiveResolution } from './adaptive-resolution.js?v=approved-20261227-01';
import { createHousePopulation } from './house-population.js?v=solo-recovery-dec28';
import {createMuffinCompanion} from './muffin-companion.js?v=approved-20261227-01';
import { buildWorld } from './world.js?v=approved-20261227-01';
import {createHouseAudio,createFootfalls,surfaceFor,inAir} from './house-audio.mjs?v=approved-20261227-01';
import {createFreakAudio} from './freak-audio.mjs?v=approved-20261227-01';
import {createCombatSound} from './combat-audio.mjs?v=approved-20261227-01';
import { buildExterior } from './exterior.js?v=approved-20261227-01';
import { HALL_DISTANT_FEATURE } from './static-scenery-batches.mjs?v=approved-20261227-01';
import { buildWaterfrontEnvironment } from './waterfront-environment.js?v=approved-20261227-01';
import { installWilliamsburgFlightSector, waterfrontLanding } from './williamsburg-flight-sector.mjs?v=approved-20261227-01';
import { installWilliamsburgWalkPilot } from './williamsburg-walk-pilot.js?v=approved-20261227-01';
import { createVisibilityStreaming } from './visibility-streaming.js?v=approved-20261227-01';
import { buildInteriorDetailSteps } from './interior-details.js?v=approved-20261227-01';
import { buildLibrarySteps } from './library.js?v=solo-recovery-dec28';
import { addRoomPlaque } from './room-wayfinding.js?v=approved-20261227-01';
import { buildLibraryApproach } from './library-approach.js?v=approved-20261227-01';
import { buildGrandSalonSteps } from './grand-salon.js?v=approved-20261227-01';
import { buildTrainingRoomSteps } from './training-room.js?v=solo-recovery-dec28';
import { createPlayerVitals } from './player-vitals.js?v=approved-20261227-01';
import { buildBedroomSteps } from './bedroom.js?v=approved-20261227-01';
import { createInventory } from './inventory.js?v=solo-recovery-dec28';
import { createStaffLeopard } from './staff-leopard.js?v=approved-20261227-01';
import { createFreakCompanion } from './freak-bot.js?v=approved-20261227-01';
import { buildFreakPapyrusBoat } from './freak-papyrus-boat.js?v=approved-20261227-01';
import { createFreakRiverPilot } from './freak-river-pilot.js?v=approved-20261227-01';
import { createMagicSystem } from './magic-system.js?v=approved-20261227-01';
import { createSpellProps } from './spell-props.js?v=approved-20261227-01';
import { createProtectionSystem } from './protection-system.js?v=approved-20261227-01';
import { createCharacter,loadCarterResidentSource } from './character.js?v=approved-20261227-01';
import {duelStaffReady,duelStaffHint,requiresDuelStaff} from './duel-staff-rules.mjs?v=approved-20261227-01';
import {duelCastBraced} from './shoulder-camera.mjs?v=approved-20261227-01';
import { createThirdPersonController } from './third-person.js?v=approved-20261227-01';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';



const player=selectedPlayer(window.__brooklynSelectedActor);
const playerName=player.name,playerShort=player.shortName;
const birdLabel=player.birdForm==='kite'?'Milhafre':'Falcão',staffFormLabel=player.staffSummon==='giant-kite'?'milhafre':'leopardo';
document.body.dataset.playerCharacter=player.id;
document.body.dataset.playerClass=player.classId??player.mageClass??'legacy';
if(player.elementId)document.body.dataset.playerElement=player.elementId;
let falconSpell=null;
let waltPilot=null;
let divineWords=null;
let optionalWorkHeld=false;
const canvas=document.getElementById('scene');
// Continuous routes are the normal game. Keep the old layout as an explicit
// troubleshooting escape hatch without changing the saved location or shortcuts.
const walkableHouseEnabled = new URLSearchParams(location.search).get('walkableHouse') !== '0';
const freakRoofBoat=walkableHouseEnabled&&new URLSearchParams(location.search).get('freakNative')!=='0'&&new URLSearchParams(location.search).get('freakRoofBoat')!=='0';
const bedroomWingPilot=walkableHouseEnabled&&new URLSearchParams(location.search).get('bedroomWing')!=='0';
const isTouchDevice = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 820;
// The balanced profile avoids large SSAO/bloom/shadow buffers by default.
// The original cinematic rendering remains an explicit desktop opt-in.
// Explicit opt-out is for inspection only; no automatic upgrade/reload.
const lightHall=isTouchDevice && new URLSearchParams(location.search).get('hall')!=='full';
const cinematicQuality = !isTouchDevice && new URLSearchParams(location.search).get('quality') === 'high';
let graphicsDegraded = false;
let graphicsContextLost = false;
const appleTouch = isTouchDevice && (/iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (/Macintosh/i.test(navigator.userAgent)&&navigator.maxTouchPoints>1));
const iosSharedTextureStats=appleTouch?installIOSSharedTextureSources(THREE):null;
const iosFrameGate=appleTouch?createIOSFrameGate():null;
const iosLite=new URLSearchParams(location.search).get('leve')==='1';
const qualityPreference=new URLSearchParams(location.search).get('quality');
// A process kill while trying a larger buffer must never trigger the same
// high-tier allocation immediately on the next load in that browser tab.
const iosHighTrialKey='brooklyn.ios-render-high-trial';
let iosRestartGuard=false;
if(appleTouch){try{iosRestartGuard=sessionStorage.getItem(iosHighTrialKey)==='1';}catch{}}
const iosQuality=appleTouch?createIOSMobileQuality({restartGuard:iosRestartGuard,preference:qualityPreference==='high'?'high':qualityPreference==='balanced'?'balanced':'auto'}):null;
let iosQualityDirty=false,iosAppliedRenderProfile='ios-entry';
const iosEntryGate=appleTouch?createIOSEntryGate():null;
let iosWarmup=null,iosLightBudget=null;
let iosRoomWarm=null;const iosRoomPrepared=new Set(['dock']);
let iosRoomReclaimer=null,iosActorReclaimer=null;
const markIOS=stage=>window.brooklynMarkEntry?.(stage);
if(appleTouch)markIOS('Preparando a cena 3D');
const mobileResolution = isTouchDevice && !appleTouch ? createAdaptiveResolution({initialTier:'fallback'}) : null;
// A persistent breadcrumb distinguishes a browser/process restart from a JS exception.
let entryStorage;
try { entryStorage = window.sessionStorage; } catch {}
const roomEntry = createRoomEntryJournal(entryStorage);
window.brooklynLastRoom = () => ({ previous:roomEntry.previous, current:roomEntry.latest() });
const trainingKey = 'brooklyn.training.entry';
let previousTrainingEntry = null;
try {
  previousTrainingEntry = JSON.parse(sessionStorage.getItem(trainingKey) || 'null');
  if (previousTrainingEntry?.active) sessionStorage.setItem('brooklyn.training.recovery', '1');
  if (new URLSearchParams(location.search).get('museum') === 'on') {
    sessionStorage.removeItem('brooklyn.training.recovery');
  }
} catch {}
function trainingBreadcrumb(stage, detail = '') {
  try {
    sessionStorage.setItem(trainingKey, JSON.stringify({active:true,stage,detail,at:Date.now(),
      asset:sessionStorage.getItem('brooklyn.training.asset')}));
  } catch {}
}
window.brooklynLastTrainingFailure = () => previousTrainingEntry;
window.addEventListener('error', event => {
  if (activeRoomName === 'training') trainingBreadcrumb('javascript-error', String(event.message || 'unknown'));
  if (event.message && document.documentElement.dataset.appReady === 'true') {
    roomEntry.record(roomEntry.latest()?.stage === 'building-room' ? roomEntry.latest().room : activeRoomName,
      'javascript-error', event.message);
  }
});
window.addEventListener('unhandledrejection', event => {
  if (activeRoomName === 'training') trainingBreadcrumb('promise-rejection', String(event.reason));
  if (document.documentElement.dataset.appReady === 'true') {
    roomEntry.record(activeRoomName, 'promise-rejection', event.reason);
  }
});
const applySceneResolution = () => {
  const changed=applyRenderPixelRatio(renderer, window.devicePixelRatio,
    appleTouch ? iosQualityRatio(iosQuality.tier,window.innerWidth,window.innerHeight,window.devicePixelRatio,{lite:iosLite||graphicsDegraded}) : graphicsDegraded ? CONTEXT_RECOVERY_PIXEL_RATIO : mobileResolution?.cap ?? (cinematicQuality ? 1.35 : 1));
  if(appleTouch)iosAppliedRenderProfile=iosLite?'ios-lite':iosQuality.tier;
  return changed;
};
// iPhones/iPads have a tighter GPU memory budget than desktop browsers.
// Render the same scene directly on touch devices, at a capped resolution,
// without allocating the full-screen post-processing render targets.
function holdIOSQuality(reason){if(iosQuality?.hold(reason))iosQualityDirty=true;}
function recordIOSQualityTrial(){
 if(!iosQuality)return;
 try{
  // Keep the breadcrumb through a restart-guarded page; a deliberate
  // navigation/pagehide below clears it for the next ordinary session.
  if(iosRestartGuard)return;
  const raised=!graphicsDegraded&&!iosLite&&iosQualityRatio(iosQuality.tier,innerWidth,innerHeight,devicePixelRatio)>iosQualityRatio('ios-clarity',innerWidth,innerHeight,devicePixelRatio)+.001;
  if(raised)sessionStorage.setItem(iosHighTrialKey,'1');else sessionStorage.removeItem(iosHighTrialKey);
 }catch{}
}
function flushIOSQuality(){
 if(iosQualityDirty&&!graphicsContextLost){iosQualityDirty=false;recordIOSQualityTrial();applySceneResolution();}
}
if(appleTouch)window.addEventListener('pagehide',()=>{try{sessionStorage.removeItem(iosHighTrialKey);}catch{}});
let renderer;
try {
  const attrs={alpha:false,depth:true,stencil:false,antialias:false,
    preserveDrawingBuffer:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:false};
  const context=appleTouch?canvas.getContext('webgl2',attrs):undefined;
  if(appleTouch&&!context)throw new Error('Contexto WebGL2 não disponível.');
  if(appleTouch)markIOS('Motor 3D iniciado');
  renderer=new THREE.WebGLRenderer({
    canvas,context,...(appleTouch?attrs:{}),
    antialias:cinematicQuality,
    powerPreference:appleTouch?'low-power':cinematicQuality?'high-performance':'default',
    // WebGL2 highp keeps distant geometry, lighting and procedural patterns stable.
    // mediump quantises world positions at the scale of our city and can
    // overflow squared distances. No extra render target or geometry.
    precision:'highp'
  });
} catch (cause) {
  throw Object.assign(new Error('Contexto WebGL indisponível.',{cause}),{code:'BROOKLYN_WEBGL_UNAVAILABLE'});
}
applySceneResolution();
renderer.setSize(window.innerWidth,window.innerHeight);
renderer.shadowMap.enabled=cinematicQuality;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x83949a);scene.fog=new THREE.FogExp2(0x87979a,.0048);
const camera=new THREE.PerspectiveCamera(window.innerHeight > window.innerWidth ? 70 : 58,window.innerWidth/window.innerHeight,appleTouch?.18:.1,appleTouch?iosVisibleDistance(false):1200);
const hawiPulseVfx=createHawiPulseVfx({T:THREE,root:scene,camera,mobile:isTouchDevice});
const duelImpactOverlay=document.createElement('div');duelImpactOverlay.setAttribute('aria-hidden','true');
duelImpactOverlay.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:18;opacity:0;background:linear-gradient(0deg,transparent 0%,rgba(255,255,255,.7) 19%,transparent 22%,transparent 43%,rgba(255,255,255,.92) 46%,transparent 49%,transparent 78%,rgba(255,255,255,.55) 80%,transparent 84%),radial-gradient(ellipse at center,transparent 35%,rgba(255,255,255,.7) 100%)';
document.body.appendChild(duelImpactOverlay);
const quakeCameraTremor=createQuakeCameraTremor({camera,reducedMotion:()=>matchMedia('(prefers-reduced-motion: reduce)').matches});
const duelCameraFeedback=createDuelCameraFeedback({T:THREE,camera,touch:matchMedia('(pointer:coarse)').matches,reduced:()=>matchMedia('(prefers-reduced-motion: reduce)').matches,overlay:duelImpactOverlay});


camera.rotation.order='YXZ';

// Desktop keeps the cinematic post-processing stack. Mobile renders directly
// to the canvas to avoid multiple full-resolution GPU render targets.
let composer = null;
if (cinematicQuality) {
  composer = new EffectComposer(renderer);
  composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.12));
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  const ssaoPass = new SSAOPass(scene, camera, window.innerWidth, window.innerHeight);
  ssaoPass.kernelRadius = 8;
  ssaoPass.minDistance = 0.004;
  ssaoPass.maxDistance = 0.075;
  composer.addPass(ssaoPass);
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight), 0.24, 0.28, 0.84
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
}
const hemi=new THREE.HemisphereLight(0xd2e0e1,0x4a382b,1.8);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffd7a0,2.35);sun.position.set(-42,58,35);sun.castShadow=cinematicQuality;sun.shadow.mapSize.set(isTouchDevice?512:2048,isTouchDevice?512:2048);sun.shadow.camera.left=-90;sun.shadow.camera.right=90;sun.shadow.camera.top=90;sun.shadow.camera.bottom=-90;sun.shadow.bias=-.00025;scene.add(sun);
const fill=new THREE.DirectionalLight(0x9dbbc7,.78);fill.position.set(50,24,-40);scene.add(fill);
const clock=new THREE.Clock();
const colliders=[];const animated=[];const clickable=[];const interactables=[];
function texCanvas(draw,w=512,h=512,repeatX=1,repeatY=1){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeatX,repeatY);t.anisotropy=8;return t}
function noise(g,w,h,count,color,alpha){g.save();g.globalAlpha=alpha;for(let i=0;i<count;i++){g.fillStyle=color;const s=Math.random()*2+0.3;g.fillRect(Math.random()*w,Math.random()*h,s,s)}g.restore()}
const limestone=texCanvas((g,w,h)=>{g.fillStyle='#b8aa8d';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=84){for(let x=0;x<w;x+=128){g.fillStyle=['#c8b99a','#b9aa8b','#a99a7d','#c0b293'][Math.floor(Math.random()*4)];g.fillRect(x+(Math.random()*12),y+2,125,80);g.strokeStyle='#8d806b';g.globalAlpha=.28;g.strokeRect(x,y,126,82);g.globalAlpha=1}}noise(g,w,h,6000,'#514a3d',.10)},512,512,2.2,2);
const brick=texCanvas((g,w,h)=>{g.fillStyle='#554740';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=34){let offset=(Math.floor(y/34)%2)*42;for(let x=-42;x<w;x+=84){g.fillStyle=['#724b3c','#825744','#65463a','#91614a'][Math.floor(Math.random()*4)];g.fillRect(x+offset+1,y+1,81,31);g.fillStyle='#b18468';g.globalAlpha=.18;g.fillRect(x+offset+4,y+4,74,2);g.globalAlpha=1}}noise(g,w,h,4500,'#201c1a',.12)},512,512,3,2);
const concrete=texCanvas((g,w,h)=>{g.fillStyle='#696b65';g.fillRect(0,0,w,h);noise(g,w,h,9500,'#d0c6b3',.14);for(let i=0;i<30;i++){g.strokeStyle='#343936';g.globalAlpha=.18;g.beginPath();g.moveTo(Math.random()*w,Math.random()*h);g.lineTo(Math.random()*w,Math.random()*h);g.stroke()}g.globalAlpha=1},512,512,3,3);
const cedar=texCanvas((g,w,h)=>{g.fillStyle='#503322';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=42){g.fillStyle=['#71462e','#805037','#5a3828'][Math.floor(Math.random()*3)];g.fillRect(0,y,w,39);g.strokeStyle='#2c211b';g.strokeRect(0,y,w,39);for(let x=0;x<w;x+=120){g.fillStyle='#291d17';g.fillRect(x+3,y+8,3,3)}}for(let i=0;i<65;i++){g.strokeStyle='#3a2418';g.globalAlpha=.24;g.beginPath();let x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);g.bezierCurveTo(x+50,y-5,x+90,y+7,x+150,y);g.stroke()}g.globalAlpha=1},512,512,2,2);
const rust=texCanvas((g,w,h)=>{g.fillStyle='#383d3d';g.fillRect(0,0,w,h);for(let i=0;i<250;i++){g.fillStyle=['#844b30','#a46d45','#4f514b','#b28a5c'][Math.floor(Math.random()*4)];g.globalAlpha=Math.random()*.38;g.beginPath();g.arc(Math.random()*w,Math.random()*h,Math.random()*22+2,0,Math.PI*2);g.fill()}g.globalAlpha=1;noise(g,w,h,6000,'#e0c4a0',.07)},512,512,2,2);
const wood=texCanvas((g,w,h)=>{g.fillStyle='#624631';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=48){g.fillStyle=x%96?'#73543b':'#503927';g.fillRect(x,0,45,h);g.strokeStyle='#302219';g.globalAlpha=.45;g.strokeRect(x,0,45,h);for(let i=0;i<16;i++){g.strokeStyle='#b48a5b';g.globalAlpha=.12;g.beginPath();g.moveTo(x+Math.random()*44,0);g.lineTo(x+Math.random()*44,h);g.stroke()}}g.globalAlpha=1},512,512,2,2);
const rugTex=texCanvas((g,w,h)=>{g.fillStyle='#26231e';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=28){for(let x=0;x<w;x+=28){g.fillStyle=((x+y)/28)%2?'#8e6e43':'#3d453b';g.fillRect(x+1,y+1,26,26);g.strokeStyle='#c0a170';g.lineWidth=2;g.strokeRect(x+5,y+5,18,18);g.fillStyle='#bea16a';g.beginPath();g.arc(x+14,y+14,3,0,Math.PI*2);g.fill()}}},512,512,2,1);
const metal=new THREE.MeshStandardMaterial({color:0x596264,metalness:.82,roughness:.38,map:rust});
const gold=new THREE.MeshStandardMaterial({color:0xb99656,metalness:.72,roughness:.3});
const stone=new THREE.MeshStandardMaterial({color:0xc3b293,map:limestone,roughness:.9});
const brickMat=new THREE.MeshStandardMaterial({color:0xa0836e,map:brick,roughness:.94});
const darkBrick=new THREE.MeshStandardMaterial({color:0x6a6259,map:concrete,roughness:1});
const woodMat=new THREE.MeshStandardMaterial({color:0xb28b61,map:wood,roughness:.84});
const cedarMat=new THREE.MeshStandardMaterial({color:0x9d6b43,map:cedar,roughness:.82});
const glass=new THREE.MeshPhysicalMaterial({color:0x9bb4bd,metalness:.15,roughness:.12,transmission:.28,transparent:true,opacity:.55,side:THREE.DoubleSide});
const darkGlass=new THREE.MeshStandardMaterial({color:0x19272d,metalness:.35,roughness:.22,emissive:0x101b20,emissiveIntensity:.6});
const wallPaint=new THREE.MeshStandardMaterial({color:0x25282a,roughness:.9});
const plaster=new THREE.MeshStandardMaterial({color:0x9e927c,roughness:.95});
function box(name,pos,size,mat,collide=false,cast=true){const m=new THREE.Mesh(new THREE.BoxGeometry(size[0],size[1],size[2]),mat);m.name=name;m.position.set(...pos);m.castShadow=cast;m.receiveShadow=true;scene.add(m);if(collide)colliders.push({minX:pos[0]-size[0]/2,maxX:pos[0]+size[0]/2,minZ:pos[2]-size[2]/2,maxZ:pos[2]+size[2]/2,minY:pos[1]-size[1]/2,maxY:pos[1]+size[1]/2});return m}
function cyl(name,pos,r1,r2,h,mat,segments=24,collide=false){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),mat);m.name=name;m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;scene.add(m);if(collide)colliders.push({minX:pos[0]-r1,maxX:pos[0]+r1,minZ:pos[2]-r1,maxZ:pos[2]+r1,minY:pos[1]-h/2,maxY:pos[1]+h/2});return m}
function line(points,mat,r=.06){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(24,points.length*5),r,6,false),mat);scene.add(mesh);return mesh}
function canvasSign(text,color='#d2b276'){const t=texCanvas((g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='rgba(8,15,16,.86)';g.fillRect(0,0,w,h);g.strokeStyle=color;g.lineWidth=5;g.strokeRect(8,8,w-16,h-16);g.fillStyle=color;g.textAlign='center';g.font='bold 34px Cinzel,serif';g.fillText(text,w/2,h/2+12)},512,128);return new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.DoubleSide})}
function glyphPanel(x,y,z,rotY=0,scale=1){const c=document.createElement('canvas');c.width=256;c.height=512;const g=c.getContext('2d');g.clearRect(0,0,256,512);g.fillStyle='#b08b4f';g.globalAlpha=.9;for(let i=0;i<11;i++){let yy=18+i*43;g.strokeStyle='#c9a568';g.lineWidth=3;g.beginPath();g.moveTo(16,yy+4);g.lineTo(240,yy+4);g.stroke();g.font='30px serif';g.fillText(['𓂀','𓇳','𓆣','𓅓','𓊹','𓈖','𓉐','𓃭'][i%8],24,yy+35);g.fillText(['𓋹','𓆑','𓏏','𓄿','𓊖','𓎛'][i%6],112,yy+35);g.fillText(['𓁹','𓅱','𓇋','𓂋','𓆓'][i%5],190,yy+35)}const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(1.05*scale,2.1*scale),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide,opacity:.92}));m.position.set(x,y,z);m.rotation.y=rotY;scene.add(m);return m}
function addWindow(x,y,z,w,h,face='front'){const group=new THREE.Group();group.position.set(x,y,z);const side=face==='side';const back=face==='back';if(!side){const depth=back?-.02:.02;box('steel window frame',[x,y,z],[w+.28,h+.28,.18],metal,false);const pane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),darkGlass);pane.position.z=back?-.105:.105;if(back)pane.rotation.y=Math.PI;group.add(pane);for(let xx of [-w/2,0,w/2])box('mullion',[x+xx,y,z+depth],[.075,h,.16],gold,false);for(let yy of [-h/2,h/2])box('mullion',[x,y+yy,z+depth],[w,.07,.16],metal,false);if(back)group.rotation.y=Math.PI;}else{box('steel window frame',[x,y,z],[.18,h,w+.28],metal,false);const pane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),darkGlass);pane.rotation.y=Math.PI/2;pane.position.x=.1;group.add(pane);for(let zz of [-w/2,0,w/2])box('mullion',[x+.02,y,z+zz],[.16,h,.07],gold,false);for(let yy of [-h/2,h/2])box('mullion',[x+.02,y+yy,z],[.16,.07,w],metal,false)}scene.add(group);return group}
function makeGraffiti(x,y,z,rot=0){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');g.clearRect(0,0,512,256);g.save();g.translate(256,128);g.rotate(-.12);g.font='italic 900 100px sans-serif';g.lineWidth=14;g.strokeStyle='#182022';g.strokeText('EAST',-210,-4);g.fillStyle='#bf815e';g.fillText('EAST',-210,-4);g.font='bold 46px sans-serif';g.fillStyle='#d5b16b';g.fillText('RIVER',-115,62);g.restore();const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(5.3,2.65),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));m.position.set(x,y,z);m.rotation.y=rot;scene.add(m)}
function addStatue(x,y,z,variant=0){const body=cyl('estátua de cerâmica',[x,y+1,z],.42,.7,2.0,new THREE.MeshStandardMaterial({color:variant?0xb7a486:0x8e8878,roughness:.82}),12);const head=cyl('cabeça de estátua',[x,y+2.18,z],.38,.34,.55,stone,12);const face=box('face da estátua',[x,y+2.15,z+.28],[.38,.25,.12],gold);const plinth=box('pedestal de pedra',[x,y+.25,z],[1.25,.5,1.25],stone);cyl('coroa ritual',[x,y+2.57,z],.44,.28,.2,gold,12);return body}
function addColumn(x,z,y0,height,capital=true){cyl('coluna de calcário',[x,y0+height/2,z],.72,.78,height,stone,20,true);for(let y=y0+.3;y<y0+height-.2;y+=.42){const tor=cyl('anel esculpido',[x,y,z],.735,.735,.055,gold,20);tor.material=new THREE.MeshStandardMaterial({color:0xa88d62,metalness:.25,roughness:.68})}if(capital){cyl('capitel',[x,y0+height-.25,z],1.05,.75,.5,stone,16);const slab=box('ábaco',[x,y0+height,z],[2.05,.28,2.05],stone);for(let a=0;a<8;a++){const g=glyphPanel(x-1.15+(a%4)*.72,y0+height*.54,z+1.0,0,.48);}}}
function addRoomLabel(text,x,y,z){const mat=canvasSign(text);const p=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.82),mat);p.position.set(x,y,z);scene.add(p)}

// Montagem modular do cenário.
const world = buildWorld({
  THREE, scene, colliders, animated, box, cyl, line, texCanvas,
  addWindow, glyphPanel, addStatue, addColumn, makeGraffiti, addRoomLabel,
  canvasSign, rugTex, limestone, concrete, metal, gold, stone, brickMat, darkBrick, woodMat,
  cedarMat, darkGlass, plaster, walkableRoof:walkableHouseEnabled
});
const { zones, groundSurfaces, water, mansionRevealGroup, magicalInteriorGroup, skylightTop,industrialVisuals } = world;
let hiddenIndustrialVisuals=null;
const houseAudio=createHouseAudio({lowMemory:isTouchDevice});
const combatSound=createCombatSound(houseAudio.play);
const freakSounds=createFreakAudio(houseAudio.play);
const voicePreview=createVoicePreview({enabled:new URLSearchParams(location.search).get('voices')!=='0',play:houseAudio.play});
const carterVoicePoint=()=>controller.getPosition().clone().add(new THREE.Vector3(0,1.12,0));
const audioToggle=document.getElementById('houseAudioToggle');
const showSoundState=enabled=>{
  if(!audioToggle)return;
  audioToggle.textContent=enabled?'Silenciar':'Ativar som';
  audioToggle.setAttribute('aria-pressed',String(enabled));
};
const audioMuted=()=>{try{return localStorage.getItem('brooklyn.audio.muted')==='1';}catch{return false;}};
async function unlockSound(){
  if(audioMuted()||houseAudio.enabled)return;
  const startup=window.brooklynStartupAudio;window.brooklynStartupAudio=null;
  showSoundState(await houseAudio.toggle(true,startup));
}
if(window.brooklynStartupAudio)void unlockSound();
const deferredSoundUnlock=event=>{
  if(!event.isTrusted||audioMuted()||houseAudio.enabled||event.target?.closest?.('#houseAudio')||
    (appleTouch&&document.documentElement.dataset.appReady!=='true'))return;
  document.removeEventListener('pointerdown',deferredSoundUnlock);
  document.removeEventListener('keydown',deferredSoundUnlock);
  void unlockSound();
};
document.addEventListener('pointerdown',deferredSoundUnlock);
document.addEventListener('keydown',deferredSoundUnlock);
audioToggle?.addEventListener('click',async()=>{
  audioToggle.disabled=true;const on=!houseAudio.enabled;
  try{localStorage.setItem('brooklyn.audio.muted',on?'0':'1');}catch{}
  showSoundState(await houseAudio.toggle(on));audioToggle.disabled=false;
});
for(const [key,suffix] of [['fx','Fx'],['bed','Bed'],['music','Music']]){
  const control=document.getElementById('houseAudio'+suffix);if(!control)continue;
  control.value=Math.round(houseAudio.volume[key]*100);
  control.addEventListener('input',()=>houseAudio.setVolume(key,Number(control.value)/100));
}
const audioRay=new THREE.Raycaster();audioRay.near=0;audioRay.far=.58;
const audioOrigin=new THREE.Vector3(),audioDown=new THREE.Vector3(0,-1,0),audioRight=new THREE.Vector3();
const playFootfall=createFootfalls((p,intensity)=>{
  if(!houseAudio.enabled)return;
  audioRay.set(audioOrigin.copy(p).addScaledVector(audioDown,-.28),audioDown);
  const mesh=audioRay.intersectObjects(groundSurfaces,false).find(hit=>{
    for(let o=hit.object;o;o=o.parent)if(!o.visible)return false;
    return true;
  })?.object;
  houseAudio.play('step-'+surfaceFor(controller.zone,mesh,p),p,intensity);
});
const visibleRoofWalkway=new THREE.Group();
visibleRoofWalkway.name='Escada de aço e passadiço do telhado';
if(walkableHouseEnabled){
  scene.add(visibleRoofWalkway);
  const retired=new Set([...world.oldStairParts,...world.roofMagicParts]);
  for(const node of retired)node.removeFromParent();
  world.oldStairParts.length=0;
  world.roofMagicParts.length=0;
  for(let i=groundSurfaces.length-1;i>=0;i--)if(retired.has(groundSurfaces[i]))groundSurfaces.splice(i,1);
  for(const node of world.roofPathParts){
    if(node.isMesh&&node.userData.mansionRevealOriginalMaterial){
      node.material=node.userData.mansionRevealOriginalMaterial;
      node.castShadow=node.userData.mansionRevealOriginalCastShadow;
    }
    visibleRoofWalkway.add(node);
  }
}
// Dedicated groups prevent the renderer from traversing every previously visited
// room and including their point lights in the current room's shader.
const roomRoots = {};
for (const name of ['hall','library','training','bedroom']) {
  const root = new THREE.Group();
  root.name = 'BrooklynRoom:' + name;
  roomRoots[name] = root;
}
const hallTrainingRoot=new THREE.Group();
hallTrainingRoot.name='BrooklynRoom:walkable-hall-training';
hallTrainingRoot.visible=false;
const bedroomWingRoot=new THREE.Group();
bedroomWingRoot.name='BrooklynRoom:bedroom-wing';
bedroomWingRoot.visible=false;
const portalRoot = new THREE.Group();
portalRoot.name = 'BrooklynRoom:shared-training-portal';
for (const child of [...magicalInteriorGroup.children]) {
  roomRoots[child.position.y < -3 ? 'library' : 'hall'].add(child);
}
const libraryApproachRoot=new THREE.Group();
libraryApproachRoot.name='BrooklynRoom:stair-to-library';
libraryApproachRoot.visible=false;
magicalInteriorGroup.add(...Object.values(roomRoots), portalRoot, libraryApproachRoot, hallTrainingRoot,bedroomWingRoot);
for (const root of Object.values(roomRoots)) root.visible = false;
portalRoot.visible = false;
let activeRoomName = 'dock';
let muffinCompanion=null;
const exhibitionView=createExhibitionView({THREE,root:roomRoots.training,readActor:name=>housePopulation.loadedActor(name),voicePreview,
  onHawi:(phase,data)=>hawiPulseVfx.event(phase,data),onFire:(phase,data)=>divineWords?.duelFire(phase,data),onHaDiCharge:(id,p,t)=>magicSystem.duelHaDi('charge',p,t,id),onHaDiImpact:p=>magicSystem.duelHaDi('impact',new THREE.Vector3(p.x,p.y+.94,p.z))});
function residentRouteClear(a,b){
  const margin=.245,broadX0=Math.min(a.x,b.x)-margin,broadX1=Math.max(a.x,b.x)+margin;
  const broadZ0=Math.min(a.z,b.z)-margin,broadZ1=Math.max(a.z,b.z)+margin;
  const potential=colliders.filter(c=>c.minX<broadX1&&c.maxX>broadX0&&c.minZ<broadZ1&&c.maxZ>broadZ0&&
    c.maxY>Math.min(a.y,b.y)+.10&&c.minY<Math.max(a.y,b.y)+1.72);
  // Continuous slab intersection against a resident-sized body. Testing just
  // discrete samples can miss a narrow furniture corner on a diagonal.
  for(const c of potential){
    let enter=0,leave=1,possible=true;
    for(const [axis,lo,hi] of [
      ['x',c.minX-margin,c.maxX+margin],['z',c.minZ-margin,c.maxZ+margin],['y',c.minY-1.72,c.maxY-.115]
    ]){
      const d=b[axis]-a[axis];
      if(Math.abs(d)<1e-9){if(a[axis]<=lo||a[axis]>=hi){possible=false;break;}continue;}
      const s=(lo-a[axis])/d,t=(hi-a[axis])/d;
      enter=Math.max(enter,Math.min(s,t));leave=Math.min(leave,Math.max(s,t));
      if(enter>=leave-1e-8){possible=false;break;}
    }
    if(possible)return false;
  }
  return true;
}
const housePopulation = createHousePopulation({
  THREE,roomRoots,isTouchDevice,interactables,onCombatSound:combatSound,voicePreview,activePlayerId:player.id,allowOptionalWork:()=>!optionalWorkHeld,
  loadProfileSource:(profile,options)=>profile.id==='carter'?loadCarterResidentSource(options):Promise.reject(Error('Fonte de morador indisponível')),
  transitRoot:libraryApproachRoot,readCharacter:()=>character,readCurves:()=>walkableCurves,readStair:(p,f)=>stairBelow(p,f,stairRamps,walkableCurves),routeClear:residentRouteClear,
  formalExhibitions:true,onExhibitionDefeat:result=>duelRecovery.request(result),
  onExhibitionCue:(type,names,p)=>{
    if(type==='invite'&&p&&Math.abs(p.y-controller.getPosition().y)<2&&controller.getPosition().distanceTo(p)<8)
      toast(names[0]+': '+names[1]+', vamos treinar no pátio?');
    else if(type==='round'&&controller.zone==='training')toast(names.join(' e ')+' iniciaram um duelo de prática.');
  },
  allowMobileMaya:()=>!graphicsDegraded&&(appleTouch||mobileResolution?.tier==='balanced'||mobileResolution?.tier==='sharp')
});
let revealCameraCue=()=>{};
let mansionPerceived=false;
const exterior = buildExterior({
  onDoorMotion:(open,p)=>houseAudio.play(open?'door-slide':'door-close',p,.82),
  THREE, scene, world, interactables, isTouchDevice, walkableRoof:walkableHouseEnabled,
  onReveal:()=>{mansionPerceived=true;revealCameraCue();}
});
const wantsRealNYC=new URLSearchParams(window.location.search).get('realNYC')!=='0';
const waterfrontEnvironment = buildWaterfrontEnvironment({
  THREE, scene, isTouchDevice, brickTexture: brick, realNYC:wantsRealNYC
});
const groundFogDensity=scene.fog.density;
iosRoomReclaimer=appleTouch?createIOSRoomReclaimer({scene,roots:roomRoots,onEvict:name=>iosRoomPrepared.delete(name)}):null;
iosActorReclaimer=appleTouch?createIOSDormantActorReclaimer({scene}):null;
const hallWindowDetail=lightHall?waterfrontEnvironment.children
  .filter(node=>node.isMesh&&(node.userData.hallDistantFeature||HALL_DISTANT_FEATURE.test(node.name)))
  .map(node=>({node,mask:node.layers.mask})):[];
window.brooklynPerformance = () => ({
  ...visibilityStreaming.getStatus(),
  ...(appleTouch?{carterTextureBudget:character.textureBudget,carterIndexedSkin:character.indexedSkinBudget,cameraFar:camera.far,dockWarmup:iosWarmup?.snapshot()??null,lights:iosLightBudget}:{}),
  zone: activeRoomName,
  ...(muffinCompanion?{muffin:muffinCompanion.snapshot()}:{}),
  ...(observeRoomWarmup?{jump:character.jumpMotion,tow:{boarding:freakRiverPilot?.boardingStatus?.(),cameraFollow:freakRiverPilot?.cameraFollow?.(),screenSteer:controller.getFreakScreenSteer?.(),freeCamera:Boolean(controller.getActiveFlightView?.()),magic:freakPapyrusBoat?.magicStatus?.(),hull:freakPapyrusBoat?.hullStatus?.(),rider:character.isSitting?{a:character.activeActionId,contact:character.getBoatPoseDebug?.()}:null,phase:freakRiverPilot?.snapshot()?.phase,launchProgress:freakRiverPilot?.snapshot()?.launchProgress,pose:freakRiverPilot?.snapshot()?.pose,label:freakRiverPilot?.actionLabel(),native:freakBot.nativeStatus()}}:{}),
  ...(observeRoomWarmup?{waltMotion:waltPilot?.snapshot()?.motion??null}:{}),
  hallProfile:activeRoomName==='hall'?(lightHall?'light':'full'):null,
  population: housePopulation.getStatus(),
  pixelRatio: renderer.getPixelRatio(),
  renderBuffer:{width:canvas.width,height:canvas.height,cssWidth:window.innerWidth,cssHeight:window.innerHeight,shaderPrecision:renderer.capabilities.precision},
  renderProfile: graphicsDegraded ? "recovery" : appleTouch ? iosAppliedRenderProfile : mobileResolution?.tier ?? "desktop",
  ...(iosQuality?{iosQuality:iosQuality.snapshot()}:{}),
  drawCalls: renderer.info.render.calls,
  triangles: renderer.info.render.triangles,
  gpuGeometries: renderer.info.memory.geometries,
  gpuTextures: renderer.info.memory.textures,
  shaderPrograms:renderer.info.programs?.length??0,shaderLightBudget:iosLightBudget,spellWarmup:spellGpuWarmup.status(),
  ...(appleTouch?{roomGpuBudget:iosRoomReclaimer?.stats(),dormantActors:iosActorReclaimer?.stats(),sharedTextureSources:iosSharedTextureStats?.(),spellAtlases:openVfxAtlasStatus(THREE),audioBudget:houseAudio.diagnostics(),roomWarm:iosRoomWarm?.name??null,flightAssets:{falcon:falconSpell?.loadingStatus?.(),freak:freakBot?.nativeStatus()?.transfer}}:{})
});
// Exterior lamps do not illuminate the magical interior. Keep exterior geometry
// visible through windows and on terraces, but omit its irrelevant light uniforms.
const exteriorLights = [];
scene.traverse(node => {
  if ((node.isPointLight || node.isSpotLight) && !magicalInteriorGroup.getObjectById(node.id)) {
    exteriorLights.push({node, visible:node.visible});
  }
});
let shownWalkwaySecondary=null;
const walkwayLightState=new Map();
const connectedInteriorLights=walkableHouseEnabled?createInteriorLightContinuity({THREE,scene,count:isTouchDevice?4:6}):null;
// A finished room may draw through a real opening from any visible distance.
const sightMatrix=new THREE.Matrix4(),interiorSight=new THREE.Frustum();
const aperture= (x0,y0,z0,x1,y1,z1) => new THREE.Box3(new THREE.Vector3(x0,y0,z0),new THREE.Vector3(x1,y1,z1));
const trainingSight=aperture(-16.9,16.875,-1.06,-13.85,19.78,1.06);
const annexSight=aperture(14.18,20.625,-.93,15.6,23.3,.93);
const stairSight=aperture(7.39,13.17,-13.3,9.50,15.85,-11.82);
const infirmarySight=aperture(-20.41,16.875,-18.1,-18.0,19.73,-15.76);
const arsenalSight=aperture(-20.41,16.875,14.77,-18.0,19.73,17.03);
function syncWalkableRoomVisibility(){
  const visible=new Set([activeRoomName,shownWalkwaySecondary]);
  if(walkableHouseEnabled&&!graphicsDegraded){
    camera.updateMatrixWorld();
    interiorSight.setFromProjectionMatrix(sightMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    if(activeRoomName==='hall'){
      if(trainingRoomImpl&&interiorSight.intersectsBox(trainingSight))visible.add('training');
      if(bedroomScene&&interiorSight.intersectsBox(annexSight))visible.add('bedroom');
      if(finalizedRooms.has('library')&&interiorSight.intersectsBox(stairSight)&&controller?.getPosition().z<-7)visible.add('library');
    }
    if(trainingRoomImpl&&activeRoomName==='training'){
      if(roomRoots.infirmary&&interiorSight.intersectsBox(infirmarySight))visible.add('infirmary');
      if(roomRoots.arsenal&&interiorSight.intersectsBox(arsenalSight))visible.add('arsenal');
    }
    if(trainingRoomImpl&&(activeRoomName==='infirmary'&&interiorSight.intersectsBox(infirmarySight)||activeRoomName==='arsenal'&&interiorSight.intersectsBox(arsenalSight)))visible.add('training');
    if(activeRoomName==='archive'){
      if(grandSalon&&controller?.getPosition().z>-12.55&&interiorSight.intersectsBox(stairSight))visible.add('hall');
      if(libraryScene)visible.add('library');
    }
    if(grandSalon&&(activeRoomName==='training'&&interiorSight.intersectsBox(trainingSight) || activeRoomName==='bedroom'&&interiorSight.intersectsBox(annexSight)))visible.add('hall');
  }
  for(const [name,root] of Object.entries(roomRoots)){
    root.visible=visible.has(name);
    const saved=walkwayLightState.get(name);
    const secondary=root.visible&&name!==activeRoomName&&!connectedInteriorLights;
    if(saved&&!secondary){
      for(const [light,wasVisible] of saved)light.visible=wasVisible;
      walkwayLightState.delete(name);
    }else if(secondary&&!saved){
      // Adjoining architecture is visible without doubling local lights.
      const states=new Map();
      root.traverse(light=>{if(light.isLight){states.set(light,light.visible);light.visible=false;}});
      walkwayLightState.set(name,states);
    }
  }
}
function activateRoom(name) {
  if(name!==activeRoomName)holdIOSQuality('room-change');
  shownWalkwaySecondary=null;
  activeRoomName = name;
  if (name === 'training' && trainingRoomImpl && !walkableHouseEnabled) trainingLook?.setActive(true);
  syncWalkableRoomVisibility();
  if(name==='bedroom')bedroomScene?.startFurnitureModels?.();
  waterfrontEnvironment.visible = !['library','training','archive'].includes(name);
  // These exterior meshes overlap the magical circular volume only in world
  // coordinates. Their roof/yard surfaces must not bisect the interior view.
  if((name==='archive'||name==='library')&&!hiddenIndustrialVisuals){
    hiddenIndustrialVisuals=industrialVisuals.map(node=>[node,node.visible]);
    for(const [node] of hiddenIndustrialVisuals)node.visible=false;
  }else if(!['archive','library'].includes(name)&&hiddenIndustrialVisuals){
    for(const [node,visible] of hiddenIndustrialVisuals)node.visible=visible;
    hiddenIndustrialVisuals=null;
  }
  if(lightHall)for(const item of hallWindowDetail) item.node.layers.mask=name==='hall'?(item.mask&~1):item.mask;
  portalRoot.visible = name === 'hall' || name === 'training';
  hallTrainingRoot.visible=walkableHouseEnabled&&portalRoot.visible;
  bedroomWingRoot.visible=bedroomWingPilot&&(name==='hall'||name==='bedroom');
  libraryApproachRoot.visible = ['hall','archive','library'].includes(name);
  for (const {node, visible} of exteriorLights) node.visible = name === 'dock' && visible;
  renderer.shadowMap.enabled = cinematicQuality && !graphicsDegraded && name === 'dock';
  if(!walkableHouseEnabled)updateHouseRenderFocus(name==='training');
}
function updateHouseRenderFocus(focus){
  // Keep one adaptive render profile inside the connected house. Changing
  // the drawing buffer while walking over an interior seam can stall a frame.
  const tierChanged=mobileResolution?.setTrainingFocus(focus);
  if(tierChanged&&!graphicsContextLost&&!graphicsDegraded)applySceneResolution();
}

// Ambientes internos são construídos sob demanda, igualmente no desktop e no mobile.
// As listas compartilhadas permitem que o controlador receba rampas, plataformas,
// caminhos e portais quando cada sala for criada, sem reconstruir o controlador.
const stairRamps = [];
const walkablePlatforms = [
  ...world.dockWalkingPlatforms,
  // Patamares do caracol antigo não podem cobrir a escada física.
  ...(walkableHouseEnabled?[]:[
    { minX: 22.3, maxX: 27.7, minZ: 10.3, maxZ: 15.7, height: 0.16 },
    { minX: 22.45, maxX: 30.55, minZ: 8.25, maxZ: 13.75, height: 13.10 }
  ]),
  // Passarela elevada que conduz do patamar até o portal da mansão.
  { minX: -0.2, maxX: walkableHouseEnabled?21.95:25.25, minZ: 10.7, maxZ: 13.5, height: 13.16 },
  { minX: -14.4, maxX: 14.4, minZ: plan.rear-.20, maxZ: 9.7, height: 13.175 }
];
// Opt-in staging pilot, sharing the untouched exterior scene and controls.
const williamsburgQuery = new URLSearchParams(window.location.search);
const wantWilliamsburgFlight = williamsburgQuery.get('williamsburgFlight') === '1';
const williamsburgWalkPilot = wantWilliamsburgFlight || williamsburgQuery.get('williamsburgPilot') === '1'
  ? installWilliamsburgWalkPilot({ THREE, waterfront: waterfrontEnvironment, dock: zones.dock, walkablePlatforms })
  : null;
const williamsburgFlight = wantWilliamsburgFlight && williamsburgWalkPilot
  ? installWilliamsburgFlightSector({ THREE, waterfront:waterfrontEnvironment, walkPilot:williamsburgWalkPilot, walkablePlatforms })
  : null;
if(williamsburgFlight) zones.dock.walkingColliders.push(...williamsburgFlight.walkingObstacles);
if(freakRoofBoat){
  const b=FREAK_ROOF_BERTH,d=b.deck;
  zones.dock.elevatedDockDeck={yMin:b.y-.55,minZ:d.minZ,maxZ:d.maxZ,maxX:d.maxX-.04};
  // A walking-only hull footprint avoids walking through the parked boat without
  // colliding with the hull itself when testing the entire moving tow assembly.
  (zones.dock.walkingColliders??=[]).push({minX:b.x-3.65,maxX:b.x+3.65,
    minY:b.y-.04,maxY:b.y+.77,minZ:b.z-.82,maxZ:b.z+.82});
}
const manhattanFlight=wantsRealNYC||williamsburgQuery.get('manhattanFlight')==='1'
  ? prepareManhattanFlightSector({THREE,waterfront:waterfrontEnvironment,bridgeGroup:exterior.bridgeGroup,
    flightBounds:wantsRealNYC?NYC_LIMITS:undefined})
  : null;
const realCity=wantsRealNYC&&manhattanFlight?createNYCFlyover({THREE,waterfront:waterfrontEnvironment,isTouchDevice}):null;
let cityStreetFurniture=null,cityStreetDetailRequested=false;
function prepareCityStreetDetail(){
  if(!realCity||cityStreetDetailRequested)return;
  cityStreetDetailRequested=true;
  import('./nyc-street-depth.mjs?v=approved-20261227-01').then(({installNYCStreetDepth})=>{
    const depth=installNYCStreetDepth({THREE,parent:realCity.root,isTouchDevice});
    realCity.root.userData.streetDepth=depth.stats();
  }).catch(error=>console.warn('[Brooklyn NYC] Street detail unavailable.',error));
  // Optional locally bundled props: keep the pilot usable when this asset is unavailable.
  import('./nyc-street-furniture.mjs?v=approved-20261227-01').then(({installNYCStreetFurniture})=>{
    cityStreetFurniture=installNYCStreetFurniture({THREE,parent:realCity.root,isTouchDevice});
    realCity.root.userData.streetFurniture=cityStreetFurniture;
  }).catch(error=>console.warn('[Brooklyn NYC] Street furniture unavailable.',error));
}
if(!appleTouch)prepareCityStreetDetail();
const manhattanDistrict=manhattanFlight&&!realCity?createApprovedManhattanDistrict({THREE,waterfront:waterfrontEnvironment}):null;
if(realCity||manhattanDistrict){
  const credit=document.getElementById('manhattanCredits');
  if(credit){credit.hidden=false;if(realCity){credit.textContent='Lower East Side · NYC Open Data / OTI';if(credit.tagName==='A')credit.href='https://data.cityofnewyork.us/d/5zhs-2jue';}}
}
const realFlightSolids=realCity?[...manhattanFlight.solids,...(williamsburgFlight?.obstacles??[])]:null;
const visibilityStreaming = createVisibilityStreaming({ THREE, camera, root: waterfrontEnvironment,cellSize:appleTouch?32:64 });
// On foot the scenery budget is local to the Brooklyn waterfront. Do not
// shorten the camera itself: sky, river, large silhouettes and flight remain.
const iosGroundScenery={distanceLimit:88};
const walkableCurves = [];
function connectedRoomReady(name){
  if(!walkableHouseEnabled||!roomWarmProgressive||(graphicsDegraded&&!isTouchDevice))return true;
  return roomReadyForEntry(name,finalizedRooms,{mobile:isTouchDevice,recovery:Boolean(previousTrainingEntry?.active)});
}
const zonePortals = [
  { from:'dock', to:'hall', axis:'z', direction:'lt', threshold:11.8, rangeMin:-2.15, rangeMax:2.15, minY:12.65, maxY:13.85, continuous:walkableHouseEnabled, passable:walkableHouseEnabled?()=>exterior.isRoofDoorPassable()&&connectedRoomReady('hall'):null },
  { from:'hall', to:'dock', axis:'z', direction:'gt', threshold:12.15, maxAxis:13.52, rangeMin:-2.15, rangeMax:2.15, minY:12.65, maxY:13.85, continuous:walkableHouseEnabled, passable:walkableHouseEnabled?()=>exterior.isRoofDoorPassable():null },
  { from:'hall', to:'training', passable:()=>connectedRoomReady('training'), axis:'x', direction:'lt', threshold:HALL_TRAINING_WALKWAY.toTrainingX, rangeMin:-HALL_TRAINING_WALKWAY.halfOpening, rangeMax:HALL_TRAINING_WALKWAY.halfOpening, minY:16.55, maxY:17.38, continuous:walkableHouseEnabled },
  { from:'training', to:'hall', passable:()=>connectedRoomReady('hall'), axis:'x', direction:'gt', threshold:HALL_TRAINING_WALKWAY.toHallX, rangeMin:-HALL_TRAINING_WALKWAY.halfOpening, rangeMax:HALL_TRAINING_WALKWAY.halfOpening, minY:16.55, maxY:17.38, continuous:walkableHouseEnabled },
  { from:'hall', to:'bedroom', passable:()=>connectedRoomReady('bedroom'), axis:'x', direction:'gt', threshold:bedroomWingPilot?BEDROOM_WING.entry:18.43, continuous:walkableHouseEnabled, rangeMin:bedroomWingPilot?-BEDROOM_WING.halfGate:-.58, rangeMax:bedroomWingPilot?BEDROOM_WING.halfGate:.58, minY:20.3, maxY:21.13 },
  { from:'bedroom', to:'hall', passable:()=>connectedRoomReady('hall'), axis:'x', direction:'lt', threshold:bedroomWingPilot?BEDROOM_WING.hallExit:18.32, continuous:walkableHouseEnabled, rangeMin:bedroomWingPilot?-BEDROOM_WING.halfGate:-.58, rangeMax:bedroomWingPilot?BEDROOM_WING.halfGate:.58, minY:20.3, maxY:21.13 },
  { from:'hall', to:'archive', passable:()=>connectedRoomReady('archive'), axis:'z', direction:'lt', threshold:plan.library.enterZ, continuous:walkableHouseEnabled, rangeMin:plan.library.minimumX, rangeMax:plan.library.maximumX, minY:12.75, maxY:13.65 },
  { from:'archive', to:'hall', passable:()=>connectedRoomReady('hall'), axis:'z', direction:'gt', threshold:plan.library.leaveZ, continuous:walkableHouseEnabled, rangeMin:plan.library.minimumX, rangeMax:plan.library.maximumX, minY:12.75, maxY:13.65 },
  { from:'archive', to:'library', passable:()=>connectedRoomReady('library'), axis:'z', direction:'lt', threshold:-.58, continuous:walkableHouseEnabled, rangeMin:9.10, rangeMax:11.74, minY:-7.48, maxY:-6.68 },
  { from:'library', to:'archive', passable:()=>connectedRoomReady('archive'), axis:'z', direction:'gt', threshold:-.34, continuous:walkableHouseEnabled, rangeMin:9.10, rangeMax:11.74, minY:-7.48, maxY:-6.68 }
];
zones.archive={label:'ESCADA DA BIBLIOTECA',pos:[plan.library.x,13.175,plan.library.landZ],yaw:Math.PI*.60,bounds:[-17.4,17.4,-17.9,16.9],base:-17.4,walkingCollisionClass:'archive'};
let libraryApproachBuilt=false,libraryApproach=null;

// O controlador valida zones[to] antes de trocar de ambiente. A geometria da sala
// continua lazy, mas o destino precisa existir para o portal e o menu de navegação.
zones.training = zones.training || {
  label:'SALA DE TREINAMENTO',
  pos:[-23.75,16.875,5.2],
  yaw:0,
  bounds:[-35.65,-13.0,-16.75,15.75],
  base:16.875
};
if(bedroomWingPilot){
  // The physical annex corridor reuses the house coordinate system.
  zones.bedroom.walkingBounds=[10.85,39.0,-16.6,11.52];
  buildBedroomWing({THREE,root:bedroomWingRoot,stone,wood:woodMat,brass:gold,plaster,colliders,groundSurfaces,walkablePlatforms,interactables,
    plaque:(text,placement)=>addRoomPlaque(THREE,bedroomWingRoot,text,placement)});
}
if(walkableHouseEnabled)installHallTrainingWalkway({
  THREE,root:hallTrainingRoot,stone,wood:woodMat,bronze:gold,colliders,groundSurfaces,walkablePlatforms
});
if(walkableHouseEnabled){
  const steelRiser=new THREE.MeshStandardMaterial({color:0x9eabb0,metalness:.30,roughness:.70});
  const steelRailing=new THREE.MeshStandardMaterial({color:0x78888f,metalness:.42,roughness:.56});
  installRoofHouseWalkway({THREE,root:visibleRoofWalkway,steel:steelRiser,rail:steelRailing,stone,colliders,groundSurfaces,stairRamps,walkablePlatforms,sideLanding:true});
  const toolbox=scene.getObjectByName('caixa de ferramentas');
  if(toolbox)toolbox.position.set(28.85,1.05,20.45); // clear the foot of the stairs
  addRoomPlaque(THREE,visibleRoofWalkway,'TELHADO  ↑',{x:22.73,y:1.29,z:24.83,width:1.42});
  const additional=installPhysicalHouseAdditions({
    THREE,rooms:roomRoots,roof:visibleRoofWalkway,materials:{stone,wood:woodMat,cedar:cedarMat,metal:steelRailing,brass:gold},
    zones,portals:zonePortals,colliders,groundSurfaces,walkablePlatforms,interactables,
    roofBoat:freakRoofBoat,
    onJazPotion:()=>{
      if(!housePopulation.duty('Jaz','infirmary'))return 'Jaz está fora da enfermaria. Volte quando ela estiver no balcão.';
      const had=inventory.hasJazPotion(),result=inventory.takeJazPotion(),has=inventory.hasJazPotion();
      if(!had&&has){
        const pose=housePopulation.getResidentPose('Jaz'),fallback=INFIRMARY_RECOVERY.jaz;
        const head=pose?new THREE.Vector3(pose.x,pose.y+1.29,pose.z):new THREE.Vector3(...fallback).add(new THREE.Vector3(0,1.29,0));
        voicePreview.potionHandout({had,has,head});
      }
      return result;
    },
    plaque:(root,text,placement)=>addRoomPlaque(THREE,root,text,placement)
  });
  magicalInteriorGroup.add(additional.ward,additional.arsenal);
  additional.ward.visible=additional.arsenal.visible=false;

}
const livedInDressing=createLivedInDressing({THREE,rootFor:name=>{
 if(name==='dock')return scene;
 if(name==='roof')return visibleRoofWalkway;
 if(name==='terrace')return finalizedRooms.has('hall')?roomRoots.hall:null;
 if(name==='infirmary'||name==='arsenal')return roomRoots[name];
 return finalizedRooms.has(name)?roomRoots[name]:null;
}});
function updateHallTrainingWalkway(zone,position){
  if(!walkableHouseEnabled)return;
  const {warmHall,showHall,showExterior}=roofHouseProximity(zone,position,isTouchDevice);
  if(warmHall||zone==='hall'&&(showExterior||Math.abs(position.x)<2.2&&position.z>8.6&&position.z<13))
    exterior.prepareRoofEntry();
  // Start the hidden room when Carter starts climbing, not nine metres
  // from the door. Show it only after all surfaces/colliders are complete.
  if(roomWarmProgressive&&!graphicsDegraded&&zone==='dock'&&position.x>20&&position.x<29&&position.y>1.2&&position.z>5&&position.z<21)requestRoomWarmup('hall');
  if(warmHall&&!grandSalon)requestRoomWarmup('hall');
  const canShowHall=showHall&&Boolean(grandSalon)&&exterior.isRoofDoorPassable()&&!graphicsDegraded;
  mansionRevealGroup.visible=showExterior;
  visibleRoofWalkway.visible=showExterior;
  magicalInteriorGroup.visible=zone!=='dock'||canShowHall;
  const outdoorsInFlight=zone==='dock'&&(falconSpell?.active||freakRiverPilot?.isRiding());
  if((!graphicsDegraded||isTouchDevice)&&roomWarmProgressive&&!outdoorsInFlight){
    if(isTouchDevice){
      // Building all adjacent rooms at once needlessly compounds CPU/GPU and
      // network pressure on an iPhone. Explicit travel always takes priority;
      // physical approaches start the correct neighbor before its doorway.
      const nearDockHall=zone==='dock'&&position.x>20&&position.x<29&&position.y>1.2&&position.z>5&&position.z<21;
      const useful=mobileRoomCandidates(zone,position,{warmHall:warmHall||nearDockHall});
      for(const name of useful)requestRoomWarmup(name);
      const preferred=pendingTravel?.target??useful.find(name=>queuedRoomBuilds.has(name));
      if(preferred)advanceRoomWarmup(preferred);
    }else{
      const first=pendingTravel?.target??(zone==='dock'?(!finalizedRooms.has('hall')?'hall':'training'):
        zone==='hall'&&position.x>5?'bedroom':zone==='archive'||zone==='hall'&&position.z< -6?'library':'training');
      if(zone!=='dock')for(const name of CONNECTED_INTERIORS){
        if(name!=='training'||!previousTrainingEntry?.active||pendingTravel?.target==='training'||zone==='hall'&&position.y>14.0)requestRoomWarmup(name);
      }
      advanceRoomWarmup(queuedRoomBuilds.has(first)?first:pendingTravel?.target==='hall'?'training':null);
    }
  }
  if(zone==='hall'){
    const behindLibraryDoor=position.z<plan.library.doorZ-.30&&position.y<15.0&&Math.abs(position.x-plan.library.x)<1.55;
    waterfrontEnvironment.visible=!behindLibraryDoor;
  }
  libraryApproach?.update(position,zone,camera,grandSalon?.libraryDoor?.open);
  const stairNeighbor=zone==='archive'&&position.y>12.32&&position.z>plan.library.enterZ-.05?'hall':null;
  shownWalkwaySecondary=canShowHall?'hall':(!graphicsDegraded&&finalizedRooms.has(stairNeighbor)?stairNeighbor:null);
  syncWalkableRoomVisibility();
  updateHouseRenderFocus(zone!=='dock'||canShowHall);
  if(zone==='hall'&&position.x>5&&position.y>18.5)bedroomScene?.startFurnitureModels?.();
  if(pendingTravel&&connectedRoomReady(pendingTravel.target)){
    const {target,after}=pendingTravel;pendingTravel=null;
    clearTravelProgress();
    if(!freakRiverPilot?.isRiding()&&controller.teleport(target))after?.();
  }
  if(skylightTop)skylightTop.visible=roomRoots.hall.visible||mansionRevealGroup.visible;
  if(mansionRevealGroup.visible){
    const drawLegacyWings=!roomRoots.hall.visible;
    for(const part of mansionRevealGroup.children)if(part.name.startsWith('fachada frontal da mansão'))part.visible=drawLegacyWings;
  }
}
let interiorDetailsBuilt = false;
let interiorDetailBuild=null;
let libraryScene = null;
let grandSalon = null;
let fireLight = null;
let bedroomScene = null;
let trainingRoomImpl = null;
let trainingLook = null;
let trainingRoom = null;
const CONNECTED_INTERIORS=Object.freeze(['hall','training','bedroom','archive','library']);
let pendingTravel=null;
const queuedRoomBuilds=new Map();
const finalizedRooms=new Set();
const roomWarmSamples=[];
const roomWarmProgressive=new URLSearchParams(location.search).get('roomWarmup')!=='0';
const observeRoomWarmup=new URLSearchParams(location.search).get('roomWarmupDiagnostics')==='1';
if(observeRoomWarmup)window.brooklynWarmupStats=()=>({samples:roomWarmSamples.slice(),ready:[...finalizedRooms],queued:[...queuedRoomBuilds.keys()],visible:Object.entries(roomRoots).filter(([,root])=>root.visible).map(([name])=>name)});
function requestRoomWarmup(name) {
  if(!name||name==='dock'||finalizedRooms.has(name))return;
  if(!roomWarmProgressive){ensureRoom(name);return;}
  if(!queuedRoomBuilds.has(name))queuedRoomBuilds.set(name,buildRoomSteps(name));
}
function advanceRoomWarmup(priority){
  const name=queuedRoomBuilds.has(priority)?priority:queuedRoomBuilds.keys().next().value;
  if(!name)return;
  if(optionalWorkHeld&&!pendingTravel)return;
  const foreground=Boolean(pendingTravel)||isTouchDevice;
  const budgetUntil=performance.now()+(foreground?5:2.5);
  for(let i=0;i<(foreground?8:2)&&performance.now()<budgetUntil;i++){
    if(!stepRoomWarmup(name,false))break;
  }
}
function stepRoomWarmup(name,blocking){
  const job=queuedRoomBuilds.get(name);
  if(!job)return false;
  const started=observeRoomWarmup?performance.now():0;
  const step=job.next();
  if(observeRoomWarmup)roomWarmSamples.push({room:name,stage:step.done?'complete':step.value,milliseconds:Math.round(100*(performance.now()-started))/100,blocking});
  if(step.done){
    connectedInteriorLights?.register(roomRoots[name]);
    queuedRoomBuilds.delete(name);
    finalizedRooms.add(name);
  }
  return !step.done;
}
function ensureRoom(name){
  if(name==='infirmary'){void roomRoots.infirmary?.userData.dress?.();housePopulation.ensure(name);spellProps.ensure(name);return;}
  if(name==='arsenal'){spellProps.ensure(name);return;}
  if(name==='dock'||finalizedRooms.has(name))return;
  if(!queuedRoomBuilds.has(name))queuedRoomBuilds.set(name,buildRoomSteps(name));
  // Explicit fast travel, legacy mode and unusually rapid arrival can still
  // use an exact synchronous fallback; never enter a partially built room.
  while(stepRoomWarmup(name,true)){}
}
function* buildRoomSteps(name) {
  if(!interiorDetailsBuilt&&!interiorDetailBuild){
    const privateRoot=new THREE.Group(), privateInteractables=[];
    interiorDetailBuild={privateRoot,privateInteractables,work:buildInteriorDetailSteps({
      THREE,scene:privateRoot,legacyScene:magicalInteriorGroup,interactables:privateInteractables,walkableDoors:walkableHouseEnabled
    })};
  }
  while(!interiorDetailsBuilt){
    const detail=interiorDetailBuild;
    const step=detail.work.next();
    if(!step.done){yield step.value;continue;}
    for(const child of [...detail.privateRoot.children])roomRoots[child.position.y<-3?'library':'hall'].add(child);
    interactables.push(...detail.privateInteractables);
    interiorDetailBuild=null;
    interiorDetailsBuilt=true;
    yield 'shared-interior-finalize';
  }
  if (['hall','archive','library'].includes(name) && !libraryApproachBuilt) {
    libraryApproach=buildLibraryApproach({THREE,scene:libraryApproachRoot,limestone,colliders,groundSurfaces,walkableCurves,walkablePlatforms});
    addRoomPlaque(THREE,libraryApproachRoot,'BIBLIOTECA  ↓',{x:plan.library.x,y:15.82,z:plan.library.mouthZ+.15});
    addRoomPlaque(THREE,libraryApproachRoot,'GRANDE SALÃO  ↑',{x:11.54,y:-4.6,z:-.13,yaw:-Math.PI/2});
    libraryApproachBuilt=true;
    yield 'library-approach';
  }
  if (name === 'library' && !libraryScene) {
    libraryScene = yield* buildLibrarySteps({ THREE, scene:roomRoots.library, interactables, colliders, limestone, camera, mobileBackdropLod:isTouchDevice });
    walkableCurves.push(...(libraryScene.stairPaths || []));
    walkablePlatforms.push(...(libraryScene.stairLandings || []));
  }
  if (name === 'hall' && !grandSalon) {
    grandSalon = yield* buildGrandSalonSteps({
      THREE, scene:roomRoots.hall, animated, camera, isTouchDevice:!cinematicQuality, mobileGeometryBudget:isTouchDevice, lightHall, walkableRoof:walkableHouseEnabled, bedroomWingPilot,walkableTrainingDoor:walkableHouseEnabled, colliders, interactables, groundSurfaces
    });
    if(grandSalon.libraryDoor?.group)libraryApproachRoot.add(grandSalon.libraryDoor.group);
    libraryApproach?.setHallFinish?.(grandSalon.floorMaterial);
    addRoomPlaque(THREE,roomRoots.hall,'SALA DE TREINAMENTO',{x:-13.88,y:19.82,z:0,yaw:Math.PI/2,width:1.85});
    if(walkableHouseEnabled){
      addRoomPlaque(THREE,roomRoots.hall,'BIBLIOTECA  ↓',{x:plan.library.x,y:16.66,z:plan.library.doorZ+.48,yaw:0,width:1.90});
      addRoomPlaque(THREE,roomRoots.hall,'PISCINA E TERRAÇO',{x:8.325,y:16.32,z:10.41,yaw:Math.PI,width:2.05});
      addRoomPlaque(THREE,roomRoots.hall,'BIBLIOTECA  ↓',{x:plan.library.x,y:16.17,z:plan.library.mouthZ,yaw:Math.PI,width:1.72});
      addRoomPlaque(THREE,roomRoots.hall,'TERRAÇO  →',{x:-11.2,y:15.62,z:4.12,yaw:Math.PI/2,width:1.70});
      addRoomPlaque(THREE,roomRoots.hall,'GRANDE SALÃO  ←',{x:-14.42,y:16.21,z:4.88,yaw:-Math.PI/2,width:1.87});
    }
    if(!bedroomWingPilot)addRoomPlaque(THREE,roomRoots.hall,'QUARTO DE CARTER',{x:13.88,y:23.57,z:0,yaw:-Math.PI/2,width:1.85});
    if(walkableHouseEnabled) {
      const old=roomRoots.hall.getObjectByName('Passagem para a Sala de Treinamento');
      if(old)old.visible=false;
    }
    fireLight = grandSalon.fireLight;
    stairRamps.push(...(grandSalon.stairRamps || []));
    walkablePlatforms.push(...(grandSalon.walkablePlatforms || []));
    if(bedroomWingPilot){
      addRoomPlaque(THREE,roomRoots.hall,'ALA DOS QUARTOS  →',{x:13.42,y:22.54,z:7.05,yaw:-Math.PI/2,width:1.76});
      addRoomPlaque(THREE,roomRoots.hall,'QUARTOS  ↑',{x:10.35,y:19.17,z:3.88,yaw:Math.PI,width:1.46});
    }
  }
  if (name === 'bedroom' && !bedroomScene) {
    bedroomScene = yield* buildBedroomSteps({
      THREE, scene:roomRoots.bedroom, renderer, isTouchDevice,
      colliders, groundSurfaces, interactables, floorY:zones.bedroom.base, bedroomWingPilot
    });
    bedroomWingRoot.userData.loadBedroomFinish?.();
    const [minX,maxX,minZ,maxZ]=zones.bedroom.bounds;
    if(bedroomWingPilot){
      // Match real boards; a broad rectangular walking plane formerly hung
      // over the sides of the private deck.
      walkablePlatforms.push({minX:18.38,maxX:31.64,minZ:-6.70,maxZ:5.7,height:zones.bedroom.base});
      walkablePlatforms.push({minX:31.60,maxX:38.42,minZ:-6.10,maxZ:5.1,height:zones.bedroom.base});
    }else walkablePlatforms.push({minX,maxX,minZ,maxZ,height:zones.bedroom.base});
    if(!bedroomWingPilot)addRoomPlaque(THREE,roomRoots.bedroom,'GRANDE SALÃO',{x:18.49,y:23.31,z:0,yaw:Math.PI/2});
  }
  if (name === 'training' && !trainingRoomImpl) {
    trainingRoomImpl = yield* buildTrainingRoomSteps({
      THREE, scene:roomRoots.training, legacyScene:roomRoots.hall, portalScene:portalRoot,
      zones, groundSurfaces, colliders, interactables, animated, camera,
      walkableDoor:walkableHouseEnabled,walkableEndDoors:walkableHouseEnabled?TRAINING_NEW_OPENINGS:null,
      onPlayerHit: handlePlayerHit,onCombatSound:combatSound,
      leopardPosition:()=>staffLeopard?.combatPosition('training')??null,
      onLeopardHit:(hit)=>staffLeopard?.receiveHit({...hit,zone:'training'})??false,
      onChallengeStart: retryDefeatedCarter,
      getPlayerHealth:getCarterHealth,
      readRepairCaster:()=>({position:controller.getPosition(),zone:controller.zone,
        energy:playerVitals.energy,health:playerVitals.health}),
      spendRepairEnergy:playerVitals.spendEnergy,
      repairLineOfSight:(a,b)=>repairLineClear(a,b,colliders),
      wordVeiled:()=>divineWords?.veiled(),wordSanctuary:p=>divineWords?.sanctuary(p),canStartTraining:()=>!formalReserved&&!waltPilot?.bookingCourt?.()&&!waltPilot?.active()
    });
    if(walkableHouseEnabled){
      matchTrainingThreshold(hallTrainingRoot,trainingRoomImpl.floorMesh);
      for(const [z,rot,label] of [[-16.07,0,'ENFERMARIA'],[15.06,Math.PI,'ARSENAL']])
        addRoomPlaque(THREE,roomRoots.training,label,{x:-19.2,y:19.98,z,yaw:rot,width:1.77});
    }
    trainingLook ??= createTrainingLook({THREE,room:roomRoots.training,hemi,sun,renderer,roomLocal:walkableHouseEnabled});
    trainingLook.preparePrograms();
    if(walkableHouseEnabled)trainingLook.setActive(true);
    addRoomPlaque(THREE,roomRoots.training,'GRANDE SALÃO',{x:-15.79,y:19.88,z:-.5,yaw:-Math.PI/2});
    walkablePlatforms.push(...(trainingRoomImpl.walkablePlatforms || []));
    // Os portais são declarados antecipadamente para permitir a entrada física na sala.
  }
  spellProps.ensure(name);
  const wordObjects={
    hall:{beacon:[-5.35,13.175,9.1],cache:[5.4,13.175,9.3],sentinel:[-3.3,13.175,18.8]},
    training:{beacon:[-18.2,16.875,9.8],cache:[-18.75,16.875,11]},
    library:{beacon:[6.45,-17.4,3.25],cache:[6.7,-17.4,4.55]}
  };
  if(wordObjects[name])divineWords?.installZone(name,roomRoots[name],wordObjects[name]);
  housePopulation.ensure(name);
}
trainingRoom = {
  getStatus: () => trainingRoomImpl?.getStatus?.() || {
    challengeActive:false, targetPracticeActive:false, shabtiRemaining:0, totalShabti:0, targetHits:0
  },
  onWeaponUse: (...args) => trainingRoomImpl?.onWeaponUse?.(...args) || null,
  // The magic system queries targeting every active-class frame and calls
  // applyHaDi when the spell lands; expose both on the lazy room facade.
  findHaDiTarget: (...args) => trainingRoomImpl?.findHaDiTarget?.(...args) ?? null,
  applyHaDi: (...args) => trainingRoomImpl?.applyHaDi?.(...args) ?? false,
  getHiNehmTargets: (...args)=>trainingRoomImpl?.getHiNehmTargets?.(...args)??[],
  applyHiNehm: (...args)=>trainingRoomImpl?.applyHiNehm?.(...args)??{ok:false,message:'Não há fragmentos disponíveis.'},
  applyDivineWord: (...args) => trainingRoomImpl?.applyDivineWord?.(...args) ?? null,
  // O companheiro também pode ser invocado fora do treinamento: sem sala ou Shabtis, não há alvos.
  getLeopardTargets: (...args) => trainingRoomImpl?.getLeopardTargets?.(...args) || [],
  getGuardianTargets: (...args) => trainingRoomImpl?.getGuardianTargets?.(...args) || [],
  hitGuardianTarget: (...args) => trainingRoomImpl?.hitGuardianTarget?.(...args) || null,
  hitLeopardTarget: (...args) => trainingRoomImpl?.hitLeopardTarget?.(...args) || null,
  update: (...args) => trainingRoomImpl?.update?.(...args) || null
};

// Estado de jogo global: a vida persiste entre ambientes e a energia recarrega em tempo real.
const playerVitals = createPlayerVitals();
function syncCarterInjury() {
  character.setInjured?.(playerVitals.injured);
}
function getCarterHealth() {
  return { health:playerVitals.health, maxHealth:playerVitals.maxHealth };
}
function retryDefeatedCarter() {
  if (playerVitals.retryAfterDefeat()) syncCarterInjury();
}
const damageOverlay = document.createElement('div');
damageOverlay.id = 'damageOverlay';
damageOverlay.style.cssText = [
  'position:fixed','inset:0','z-index:9','pointer-events:none','opacity:0',
  'background:radial-gradient(ellipse at center,rgba(80,0,0,0) 38%,rgba(155,5,5,.18) 65%,rgba(105,0,0,.78) 100%)',
  'transition:opacity .16s ease-out'
].join(';');
document.body.appendChild(damageOverlay);
let damageFlashTimer = null;
let damageFadeTimer = null;
function flashPlayerDamage() {
  clearTimeout(damageFlashTimer);
  clearTimeout(damageFadeTimer);
  damageOverlay.style.opacity = '0.92';
  damageFlashTimer = setTimeout(() => { damageOverlay.style.opacity = '0.28'; }, 100);
  damageFadeTimer = setTimeout(() => { damageOverlay.style.opacity = '0'; }, 520);
}
let protectionSystem = null;
function handlePlayerHit(hit) {
  if (protectionSystem?.tryBlockHit(hit)) {
    if(hit.attackSound)combatSound('impact',hit.playerPosition);
    return { blocked:true, health:playerVitals.health, maxHealth:playerVitals.maxHealth };
  }
  const damage = Math.round((playerVitals.maxHealth / (hit.maxHealth || 5)) * (hit.damage || 1));
  const wasInjured = playerVitals.injured;
  playerVitals.takeDamage(damage);
  if(damage>0)stealth.reveal('carter');
  if(hit.attackSound){combatSound(hit.attackSound,hit.playerPosition);if(damage>0&&player.id==='carter')voicePreview.breath('recoil',playerShort,carterVoicePoint());}
  syncCarterInjury();
  const toAttacker = hit.attacker && hit.playerPosition
    ? hit.attacker.clone().sub(hit.playerPosition).setY(0).normalize()
    : new THREE.Vector3(0, 0, 1);
  const facing = controller.getForward().setY(0).normalize();
  const right = new THREE.Vector3().crossVectors(facing, new THREE.Vector3(0, 1, 0)).normalize();
  const frontDot = toAttacker.dot(facing);
  const sideDot = toAttacker.dot(right);
  const hitDirection = Math.abs(frontDot) >= Math.abs(sideDot)
    ? (frontDot >= 0 ? 'front' : 'back')
    : (sideDot >= 0 ? 'right' : 'left');
  character.playReaction?.(hitDirection);
  controller.triggerHit?.();
  flashPlayerDamage();
  if (!wasInjured && playerVitals.injured) {
    toast('Os movimentos ficam mais pesados com os ferimentos.');
  }
  return { blocked:false, health:playerVitals.health, maxHealth:playerVitals.maxHealth };
}

// Sala de treinamento também é construída apenas na primeira entrada.

const trainingHud = document.createElement('aside');
trainingHud.id = 'trainingHud';
trainingHud.hidden = true;
trainingHud.setAttribute('aria-live', 'polite');
trainingHud.style.cssText = [
  'position:fixed','top:158px','left:50%','transform:translateX(-50%)',
  'z-index:9','display:flex','align-items:center','gap:16px',
  'padding:9px 14px','border:1px solid rgba(208,173,105,.52)',
  'background:rgba(8,15,17,.84)','backdrop-filter:blur(12px)',
  'box-shadow:0 8px 28px rgba(0,0,0,.32)','color:#ead9b6',
  'font:600 10px DM Sans,sans-serif','letter-spacing:.12em',
  'white-space:nowrap','pointer-events:none'
].join(';');
const trainingHudTitle = document.createElement('span');
trainingHudTitle.textContent = 'PROVA DE TREINAMENTO';
trainingHudTitle.style.color = '#cda96b';
const trainingHudInfo = document.createElement('span');
trainingHudInfo.style.color = '#c5c7bd';
trainingHud.append(trainingHudTitle, trainingHudInfo);
document.body.appendChild(trainingHud);
const trainingHudStyle = document.createElement('style');
trainingHudStyle.textContent = [
  '#trainingHud[hidden]{display:none!important}',
  '@media(max-width:900px) and (pointer:coarse){#trainingHud{top:112px!important;padding:6px 9px!important;gap:8px!important;font-size:8px!important;letter-spacing:.06em!important}#trainingHud strong{font-size:12px!important}}',
  '@media(max-width:560px){#trainingHud{max-width:calc(100vw - 24px);white-space:normal!important;justify-content:center;flex-wrap:wrap}}'
].join('');
document.head.appendChild(trainingHudStyle);

// Barras persistentes de vitalidade e energia, usadas em todos os ambientes.
const vitalsHud = document.createElement('aside');
vitalsHud.id = 'playerVitalsHud';
vitalsHud.style.cssText = [
  'position:fixed','z-index:8','top:82px','left:50%','transform:translateX(-50%)',
  'width:min(350px,calc(100vw - 36px))','display:flex','flex-direction:column','gap:8px',
  'padding:10px 13px','border:1px solid rgba(208,173,105,.42)',
  'background:rgba(8,15,17,.78)','backdrop-filter:blur(12px)',
  'box-shadow:0 7px 24px rgba(0,0,0,.28)','pointer-events:none'
].join(';');
function makeVitalBar(label, id, color) {
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;align-items:center;gap:9px;min-width:0';
  const name = document.createElement('span');
  name.textContent = label;
  name.style.cssText = 'width:76px;flex:none;color:#d8c9a9;font:600 8px DM Sans,sans-serif;letter-spacing:.14em';
  const track = document.createElement('div');
  track.style.cssText = 'height:7px;flex:1;min-width:30px;overflow:hidden;border:1px solid rgba(235,220,190,.22);background:rgba(0,0,0,.48);border-radius:8px';
  const fill = document.createElement('div');
  fill.id = id;
  fill.style.cssText = 'width:100%;height:100%;border-radius:8px;background:' + color + ';transition:width .18s ease';
  track.appendChild(fill);
  const value = document.createElement('span');
  value.id = id + 'Value';
  value.style.cssText = 'width:31px;flex:none;text-align:right;color:#efe4cc;font:600 9px DM Sans,sans-serif;font-variant-numeric:tabular-nums';
  value.textContent = '100';
  row.append(name, track, value);
  vitalsHud.appendChild(row);
  return { row, track, fill, value };
}
const healthBar = makeVitalBar('VITALIDADE', 'healthFill', 'linear-gradient(90deg,#8e2023,#df5147)');
const energyBar = makeVitalBar('ENERGIA', 'energyFill', 'linear-gradient(90deg,#126b79,#6bd0d2)');
// This is Carter's outer duel circle, not the personal N’dah spell or duel timer.
const duelCircleBar = makeVitalBar('CÍRCULO', 'duelCircleFill', 'linear-gradient(90deg,#719db0,#f3ffff)');
duelCircleBar.row.id='duelCircleHud';
duelCircleBar.row.style.display='none';
duelCircleBar.track.setAttribute('role','progressbar');
duelCircleBar.track.setAttribute('aria-label','Tempo do círculo de proteção de '+playerShort);
duelCircleBar.track.setAttribute('aria-valuemin','0');
duelCircleBar.track.setAttribute('aria-valuemax','34');
duelCircleBar.value.style.width='54px';
const duelLockButton=document.createElement('button');
duelLockButton.type='button';duelLockButton.hidden=true;
duelLockButton.style.cssText='margin-top:3px;padding:6px 9px;min-height:34px;pointer-events:auto;touch-action:manipulation;border:1px solid #af9365;border-radius:7px;background:#211b16;color:#eed7a7;font:600 10px DM Sans,sans-serif';
duelLockButton.setAttribute('aria-label','Focar no oponente');
duelLockButton.title='Alternar foco no oponente (L)';
vitalsHud.appendChild(duelLockButton);
let duelLockEnabled=true,duelLockContext=false,duelLockReadout='';
function toggleDuelLock(){if(!duelLockContext)return false;duelLockEnabled=!duelLockEnabled;updateDuelLock();return true;}
duelLockButton.addEventListener('click',toggleDuelLock);
document.addEventListener('keydown',e=>{
  if(e.code==='KeyL'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target?.matches?.('input,textarea,select,[contenteditable]')&&toggleDuelLock())e.preventDefault();
});
function updateDuelLock(){
  const active=controller.zone==='training'&&Boolean(waltPilot?.active())&&!inFormalCinematic();
  if(active&&!duelLockContext)duelLockEnabled=true;
  if(active!==duelLockContext){duelLockContext=active;duelLockButton.hidden=!active;}
  const focus=active?waltPilot.playerCombatFocus():null;
  const targetVisible=Boolean(focus);
  controller.setDuelActive(active);
  controller.setDuelTarget(targetVisible&&duelLockEnabled?focus.position:null);
  if(active){
    const label=duelLockEnabled?(targetVisible?(focus.kind==='skeleton'?'◎ Esqueleto [L]':focus.kind==='remains'?'◎ Reconstrução [L]':'◎ Mira travada [L]'):'Rival oculto [L]'):'◎ Câmera livre [L]';
    const copy=touchHud.matches?label.replace(' [L]',''):label;
    if(copy!==duelLockReadout){duelLockReadout=copy;duelLockButton.textContent=copy;
      duelLockButton.setAttribute('aria-pressed',String(duelLockEnabled));
      duelLockButton.title=duelLockEnabled?'Soltar foco no oponente (L)':'Travar foco no oponente (L)';}
  }
}
function updateDuelCircleHud(){
  const circle=waltPilot?.carterCircle();
  duelCircleBar.row.style.display=circle?'flex':'none';
  if(!circle)return;
  const seconds=Math.max(0,Math.min(34,circle.seconds)), whole=Math.ceil(seconds);
  duelCircleBar.track.setAttribute('aria-valuenow',String(whole));
  const label=seconds>0?(touchHud.matches?circle.hits+' de '+circle.maxHits+' · '+whole+' s':whole+'s · '+circle.hits+'/'+circle.maxHits):'Quebrado';
  if(duelCircleBar.value.textContent!==label)duelCircleBar.value.textContent=label;
  duelCircleBar.fill.style.width=seconds/34*100+'%';
  duelCircleBar.fill.style.opacity=seconds>0&&seconds<7?.63:1;
}

const vitalsHudStyle = document.createElement('style');
vitalsHudStyle.textContent = [
  '@media(max-width:900px) and (pointer:coarse){#playerVitalsHud{top:55px!important;width:min(300px,calc(100vw - 250px));padding:7px 9px;gap:6px}#playerVitalsHud span{font-size:7px!important}}',
  '@media(max-width:560px){#playerVitalsHud{top:8px!important;left:50%!important;width:min(260px,calc(100vw - 24px));padding:6px 8px}}',
  '@media(max-width:560px) and (orientation:portrait){#playerVitalsHud{top:calc(48px + env(safe-area-inset-top))!important;left:50%!important;width:min(230px,calc(100vw - 32px));padding:5px 7px}}'
].join('');
document.head.appendChild(vitalsHudStyle);
document.body.appendChild(vitalsHud);
const explorationHud=createExplorationHud();

function updateVitalsHud(dt) {
  playerVitals.advance(dt);
  syncCarterInjury();
  const healthPercent = Math.max(0, playerVitals.health / playerVitals.maxHealth * 100);
  const energyPercent = Math.max(0, playerVitals.energy / playerVitals.maxEnergy * 100);
  healthBar.fill.style.width = healthPercent + '%';
  energyBar.fill.style.width = energyPercent + '%';
  healthBar.value.textContent = String(Math.round(healthPercent));
  energyBar.value.textContent = String(Math.round(energyPercent));
  healthBar.fill.style.filter = playerVitals.health <= 25 ? 'brightness(.78) saturate(1.3)' : 'none';
}

const interactionPrompt=document.createElement('aside');
interactionPrompt.id='interactionPrompt'; interactionPrompt.hidden=true;
interactionPrompt.setAttribute('aria-live','polite');
interactionPrompt.style.cssText=[
  'position:fixed','left:50%','bottom:104px','transform:translateX(-50%)','z-index:10',
  'max-width:min(720px,calc(100vw - 32px))','padding:11px 17px',
  'border:1px solid rgba(208,173,105,.62)','background:rgba(8,15,17,.9)',
  'backdrop-filter:blur(14px)','box-shadow:0 10px 34px rgba(0,0,0,.42)',
  'color:#f0e4ca','font:600 11px/1.55 DM Sans,sans-serif',
  'letter-spacing:.055em','text-align:center','pointer-events:none'
].join(';');
document.getElementById('bottomMessages').prepend(interactionPrompt);
const interactionPromptStyle=document.createElement('style');
interactionPromptStyle.textContent=[
  '#interactionPrompt[hidden]{display:none!important}'
].join('');
document.head.appendChild(interactionPromptStyle);
const touchActions=document.querySelector('#mobile .actions');
if (touchActions && typeof ResizeObserver !== 'undefined') {
  // Update layout only when the existing visible action stack changes height.
  new ResizeObserver(([entry])=> {
    document.documentElement.style.setProperty('--touch-actions-height', Math.ceil(entry.contentRect.height)+'px');
  }).observe(touchActions);
}
if (typeof ResizeObserver !== 'undefined') {
  const moveTrainingStatus=()=>trainingHud.style.setProperty('top',
    Math.ceil(vitalsHud.getBoundingClientRect().bottom+10)+'px','important');
  new ResizeObserver(moveTrainingStatus).observe(vitalsHud);
  window.addEventListener('resize',moveTrainingStatus);
}

function toast(message) {
  const element = document.getElementById('toast');
  element.textContent = message;
  element.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => element.classList.remove('show'), 2600);
}

const elementalCasterPack=new URL('../assets/animations/elemental-verified.ara-pack.json?v=elementals-20261227',import.meta.url).href;
const elementalBalancePack=new URL('../assets/animations/elemental-z5-upper.ara-pack.json?v=quake-z5-dec27',import.meta.url).href;
const elementalCasterIds=['storm_summon_h','pickup_kneeling','spell_double_enter','spell_double_shoot_loop','spell_double_exit'].map(id=>'elemental-verified/'+id);
const elementalBalanceIds=['brooklyn-quake-brace/z5_upper'];
const hasFireCaster=player.custom&&player.classId==='elemental'&&player.elementId==='fire';
const fireWallPack=new URL('../assets/animations/elemental-fire-wall.ara-pack.json',import.meta.url).href;
const hasElementalCaster=player.custom&&player.classId==='elemental'&&['earth','air','water'].includes(player.elementId);
markIOS('Carregando '+playerShort);
const character = await createCharacter({
  scene, lowMemory:isTouchDevice, limitActorTextures:appleTouch,
  ...(player.source?{characterSource:player.sourceKind==='native-glb'?{model:new URL(player.source,import.meta.url).href,name:playerName,motionBank:new URL(player.motionBank,import.meta.url).href,extraMotionBanks:(player.extraMotionBanks??[]).map(url=>new URL(url,import.meta.url).href)}:player.source}:{}),characterName:playerName,attachCarterAccessories:player.attachCarterAccessories,sharedPlayerMotion:player.sharedMotion,preserveNativeAppearance:player.sourceKind==='native-glb',allowHorusAvatar:player.horusAvatar,
  creatorAppearance:player.custom?player.appearance:null,characterDetail:player.characterDetail??'medium',allowDoubleJump:player.maxJumps!==1,allowCombatCombo:player.combatCombo!==false,extraMotionPacks:[elementalBalancePack,elementalCasterPack,...(hasFireCaster?[fireWallPack]:[])],extraMotionIds:[...elementalBalanceIds,...elementalCasterIds,...(hasFireCaster?['brooklyn-fire-wall/raise_hand']:[])],
  ground: groundSurfaces,
  onModeChange: (mode) => {
    const status = document.getElementById('status');
    if (status) status.innerHTML = 'TERCEIRA PESSOA<br>' + mode.toUpperCase();
  }
});
character.model.position.set(...zones.dock.pos);
markIOS(playerShort+' pronto');
const inventoryPanel=document.getElementById('inventoryPanel');
if(inventoryPanel)inventoryPanel.setAttribute('aria-label','Inventário de '+playerShort);
const hint=document.getElementById('hint');
if(player.custom&&!profileCanCast(player,'a-max')&&hint)hint.innerHTML=hint.innerHTML.replace(/<span class="key">1<\/span> A’MAX &nbsp; /,'');
if(!player.horusAvatar&&hint)hint.innerHTML=hint.innerHTML.replace(/<span class="key">H<\/span> Avatar de Hórus &nbsp; /,'');
if(!player.birdReady&&hint)hint.innerHTML=hint.innerHTML.replace(/<span class="key">T<\/span> Falcão &nbsp; /,'');
else if(hint&&player.birdForm==='kite')hint.innerHTML=hint.innerHTML.replace('Falcão',birdLabel);
const carterVeilGhost=createVeilRefraction(THREE,character.model);
const stealth=createVeilStealth({
 smoke(actor){
  if(actor==='carter'){
   const p=controller.getPosition();divineWords?.veilEffect(actor,p,controller.zone);khufuPreview?.noticeVeil(p);
  }else{
   const p=waltPilot?.actorPosition?.();
   if(p){divineWords?.veilEffect(actor,p,controller.zone);khufuPreview?.noticeVeil(p);}
  }
 },
 onChange(actor,hidden){
  if(actor==='carter')document.documentElement.toggleAttribute('data-carter-veiled',hidden);
 }
});
syncCarterInjury();
if (character.human) character.human.reset();

let activeNavTarget = 'dock';
function syncNavTarget(target) {
  activeNavTarget = target;
  document.querySelectorAll('.nav button').forEach(button => {
    const buttonTarget = button.dataset.place || button.dataset.zone;
    button.classList.toggle('active', buttonTarget === activeNavTarget);
  });
}

const controller = createThirdPersonController({
  THREE, camera, canvas, character, zones, colliders,maxJumps:player.maxJumps??2,
  stairRamps,
  walkableCurves,
  walkablePlatforms,
  zonePortals,
  spiralStair: walkableHouseEnabled?null:world.spiralStair,
  onZoneChange: (name, zone, transition) => {
    const walkedFromAdjacent=walkableHouseEnabled&&transition?.continuous;
    // Reset Training art before constructing or rendering the destination,
    // even if the new room takes time to load or fails.
    if (name !== 'training' && !walkableHouseEnabled) trainingLook?.setActive(false);
    if(name!=='dock')falconSpell?.abort({restore:false});
    // A casca externa invisível escreve profundidade para ocultar a mansão do lado de fora.
    // Dentro dos cômodos, essa máscara deve ser desligada para não encobrir as paredes internas.
    if (name === 'training') trainingBreadcrumb('building-room');
    else { try { sessionStorage.removeItem(trainingKey); } catch {} }
    roomEntry.record(name, 'building-room');
    if(!walkedFromAdjacent||!finalizedRooms.has(name))ensureRoom(name);
    activateRoom(name);
    roomEntry.record(name, 'room-built');
    if(appleTouch&&roomRoots[name]&&!iosRoomPrepared.has(name))beginIOSRoomWarmup(name,zone.label);
    if (name === 'training') trainingBreadcrumb('room-built');
    mansionRevealGroup.visible = name === 'dock';
    magicalInteriorGroup.visible = name !== 'dock';
    document.getElementById('zoneName').textContent = zone.label;
    syncNavTarget(name);
    if(name==='dock')scheduleFlightAssetPrefetch();
    const notices = {
      dock: 'Margem do Brooklyn — do lado de fora, o que se vê é apenas o antigo galpão industrial.',
      hall: 'Grande Salão · Thoth no centro, Biblioteca atrás do Olho de Hórus.',
      library: 'Biblioteca subterrânea — câmara circular escavada na rocha.',
      bedroom: bedroomWingPilot?'Ala dos quartos — portas laterais de Carter, Sadie e hóspedes.':'Quarto de Carter — suíte com banheiro e deck sobre o East River.',
      training: 'Sala de Treinamento — prática de magia e desafios de Rá.'
    };
    if(!walkedFromAdjacent)toast(name === 'training' && previousTrainingEntry?.active
      ? 'Sala de treinamento — modo de recuperação: scans externos suspensos nesta sessão.'
      : notices[name] || zone.label);
  }
});
revealCameraCue=()=>controller.focusOnRoof();

function teleportToFreak() {
  if(falconSpell?.active)return false;
  // Reentra primeiro na camada externa para manter Freak, a escada e o telhado visíveis.
  if (!controller.teleport('dock')) return false;
  const berth=FREAK_ROOF_BERTH;
  if(freakRoofBoat){
    const {x,y,z}=berth.exit;
    controller.placeAt(new THREE.Vector3(x,y,z),new THREE.Vector3(berth.x,y,berth.z));
    freakBot.prepareTow();
  }else{
    controller.placeAt(new THREE.Vector3(25.9,13.10,11.0),new THREE.Vector3(28.55,13.10,11.0));
  }
  syncNavTarget('freak');
  document.getElementById('startscreen').classList.add('hidden');
  toast(freakRoofBoat?'Ninho de Freak. Embarque pelo lado da canoa.':'Freak está no telhado. Aproxime-se para interagir.');
  return true;
}

// The Cat of Sadie remains a house resident, not a mounted or combat summon.
if((player.id==='sadie'||player.custom)&&walkableHouseEnabled)muffinCompanion=createMuffinCompanion({THREE,scene,
 platforms:()=>walkablePlatforms,ramps:()=>stairRamps,curves:()=>walkableCurves,colliders:()=>colliders,
 libraryReady:()=>finalizedRooms.has('library'),allowLoad:()=>finalizedRooms.has('hall')&&!iosRoomWarm&&!pendingTravel,
 readStair:(p,f)=>stairBelow(p,f,stairRamps,walkableCurves),readCamera:()=>camera,
 readVisible:room=>magicalInteriorGroup.visible&&(room==='archive'?libraryApproachRoot.visible:roomRoots[room]?.visible===true)});
const readSpellPropPlayer = () => ({ position:controller.getPosition(), forward:controller.getForward(), zone:controller.zone });
const readBodyCaster = () => ({ position:controller.getPosition(), forward:character.getForward().setY(0).normalize(), zone:controller.zone });
const referenceCrate = scene.getObjectByName('caixote industrial de madeira');
const referenceCrateModels = referenceCrate ? [referenceCrate, ...scene.children.filter(n=>
  n.name === 'travessa do caixote' && Math.abs(n.position.x-referenceCrate.position.x)<.01
    && Math.abs(n.position.z-referenceCrate.position.z)<1)] : [];
const spellProps = createSpellProps({
  THREE, roomRoots, outdoors:scene, zones, colliders, interactables, crateModels:referenceCrateModels,
  readPlayer:readSpellPropPlayer, lineClear:repairLineClear, spendEnergy:playerVitals.spendEnergy,
  canSpendEnergy:playerVitals.canSpendEnergy,
  blocked:() => {
    const status=trainingRoom.getStatus();
    return (controller.zone==='training' && (status.challengeActive || status.targetPracticeActive))
      || Boolean(freakRiverPilot?.isRiding() || falconSpell?.active || activeSeat);
  },
  onMessage:toast
});
spellProps.ensure('dock');
const haDiFloorRay=new THREE.Raycaster(undefined,undefined,.03,2.25),haDiDown=new THREE.Vector3(0,-1,0);
const spellResidueFloorRay=new THREE.Raycaster(undefined,undefined,.01,2.6);
const spellResidue=createSpellImpactResidue({T:THREE,scene,camera,mobile:isTouchDevice,readFloor:(p)=>{spellResidueFloorRay.set(p.clone().add(new THREE.Vector3(0,.12,0)),haDiDown);return spellResidueFloorRay.intersectObjects(groundSurfaces,false).find(h=>{for(let b=h.object;b;b=b.parent)if(!b.visible)return false;return true;})?.point.y??null;}});
const trainingFractures=createTrainingFractures({T:THREE,scene,mobile:isTouchDevice,readFloorMesh:()=>trainingRoomImpl?.floorMesh,readRoomRoot:()=>roomRoots.training});
// Scene-only overlay stays below vignette and all interactive HUD (z-index >=4).
const amaxImpactOverlay=document.createElement('div');amaxImpactOverlay.setAttribute('aria-hidden','true');amaxImpactOverlay.hidden=true;
amaxImpactOverlay.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:1;opacity:0;background:linear-gradient(0deg,transparent 0%,rgba(255,255,255,.87) 16%,transparent 20%,transparent 42%,rgba(255,255,255,.92) 45%,transparent 49%,transparent 76%,rgba(255,255,255,.70) 81%,transparent 85%),radial-gradient(ellipse at center,rgba(255,255,255,.66),rgba(255,255,255,.04) 82%)';
document.body.appendChild(amaxImpactOverlay);
const amaxImpactFeedback=createAmaxImpactFeedback({T:THREE,scene,camera,overlay:amaxImpactOverlay,touch:isTouchDevice,
 reduced:()=>matchMedia('(prefers-reduced-motion: reduce)').matches,readZone:()=>controller.zone,
 readVisible:zone=>zone==='dock'||roomRoots[zone]?.visible===true,colliders});
const presentSpellImpact=data=>{amaxImpactFeedback.impact(data);const fractured=trainingFractures.hit(data);return spellResidue.hit({...data,fractured});};
const canUseGroundHaDi=()=>controller.hasGroundContact&&!activeSeat&&!character.isHaDiDown
  &&!freakRiverPilot?.isRiding()&&!falconSpell?.active;
function findHaDiGroundFocus({position,forward,zone}){
  if(!forward.lengthSq())return null;
  const origin=new THREE.Vector3();
  for(const d of [4.8,3.8,2.8,1.8,1,.62]){
    origin.copy(position).addScaledVector(forward,d);origin.y=position.y+1.32;
    haDiFloorRay.set(origin,haDiDown);
    const hit=haDiFloorRay.intersectObjects(groundSurfaces,false).find(h=>{
      if(Math.abs(h.point.y-position.y)>.8)return false;
      for(let b=h.object;b;b=b.parent)if(!b.visible)return false;
      return true;
    });
    if(!hit)continue;
    const point=hit.point.clone().add(new THREE.Vector3(0,.27,0));
    if(repairLineClear(position,point,colliders))return {kind:'ground-focus',zone,position:point,impactFloor:hit.point.y};
  }
  // In narrow or furnished space the dust can still land just ahead of the
  // caster at foot level (no target, geometry edits, or damage on this path).
  const point=position.clone().addScaledVector(forward,.30);point.y+=.09;
  if(repairLineClear(position,point,colliders))return {kind:'ground-focus',zone,position:point,impactFloor:position.y};
  // A grounded Carter can always release harmless dust even with a wall
  // flush against the forward lane. This last fallback cannot hit a prop.
  if(!controller.hasGroundContact)return null;
  return {kind:'ground-focus',zone,position:position.clone().add(new THREE.Vector3(0,.09,0)),impactFloor:position.y};
}
const spellTargets = {
  findHaDiTarget: context => trainingRoom.findHaDiTarget(context) ?? spellProps.findHaDiTarget(context),
  applyHaDi: target => target.kind==='spell-prop' ? spellProps.applyHaDi(target) : trainingRoom.applyHaDi(target)
};
const magicSystem = createMagicSystem({
  scene, camera, character, controller, trainingRoom:spellTargets,
  readGroundFocus:findHaDiGroundFocus, canUseWorldCast:canUseGroundHaDi,
  canSpendEnergy: playerVitals.canSpendEnergy,
  spendEnergy: playerVitals.spendEnergy,
  onSpellAudio:combatSound,onSpellResidue:presentSpellImpact,
  getStaffMuzzle:mode=>inventory?.getStaffMuzzle(mode),
  spellCost: 30
});
protectionSystem = createProtectionSystem({
  THREE, scene, character, controller, camera,
  canSpendEnergy: playerVitals.canSpendEnergy,
  spendEnergy: playerVitals.spendEnergy,
  energyCost: 18,
  duration: .82
});
let freakRiverPilot = null;
const protectionButton = document.getElementById('protectionButton');
document.getElementById('desktopDuelProtection')?.addEventListener('click',activateProtection);
function activateProtection() {
  if(inFormalCinematic()||character.elementalMotionStatus)return;
  if(waltPilot?.active()){
    if(!waltPilot.cast('protection'))toast('N’dah indisponível neste momento.');
    return;
  }
  if (freakRiverPilot?.isRiding()||falconSpell?.active||character.amaxMotionStatus||inventory?.isTransitioning||inventory?.committedAttack) return;
  const result = protectionSystem.activate();
  if(result?.success)inventory?.setWardPresentation(true);
  if(result?.success){combatSound('conjure',controller.getPosition());voicePreview.spell('protection',playerShort,carterVoicePoint());}
  if (result?.message) toast(result.message);
}
protectionButton?.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch' && event.button !== 0) return;
  event.preventDefault();
  activateProtection();
});
protectionButton?.addEventListener('click', event => {
  if (event.detail > 0 && window.PointerEvent) return; // Pointer already triggered it.
  event.preventDefault();
  activateProtection();
});
document.addEventListener('keydown', event => {
  if (event.code !== 'KeyQ' || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
  if (document.getElementById('startscreen').classList.contains('hidden') === false) return;
  if (document.activeElement?.matches('input,textarea,[contenteditable="true"]')) return;
  event.preventDefault();
  activateProtection();
}, true);

const haDiButton = document.getElementById('haDiButton');
function castHaDi({quiet=false}={}) {
  if(inFormalCinematic())return {success:false,message:'Aguarde o fim da apresentação.'};
  if(freakRiverPilot?.isRiding()||falconSpell?.active)return {success:false,message:'Volte ao chão antes de conjurar HA-DI.'};
  if(waltPilot?.active()){
    const result=waltPilot.castHaDi();
    if(!quiet&&result.message)toast(result.message);
    return result;
  }
  const result = magicSystem.castHaDi();
  if(result?.success){divineWords?.breakVeil();voicePreview.spell('ha-di',playerShort,carterVoicePoint());}
  if(!quiet&&result?.message)toast(result.message);
  return result;
}
haDiButton?.addEventListener('click', event => {
  event.preventDefault();
  castHaDi();
});


const HORUS_AVATAR_COST = 40;
const horusAvatarButton = document.getElementById('horusAvatarButton');
let horusSummonPending=false;
async function toggleHorusAvatar() {
  if(!profileCanCast(player,'horus-avatar'))return false;
  if(waltPilot?.active())return toast('Neste duelo, use HA-DI e N’dah.');
  if (freakRiverPilot?.isRiding()||falconSpell?.active) return;
  if (character.isHorusAvatarActive) {
    character.setHorusAvatarActive(false);
    toast('A manifestação dourada de Hórus se desfaz ao redor de Carter.');
    return;
  }
  const summonZone=controller.zone;
  if(horusSummonPending)return;
  if(!character.canFitHorusReview(summonZone,walkablePlatforms)){toast('O teto é baixo demais para invocar Hórus aqui.');return;}
  if(!character.horusVisual.ready){
    horusSummonPending=true;
    toast('Preparando a forma de Hórus…');
    try{
      if(!await character.ensureHorusVisual()){
        toast('Não foi possível preparar Hórus. Toque de novo para tentar.');
        return;
      }
    }finally{horusSummonPending=false;}
    if(controller.zone!==summonZone||freakRiverPilot?.isRiding()||falconSpell?.active)return;
    if(!character.canFitHorusReview(summonZone,walkablePlatforms)){toast('O teto é baixo demais para invocar Hórus aqui.');return;}
  }
  if (!playerVitals.spendEnergy(HORUS_AVATAR_COST)) {
    toast('Energia insuficiente para invocar o Avatar de Hórus. São necessários 40 pontos.');
    return;
  }
  character.setHorusAvatarActive(true);
  toast('O Avatar de Combate de Hórus envolve Carter. Seus movimentos são compartilhados.');
}
horusAvatarButton?.addEventListener('click', event => {
  event.preventDefault();
  toggleHorusAvatar();
});

const waxGuardian=player.waxGuardian&&new URL(location.href).searchParams.get('waxGuardian')!=='0'?createWaxGuardian({
  THREE,scene,notify:toast,interactables,deferAssets:appleTouch,
  place:onRelease=>character.startGuardianPlace({onRelease}),
  markHand:()=>character.getCastPalmPosition('Right'),
  steerFacing:target=>{const p=controller.getPosition();controller.placeAt(p,p.clone().set(target.x,p.y,target.z));},
  craft:()=>character.playAction('carter-lmun/wrap_shabti',{fade:.11,interruptOnMovement:false}),
  read:()=>({position:controller.getPosition(),forward:character.getForward(),zone:controller.zone,
    palm:character.getCastPalmPosition('Left').lerp(character.getCastPalmPosition('Right'),.5),
    grounded:controller.hasGroundContact,action:character.activeActionId,duel:Boolean(waltPilot?.active()),
    available:playerVitals.health>0&&!inFormalCinematic()&&!falconSpell?.active&&!freakRiverPilot?.isRiding()}),
  targets:position=>waltPilot?.active()?[...waltPilot.boneGuardianTargets(),waltPilot.guardianTarget()].filter(Boolean):trainingRoom.getGuardianTargets({position,zone:controller.zone}),
  hit:(target,source,hand)=>String(target.id).startsWith('duel-bone-')?waltPilot?.boneGuardianStrike(target.id,source,hand):target.id==='duel-rival'?waltPilot?.guardianStrike(source,hand):trainingRoom.hitGuardianTarget(target.id,source,hand),
  canSummon:()=>Boolean(controller.hasGroundContact&&!activeSeat&&!inFormalCinematic()&&
    !freakRiverPilot?.isRiding()&&!falconSpell?.active&&playerVitals.health>0&&!magicSystem.isCasting&&
    !protectionSystem.isActive&&!character.activeActionId&&!character.amaxMotionStatus&&!character.isHorusAvatarActive),
  clear:(a,b,except)=>{
    const zone=zones[controller.zone];
    const basis=zone?.walkingCollisionClass?colliders.filter(c=>c.walkingCollisionClass===zone.walkingCollisionClass):colliders;
    const obstacles=except?basis.filter(c=>c!==except):basis;
    const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;
    // Check both shoulders of the actual small model, not just the floor centre.
    for(const side of [0,-.11,.11]){
      const x=side*dz/l,z=-side*dx/l;
      if(!clearGuardianLane({x:a.x+x,y:a.y,z:a.z+z},{x:b.x+x,y:b.y,z:b.z+z},obstacles))return false;
    }
    return true;
  },
  ground:(x,z,y)=>{
    haDiFloorRay.set(new THREE.Vector3(x,y+.48,z),haDiDown);
    return haDiFloorRay.intersectObjects(groundSurfaces,false).find(h=>{
      if(Math.abs(h.point.y-y)>.29)return false;
      for(let o=h.object;o;o=o.parent)if(!o.visible)return false;
      return true;
    })?.point.y;
  }
}):null;
const horusHandsFree=()=>!inventory.activeItem&&!inventory.isTransitioning;
const horusFistAvailable=()=>player.horusFists&&horusHandsFree()&&!inFormalCinematic()&&!waltPilot?.active()&&
  !freakRiverPilot?.isRiding()&&!falconSpell?.active&&!activeSeat&&playerVitals.health>0&&!character.isHorusAvatarActive;
const horusFists=player.horusFists?createHorusFists({
 THREE,scene,character,read:readBodyCaster,spend:playerVitals.spendEnergy,
 available:horusFistAvailable,
 canSummon:()=>horusFistAvailable()&&!controller.isAirborne&&!character.activeActionId&&
   !character.amaxMotionStatus&&!magicSystem.isCasting&&!protectionSystem.isActive,
 onPunch:ctx=>{if(waltPilot?.active()){const message=waltPilot.meleeBones('khefa',ctx.position,ctx.forward);if(message){divineWords?.breakVeil();toast('KHEFA · '+message);}return {ok:!!message,message};}return divineWords.hitHorusFists(ctx,FIST_RANGE);}
}):{warm:async()=>false,strike:()=>false,update:()=>{},status:()=>({active:false}),summon:()=>({ok:false,message:'Espaço reservado.'})};
let staffLeopard = null;
const inventory = createInventory({
  THREE, scene, character, mobile:isTouchDevice, notify:toast, onUnarmedAttack:()=>horusFists.strike(), onUnarmedContact:()=>{const {position,forward}=readBodyCaster();if(waltPilot?.active())waltPilot.meleeBones('fist',position,forward);else trainingRoomImpl?.meleeContact({position,forward,zone:controller.zone});}, waxGuardian,deferStaff:isTouchDevice,canEquip:id=>classAllowsEquipment(player,id)&&(id!=='wax_lump'||player.waxGuardian)&&(id!=='staff'||player.staffEquipmentReady),
  staffModel:player.staffModel?{...player.staffModel,url:new URL(player.staffModel.source,import.meta.url).href}:undefined,
  onMeleeEffort:()=>player.id==='carter'&&voicePreview.breath('effort',playerShort,carterVoicePoint()),
  healPotion: amount=>{
    if(inFormalCinematic()||freakRiverPilot?.isRiding()||falconSpell?.active||
       activeSeat||controller.isAirborne||magicSystem.isCasting||character.isHorusAvatarActive||
       protectionSystem.isActive)return {ok:false,amount:0,reason:'blocked'};
    const formalHeal=waltPilot?.tryPotionHeal?.(amount);
    if(formalHeal!=null)return formalHeal;
    // Fail closed if a formal fight is active but its own alternate-health
    // engine has not loaded. Never heal the ordinary bar by accident.
    if(formal.snapshot().phase==='active')return {ok:false,amount:0,reason:'blocked'};
    if(playerVitals.health<=0)return {ok:false,amount:0,reason:'defeated'};
    if(!waltPilot?.active()&&!(controller.zone==='training'&&trainingRoom.getStatus().challengeActive)){
      return {ok:false,amount:0,reason:'calm'};
    }
    const outcome=playerVitals.tryRecoverHealth(amount);
    if(outcome.ok)syncCarterInjury();
    return outcome;
  },
  setControlsLocked: (locked, options) => { if (!freakRiverPilot?.isRiding()&&!falconSpell?.active) controller.setLocked(locked, options); },
  staffSpellContext: () => {
    const practice = trainingRoom.getStatus();
    if (controller.zone === 'training' && practice.targetPracticeActive && !practice.challengeActive && !duelHud?.active) return null;
    return waltPilot?.active()?'walt-duel':controller.zone;
  },
  canUse: weapon => {
    if(inFormalCinematic()||waltPilot?.isPlayerFrozen?.()||character.elementalMotionStatus||!classAllowsEquipment(player,weapon))return false;
    if(weapon==='staff'&&!player.staffSummonReady)return false;
    if((waltPilot?.active()&&(weapon==='staff'?(!waltPilot.canLaunchLeopard()||staffLeopard?.status.state!=='idle'||staffLeopard?.status.loadState!=='loaded'):!waltPilot.canMeleeBones()))||protectionSystem.isActive||character.isProtectionPoseActive||character.amaxMotionStatus||controller.isAirborne)return false;
    if (freakRiverPilot?.isRiding()||falconSpell?.active) return false;
    if (weapon !== 'staff') return true;
    return Boolean(zones[controller.zone]);
  },
  onBlockedUse: weapon => {
    if(weapon==='staff')toast('Não foi possível usar o cajado neste ambiente.');
  },
  onUse: (weapon) => {
    divineWords?.breakVeil();
    if(waltPilot?.active()&&weapon!=='staff'){
      const result=waltPilot.meleeBones(weapon,readBodyCaster().position,readBodyCaster().forward);
      if(result)toast(result);return;
    }
    const practice = trainingRoom.getStatus();
    if (weapon === 'staff' && controller.zone === 'training' && practice.targetPracticeActive && !practice.challengeActive && !duelHud?.active) {
      const spellCost = 12;
      if (!playerVitals.spendEnergy(spellCost)) {
        toast('Energia insuficiente para lançar o orbe de treino.');
        return;
      }
      const practiceResult = trainingRoom.onWeaponUse({
        weapon, position: controller.getPosition(), forward: controller.getForward(), zone: controller.zone
      });
      if (practiceResult) toast(practiceResult);
      return;
    }
    if (weapon === 'staff') {
      if(!player.staffSummonReady)return;
      const inDuel=Boolean(waltPilot?.active());
      if(inDuel&&(!waltPilot.canLaunchLeopard()||staffLeopard?.status.state!=='idle'||staffLeopard?.status.loadState!=='loaded')){
        toast('O cajado precisa estar pronto e '+playerShort+' precisa de energia para invocar.');return;
      }
      if(appleTouch&&staffLeopard.status.loadState!=='loaded'){
        staffLeopard.prepare(true);toast('Preparando o '+staffFormLabel+'. Tente lançar o cajado de novo em instantes.');return;
      }
      const staffObject = inventory.releaseStaff();
      if (!staffObject) return;
      const launched = staffLeopard?.summon({
        staff: staffObject,
        position: controller.getPosition(),
        forward: readBodyCaster().forward,
        zone: controller.zone,
        floor: controller.isAirborne ? zones[controller.zone].base : controller.getPosition().y,
        bounds: zones[controller.zone].bounds,duel:inDuel
      });
      if(launched&&inDuel)waltPilot.payLeopard();
      if (!launched) {
        inventory.reclaimStaff();
        toast('Não foi possível lançar o cajado agora.');
      }
      return;
    }
    const result = trainingRoom.onWeaponUse({ weapon,...readBodyCaster() });
    if (result) toast(result);
  }
});

divineWords=createDivineWords({
  THREE,scene,camera,touch:isTouchDevice,playerName:playerShort,readCaster:readBodyCaster,interactables,colliders,lineClear:repairLineClear,training:trainingRoom,
  inventory,stealth,blocked:id=>Boolean(!profileCanCast(player,id)||character.elementalMotionStatus||(waltPilot?.active()&&id!=='l-mun')||freakRiverPilot?.isRiding()||falconSpell?.active||activeSeat||
      controller.isAirborne||character.isHorusAvatarActive||magicSystem.isCasting||playerVitals.health<=0),
  fireRoot:()=>roomRoots[controller.zone]??scene,fireProps:spellProps.fireTargets,repairProps:spellProps,
  actorFireTargets:zone=>interactables.filter(n=>n.kind==='house-resident'&&n.zone===zone&&n.isAvailable?.()).map(n=>({
    kind:'actor',key:n,position:n.position,hitRadius:.51,alive:()=>n.zone===zone&&n.isAvailable(),
    chest:()=>n.chest?.()??n.position.clone().add(new THREE.Vector3(0,n.chestHeight??1.08,0)),
    onFire:()=>n.onFire?.()??housePopulation.fireHit(n.name),
  })),
  handOrigin:side=>character.getCastPalmPosition(side),
  staffMuzzle:mode=>inventory.getStaffMuzzle(mode),
  onSpellAudio:combatSound,onSpellResidue:presentSpellImpact,
  onVeilSound:position=>houseAudio.play('lmun-whoosh',position,.50),
  onAmaxAudio:(phase,position)=>houseAudio.play('amax-'+phase,position,{conjure:.48,release:.82,impact:.94}[phase]??.75),
  beginSpellMotion:mode=>character.startGrimoireMotion(mode),readSpellMotion:()=>character.amaxMotionStatus,stopSpellMotion:()=>character.stopAmaxMotion(),
  amaxBlocked:()=>Boolean(character.isProtectionPoseActive||character.activeActionId),
  canSpend:playerVitals.canSpendEnergy,spend:playerVitals.spendEnergy,toast,
  onDamage:(damage,attacker)=>{
    const trainingDamage=Math.min(damage,playerVitals.health-1);
    if(trainingDamage>=1)handlePlayerHit({damage:trainingDamage,maxHealth:100,attacker:attacker.clone(),playerPosition:controller.getPosition().clone()});
  }
});
divineWords.installZone('dock',scene,{beacon:[6.1,0,36.9],cache:[4.65,0,37.55],sentinel:[5.4,0,39.7]});
const elementalFloorRay=new THREE.Raycaster(undefined,undefined,.01,3.6);
function elementalFloor(point,zone){
 const base=zones[zone]?.base??controller.getPosition().y;
 elementalFloorRay.set(point.clone().setY(Math.max(point.y+.45,base+1.2)),haDiDown);
 const hit=elementalFloorRay.intersectObjects(groundSurfaces,false).find(h=>{
  for(let n=h.object;n;n=n.parent)if(!n.visible)return false;
  return Math.abs(h.point.y-base)<1.25;
 });return hit?.point.y??null;
}
function elementalRoomBounds(zone){
 const b=zone==='training'?[-35.55,-15.15,-16.65,15.65]:zones[zone]?.bounds;
 return Array.isArray(b)&&b.length>=4?{min:{x:b[0],z:b[2]},max:{x:b[1],z:b[3]}}:null;
}
function elementalCeiling(point,zone){
 if(zone==='training')return 20.375+Math.sqrt(Math.max(0,9.6**2-(point.x+25.35)**2));
 if(zone==='dock')return Infinity;
 return (zones[zone]?.base??point.y)+4.2;
}
function elementalClear(a,b,zone,target=null){
 if(!a||!b)return false;const delta=b.clone().sub(a),room=zones[zone];
 const ignored=new Set([target?.obstacle,...(target?.ignoreObstacles??[])].filter(Boolean));
 for(const c of colliders){
  if(ignored.has(c))continue;
  if(c.walkingZones&&!c.walkingZones.includes(zone))continue;
  if(room?.walkingCollisionClass&&c.walkingCollisionClass!==room.walkingCollisionClass)continue;
  if(![c.minX,c.minY,c.minZ,c.maxX,c.maxY,c.maxZ].every(Number.isFinite))continue;
  let start=0,end=1;for(const ax of ['x','y','z']){const d=delta[ax],lo=c['min'+ax.toUpperCase()],hi=c['max'+ax.toUpperCase()];
   if(Math.abs(d)<1e-8){if(a[ax]<lo||a[ax]>hi){start=2;break;}continue;}const x=(lo-a[ax])/d,y=(hi-a[ax])/d;start=Math.max(start,Math.min(x,y));end=Math.min(end,Math.max(x,y));if(start>end)break;}
  if(start<=end&&end>.025&&start<.985)return false;
 }return true;
}
const npcElementalVfx=createElementalSpecialVfx({T:THREE,scene,mobile:isTouchDevice,readCeiling:elementalCeiling,readRoomBounds:elementalRoomBounds,readFloorMesh:z=>z==='training'?trainingRoomImpl?.floorMesh:null});
const elementalVfx=hasElementalCaster?createElementalSpecialVfx({T:THREE,scene,mobile:isTouchDevice,readCeiling:elementalCeiling,readRoomBounds:elementalRoomBounds,readFloorMesh:zone=>zone==='training'?trainingRoomImpl?.floorMesh:null}):null;
const waterVfx=player.custom&&player.classId==='elemental'&&player.elementId==='water'?createWaterSpecialVfx({T:THREE,scene,mobile:isTouchDevice,readRoomBounds:elementalRoomBounds}):null;
if(waterVfx)renderer.transmissionResolutionScale=isTouchDevice?.40:.55;
const elementalCooldowns=new Map();let elementalClock=0,elementalWasDuel=false,elementalLiftSmooth=0;
const elemental=hasElementalCaster?createElementalSpecials({T:THREE,
 readCaster:()=>({id:'carter',profile:player,position:controller.getPosition(),forward:readBodyCaster().forward,zone:controller.zone,grounded:!controller.isAirborne,blocked:Boolean(inFormalCinematic()||waltPilot?.isPlayerFrozen?.()||freakRiverPilot?.isRiding()||falconSpell?.active||activeSeat||character.isProtectionPoseActive||magicSystem.isCasting||playerVitals.health<=0||(!character.elementalMotionStatus&&character.activeActionId)||inventory.isTransitioning),alive:playerVitals.health>0,targetId:controller.hasDuelTarget?'npc':null}),
 canUseSpell:(_c,s)=>profileCanCast(player,s.id),
 readTargets:()=>waltPilot?.active()?waltPilot.elementalTargets?.('carter')??[]:trainingRoomImpl?.elementalTargets?.({zone:controller.zone})??[],
 readFloor:elementalFloor,readRoomBounds:elementalRoomBounds,lineClear:elementalClear,
 isGroundOccupied:(p,z)=>interactables.some(n=>n.zone===z&&n.kind==='house-resident'&&n.isAvailable?.()&&Math.hypot(p.x-n.position.x,p.z-n.position.z)<1.05),
 canSpend:(cost,c,s)=>waltPilot?.active()?Boolean(waltPilot.elementalCanSpend?.('carter',s)):playerVitals.canSpendEnergy(cost)&&elementalClock>=(elementalCooldowns.get(s.id)??0),
 cannotSpendReason:cost=>((waltPilot?.active()?waltPilot.snapshot().duel.actors?.carter?.energy:playerVitals.energy)??0)<cost?'Energia insuficiente.':'Aguarde a recuperação ou a recarga da magia.',
 spend:(cost,c,s)=>{if(waltPilot?.active())return waltPilot.elementalSpend?.('carter',s);if(!playerVitals.spendEnergy(cost))return false;elementalCooldowns.set(s.id,elementalClock+(s.cooldown??s.recover));return true;},
 beginMotion:(s,release)=>character.beginElementalMotion(s,release),
 stopMotion:()=>character.stopElementalMotion(),
 previewContact:req=>waltPilot?.active()?waltPilot.elementalPreview?.(req):null,
 resolveContact:req=>waltPilot?.active()?waltPilot.elementalContact?.(req):trainingRoomImpl?.elementalContact?.(req)??{kind:'miss',point:req.point},
 onBalance:({target,active,...data})=>{if(target==='carter'){controller.setElementalBalance?.(active);character.setElementalBalance(active);}else waltPilot?.setElementalBalance?.(target,active,data);},
 onGroundStrike:data=>trainingFractures.hit(data),
 onEffect:(phase,data)=>{if(isWaterSpell(data.spell))waterVfx?.event(phase,data);else elementalVfx.event(phase,data);if(phase==='charge')combatSound('conjure',data.origin??data.point);else if(phase==='impact'||phase==='strike'||phase==='ground-strike')combatSound('impact',data.point);}
}):null;


let trainingWasActive=false;
const trainingBattle=()=>{if(controller.zone!=='training'||formalReserved||waltPilot?.active())return null;const status=trainingRoom.getStatus();return status.challengeActive?{...status,kind:'shabti'}:status.targetPracticeActive?{...status,kind:'target'}:null;};
const trainingHawi=createTrainingHawi({T:THREE,
 readCaster:()=>({active:!!trainingBattle(),zone:controller.zone,position:controller.getPosition(),forward:readBodyCaster().forward,grounded:!controller.isAirborne,blocked:Boolean(inFormalCinematic()||character.isProtectionPoseActive||magicSystem.isCasting||playerVitals.health<=0||inventory.isTransitioning||character.elementalMotionStatus||character.amaxMotionStatus),staffReady:duelStaffReady('ha-wi',inventory),action:character.activeActionId,actionAge:character.activeActionElapsed}),
 readTargets:()=>trainingRoomImpl?.hawiTargets({zone:controller.zone})??[],
 lineClear:elementalClear,canSpendEnergy:playerVitals.canSpendEnergy,spendEnergy:playerVitals.spendEnergy,
 beginCombo:()=>character.attackStaffHawi(),getMuzzle:()=>inventory.getStaffMuzzle('hawi'),onContact:req=>trainingRoomImpl?.hawiContact(req),onEffect:(phase,data)=>hawiPulseVfx.event(phase,data)
});
const fireVfx=hasFireCaster?createFireSpecialVfx({T:THREE,scene,mobile:isTouchDevice,readCeiling:elementalCeiling,readRoomBounds:elementalRoomBounds}):null;
let fireWasDuel=false;
const fireSpecial=hasFireCaster?createFireSpecials({T:THREE,
 readCaster:()=>({id:'carter',profile:player,position:controller.getPosition(),forward:readBodyCaster().forward,zone:controller.zone,grounded:!controller.isAirborne,blocked:Boolean(inFormalCinematic()||(!waltPilot?.active()&&trainingBattle()?.kind!=='shabti')||character.isProtectionPoseActive||magicSystem.isCasting||(!character.elementalMotionStatus&&character.activeActionId)||inventory.isTransitioning),alive:playerVitals.health>0,targetId:'npc'}),
 readTargets:()=>waltPilot?.active()?waltPilot.elementalTargets?.('carter')??[]:trainingRoomImpl?.elementalTargets?.({zone:controller.zone})??[],
 allowConstructs:()=>trainingBattle()?.kind==='shabti',
 readFloor:elementalFloor,readRoomBounds:elementalRoomBounds,readCeiling:elementalCeiling,lineClear:elementalClear,
 canSpend:(cost,_c,s)=>s.id==='fire-prison'&&(waltPilot?.active()?Boolean(waltPilot?.elementalCanSpend?.('carter',s)):playerVitals.canSpendEnergy(cost)),
 spend:(cost,_c,s)=>s.id==='fire-prison'&&(waltPilot?.active()?waltPilot.elementalSpend?.('carter',s):playerVitals.spendEnergy(cost)),
 beginMotion:(s,release)=>character.beginElementalMotion(s,release),
 stopMotion:()=>character.stopElementalMotion(),
 previewContact:req=>waltPilot?.active()?waltPilot.elementalPreview?.(req):null,
 resolveContact:req=>waltPilot?.active()?waltPilot.elementalContact?.(req):trainingRoomImpl?.firePrisonContact(req)??{kind:'miss',point:req.point},
 onPrison:({target,active,...data})=>String(target).startsWith('training-shabti-')?trainingRoomImpl?.setFirePrison(target,active,data):waltPilot?.setFirePrison?.(target,active,data),
 onEffect:(phase,data)=>{fireVfx.event(phase,data);if(phase==='charge')combatSound('conjure',data.origin??data.point);else if(phase==='impact')combatSound('impact',data.point);}
}):null;
const grimoire=document.getElementById('grimoire');
const wordToggle=document.getElementById('divineWordsToggle');
const wordsFeedback=document.getElementById('wordsFeedback');
const wordButtons=document.getElementById('divineWordCards');
const touchHud=matchMedia('(pointer: coarse) and (max-width: 1100px)');
const touchGrimoire=document.getElementById('touchGrimoire');
const touchPlace=document.getElementById('mobilePlace');
const zoneLabel={dock:'Doca',hall:'Grande Salão',training:'Sala de treinamento',library:'Biblioteca',bedroom:'Ala dos quartos',infirmary:'Enfermaria',arsenal:'Arsenal',terrace:'Varanda'};
let grimoireTrigger=wordToggle;
function openGrimoire(trigger=wordToggle){
  if(duelHud?.active){if(grimoire.open)grimoire.close();duelHud.open();return;}
  if(grimoire.open){grimoire.close();return;}
  if(explorationHud.active)inventory.toggle(false);
  if(appleTouch)void inventory.preloadStaff();
  if(!document.getElementById('startscreen').classList.contains('hidden'))return;
  if(document.pointerLockElement)document.exitPointerLock?.();
  grimoireTrigger=trigger;
  wordsFeedback.textContent='Olhe na direção do alvo antes de conjurar.';
  grimoire.showModal();
}
grimoire.addEventListener('close',()=>grimoireTrigger.focus({preventScroll:true}));
wordToggle.addEventListener('click',()=>openGrimoire());
touchGrimoire.addEventListener('click',()=>openGrimoire(touchGrimoire));
const quickSpellButtons=[...document.querySelectorAll('[data-quick-spell]')];
for(const quick of quickSpellButtons){
 if(!profileCanCast(player,quick.dataset.quickSpell)){quick.hidden=true;quick.disabled=true;continue;}
 quick.addEventListener('click',()=>castWord(GRIMOIRE_WORDS.find(w=>w.id===quick.dataset.quickSpell)));
}
document.getElementById('touchDuelGrimoire').addEventListener('click',event=>openGrimoire(event.currentTarget));
document.getElementById('closeGrimoire').addEventListener('click',()=>grimoire.close());
const necroSpell={id:'necromancy-skeletons',name:'INVOCAR ESQUELETOS',short:'Invocar três aliados',desc:'Invoca três esqueletos aliados em duelo',cost:32,theme:'bone',color:0xd9c6ff,blurb:'Três esqueletos emergem dos portais e atacam o rival. Somente Necromancia; use em duelo.'};
const healSpell={id:'basic-heal',name:'CURA BÁSICA',short:'Recuperar vida',desc:'Recupera até 10 pontos de vida · 16 de energia',cost:16,theme:'ward',color:0xb8e38b,blurb:'Recupera até 10 de vida. Todas as classes; recarga curta.'};
const elementalRegistered=elemental?Object.values(ELEMENTAL_SPELLS).filter(s=>profileCanCast(player,s.id)).map(s=>({...s,blurb:s.blurb.replace(/Alyssa|Amos/g,'Seu mago')+' · Mãos livres',desc:s.short+' · mãos livres',theme:s.id.startsWith('alyssa')?'gold':'ward'})):[];
const customRegistered=player.custom?[healSpell,...(player.classId==='necromancy'?[necroSpell]:[]),...elementalRegistered,...(fireSpecial?[{...FIRE_SPECIALS['fire-prison'],short:'Aprisionar',blurb:'Ergue uma parede circular de fogo por alguns segundos. 42 de energia.',theme:'fire',color:0xff7842}]:[])]:[];
const GRIMOIRE_WORDS=grimoireEntries(DIVINE_WORDS,player,customRegistered);
function duelPrimaryAttack(){
  if((!waltPilot?.active()&&!trainingBattle())||waltPilot?.isPlayerFrozen?.()||inFormalCinematic()||inventory.isTransitioning||!classAllowsEquipment(player,inventory.activeItem))return false;
  if(inventory.activeItem==='staff'){
    // Arena engine, not the world spell system, owns this repeatable pulse.
    const result=(waltPilot?.active()?waltPilot.castHawi?.():trainingHawi.cast())??{ok:false,message:'Pulso mágico indisponível neste momento.'};
    if(result?.message)toast(result.message);
    return typeof result==='boolean'?result:Boolean(result?.ok);
  }
  return inventory.useMelee();
}
function duelObjectUse(){
  if((!waltPilot?.active()&&!trainingBattle())||waltPilot?.isPlayerFrozen?.()||inFormalCinematic()||inventory.isTransitioning||!profileItemAction(player,inventory.activeItem)?.ready)return false;

  inventory.use();return true;
}
const duelHud=createDuelHud({playerProfile:player,registeredSpecialties:customRegistered,onLock:toggleDuelLock,onOpen:()=>controller.clearUiInputs?.(),
  onMainAttack:duelPrimaryAttack,onObjectUse:duelObjectUse,onEndTraining:()=>{trainingHawi.cancel();fireSpecial?.cancel('training-end');elemental?.cancel('training-end');trainingRoomImpl?.endTraining();},onCast:spell=>{
  if((!waltPilot?.active()&&!trainingBattle())||inFormalCinematic())return;
  castWord(GRIMOIRE_WORDS.find(w=>w.id===spell.id));
}});
void horusFists.warm();
function castWord(spell){
  if(!spell?.id||spell.reserved||inFormalCinematic()||waltPilot?.isPlayerFrozen?.()||!profileCanCast(player,spell.id))return;
  if(character.elementalMotionStatus){toast('Aguarde o fim da conjuração atual.');return;}
  let result;
  if(spell.id==='fire-prison'){
    result=inventory.activeItem||inventory.isTransitioning?{ok:false,message:'Deixe as mãos livres para esta magia.'}:fireSpecial?.cast(spell.id)??{ok:false,message:'Especialidade indisponível.'};
  }else if(ELEMENTAL_SPELLS[spell.id]){
    if(!elemental||!profileCanCast(player,spell.id))return;
    if(inventory.activeItem||inventory.isTransitioning){result={ok:false,message:'Deixe as mãos livres para esta magia.'};}
    else result=elemental.cast(spell.id);
  }else if(spell.id==='basic-heal'){
    if(!player.custom||performance.now()<(castWord.healReady??0)||controller.isAirborne||character.isProtectionPoseActive||character.activeActionId||character.amaxMotionStatus||magicSystem.isCasting||activeSeat){result={ok:false,message:'Aguarde a recarga e termine o movimento.'};}
    else if(waltPilot?.active()){result=waltPilot.castBasicHeal?.()??{ok:false,message:'Cura indisponível neste duelo.'};}
    else if(playerVitals.health>=playerVitals.maxHealth){result={ok:false,message:'Sua vida já está cheia.'};}
    else if(playerVitals.energy<16){result={ok:false,message:'Energia insuficiente.'};}
    else if(character.startGrimoireMotion('knot')&&playerVitals.spendEnergy(16)){const heal=playerVitals.tryRecoverHealth(10);result={ok:heal.ok,message:heal.ok?'Cura básica · +'+heal.amount+' de vida':'Cura indisponível.'};if(heal.ok)syncCarterInjury();}
    else result={ok:false,message:'Aguarde a conjuração atual.'};
    if(result.ok)castWord.healReady=performance.now()+8000;
  }else if(spell.id==='necromancy-skeletons'){
    result=waltPilot?.active()?waltPilot.castNecromancy?.():{ok:false,message:'Invocação disponível durante duelos.'};
    result??={ok:false,message:'Invocação indisponível.'};
  }else if(spell.id==='horus-avatar'){
    if(grimoire.open)grimoire.close();
    void toggleHorusAvatar();return;
  }else if(spell.id==='ndah'){
    if(grimoire.open)grimoire.close();
    activateProtection();return;
  }else if(spell.id==='khefa'){
    result=horusFists.summon();
    if(result.ok&&horusFists.status().active){
      if(matchMedia('(pointer: coarse)').matches)result={...result,message:'KHEFA · Punhos de Hórus nas duas mãos. Toque em ATACAR de perto.'};
      voicePreview.spell('khefa',playerShort,carterVoicePoint());
    }
  }else if(spell.id==='ha-di'){
    const raw=castHaDi({quiet:true});
    result={ok:raw?.success,message:raw?.message??'HA-DI indisponível.'};
  }else if(waltPilot?.active()&&spell.id==='a-max'){
    result=!duelStaffReady('a-max',inventory)
      ?{ok:false,message:duelStaffHint('a-max')}:waltPilot.castAmax();
  }else if(waltPilot?.active()&&spell.id==='hi-nehm'){
    result=waltPilot.castHiNehm?.()??{ok:false,message:'HI-NEHM indisponível neste momento.'};
  }else if(waltPilot?.active()&&spell.id==='l-mun'){
    // Never divert through player-world mana when an arena owns the action.
    result=waltPilot.castLmun?.()??{ok:false,message:'L’MUN indisponível neste momento.'};
  }else {result=divineWords.cast(spell.id);if(result.ok)voicePreview.spell(spell.id,playerShort,carterVoicePoint());}
  wordsFeedback.textContent=result.message;
  if(result.ok&&grimoire.open)grimoire.close();
  toast(result.message);
}
document.addEventListener('keydown',event=>{
  if(event.repeat||event.altKey||event.ctrlKey||event.metaKey||(event.shiftKey&&!(duelHud.active&&(event.code==='KeyF'||event.code==='KeyR')))||
    event.target?.matches?.('input,textarea,select,[contenteditable="true"]')||
    document.activeElement?.matches('input,textarea,select,[contenteditable="true"]'))return;
  if(event.code==='KeyB'){event.preventDefault();openGrimoire();return;}
  if(duelHud.active&&(event.code==='KeyF'||event.code==='KeyR')){
    event.preventDefault();event.stopImmediatePropagation();
    if(event.code==='KeyF')duelHud.attack();else duelHud.useObject();
    return;
  }
  const key=/^(?:Digit|Numpad)([0-9])$/.exec(event.code)?.[1];
  if(key===undefined||!document.getElementById('startscreen').classList.contains('hidden'))return;
  if(duelHud.active){
    event.preventDefault();event.stopPropagation();
    if(!duelHud.openNow&&key>='1'&&key<='4')duelHud.cast(Number(key)-1);
    return;
  }
  const spell=GRIMOIRE_WORDS.find(w=>w.shortcut===key);if(!spell)return;
  event.preventDefault();event.stopPropagation();if(!spell.reserved)castWord(spell);
},true);
let grimoireSection='';
for(const spell of GRIMOIRE_WORDS){
  if(spell.section!==grimoireSection){
    grimoireSection=spell.section;
    const subtitle=document.createElement('h3');subtitle.textContent=grimoireSection;
    subtitle.style.cssText='grid-column:1/-1;margin:7px 0 1px;color:#ddd1a8;font-size:12px;text-transform:uppercase;letter-spacing:.1em';
    wordButtons.append(subtitle);
  }
  const card=document.createElement('button');
  card.type='button';
  if(spell.reserved){card.disabled=true;card.dataset.reservedWord=spell.shortcut;}else card.dataset.divineWord=spell.id;
  card.style.setProperty('--word-color','#'+spell.color.toString(16));
  const heading=document.createElement('strong');heading.textContent=spell.reserved?spell.name:spell.name+' · '+spell.short;
  const detail=document.createElement('small');detail.textContent=spell.blurb;
  const price=document.createElement('span');price.textContent=spell.reserved?'':spell.cost+' de magia';
  if(spell.shortcut!==undefined){
    const key=document.createElement('kbd');key.className='wordKey';key.textContent=spell.shortcut;
    key.setAttribute('aria-label','Atalho '+key.textContent);heading.prepend(key);
  }
  card.append(heading,detail,price);
  if(!spell.reserved)card.addEventListener('click',()=>castWord(spell));
  wordButtons.append(card);
}
if(new URLSearchParams(location.search).has('wordDiagnostics'))window.brooklynElemental=()=>({controller:elemental?.status(),vfx:elementalVfx?.status(),waterVfx:waterVfx?.status()??[],motion:character.elementalMotionStatus,npc:waltPilot?.npcElementalStatus?.(),npcVfx:npcElementalVfx.status(),fire:fireSpecial?.status(),fireVfx:fireVfx?.status()});
if(new URLSearchParams(location.search).has('wordDiagnostics'))window.brooklynTrainingFractures=()=>trainingFractures.status();
if(new URLSearchParams(location.search).has('wordDiagnostics'))window.brooklynAmaxImpact=()=>amaxImpactFeedback.status();
if(new URLSearchParams(location.search).has('wordDiagnostics'))window.brooklynGrimoire=()=>({
  ...divineWords.status(),horusFists:horusFists.status(),motion:character.amaxMotionStatus,energy:playerVitals.energy,health:playerVitals.health,zone:controller.zone
});

staffLeopard = player.staffSummonReady?(player.staffSummon==='giant-kite'?createStaffGiantKite:createStaffLeopard)({
  THREE,
  scene,
  colliders,deferAssets:appleTouch,
  addInteractable: item => interactables.push(item),
  removeInteractable: item => {
    const index = interactables.indexOf(item);
    if (index >= 0) interactables.splice(index, 1);
  },
  getTargets: ({ position, zone, duelSummon }) => duelSummon?[...(waltPilot?.boneLeopardTargets()??[]),waltPilot?.leopardTarget()].filter(Boolean):
    waltPilot?.active()?[]:trainingRoom.getLeopardTargets({ position, zone }),
  onDuelMotion:(a,b,options)=>waltPilot?.leopardStep(a,b,options)??null,
  attackTarget: (target, direction, origin) => target.skeletonDuel!=null?waltPilot?.boneLeopardStrike(target.skeletonDuel,origin):target.waltDuel?waltPilot?.leopardStrike(origin):trainingRoom.hitLeopardTarget(target, direction),
  targetVisible:target=>!stealth.isHidden(target.actorId??target.state?.actorId??(target.waltDuel?'walt':undefined)),
  onPickup: () => inventory.reclaimStaff(),
  onMessage: message => toast(message)
}):null;

// Exterior-only pilot: the human can land on the existing dock, not on water
// or a rooftop. A subsequent route can add explicit validated landing anchors.
const falconVolume=NYC_FALCON_LIMITS;
const falconSolids=collectFalconWaterfrontSolids({THREE,waterfront:waterfrontEnvironment,bridgeGroup:exterior.bridgeGroup});
const falconKeys=new Set(),freakAirKeys=new Set();
const falconTouch=document.getElementById('falconCast');
const falconPager=document.getElementById('falconAirControls');
const falconAirBoost=document.getElementById('falconBoost');
const falconSpeedFX=document.getElementById('falconSpeedFx');
const freakTakeoffFX=document.getElementById('freakTakeoffFx');
let freakTakeoffBlur=0;
function presentFreakTakeoff(dt,state){
  if(!freakTakeoffFX)return;
  const progress=state?.phase==='takeoff'?state.launchProgress:null;
  const goal=Number.isFinite(progress)?freakLaunchProfile(progress).impulse:0;
  freakTakeoffBlur+=(goal-freakTakeoffBlur)*(1-Math.exp(-dt*(goal>freakTakeoffBlur?31:23)));
  if(freakTakeoffBlur<.012)freakTakeoffBlur=0;
  freakTakeoffFX.hidden=freakTakeoffBlur===0;
  if(freakTakeoffBlur)freakTakeoffFX.style.opacity=(freakTakeoffBlur*(appleTouch?.72:.95)).toFixed(3);
}
const falconClimbButton=document.getElementById('falconClimb');
const falconDiveButton=document.getElementById('falconDive');
let boostTouch=null,speedBlur=0,nearFalconMapEdge=false,nextTouchLanding=0,canTouchLand=false;
const verticalTouches=new Map();
function clearAirBoost(){
  boostTouch=null;verticalTouches.clear();if(falconAirBoost)falconAirBoost.dataset.pressing='0';
}
function presentAirBoost(dt){
  if(!falconSpeedFX)return;
  const air=falconSpell?.phase==='flight'?falconSpell.getFlightState():null;
  const p=air?.position;
  if(p){
    const edge=Math.min(p.x-falconVolume.minX,falconVolume.maxX-p.x,p.z-falconVolume.minZ,falconVolume.maxZ-p.z);
    if(edge<12&&!nearFalconMapEdge){nearFalconMapEdge=true;toast('Borda do mapa construído. Vire para continuar explorando.');}
    else if(edge>26)nearFalconMapEdge=false;
  }else nearFalconMapEdge=false;
  // Actual velocity gates the effect: no animation at rest or against an obstacle.
  const goal=air?air.boost*THREE.MathUtils.smoothstep(air.speed,10.0,22.0):0;
  speedBlur+=(goal-speedBlur)*(1-Math.exp(-dt*(goal>speedBlur?9:13)));
  if(speedBlur<.008)speedBlur=0;
  falconSpeedFX.hidden=speedBlur===0;
  if(speedBlur>0)falconSpeedFX.style.opacity=(.95*speedBlur).toFixed(3);
}
function falconPointClear(a,b,r=.43) {
  if(!clearNYCFalcon(a,b,falconSolids,r,Boolean(realCity))||
    williamsburgFlight&&!clearNYCFalcon(a,b,williamsburgFlight.obstacles,r,false))return false;
  // Inflated swept AABB conservatively includes wing margin over a physics step.
  const lowX=Math.min(a.x,b.x)-r,highX=Math.max(a.x,b.x)+r;
  const lowZ=Math.min(a.z,b.z)-r,highZ=Math.max(a.z,b.z)+r;
  const lowY=Math.min(a.y,b.y)+.12,highY=Math.max(a.y,b.y)+.65;
  return !colliders.some(c=>lowX<c.maxX && highX>c.minX && lowZ<c.maxZ &&
    highZ>c.minZ && lowY<c.maxY && highY>c.minY);
}
function falconSafeDock(p,zone){
  if(williamsburgFlight)return waterfrontLanding(p,zone,williamsburgFlight.obstacles)&&
    waterfrontLanding(p,zone,colliders);
  return zone==='dock'&&Math.abs(p.y)<=.08&&p.x>=-26&&p.x<=28&&p.z>=20&&p.z<=55&&falconPointClear(p,{...p,y:p.y+.95},.60);
}
function movementControlState(keys){
  const stick=controller.sampleMovementStick?.() || {forward:0,turn:0};
  const k=(a,b)=>Number(keys.has(a)||keys.has(b));
  return {forward:stick.forward+k('KeyW','ArrowUp')-k('KeyS','ArrowDown'),
    right:stick.turn+k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')};
}
function falconControlState(){
  const {yaw,pitch}=controller.getFalconView();
  return {...movementControlState(falconKeys),cameraYaw:yaw,cameraPitch:pitch,
    vertical:Number(falconKeys.has('Space')||verticalTouches.has(1))-Number(falconKeys.has('ControlLeft')||falconKeys.has('ControlRight')||verticalTouches.has(-1)),
    boost:boostTouch!==null||falconKeys.has('ShiftLeft')||falconKeys.has('ShiftRight')};
}
function freakAirControlState(){
  const {yaw,pitch}=controller.getFalconView();
  const stick=controller.sampleMovementStick?.();
  return {right:THREE.MathUtils.clamp(movementControlState(freakAirKeys).right+(controller.getFreakScreenSteer?.()??0),-1,1),cameraYaw:yaw,cameraPitch:pitch,cameraRelative:true,continuousCruise:true,
    vertical:THREE.MathUtils.clamp((stick?.forward??0)+Number(freakAirKeys.has('Space')||freakAirKeys.has('ArrowUp'))-Number(freakAirKeys.has('ControlLeft')||freakAirKeys.has('ControlRight')||freakAirKeys.has('ArrowDown')),-1,1)};
}
function toggleFalconInteraction(){
  if(!player.birdReady||!falconSpell)return false;
  if(!character.hasFalconPoses()){
    toast('As animações do '+birdLabel.toLowerCase()+' ainda não carregaram. Reabra o jogo para tentar novamente.');
    return;
  }
  void falconSpell.handleToggle();
}
falconSpell=player.birdReady?(player.birdForm==='kite'?createSadieKiteSpell:createCarterFalconSpell)({
  THREE,scene,camera,character,
  dudeconPreview:new URLSearchParams(location.search).get('falconDudeconBody')!=='0',
  dudeconFullBody:new URLSearchParams(location.search).get('falconDudeconBody')!=='0',
  ...(player.birdForm==='falcon'?{assetUrl:new URL(new URLSearchParams(location.search).get('falconDudeconBody')!=='0'
    ?'../assets/models/carter-peregrine-pigeon-fullbody.glb?v=pigeon-slim-torso-01'
    :'../assets/models/carter-peregrine-restore50.glb?v=restore50-rig-20261211a',import.meta.url).href}:{}),
  isAllowed:()=>!freakRiverPilot?.isRiding()&&controller.zone==='dock'&&document.getElementById('inventoryPanel')?.hidden!==false
    &&!character.isSitting&&!character.isProtectionPoseActive&&!character.isHorusAvatarActive&&!(character.horusVisual?.fit > .045)&&!(staffLeopard?.active),
  getGroundedContext:()=>{
    const position=controller.getPosition();
    const facing=character.getForward();
    return {position,zone:controller.zone,yaw:Math.atan2(-facing.x,-facing.z),
      volume:falconVolume,grounded:!controller.isAirborne&&falconSafeDock(position,controller.zone)};
  },
  getLandingPoint:(pos,zone)=>{
    const ground={x:pos.x,y:0,z:pos.z};
    return falconSafeDock(ground,zone)?ground:null;
  },
  sweptClear:(a,b)=>falconPointClear(a,b),
  safeLanding:falconSafeDock,
  claimControls:()=>{const f=character.getForward();controller.setLocked(true);controller.setFalconView(true,Math.atan2(-f.x,-f.z));return true;},
  releaseControls:()=>{
    falconKeys.clear();controller.setFalconView(false);controller.setLocked(false);
    character.resumeLocomotion?.();
  },
  placeHuman:(p,yaw)=>{
    const foot=new THREE.Vector3(p.x,p.y,p.z);
    controller.placeAt(foot,foot.clone().add(new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw))));
  },
  onMessage:toast,
  onPose:kind=>{
    const clip=kind==='spell-start'?'carter-falcon/spell_start':
      kind==='takeoff'?'carter-falcon/jump_takeoff':'carter-moves/jump_land';
    character.playAction(clip,{fade:.10,interruptOnMovement:false});
  },
  onState:stage=>{
    const active=stage!=='human';
    const flying=['flight','landing','reverting'].includes(stage);
    document.body.classList.toggle('falcon-active',active);
    document.body.classList.toggle('falcon-in-flight',flying);
    if(falconPager)falconPager.hidden=!flying;
    if(falconTouch)falconTouch.textContent=active?'Cancelar':birdLabel;
    if(stage!=='flight')clearAirBoost();
    if(!active)falconKeys.clear();
  }
}):null;
if(falconTouch)falconTouch.textContent=birdLabel;
falconTouch?.addEventListener('click',toggleFalconInteraction);
const airLandButton=document.getElementById('falconLand');
airLandButton?.addEventListener('click',()=>{
  if(freakRiverPilot?.isRiding()) return toast(freakRiverPilot.interact());
  toggleFalconInteraction();
});
falconAirBoost?.addEventListener('pointerdown',event=>{
  if(falconSpell?.phase!=='flight'||event.button!==0||boostTouch!==null)return;
  event.preventDefault();boostTouch=event.pointerId;
  falconAirBoost.setPointerCapture?.(event.pointerId);
  falconAirBoost.dataset.pressing='1';
});
for(const eventName of ['pointerup','pointercancel','lostpointercapture']){
  falconAirBoost?.addEventListener(eventName,event=>{if(event.pointerId===boostTouch)clearAirBoost();});
}
for(const [button,dir] of [[falconClimbButton,1],[falconDiveButton,-1]]){
  button?.addEventListener('pointerdown',event=>{
    if(falconSpell?.phase!=='flight'||event.button!==0)return;
    event.preventDefault();verticalTouches.set(dir,event.pointerId);
    button.setPointerCapture?.(event.pointerId);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    button?.addEventListener(name,event=>{if(verticalTouches.get(dir)===event.pointerId)verticalTouches.delete(dir);});
  }
}
const flightKeys=new Set(['KeyW','KeyS','KeyA','KeyD','Space','ShiftLeft','ShiftRight','ControlLeft','ControlRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
window.addEventListener('keydown',event=>{
  const flightCtrl=(falconSpell?.active||freakRiverPilot?.isManual())&&(event.code==='ControlLeft'||event.code==='ControlRight');
  if((event.ctrlKey&&!flightCtrl)||event.altKey||event.metaKey||document.activeElement?.matches('input,textarea,[contenteditable="true"]'))return;
  if(event.code==='KeyT'&&document.documentElement.dataset.appReady==='true'){
    event.preventDefault();event.stopImmediatePropagation();
    if(!event.repeat)toggleFalconInteraction();
    return;
  }
  if(freakRiverPilot?.isManual()&&flightKeys.has(event.code)){
    event.preventDefault();freakAirKeys.add(event.code);event.stopImmediatePropagation();return;
  }
  if(!falconSpell?.active||event.code==='Escape')return;
  if(flightKeys.has(event.code)){event.preventDefault();falconKeys.add(event.code);}
  event.stopImmediatePropagation();
},true);
window.addEventListener('keyup',event=>{falconKeys.delete(event.code);freakAirKeys.delete(event.code);},true);
window.addEventListener('blur',()=>{falconKeys.clear();freakAirKeys.clear();clearAirBoost();});

const freakBot = createFreakCompanion({
  THREE,
  scene,
  colliders,
  interactables,
  onMessage: message => toast(message),
  nativePreview:new URLSearchParams(location.search).get('freakNative')!=='0',
  parkAtBerth:freakRoofBoat,
  home: freakRoofBoat?FREAK_ROOF_BERTH.puller:walkableHouseEnabled?FREAK_SHELTER.home:[28.55, 13.10, 11.0]
});
const currentFreakInteraction=freakBot.interactable.onInteract;
freakBot.interactable.onInteract=(...args)=>{
 const response=currentFreakInteraction(...args);
 if(typeof response==='string'&&response.includes('passa a acompanhá-lo'))freakSounds.call(freakBot.root.position);
 return response;
};
const freakPapyrusBoat = buildFreakPapyrusBoat({ THREE, scene, interactables,berth:freakRoofBoat?FREAK_ROOF_BERTH:null });

let lookingAtInspectedObject = false;
let activeSeat = null;
freakRiverPilot = createFreakRiverPilot({
  THREE, character, controller, camera, boat:freakPapyrusBoat, freak:freakBot, colliders, toast,roofBerth:freakRoofBoat,
  fixedCamera:()=>touchHud.matches,
  riverBounds:manhattanFlight?.bounds??williamsburgFlight?.carriageBounds,
  riverSolids:realCity?[...realFlightSolids,...falconSolids]:manhattanFlight?[...manhattanFlight.solids,...MANHATTAN_CITY_SOLIDS]:williamsburgFlight?.obstacles,
  spatialSolids:realCity?NYC_COLLISIONS.query:undefined,
  canBoardCarter: () => !falconSpell?.active && !activeSeat && !character.activeActionId && !character.isHorusAvatarActive && !(character.horusVisual?.fit > .045) &&
    !character.isProtectionPoseActive && (staffLeopard?.status.state ?? 'idle') === 'idle'
});
freakPapyrusBoat.interactable.prompt = freakRiverPilot.prompt;
freakPapyrusBoat.interactable.onInteract = freakRiverPilot.interact;

// Keep the arrival dock light: initialize Walt only after Carter approaches
// the Great Hall on the normal continuous route. A load error must not stop play.
let recoveryPlayerPose=null;
let waltLoading=false,formalReserved=false,formalEncounterDelay=19,formalCameraBlend=0;
const savedDuelCamera=new THREE.Vector3(),savedDuelOrientation=new THREE.Quaternion();
const wardShabtiAide=createWardShabtiAide({THREE,getRoom:()=>roomRoots.infirmary});
const duelRecovery=createDuelRecovery({
 prepareWard(){
   if(!zones.infirmary)return null;
   housePopulation.ensure(INFIRMARY_RECOVERY.zone);
   wardShabtiAide.prepare();
   return INFIRMARY_RECOVERY;
 },
 putInBed(c,ward){
   if(c.mode==='exhibition')return c.loser.adapter?.bed(ward)===true;
   if(c.loser.id!=='carter')return waltPilot?.beginDefeatRecovery(ward)===true;
   if(!controller.teleport(ward.zone))return false;
   character.stopAction?.();
   const bed=new THREE.Vector3(...ward.bed);
   controller.placeAt(bed,bed.clone().add(new THREE.Vector3(0,0,1)));
   controller.setLocked(true,{haltMomentum:true});
   const model=character.ara.scene;
   recoveryPlayerPose={model,rotation:model.quaternion.clone(),position:model.position.clone()};
   model.rotateX(-Math.PI/2);model.position.y+=ward.mattressHeight??.79;model.position.z+=.76;
   toast(playerShort+' recupera os sentidos na enfermaria.');
   return true;
 },
 rise(c,ward){
   if(c.mode==='exhibition'){c.loser.adapter?.rise(ward);return;}
   if(c.loser.id!=='carter'){waltPilot?.recoveryStep(ward.stand,{zone:ward.zone});return;}
   // Keep the waking pose in place; the following phase blends the body
   // upright BEFORE moving to the tested clear standing anchor.
 },
 animateRise(c,ward,p){
   if(c.mode==='exhibition'||c.loser.id!=='carter'||!recoveryPlayerPose)return;
   const {model,rotation,position}=recoveryPlayerPose;
   const u=THREE.MathUtils.smoothstep(p,0,.72);
   if(p<.82){
     model.quaternion.copy(rotation);
     model.rotateX(-Math.PI/2*(1-u));
     model.position.copy(position);
     model.position.y+=(ward.mattressHeight??.79)*(.67+.33*(1-u));
     model.position.z+=.76*(1-u);
   }else{
     model.quaternion.copy(rotation);model.position.copy(position);recoveryPlayerPose=null;
     controller.placeAt(new THREE.Vector3(...ward.stand),new THREE.Vector3(...ward.look));
     character.playAction?.('sit_down',{reverse:true,speed:1.6,fade:.15,interruptOnMovement:false});
   }
 },
 tryReturn(c,ward,dt){
   if(c.mode==='exhibition')return c.loser.adapter?.walk(ward,dt)===true;
   if(c.loser.id==='carter')return true;
   const at=waltPilot?.actorPosition();
   if(!at)return true;
   c.route??=[...ward.courtRoute].reverse().concat([[-20.4,16.875,-11],[-24.8,16.875,-6.2],[-26.05,16.875,-4.9]]);
   const goal=c.route[0];if(!goal)return true;
   const dest=new THREE.Vector3(...goal),len=at.distanceTo(dest);
   if(len<.045){c.route.shift();return !c.route.length;}
   const next=at.clone().lerp(dest,Math.min(1,1.42*dt/len));
   if(!residentRouteClear(at,next))return false;
   waltPilot.recoveryStep(next.toArray(),{zone:next.z<ward.entry[2]?ward.zone:'training',walking:true,yaw:Math.atan2(dest.x-at.x,dest.z-at.z)});
   return false;
 },
 onRelease(c,reason){
   if(c.mode==='exhibition'){c.loser.adapter?.release(reason);return;}
   if(c.loser.id!=='carter'){
     if(!waltPilot?.endDefeatRecovery())waltPilot?.formalReturn();
   }else{
     if(recoveryPlayerPose){const {model,position,rotation}=recoveryPlayerPose;model.position.copy(position);model.quaternion.copy(rotation);recoveryPlayerPose=null;}
     character.stopAction?.();controller.setLocked(false);
   }
   if(reason==='ward-unavailable')toast('A enfermaria ainda não está pronta.');
 }
});
const formal=createFormalDuel({playerName,playerClass:player.mageClass,opponentClassFor:name=>housePopulation.getResidentClass?.(name)??knownDuelClass(name),
 eligible:name=>Boolean(waltPilot&&!waltPilot.bookingCourt()&&(!activeSeat&&!controller.isAirborne&&!magicSystem.isCasting)&&
  !trainingRoom.getStatus().challengeActive&&!trainingRoom.getStatus().targetPracticeActive&&
  (name==='Walt'?controller.zone==='hall':housePopulation.loadedActor(name))),
 launch:name=>{
   if(name==='Walt')return waltPilot.inviteWalt({direct:true});
   const result=waltPilot.inviteResident(name,{direct:true});if(typeof result==='string')toast(result);
   return Boolean(result&&waltPilot.bookingCourt());
 },
 onReserve:on=>{formalReserved=on;if(!on)return;
   controller.clearUiInputs?.();controller.setLocked(true,{haltMomentum:true});
   // Show the accepted VS instantly, before a synchronous cold room build.
   formalView.update(formal.snapshot());
   const proceed=()=>{if(formal.snapshot().phase!=='travel')return;if(!waltPilot?.stageDirect())formal.cancel();};
   if(!travelToRoom('training',proceed))formal.cancel();
 },
 onIntro:()=>{controller.setLocked(true,{haltMomentum:true});character.playAction?.('fight_idle',{loop:true,interruptOnMovement:false});},
 onStart:()=>{controller.setLocked(false);character.stopAction?.();},
 onOutro:s=>{controller.setLocked(true,{haltMomentum:true});
  if(s.resultReason==='ko'&&s.outcome==='player')character.playFormalCelebration?.();
  // Terminal KO and winner motions intentionally await approved assets.
 },
 onFinish:(s,reason)=>{
  formalEncounterDelay=45;
  if(['travel','intro','outro','active'].includes(s.phase))controller.setLocked(false);
  if(s.phase==='travel'&&pendingTravel?.target==='training'){pendingTravel=null;clearTravelProgress();}
  if(reason==='complete'&&s.resultReason==='ko'&&['player','opponent'].includes(s.outcome)){
    const npc={id:'resident:'+s.name,name:s.name},carter={id:'carter',name:playerName};
    const defeated=s.outcome==='player'?npc:carter, winner=s.outcome==='player'?carter:npc;
    if(winner.id!=='carter')waltPilot?.holdFormalWinner();
    if(!duelRecovery.request({round:'formal:'+s.roundId,loser:defeated,winner,reason:'ko'}))waltPilot?.formalReturn();
  }else if(['travel','intro','active','outro'].includes(s.phase))waltPilot?.formalReturn();
  if(reason==='unavailable')toast('O desafio não pôde começar. Tente quando o caminho e a arena estiverem livres.');
 }
});
const formalView=createFormalDuelView({onAccept:formal.accept,onDecline:formal.decline});
function inFormalCinematic(){return ['travel','intro','outro'].includes(formal.snapshot().phase)||duelRecovery.snapshot().loser?.id==='carter';}
function updateFormal(dt){
 const p=controller.getPosition(),state=formal.snapshot();
 if(state.phase==='idle'&&waltPilot&&!waltPilot.bookingCourt()&&['hall','library','training','bedroom'].includes(controller.zone)){
  formalEncounterDelay-=dt;
  if(formalEncounterDelay<=0){
   const opts=interactables.filter(n=>n.kind==='house-resident'&&n.isAvailable?.()!==false&&
     n.position.distanceTo(p)<4.8&&(n.name==='Walt Stone'||housePopulation.loadedActor(n.name)));
   opts.sort((a,b)=>a.position.distanceToSquared(p)-b.position.distanceToSquared(p));
   if(opts[0])formal.offer(opts[0].name==='Walt Stone'?'Walt':opts[0].name);
   formalEncounterDelay=opts.length?45:3;
  }
 }
 if(['travel','intro','active'].includes(state.phase)&&!waltPilot?.bookingCourt())formal.cancel();
 const actors=waltPilot?.snapshot().duel.actors;
 if(actors?.carter.health!=null)formal.setHealth({player:{current:actors.carter.health,max:100},opponent:{current:actors.npc.health,max:100}});
 const next=formal.tick(dt);
 formalView.update(next);
 formalCameraBlend+=((['intro','outro'].includes(next.phase)?1:0)-formalCameraBlend)*(1-Math.exp(-dt*5));
}
document.addEventListener('keydown',event=>{
 const phase=formal.snapshot().phase;
 if(event.repeat)return;
 if(phase==='offer'&&['KeyX','Enter','Escape'].includes(event.code)){
  event.preventDefault();event.stopImmediatePropagation();
  if(event.code==='Enter')formal.accept();else formal.decline();
 }else if(['travel','intro','outro'].includes(phase)&&event.code==='Escape'){
  event.preventDefault();event.stopImmediatePropagation();formal.cancel();
 }
},true);
function ensureWalt(zone){
  if(!walkableHouseEnabled||!['hall','library','training','bedroom'].includes(zone)||waltPilot||waltLoading)return;
  waltLoading=true;
  void import('./walt-pilot.js?v=direct-vs-fix-dec28').then(({createWaltPilot})=>{
    waltPilot=createWaltPilot({THREE,root:magicalInteriorGroup,roomRoots,controller,character,colliders,interactables,
      playerName,playerClassId:player.classId,playerElementId:player.elementId,npcElementalFloor:elementalFloor,npcElementalBounds:elementalRoomBounds,npcElementalClear:elementalClear,npcElementalOccupied:(p,z)=>interactables.some(n=>n.zone===z&&n.kind==='house-resident'&&n.isAvailable?.()&&Math.hypot(p.x-n.position.x,p.z-n.position.z)<1.05),onNpcElementalEffect:(phase,data)=>{npcElementalVfx.event(phase,data);if(phase==='charge')combatSound('conjure',data.origin??data.point);else if(phase==='impact'||phase==='strike'||phase==='ground-strike')combatSound('impact',data.point);},onNpcElementalGroundStrike:data=>trainingFractures.hit(data),onPlayerElementalBalance:(active)=>{controller.setElementalBalance?.(active);character.setElementalBalance(active);},canPlayerCast:id=>profileCanCast(player,id),allowPlayerNecromancy:player.custom&&player.classId==='necromancy',trainingStatus:trainingRoom.getStatus,canProjectSpell:id=>duelStaffReady(id,inventory),getHawiMuzzle:()=>inventory?.getStaffMuzzle('hawi'),onHawi:(phase,data)=>hawiPulseVfx.event(phase,data),leopardPosition:()=>staffLeopard?.combatPosition('training')??null,leopardReceive:q=>staffLeopard?.receiveHit(q)??false,
      playerSummons:()=>[staffLeopard?.combatTarget?.('training'),waxGuardian?.combatTarget?.('training'),...(waltPilot?.boneFriendlyTargets?.()??[]).map(t=>({...t,kind:t.kind??'bone',engaged:true}))].filter(Boolean),readStair:(p,f)=>stairBelow(p,f,stairRamps,walkableCurves),playerVitals,stealth,toast,residents:housePopulation,formal,sharedMotion:true,onCombatSound:combatSound,voicePreview,onHaDi:(phase,point,duration,actor)=>magicSystem.duelHaDi(phase,point,duration,actor),onFire:(phase,data)=>divineWords?.duelFire(phase,data),onFeedback:kind=>duelCameraFeedback.trigger(kind),
      available:()=>!activeSeat&&!controller.isAirborne&&!magicSystem.isCasting&&!character.isHorusAvatarActive});
  }).catch(e=>console.warn('[Walt Stone]',e));
}
let lastResidentOffer=null;
function nearestInteraction(){
  const p = controller.getPosition();
  let nearest = null;
  let nearestDistance = Infinity;
  for (const item of interactables) {
    if (item.isAvailable?.() === false) continue;
    if((item.kind==='hall-terrace-door'||item.kind==='filipe-feed')&&controller.zone!=='hall')continue;
    if (item.kind === 'freak-companion' && freakRiverPilot.isPreviewing()) continue;
    if ((item.kind==='spell-prop'||item.kind==='training-shabti-rubble')&&magicSystem.isCasting)continue;
    const distance = p.distanceTo(item.position);
    if (distance <= item.radius && distance < nearestDistance) {
      nearest = item;
      nearestDistance = distance;
    }
  }
  return nearest;
}
function interactWithNearby() {
  if(inFormalCinematic())return;
  if(waltPilot?.active()){waltPilot.leave();return;}
  if (freakRiverPilot.isRiding()) return toast(freakRiverPilot.interact());
  // While seated, the same interaction command plays Stand up and returns Carter
  // to the clear floor outside the curved bench.
  if (activeSeat) {
    const seat = activeSeat;
    const started = character.standFromSeat?.(() => {
      controller.placeAt(seat.exitPosition, seat.exitFacing);
      controller.setLocked(false);
      activeSeat = null;
      toast(playerShort+' se levanta do banco.');
    });
    if (!started) {
      controller.placeAt(seat.exitPosition, seat.exitFacing);
      controller.setLocked(false);
      activeSeat = null;
      toast(playerShort+' voltou a ficar de pé.');
    } else {
      toast('Aguarde a animação de levantar terminar.');
    }
    return;
  }

  if(freakRiverPilot.actionLabel()) return toast(freakRiverPilot.interact());
  const nearest=nearestInteraction();
  if (!nearest) {
    character.lookAt?.(null);
    lookingAtInspectedObject = false;
    toast('Não há nenhum objeto próximo para examinar.');
    return;
  }

  if (nearest.kind === 'freak-papyrus-boat') return toast(freakRiverPilot.interact());

  if (nearest.kind === 'seat') {
    const originalPosition = controller.getPosition().clone();
    const originalForward = controller.getForward();
    const placed = controller.placeAt(nearest.sitPosition, nearest.sitFacing);
    const started = placed && character.sitDown?.();
    if (!started) {
      controller.placeAt(originalPosition, originalPosition.clone().add(originalForward));
      toast('As animações de sentar não estão disponíveis neste carregamento.');
      return;
    }
    activeSeat = nearest;
    controller.setLocked(true);
    character.lookAt?.(nearest.sitFacing, { amount: 0.58, smoothing: 0.34 });
    lookingAtInspectedObject = false;
    toast(touchHud.matches?playerShort+' se sentou. Toque em Levantar para continuar.':playerShort+' se acomoda no banco. Pressione E novamente para levantar.');
    return;
  }

  if(nearest.kind==='house-resident'){
    stealth.reveal('carter');
    if(nearest.name!=='Walt Stone'){
      const now=performance.now();
      if(lastResidentOffer?.name===nearest.name&&now-lastResidentOffer.at<8500){
        const invite=formal.request(nearest.name);
        if(invite){lastResidentOffer=null;return toast('Desafio enviado a '+nearest.name+'.');}
      }
      lastResidentOffer={name:nearest.name,at:now};
      return toast((nearest.onInteract?.()??nearest.name)+' · Interaja novamente para convidar para um duelo.');
    }
  }
  // The same Ara rig plays a short contextual gesture while looking at Thoth.
  character.lookAt?.(nearest.position, { amount: 0.82, smoothing: 0.42 });
  lookingAtInspectedObject = true;
  if (nearest.action) {
    character.playAction?.(nearest.action, { fade: 0.22, interruptOnMovement: true });
  }
  const priorDoor=nearest.acousticState?.();
  const result = typeof nearest.onInteract === 'function' ? nearest.onInteract(['hall-terrace-door','bedroom-deck-door','door','filipe-feed'].includes(nearest.kind)?p:undefined) : null;
  const door=nearest.acousticState?.();
  if(door!==undefined&&door!==priorDoor)houseAudio.play(priorDoor==='locked'?'latch':door===false?'door-close':'door-'+nearest.acousticMaterial,nearest.position,.85);
  toast(result || nearest.description || nearest.label || nearest.name);
}

window.addEventListener('keydown', event => {
  if(event.code==='Escape'&&!event.repeat&&waltPilot?.leave()){event.preventDefault();return;}
  if(freakRiverPilot.isRiding() && event.code==='Escape' && freakRiverPilot.cancelAtDock()) {
    event.preventDefault(); toast(playerShort+' desembarcou na margem.'); return;
  }
  if (freakRiverPilot.isRiding() && event.code !== 'KeyE') return;
  if (event.code === 'KeyE' && !event.repeat && document.getElementById('startscreen').classList.contains('hidden')) {
    interactWithNearby();
  }
  if (event.code === 'KeyG' && !event.repeat && document.getElementById('startscreen').classList.contains('hidden')) {
    castHaDi();
  }
});

// Captura H antes do controlador e da câmera, inclusive com pointer lock ativo.
document.addEventListener('keydown', event => {
  const isHorusKey = event.code === 'KeyH' || String(event.key || '').toLowerCase() === 'h';
  if (!isHorusKey || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
  if (!document.getElementById('startscreen').classList.contains('hidden')) return;
  if (document.activeElement?.matches('input,textarea,[contenteditable="true"]')) return;
  event.preventDefault();
  event.stopPropagation();
  toggleHorusAvatar();
}, true);
document.getElementById('interactButton')?.addEventListener('click', interactWithNearby);

const mobileWorldMenu = document.getElementById('mobileWorldMenu');
const mobileMapToggle = document.getElementById('mobileMapToggle');
const touchDrawers=[[mobileWorldMenu,document.getElementById('leftpanel')],[mobileMapToggle,document.getElementById('minimap')]];
function closeTouchDrawers(){
  for(const [button,panel] of touchDrawers){panel.classList.remove('portrait-open');button.setAttribute('aria-expanded','false');}
}
for(const [button,panel] of touchDrawers)button.addEventListener('click',()=>{
  const show=!panel.classList.contains('portrait-open');
  if(explorationHud.active)inventory.toggle(false);
  closeTouchDrawers();
  if(show){panel.classList.add('portrait-open');button.setAttribute('aria-expanded','true');}
});
for(const id of ['touchGrimoire','inventoryMobileToggle','scene'])document.getElementById(id)?.addEventListener('click',closeTouchDrawers);
let travelProgress=null;
function clearTravelProgress(){travelProgress?.remove();travelProgress=null;}
function showTravelProgress(target){
  clearTravelProgress();
  const tray=document.createElement('aside');
  tray.style.cssText='margin:6px auto;padding:8px 12px;background:#0a1719f0;border:1px solid #a68b56;border-radius:10px;color:#eee;font:13px system-ui;pointer-events:auto;display:flex;align-items:center;gap:9px;width:max-content;max-width:96%';
  const label=document.createElement('span');label.textContent='Carregando '+zones[target].label+'…';label.setAttribute('role','status');
  const cancel=document.createElement('button');cancel.textContent='Cancelar';cancel.type='button';
  cancel.style.cssText='background:#243636;color:#e8d8ad;border:1px solid #a68b56;border-radius:6px;padding:6px;font:12px system-ui';
  cancel.addEventListener('click',()=>{pendingTravel=null;clearTravelProgress();if(formal.snapshot().phase==='travel')formal.cancel();});
  tray.append(label,cancel);document.getElementById('bottomMessages').append(tray);travelProgress=tray;
}
function travelToRoom(target,after){
  if(!target||!zones[target])return false;
  if(target!==activeRoomName)holdIOSQuality('travel');
  pendingTravel=null;clearTravelProgress();
  if(connectedRoomReady(target)||target==='dock'){
    if(!controller.teleport(target))return false;
    after?.();return true;
  }
  pendingTravel={target,after};
  requestRoomWarmup(target);
  if(target==='hall'&&!isTouchDevice)requestRoomWarmup('training');
  if(isTouchDevice)showTravelProgress(target);
  else toast('Preparando o ambiente. '+playerShort+' continua na sala atual.');
  return true;
}
document.querySelectorAll('.nav button').forEach(button => {
  button.addEventListener('click', () => {
    if (freakRiverPilot.isRiding()) {
      if (button.dataset.zone==='dock' && freakRiverPilot.cancelAtDock()) {
        closeTouchDrawers();
        return toast(playerShort+' desembarcou na margem.');
      }
      return toast('Desembarque antes de trocar de ambiente.');
    }
    if (button.dataset.place === 'freak') {
      teleportToFreak();
    } else {
      travelToRoom(button.dataset.zone);
    }
    closeTouchDrawers();
    document.getElementById('startscreen').classList.add('hidden');
  });
});
document.getElementById('enter').addEventListener('click', () => {
  document.getElementById('startscreen').classList.add('hidden');
  controller.capturePointer();
});
canvas.addEventListener('click', () => {
  if (document.getElementById('startscreen').classList.contains('hidden')) controller.capturePointer();
});

const map = document.getElementById('map');
const mapContext = map.getContext('2d');
const flightZoneName=document.getElementById('zoneName');
const mapFooter=document.querySelector('#minimap .mapfoot');
let mapInteriorView=false;
let displayedFlightLocation=null;
function drawMap() {
  const g = mapContext;
  const p=controller.getPosition();
  const interior=walkableHouseEnabled&&drawHouseRouteMap(g,controller.zone,p);
  if(interior!==mapInteriorView){
    mapInteriorView=interior;
    if(mapFooter)mapFooter.textContent=interior?'ROTAS A PÉ · SEM ESCALA':'NAVEGAÇÃO · ACESSO RÁPIDO';
  }
  if(interior){displayedFlightLocation=null;return;}
  g.clearRect(0, 0, 264, 216);
  g.fillStyle = '#172326'; g.fillRect(0, 0, 264, 216);
  g.strokeStyle = 'rgba(208,173,105,.24)'; g.lineWidth = 1;
  for (let x = 18; x < 264; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 216); g.stroke(); }
  for (let y = 12; y < 216; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(264, y); g.stroke(); }
  g.fillStyle = '#34545a'; g.fillRect(184, 0, 80, 216);
  g.fillStyle = '#667477'; g.fillRect(252, 0, 12, 216);
  g.fillStyle = '#b89a68'; g.fillRect(183, 103, 72, 3);
  g.fillStyle = '#d7c18e'; g.fillRect(193, 96, 2, 17); g.fillRect(243, 96, 2, 17);
  g.fillStyle = '#d7c18e'; g.font = '7px DM Sans'; g.fillText('WILLIAMSBURG BR.', 185, 91);
  g.fillStyle = '#d4d8d4'; g.font = '7px DM Sans'; g.fillText('MANHATTAN', 214, 208);
  g.fillStyle = '#738178'; g.fillRect(72, 70, 112, 104);
  g.fillStyle = '#d7c18e'; g.font = '9px DM Sans';
  g.fillText('GALPÃO', 77, 65);
  if (mansionPerceived || magicalInteriorGroup.visible) {
    g.fillStyle = '#b29a72'; g.fillRect(93, 91, 67, 62);
    g.strokeStyle = '#dfc38c'; g.strokeRect(93, 91, 67, 62);
    g.fillStyle = '#d7c18e'; g.font = '8px DM Sans';
    g.fillText('MANSÃO', 111, 87);
  }
  if (magicalInteriorGroup.visible) {
    g.fillStyle = '#9a835e'; g.fillRect(111, 107, 31, 29);
  }
  g.fillStyle = '#9eb5b3'; g.fillRect(183, 0, 2, 216);
  g.fillStyle = '#9da8a1'; g.font = '8px DM Sans'; g.fillText('EAST RIVER', 190, 18);
  g.fillStyle = '#c5a66b'; g.beginPath(); g.arc(171, 140, 3, 0, Math.PI * 2); g.fill();
  g.fillText('PÍER', 158, 130);

  const boat=manhattanFlight&&freakRiverPilot?.isRiding()?freakRiverPilot.snapshot().pose?.hull:null;
  const mapFlight=boat??(realCity&&falconSpell?.active?falconSpell.getFlightState()?.position:null);
  const mapped=mapFlight?manhattanFlightMapPoint(mapFlight,manhattanFlight?.bounds):null;
  const flightLocation=mapFlight?.x>=590?'Lower East Side · Manhattan':mapFlight?.x>=50?'East River':null;
  if(flightLocation!==displayedFlightLocation){
    displayedFlightLocation=flightLocation;
    if(flightZoneName)flightZoneName.textContent=flightLocation??zones[controller.zone].label;
  }
  const mx = mapped?.x??THREE.MathUtils.clamp(129 + p.x * 1.25, 8, 256);
  const my = mapped?.y??THREE.MathUtils.clamp(120 + (p.z - 4) * 1.55, 8, 208);
  g.fillStyle = '#f0d7a0'; g.beginPath(); g.arc(mx, my, 5.5, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#111719'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#e7dec9'; g.font = '8px DM Sans';
  if(mapped&&mx>230){g.textAlign='right';g.fillText('VOCÊ',mx-8,my+3);g.textAlign='left';}
  else g.fillText('VOCÊ', mx + 8, my + 3);
}

let wasSteeringFreak=false;
let lastTrainingHeartbeat = -Infinity;
let lastTrainingPhase = '';
const stableLights=createStableRenderLights(THREE,scene,{mobile:appleTouch});
const withStableLights=(zone,draw)=>stableLights.draw(camera,zone,stats=>{iosLightBudget=stats;return draw();});
const submitScene=()=>withStableLights(activeRoomName,()=>renderer.render(scene,camera));
const spellGpuWarmup=createSpellGpuWarmup({renderer,camera,scene,withLights:withStableLights});
let warmSpellZone=null,warmSpellDelay=0,warmSpellPlan=[];
function prepareSpellFrame(now){
 if(activeRoomName!==warmSpellZone){
   if(warmSpellZone)spellGpuWarmup.cancelZone(warmSpellZone);
   warmSpellZone=activeRoomName;warmSpellDelay=now+250;warmSpellPlan=[];
   if(activeRoomName==='training'){
     // Prioritize the active profile's elemental effect, then common HA-WI.
     if(player.elementId==='air')warmSpellPlan.push(()=>elementalVfx?.prepare('amos-storm'));
     else if(player.elementId==='earth')warmSpellPlan.push(()=>elementalVfx?.prepare('alyssa-earth'));
     else if(player.elementId==='water')warmSpellPlan.push(()=>waterVfx?.prepare());
     else if(player.elementId==='fire')warmSpellPlan.push(()=>divineWords?.prepareAmax(),()=>fireVfx?.prepare());
     warmSpellPlan.push(()=>hawiPulseVfx.prepareGpu());
     if(!isTouchDevice)warmSpellPlan.push(()=>npcElementalVfx.prepare('amos-storm'));
   }
 }
 if(optionalWorkHeld||pendingTravel||iosRoomWarm||graphicsDegraded||now<warmSpellDelay)return;
 if(warmSpellPlan.length){spellGpuWarmup.add(warmSpellPlan.shift()(),activeRoomName);warmSpellDelay=now+150;return;}
 spellGpuWarmup.step(activeRoomName,true);
}
const renderScene = () => {
  if(appleTouch)simplifyIOSTransmission(scene);
  if (roomRoots.hall.visible) grandSalon?.prepareRender?.(camera,canvas.height);
  if(formalCameraBlend>.002&&controller.zone==='training'&&waltPilot){
    savedDuelCamera.copy(camera.position);savedDuelOrientation.copy(camera.quaternion);
    const a=controller.getPosition(),b=waltPilot.actorPosition(),mid=a.clone().lerp(b,.5);
    const right=b.clone().sub(a).setY(0).normalize().cross(new THREE.Vector3(0,1,0));
    const fov=camera.fov,shot=formalVictoryShot(formal.snapshot(),a,b,character.getForward?.(),camera.aspect);
    let covered=null;
    if(shot){
      const look=new THREE.Vector3(shot.target.x,shot.target.y,shot.target.z);
      for(const v of shot.views){
        const clear=repairLineClear({...v,y:v.y-1.12},{...shot.target,y:shot.target.y-.60},colliders);
        if(clear){covered=new THREE.Vector3(v.x,v.y,v.z);break;}
      }
      if(covered){
        camera.position.lerp(covered,formalCameraBlend);camera.lookAt(look);
        camera.fov=THREE.MathUtils.lerp(fov,shot.fov,formalCameraBlend);camera.updateProjectionMatrix();
      }
    }
    if(!covered){
      camera.position.lerp(mid.clone().addScaledVector(right,5.5).add(new THREE.Vector3(0,2.15,1.25)),formalCameraBlend);
      camera.lookAt(mid.add(new THREE.Vector3(0,1.05,0)));
    }
    camera.quaternion.copy(savedDuelOrientation.clone().slerp(camera.quaternion,formalCameraBlend));
    try{amaxImpactFeedback.draw(submitScene);}finally{
      camera.position.copy(savedDuelCamera);camera.quaternion.copy(savedDuelOrientation);
      if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
    }
  }else quakeCameraTremor.draw(()=>duelCameraFeedback.draw(()=>amaxImpactFeedback.draw(submitScene)));
};

// First view of a large room is submitted in cohorts, like the stable iOS
// dock entry. The existing loading card hides the partial draws; no second
// world/geometry or render target is allocated.
function beginIOSRoomWarmup(name,label){
  if(iosRoomWarm?.name===name)return;
  holdIOSQuality('room-warmup');
  controller.setLocked(true,{haltMomentum:true});
  iosRoomWarm={name,label,job:null,frustum:new THREE.Frustum(),projection:new THREE.Matrix4(),point:new THREE.Vector3()};
  document.getElementById('loadingMessage').textContent='Preparando '+label+'…';
  document.getElementById('bootRetry').hidden=true;
  const loading=document.getElementById('loading');
  loading.toggleAttribute('data-formal-room-warmup',formal.snapshot().phase==='travel');
  loading.classList.remove('done');
}
function finishIOSRoomWarmup(w){
  iosRoomPrepared.add(w.name);iosRoomWarm=null;
  const cinematic=['travel','intro','outro'].includes(formal.snapshot().phase);
  controller.setLocked(cinematic,{haltMomentum:cinematic});
  const loading=document.getElementById('loading');loading.removeAttribute('data-formal-room-warmup');loading.classList.add('done');
  roomEntry.rendered(w.name,{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures});
}
function stepIOSRoomWarmup(){
  const w=iosRoomWarm;if(!w)return;
  if(!w.job){
    controller.update(1/60);syncWalkableRoomVisibility();
    if(waterfrontEnvironment.visible)visibilityStreaming.update(clock.elapsedTime,iosGroundScenery);
    w.job=createIOSDockWarmup({
      collect:()=>{
        if(roomRoots.hall.visible)grandSalon?.prepareRender?.(camera,canvas.height);
        return collectIOSDrawables(scene,camera,w.frustum,w.projection,w.point,character.model).filter(info=>{
          for(let node=info.node;node;node=node.parent)if(node===magicalInteriorGroup)return true;
          return false;
        });
      },
      draw:({cohortOnly})=>{
        if(!cohortOnly)return renderScene();
        // Loading card covers these passes. Draw only the newly admitted
        // interior cohort; already-prepared outside geometry would waste a
        // large draw per batch. Restore visibility before the full reveal.
        const muted=scene.children.filter(node=>node.visible&&node!==magicalInteriorGroup&&node!==character.model&&!node.isLight);
        try{for(const node of muted)node.visible=false;renderScene();}
        finally{for(const node of muted)node.visible=true;}
      },ticketsPerFrame:64,minimumFrames:3,maxFrames:180,cohortOnly:true,
      canWarm:()=>!graphicsContextLost&&!document.hidden
    });
  }
  try{
    // The loading card already hides the transition. Reclaim the previous
    // genuinely hidden room before admitting the next GPU cohort, rather
    // than retaining both rooms' textures until the card disappears.
    iosRoomReclaimer?.step(performance.now(),{urgent:true,protect:new Set([w.name])});
    iosActorReclaimer?.step(performance.now());
    const next=w.job.step();
    if(next.done){finishIOSRoomWarmup(w);return;}
    if(next.stalled)throw new Error('Preparação em lotes não terminou');
    if(next.frames%5===0)document.getElementById('loadingMessage').textContent='Preparando '+w.label+' · '+next.remaining+' elementos…';
  }catch(error){
    iosRoomWarm=null;graphicsDegraded=true;applySceneResolution();
    const loading=document.getElementById('loading');loading.removeAttribute('data-formal-room-warmup');loading.classList.add('done');
    controller.teleport('dock');
    toast('Não foi possível terminar o ambiente. '+playerShort+' voltou à doca; tente novamente.');
  }
}

const khufuMode=new URLSearchParams(location.search).get('khufuPrototype');
const khufuDiagnostic=khufuMode==='1'||khufuMode==='model';
const khufuPreview=khufuMode!=='0'&&walkableHouseEnabled ? mountKhufuMarker({
  THREE,scene,diagnostic:khufuDiagnostic,readRoom:()=>controller.zone,
  loadModel:khufuMode!=='1'?(...args)=>import('./khufu-visual.mjs?v=approved-20261227-01').then(m=>m.loadKhufuVisual(...args)):undefined,
  onSound:(id,position,strength)=>houseAudio.play(id,position,strength),
  readPlayer:()=>controller.getPosition(),playerHidden:()=>stealth.isHidden('carter'),readCurves:()=>walkableCurves,readSolids:()=>colliders,
  courtFree:()=>!waltPilot?.usingCourt()&&!['travelling','preparing','exhibition','victory','recovery'].includes(housePopulation.exhibitionState().phase)&&!trainingRoom.getStatus().challengeActive&&!trainingRoom.getStatus().targetPracticeActive,
  available:station=>station==='terrace'?!!grandSalon?.terraceGlazing?.status().passable
   : station==='hall'||((station==='training'||khufuDiagnostic)&&finalizedRooms.has(station)),
  roomVisible:zone=>zone==='archive' ? libraryApproachRoot.visible : !!roomRoots[zone]?.visible
}) : null;
if(khufuPreview&&khufuDiagnostic)window.brooklynKhufuPreview={status:khufuPreview.snapshot,request:khufuPreview.request};

let nextTouchMap=0,wasScreenSteering=false,lastIOSWorkload='explore';
function animate(now) {
  requestAnimationFrame(animate);
  if (graphicsContextLost || document.hidden) { clock.getDelta(); return; }
  if (iosFrameGate&&!iosFrameGate.run(now))return;
  const frameDelta = clock.getDelta();
  const dt = Math.min(frameDelta, 0.04);
  optionalWorkHeld=Boolean(character.elementalMotionStatus||magicSystem.isCasting||character.amaxMotionStatus||divineWords?.amaxInFlight()||waltPilot?.active()||trainingRoom.getStatus().challengeActive);
  if(iosRoomWarm){flushIOSQuality();stepIOSRoomWarmup();return;}
  // Apply queued tier changes just before a new draw, never clear the
  // displayed canvas to allocate a larger buffer after presenting a frame.
  if (!graphicsDegraded && mobileResolution?.sample(frameDelta * 1000)) applySceneResolution();
  const ridingFreak = freakRiverPilot.isRiding();
  const steeringFreak = freakRiverPilot.isManual();
  const screenSteering=steeringFreak&&touchHud.matches;
  if(steeringFreak!==wasSteeringFreak||screenSteering!==wasScreenSteering){
    freakAirKeys.clear();
    clearAirBoost();
    controller.setFreakScreenSteering?.(screenSteering);
    controller.setFalconView(steeringFreak&&!screenSteering,freakRiverPilot.snapshot().pose?.pullerYaw);
    wasScreenSteering=screenSteering;
    document.body.classList.toggle('freak-manual-air',steeringFreak);
    document.getElementById('joystick')?.setAttribute('aria-label',steeringFreak?'Pilote o Freak: vire para os lados, suba ou desça':'Joystick de movimento');
    wasSteeringFreak=steeringFreak;
  }
  if(falconPager){
    const falconFlying=['flight','landing','reverting'].includes(falconSpell?.phase);
    falconPager.hidden=!steeringFreak&&!falconFlying;
    if(airLandButton){
      const label=steeringFreak?'Voltar ao ninho':falconSpell?.phase==='landing'?'Pousando…':'Pousar';
      if(airLandButton.textContent!==label)airLandButton.textContent=label;
      if(touchHud.matches&&!steeringFreak&&falconSpell?.phase==='flight'&&now>=nextTouchLanding){
        nextTouchLanding=now+300;
        const state=falconSpell.getFlightState();
        const p=state.position,q=p&&{x:p.x,y:0,z:p.z};
        canTouchLand=Boolean(q&&falconSafeDock(q,state.zone)&&falconPointClear(p,q));
      }
      airLandButton.hidden=touchHud.matches&&!steeringFreak&&falconSpell?.phase==='flight'&&!canTouchLand;
      airLandButton.disabled=!steeringFreak&&falconSpell?.phase!=='flight';
    }
    falconAirBoost.hidden=steeringFreak||falconSpell?.phase!=='flight';
    for(const button of [falconClimbButton,falconDiveButton])button.hidden=steeringFreak||falconSpell?.phase!=='flight';
  }
  controller.setCastBraced(Boolean(character.elementalMotionStatus)||magicSystem.isCasting||character.isHaDiDown||inventory.isStaffBraced||duelCastBraced(character.amaxMotionStatus,Boolean(waltPilot?.active())));
  updateDuelLock();
  let movementState,freakFlightFrame=null;
  if(falconTouch)falconTouch.hidden=!player.birdReady||controller.zone!=='dock'||Boolean(freakRiverPilot?.isRiding());
  if(ridingFreak){
    freakFlightFrame=freakRiverPilot.update(dt,freakAirControlState());
    movementState={position:controller.getPosition(),speed:0,zone:controller.zone};
  }
  else if (falconSpell?.active && !['concentrating','takeoff'].includes(falconSpell.phase)) {
    character.updateFallback(dt,0);
    movementState={position:controller.getPosition(),speed:0,zone:controller.zone};
  } else movementState=controller.update(dt);
  updateHallTrainingWalkway(controller.zone,controller.getPosition());
  // A room that finished its queued warmup can teleport here, AFTER the
  // controller calculated this frame's camera. Do not submit that old
  // camera against the new room's geometry; let the next frame place it
  // at the arrival anchor (including archive, which has no loader root).
  if(movementState?.zone!==controller.zone)return;
  if(!graphicsDegraded&&!graphicsContextLost)livedInDressing.update(performance.now(),controller.zone,controller.getPosition());
  if(roomRoots.infirmary?.visible)roomRoots.infirmary.userData.animateFountain?.(performance.now()/1000);
  connectedInteriorLights?.update(controller.getPosition(),controller.zone!=='dock',dt);
  falconSpell?.update(dt,falconControlState());
  presentAirBoost(dt);
  presentFreakTakeoff(dt,freakFlightFrame);
  const flying=inAir(falconSpell?.phase,ridingFreak?freakRiverPilot.snapshot().phase:null);
  if(houseAudio.enabled){
    audioRight.setFromMatrixColumn(camera.matrixWorld,0);
    houseAudio.frame(controller.zone,flying,camera.position,audioRight);
  }
  playFootfall(movementState?.position,controller.hasGroundContact&&!ridingFreak&&!waltPilot?.active(),flying,dt);
  character.updateHorusAvatar?.(dt, controller.zone,walkablePlatforms);
  const horusFraming=character.horusVisual;
  document.documentElement.toggleAttribute('data-horus-framing', Boolean(horusFraming?.fit > .045));
  document.documentElement.toggleAttribute('data-horus-monument',Boolean(horusFraming?.fit > .045&&controller.zone==='dock'));
  if (lookingAtInspectedObject && movementState?.speed > 0.25) {
    character.lookAt?.(null);
    lookingAtInspectedObject = false;
  }
  const time = clock.elapsedTime;
  for (const item of animated) {
    // A hidden room must not keep animating its torches and decorative particles.
    let visible = true;
    for (let node = item.obj; node; node = node.parent) {
      if (!node.visible) { visible = false; break; }
    }
    if (!visible) continue;
    if (item.spin) item.obj.rotation.z = time * 0.18;
    if (item.particle) {
      const rise = (time * 0.78 + item.phase) % 1;
      item.obj.position.y = (item.baseY ?? item.obj.position.y) + rise * 0.9;
      item.obj.position.x = (item.baseX ?? item.obj.position.x) + Math.sin(time * 2.3 + item.phase) * 0.075;
      item.obj.position.z = (item.baseZ ?? item.obj.position.z) + Math.cos(time * 1.9 + item.phase) * 0.045;
      item.obj.material.opacity = 0.78 * (1 - rise);
      item.obj.scale.setScalar(0.55 + (1 - rise) * 0.7);
    }
    if (item.fire) {
      const flicker = 0.5 + 0.5 * Math.sin(time * 8.5 + item.phase);
      item.obj.position.y = item.baseY + Math.sin(time * 5.7 + item.phase) * 0.045;
      item.obj.scale.y = (item.baseScaleY ?? 1) * (0.88 + 0.2 * flicker);
      item.obj.rotation.z = (item.baseRotationZ ?? 0) + Math.sin(time * 6.2 + item.phase) * 0.055;
    }
  }
  if (activeRoomName === 'hall') {
    grandSalon?.terraceGlazing?.update(dt);
    if (fireLight) fireLight.intensity = 4.25 + Math.sin(time * 8.7) * 0.72;
    grandSalon?.update?.(time);
    grandSalon?.filipe?.update(dt,controller.getPosition(),activeRoomName==='hall'&&!graphicsDegraded);
  }
  if (activeRoomName === 'bedroom') {
    bedroomScene?.update?.(time, dt);
    if(bedroomWingPilot){
      const label=bedroomWingLabel(controller.getPosition());
      const heading=document.getElementById('zoneName');
      if(heading.textContent!==label)heading.textContent=label;
    }
  }
  const libraryMessage = activeRoomName === 'library' ? libraryScene?.update?.(time, dt) : null;
  if (libraryMessage) toast(libraryMessage);
  const trainingMessage = activeRoomName === 'training'
    ? trainingRoom.update(time, dt, controller.getPosition(), controller.getForward()) : null;
  if (trainingMessage) toast(trainingMessage);
  staffLeopard?.update(dt, controller.getPosition(), readBodyCaster().forward, controller.zone);
  freakRiverPilot.preview({allowed:!falconSpell?.active});
  freakBot.update(dt, controller.getPosition(), controller.zone);
  freakSounds.frame({rig:freakBot.nativeStatus(),p:freakBot.root.position,listener:camera.position,dt});
  if(ridingFreak) freakRiverPilot.refreshTow();
  // Atualiza a magia depois da simulação da sala: os 10 s dos fragmentos começam no impacto real.
  magicSystem.update(dt);
  divineWords?.update(dt);
  npcElementalVfx.update(dt,controller.zone);
  if(elemental){
    elementalClock+=dt;const active=Boolean(waltPilot?.active());if(elementalWasDuel&&!active)elemental.cancel('duel-end');elementalWasDuel=active;
    elemental.update(dt);elementalVfx.update(dt,controller.zone);waterVfx?.update(dt,controller.zone);
  }
  const fieldSurface=(p,z)=>Math.max(elementalVfx?.quakeSurfaceOffset(p,z)??0,npcElementalVfx.quakeSurfaceOffset(p,z));
  const lift=(player.elementId==='earth'||character.isElementalBalancing)&&!controller.isAirborne&&!character.elementalMotionStatus?fieldSurface(controller.getPosition(),controller.zone):0;
  elementalLiftSmooth+=(lift-elementalLiftSmooth)*(1-Math.exp(-dt*14));character.setElementalVisualLift(elementalLiftSmooth);waltPilot?.setElementalSurfaceSampler?.(fieldSurface);
  if(fireSpecial){const active=Boolean(waltPilot?.active());if(fireWasDuel&&!active)fireSpecial.cancel('duel-end');fireWasDuel=active;fireSpecial.update(dt);fireVfx.update(dt,controller.zone);}
  spellResidue.update(dt,controller.zone);
  trainingFractures.update(dt,controller.zone);
  renderer.toneMappingExposure=amaxExposure(renderer.toneMappingExposure,divineWords?.amaxInFlight(),dt);
  spellProps.update(Math.min(frameDelta,.14));
  protectionSystem.update(dt);
  updateVitalsHud(dt);
  const trainingStatus = trainingRoom.getStatus();
  if(controller.zone!=='training'&&(trainingStatus.challengeActive||trainingStatus.targetPracticeActive)){trainingRoomImpl?.endTraining({immediate:true});trainingHawi.cancel();fireSpecial?.cancel('training-exit');elemental?.cancel('training-exit');}
  const trainingNow=!!trainingBattle();if(trainingWasActive&&!trainingNow){trainingHawi.cancel();elemental?.cancel('training-end');fireSpecial?.cancel('training-end');}trainingWasActive=trainingNow;
  trainingHawi.update(dt);
  ensureWalt(controller.zone);
  stealth.update(dt);
  waltPilot?.update(dt,movementState?.speed);
  if(muffinCompanion){
    // If Sadie uses the travel menu before the hall prepared, Muffin waits at
    // her unchanged home until the legitimate house route can be built.
    if(controller.zone!=='dock'&&!finalizedRooms.has('hall'))requestRoomWarmup('hall');
    const sadie=player.custom?housePopulation.getResidentPose('Sadie Kane'):null;
    if(finalizedRooms.has('hall')&&(sadie||player.id==='sadie'))muffinCompanion.update(dt,sadie?{active:true,zone:sadie.zone,player:new THREE.Vector3(sadie.x,sadie.y,sadie.z),forward:new THREE.Vector3(Math.sin(sadie.yaw),0,Math.cos(sadie.yaw)),grounded:true,combat:Boolean(waltPilot?.active()&&waltPilot.snapshot()?.opponent==='Sadie Kane'),riding:false,airborne:false}:{active:true,zone:controller.zone,player:controller.getPosition(),forward:character.getForward(),grounded:controller.hasGroundContact,
      combat:Boolean(waltPilot?.active()||trainingStatus.challengeActive||trainingStatus.targetPracticeActive||inFormalCinematic()),riding:ridingFreak||freakRiverPilot.isRiding(),airborne:Boolean(falconSpell?.active)});
  }
  const hawiDuelActive=Boolean(waltPilot?.active())&&!inFormalCinematic();
  if((hawiDuelActive||!!trainingBattle())&&inventory.activeItem==='staff'&&!inventory.isTransitioning)hawiPulseVfx.prepare();
  quakeCameraTremor.set(Boolean(character.isElementalBalancing)&&!inFormalCinematic());quakeCameraTremor.update(dt);
  duelCameraFeedback.update(dt,Boolean(waltPilot?.active())&&!inFormalCinematic());
  amaxImpactFeedback.update(dt);
  updateFormal(dt);
  duelRecovery.update(dt);
  wardShabtiAide.update(duelRecovery.snapshot(),roomRoots.infirmary?.visible===true);
  carterVeilGhost?.update(stealth.amount('carter'),!graphicsDegraded&&!appleTouch&&mobileResolution?.tier!=='fallback'&&renderer.capabilities.isWebGL2);
  updateDuelCircleHud();
  khufuPreview?.update(dt);
  housePopulation.update(activeRoomName,time,controller.getPosition(),waltPilot?.active()
    ? {...trainingStatus,challengeActive:true} : trainingStatus,stealth.isHidden('carter'),{
      dt,isolated:formalReserved,blocked:formalReserved||!!(waltPilot?.usingCourt()||waltPilot?.bookingCourt?.()),
      ready:walkableHouseEnabled&&finalizedRooms.has('training')&&finalizedRooms.has('hall')
    });
  const exhibitionFrame=housePopulation.exhibitionState();
  const exhibitionVisible=activeRoomName==='training'&&!graphicsDegraded;
  const hawiExhibitionActive=exhibitionVisible&&['preparing','exhibition'].includes(exhibitionFrame.phase);
  if(hawiExhibitionActive)hawiPulseVfx.prepare();
  exhibitionView.update(exhibitionFrame,exhibitionVisible,dt);
  hawiPulseVfx.update(dt,hawiDuelActive||hawiExhibitionActive||!!trainingBattle(),activeRoomName==='training');
  let nearbyTrainingItem=null, nearbyTrainingDistance=Infinity;
  if(controller.zone==='training' || controller.zone==='library' || controller.zone==='bedroom'){
    const player=controller.getPosition();
    for(const item of interactables){
      if(item.isAvailable?.() === false) continue;
      if((item.kind==='spell-prop'||item.kind==='training-shabti-rubble')&&magicSystem.isCasting)continue;
      const distance=player.distanceTo(item.position);
      if(distance<=item.radius&&distance<nearbyTrainingDistance){
        nearbyTrainingItem=item;nearbyTrainingDistance=distance;
      }
    }
  }
  // O cajado invocado pode terminar no chão em qualquer ambiente; sua dica
  // de recolhimento precisa continuar visível mesmo fora das salas interativas.
  const droppedStaffPickup=staffLeopard?.pickupInteractable;
  if(droppedStaffPickup){
    const distance=controller.getPosition().distanceTo(droppedStaffPickup.position);
    if(distance<=droppedStaffPickup.radius&&distance<nearbyTrainingDistance){
      nearbyTrainingItem=droppedStaffPickup;nearbyTrainingDistance=distance;
    }
  }
  // Companheiros e transportes exteriores mantêm o prompt acessível em qualquer zona.
  for (const item of interactables) {
    if((item.kind==='hall-terrace-door'||item.kind==='filipe-feed')&&controller.zone!=='hall')continue;
    if (item.kind !== 'freak-companion' && item.kind !== 'freak-papyrus-boat' && item.kind !== 'house-resident' && item.kind !== 'spell-prop' && item.kind !== 'hall-terrace-door' && item.kind !== 'library-eye-door' && item.kind !== 'wax-guardian' && item.kind !== 'filipe-feed') continue;
    if (item.kind === 'spell-prop' && (magicSystem.isCasting || !item.isAvailable())) continue;
    if (item.kind === 'house-resident' && !item.isAvailable?.()) continue;
    if ((item.kind === 'filipe-feed'||item.kind==='wax-guardian') && !item.isAvailable?.()) continue;
    if (item.kind === 'freak-companion' && freakRiverPilot.isPreviewing()) continue;
    const distance = controller.getPosition().distanceTo(item.position);
    if (distance <= item.radius && distance < nearbyTrainingDistance) {
      nearbyTrainingItem = item;
      nearbyTrainingDistance = distance;
    }
  }
  const interactButton = document.getElementById('interactButton');
  const touchLayout=touchHud.matches;
  const boardingAction=!ridingFreak?freakRiverPilot.actionLabel():null;
  const waltDuel=Boolean(waltPilot?.active());
  if(document.body.hasAttribute('data-duel-shortcuts')!==waltDuel)document.body.toggleAttribute('data-duel-shortcuts',waltDuel);
  for(const button of quickSpellButtons){
    const need=waltDuel&&requiresDuelStaff(button.dataset.quickSpell)&&!duelStaffReady(button.dataset.quickSpell,inventory);
    if(button.hasAttribute('data-needs-staff')!==need){
      button.toggleAttribute('data-needs-staff',need);
      button.title=need?'Equipe o cajado no inventário para conjurar':'';
    }
  }
  const dstate=waltDuel?waltPilot.snapshot():null;
  duelHud.update({duel:dstate?.duel,opponent:dstate?.opponent,training:waltDuel?null:trainingBattle(),playerStatus:{health:playerVitals.health,maxHealth:playerVitals.maxHealth,energy:playerVitals.energy,maxEnergy:playerVitals.maxEnergy},enabled:(waltDuel||!!trainingBattle())&&!inFormalCinematic(),lock:duelLockEnabled,
    visible:!stealth?.isHidden('walt'),equipped:inventory.activeItem,jumpStatus:controller.jumpStatus,objectAvailable:!inventory.isTransitioning,
    staffReady:id=>duelStaffReady(id,inventory)});
  const touchMode=steeringFreak||falconSpell?.phase==='flight'||falconSpell?.phase==='landing'||falconSpell?.phase==='reverting'?'flight':
    ridingFreak?'boarding':waltDuel||trainingStatus.challengeActive||trainingStatus.targetPracticeActive?'duel':'exploration';
  if(document.body.dataset.touchMode!==touchMode){
    document.body.dataset.touchMode=touchMode;
    if(touchMode!=='exploration')closeTouchDrawers();
  }
  const place=zoneLabel[controller.zone]||'Casa Brooklyn';
  if(touchPlace.textContent!==place)touchPlace.textContent=place;
  document.body.classList.toggle('freak-riding',ridingFreak);
  if(touchLayout&&!ridingFreak&&!activeSeat)nearbyTrainingItem=nearestInteraction();
  if (boardingAction) nearbyTrainingItem=freakPapyrusBoat.interactable;
  let actionText=activeSeat&&touchLayout?'Levantar':'INTERAGIR';
  let showAction=Boolean(activeSeat);
  let prompt='';
  if(ridingFreak){
    prompt=touchLayout && steeringFreak
      ? 'FREAK · joystick para pilotar · VOLTAR: '+freakRiverPilot.stationName
      : freakRiverPilot.prompt();
    const label=freakRiverPilot.actionLabel();
    if(label){actionText=label;showAction=true;}
  }else if(nearbyTrainingItem){
    prompt=typeof nearbyTrainingItem.prompt==='function'?nearbyTrainingItem.prompt():nearbyTrainingItem.prompt;
    if(!prompt)prompt=nearbyTrainingItem.label||nearbyTrainingItem.name;
    if(nearbyTrainingItem===freakPapyrusBoat.interactable){
      if(boardingAction){actionText=boardingAction;showAction=true;}
    }else showAction=true;
  }
  if(!prompt&&falconSpell?.phase==='flight')prompt=touchLayout?birdLabel.toUpperCase()+' · joystick para dirigir · deslize para olhar':birdLabel.toUpperCase()+' · W/S avançar ou recuar · A/D virar · Espaço/Ctrl subir/descer · Shift impulso';
  if(!prompt)prompt=waltPilot?.prompt()||'';
  if(waltPilot?.active()){actionText='SAIR';showAction=true;prompt=waltPilot.prompt();}
  if(touchLayout){
    if(waltDuel)actionText='Sair do duelo';
    else if(actionText!=='INTERAGIR')actionText=actionText.charAt(0)+actionText.slice(1).toLowerCase();
    if(ridingFreak)prompt=steeringFreak?'Use o joystick: lados para virar, cima e baixo para ajustar a altura.':'';
    else if(waltDuel){const c=waltPilot.carterCircle();prompt=c?.hits?'':'Seu círculo caiu. Mova-se e use Proteger.';}
    else if(falconSpell?.phase==='flight')prompt='Segure Subir ou Descer. Use o joystick para dirigir.';
    else if(prompt){
      const directive=String(prompt).match(/(?:E \/ INTERAGIR|\bE) · ([^·]+)/i)?.[1]?.trim();
      if(directive&&showAction&&actionText==='INTERAGIR'){
        actionText=directive.charAt(0).toUpperCase()+directive.slice(1);
        if(actionText==='Abrir as portas da Biblioteca')actionText='Abrir biblioteca';
        if(actionText.length>30){prompt=actionText;actionText='Interagir';}
        else prompt='';
      }else if(actionText!=='INTERAGIR'&&showAction&&boardingAction!=='CARREGANDO FREAK'&&boardingAction!=='TENTAR DE NOVO')prompt='';
      else prompt=String(prompt).replace(/(?:E \/ INTERAGIR|\bE) · /g,'').replace(/ · G · HA-DI/g,'').replace(/F \/ USAR/g,'Atacar');
    }
  }
  if(interactionPrompt.textContent!==prompt)interactionPrompt.textContent=prompt;
  interactionPrompt.hidden=!prompt;
  if(interactButton){
    if(interactButton.textContent!==actionText){
      interactButton.textContent=actionText;
      interactButton.setAttribute('aria-label',actionText==='INTERAGIR'?'Interagir com objeto próximo':actionText);
    }
    interactButton.hidden=!touchLayout||!showAction;
    interactButton.disabled=/^(CARREGANDO FREAK|ACOMODANDO|EMBARCANDO)$/i.test(actionText)&&!waltDuel;
  }
  explorationHud.update({touch:touchLayout,ready:document.documentElement.dataset.appReady==='true',mode:touchMode,
    flight:Boolean(falconSpell?.active||ridingFreak),cinematic:inFormalCinematic(),duel:waltDuel,
    zoneLabel:place,health:playerVitals.health,maxHealth:playerVitals.maxHealth,energy:playerVitals.energy,maxEnergy:playerVitals.maxEnergy,
    equipped:inventory.activeItem,jumpStatus:controller.jumpStatus,interactionText:actionText,showInteraction:showAction});
  if (haDiButton) {
    const waltDueling=Boolean(waltPilot?.active());
    const propTarget = waltDueling?null:spellProps.findHaDiTarget(readSpellPropPlayer());
    const showHaDi = waltDueling || canUseGroundHaDi();
    haDiButton.hidden = !showHaDi;
    haDiButton.setAttribute('aria-label',waltDueling ? 'Conjurar HA-DI no duelo com Walt' : propTarget ? 'Conjurar HA-DI no objeto' : 'Conjurar HA-DI no ponto à frente');
    haDiButton.disabled = !showHaDi || !(waltDueling?waltPilot.canCast('ha-di'):magicSystem.canCastHaDi());
    haDiButton.title = waltDueling ? (!duelStaffReady('ha-di',inventory)?duelStaffHint('ha-di'):'HA-DI no círculo de Walt · mire em Walt') : haDiButton.disabled
      ? (playerVitals.energy < 30 ? 'Energia insuficiente: HA-DI custa 30 pontos.' : 'Aguarde a conjuração ou volte ao chão.')
      : 'Conjurar HA-DI · custo 30 de energia';
  }
  if (horusAvatarButton) {
    horusAvatarButton.hidden=!player.horusAvatar;
    const avatarActive = character.isHorusAvatarActive;
    horusAvatarButton.textContent = avatarActive ? 'RETIRAR' : 'HÓRUS';
    horusAvatarButton.setAttribute('aria-pressed', avatarActive ? 'true' : 'false');
    horusAvatarButton.setAttribute('aria-label', avatarActive ? 'Desativar Avatar de Hórus' : 'Invocar Avatar de Hórus');
    horusAvatarButton.disabled = !player.horusAvatar||(!avatarActive && playerVitals.energy < HORUS_AVATAR_COST);
    horusAvatarButton.title = avatarActive
      ? 'Desativar o Avatar de Hórus'
      : 'Invocar Avatar de Hórus · custo 40 de energia';
  }
  const showTrainingHud = controller.zone === 'training'
    && (trainingStatus.challengeActive || trainingStatus.targetPracticeActive);
  trainingHud.hidden = !showTrainingHud;
  if (showTrainingHud) {

    trainingHudInfo.textContent = trainingStatus.challengeActive
      ? 'Shabtis: ' + trainingStatus.shabtiRemaining + '/' + trainingStatus.totalShabti + (touchLayout?' · HA-DI no Grimório':' · G / HA-DI')
      : 'ALVOS · ' + trainingStatus.targetHits + ' ACERTOS';
  }
  inventory.setWardPresentation(protectionSystem.isActive);
  inventory.update(dt);horusFists.update(dt);
  exterior.update(dt, time);
  if (!ridingFreak) freakPapyrusBoat.update(time);
  // Avoid creating a new 2D canvas backing image on every presented frame.
  if(!appleTouch||now>=nextTouchMap){drawMap();nextTouchMap=now+125;}
  manhattanDistrict?.update(ridingFreak?freakRiverPilot.snapshot().pose?.hull:null);
  const actualAirPosition=activeRoomName==='dock'
    ? (ridingFreak?freakRiverPilot.snapshot().pose?.hull:falconSpell?.active?falconSpell.getFlightState()?.position:null):null;
  if(appleTouch){
    const far=iosVisibleDistance(Boolean(actualAirPosition));
    if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix();}
  }
  if(waterfrontEnvironment.visible)visibilityStreaming.update(time,appleTouch&&!actualAirPosition?iosGroundScenery:undefined);
  iosRoomReclaimer?.step(now,{allow:!pendingTravel&&!iosRoomWarm&&!actualAirPosition});
  iosActorReclaimer?.step(now,{allow:!pendingTravel&&!iosRoomWarm});
  if(appleTouch&&!pendingTravel&&!iosRoomWarm&&!hawiDuelActive&&!hawiExhibitionActive)
    reclaimOpenVfxSpellAtlases(THREE,now);
  if(realCity){
    if(appleTouch&&actualAirPosition?.x>380)prepareCityStreetDetail();
    if(actualAirPosition?.x>591.2)clampNYCCamera(camera,actualAirPosition);
    realCity.update(camera.position,waterfrontEnvironment.visible);
    cityStreetFurniture?.update(camera.position,waterfrontEnvironment.visible);
  }
  if(activeRoomName!=='dock')scene.fog.density=groundFogDensity;
  else scene.fog.density+=(exteriorFlightFog(actualAirPosition?.y,groundFogDensity)-scene.fog.density)*(1-Math.exp(-dt*4));
  const trainingPhase = activeRoomName !== 'training' ? '' :
    trainingStatus.challengeActive ? 'class' : trainingStatus.targetPracticeActive ? 'targets' : 'idle';
  const trainingPhaseChanged = trainingPhase !== lastTrainingPhase;
  if (trainingPhaseChanged) {
    lastTrainingPhase = trainingPhase;
    // Record class activation even if WebGL is interrupted on the first class draw.
    if (trainingPhase) trainingBreadcrumb('before-render:' + trainingPhase);
  }
  if(iosRoomWarm)return; // the destination camera and first GPU batch are prepared next frame
  // A flight or battle can bring in new rigs, flipbook atlases and lights.
  // Release optional framebuffer headroom before the first heavier draw;
  // the new workload can independently earn it once stable.
  if(iosQuality){
    const workload=ridingFreak||falconSpell?.active?'flight':hawiDuelActive||hawiExhibitionActive||trainingStatus.challengeActive||trainingStatus.targetPracticeActive||inFormalCinematic()?'combat':'explore';
    if(workload!==lastIOSWorkload&&workload!=='explore')holdIOSQuality(workload+'-entry');
    lastIOSWorkload=workload;
  }
  flushIOSQuality();
  if (composer && !graphicsDegraded && activeRoomName === 'dock') amaxImpactFeedback.draw(()=>withStableLights(activeRoomName,()=>composer.render()));
  else if (activeRoomName === 'training' && trainingRoomImpl?.canCullExteriorBridge(camera)) {
    renderWithOccludedBridge(exterior.bridgeGroup, true, renderScene);
  } else renderScene();
  prepareSpellFrame(now);
  if(!iosLite&&!graphicsDegraded&&iosQuality?.sample(frameDelta*1000,{
    eligible:!pendingTravel&&document.documentElement.dataset.appReady==='true',
    ceiling:iosQualityCeiling({gpuTextures:renderer.info.memory.textures,drawCalls:renderer.info.render.calls,saveData:navigator.connection?.saveData})
  }))iosQualityDirty=true;
  if(iosEntryGate){
    const entry=iosEntryGate.advance(now);
    if(entry.ready)markIOS('Primeiros quadros jogáveis');
    if(entry.optional)markIOS('Jogo rodando');
    // A duel cannot happen on the initial dock. Start the follower assets
    // on approaching play that needs them, not during the startup burst.
    if(activeRoomName!=='dock')staffLeopard?.prepare();
  }
  if (!roomEntry.latest() || ['room-built', 'context-restored'].includes(roomEntry.latest().stage)) {
    roomEntry.rendered(activeRoomName, { calls:renderer.info.render.calls, triangles:renderer.info.render.triangles,
      geometries:renderer.info.memory.geometries, textures:renderer.info.memory.textures });
  }
  if (trainingPhase && (trainingPhaseChanged || time - lastTrainingHeartbeat > 1)) {
    lastTrainingHeartbeat = time;
    trainingBreadcrumb('rendering:' + trainingPhase, JSON.stringify({calls:renderer.info.render.calls, triangles:renderer.info.render.triangles,
      geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,shabtiRemaining:trainingStatus.shabtiRemaining}));
  }
}

// Keep the current session and room if the browser temporarily loses WebGL.
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  graphicsContextLost = true;
  markIOS('Contexto 3D interrompido');
  graphicsDegraded = true;
  mobileResolution?.resetSamples();holdIOSQuality('context-loss');
  roomEntry.record(activeRoomName, 'webgl-context-lost');
  if(iosRoomWarm){document.getElementById('loading').removeAttribute('data-formal-room-warmup');document.getElementById('loadingMessage').textContent='Recuperando o motor 3D…';document.getElementById('bootRetry').hidden=false;}
  if (activeRoomName === 'training') {
    trainingBreadcrumb('webgl-context-lost');
    try { sessionStorage.setItem('brooklyn.training.recovery', '1'); } catch {}
  }
  toast('O navegador perdeu o contexto 3D. Tentando recuperar o jogo em qualidade reduzida.');
});
canvas.addEventListener('webglcontextrestored', () => {
  graphicsContextLost = false;
  markIOS('Contexto 3D recuperado');
  iosFrameGate?.reset();
  renderer.shadowMap.enabled = false;
  recordIOSQualityTrial();applySceneResolution();iosQualityDirty=false;
  renderer.setSize(window.innerWidth, window.innerHeight);
  roomEntry.contextRestored(activeRoomName);
  if(iosRoomWarm){iosRoomWarm.job=null;document.getElementById('loading').toggleAttribute('data-formal-room-warmup',formal.snapshot().phase==='travel');document.getElementById('bootRetry').hidden=true;document.getElementById('loadingMessage').textContent='Preparando '+iosRoomWarm.label+'…';}
  toast('Contexto 3D recuperado. Qualidade reduzida para manter a estabilidade.');
});

document.addEventListener('visibilitychange', () => {
  mobileResolution?.resetSamples();holdIOSQuality('visibility');iosFrameGate?.reset();if(document.hidden)clock.getDelta();
});

window.addEventListener('resize', () => {
  mobileResolution?.resetSamples();holdIOSQuality('resize');
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = window.innerHeight > window.innerWidth ? 70 : 58;
  camera.updateProjectionMatrix();
  if (graphicsContextLost) return;
  recordIOSQualityTrial();applySceneResolution();iosQualityDirty=false;
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (composer) {
    composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.12));
    composer.setSize(window.innerWidth, window.innerHeight);
  }
});

let flightPrefetchScheduled=false;
function scheduleFlightAssetPrefetch(){
  if(!isTouchDevice||flightPrefetchScheduled)return;
  flightPrefetchScheduled=true;
  setTimeout(async()=>{
    const safe=()=>!document.hidden&&!graphicsContextLost&&controller.zone==='dock'&&!pendingTravel&&!iosRoomWarm&&!falconSpell?.active&&!freakRiverPilot.isRiding()&&!navigator.connection?.saveData;
    try{
      if(!safe())return;
      await falconSpell?.prefetchAssets?.();
      if(safe())await freakBot.prefetchAssets?.();
    }finally{flightPrefetchScheduled=false;}
  },1800);
}
function finishEntry(){
  document.getElementById('startscreen').classList.add('hidden');
  document.getElementById('zoneName').textContent = zones.dock.label;
  document.getElementById('status').innerHTML = 'TERCEIRA PESSOA<br>' + character.locomotionName.toUpperCase();
  document.documentElement.dataset.appReady = 'true';

  if (window.__brooklynWatchdog) clearTimeout(window.__brooklynWatchdog);
  document.getElementById('loading').classList.add('done');
  scheduleFlightAssetPrefetch();
  if (roomEntry.previous && roomEntry.previous.room !== 'dock') {
    const tray = document.createElement('aside');
    tray.style.cssText = 'max-width:100%;width:max-content;box-sizing:border-box;padding:8px;' +
      'background:#0a1719f0;border:1px solid #a68b56;border-radius:10px;color:#eee;text-align:center;font:12px sans-serif;pointer-events:auto';
    tray.setAttribute('aria-label', 'Último local visitado');
    const dismiss = document.createElement('button');
    dismiss.type = 'button'; dismiss.textContent = 'Ficar na doca'; dismiss.style.margin = '0 5px';
    tray.appendChild(dismiss);
    if (attachRoomRetry({ document, anchor:dismiss,
      record:roomEntry.previous, retry: name => {
        return travelToRoom(name,()=>tray.remove());
      }})) {
      dismiss.addEventListener('click', () => tray.remove());
      document.getElementById('bottomMessages').appendChild(tray);
    }
  }
}
function startIOSDock(){
  const emptyScene=new THREE.Scene();
  const frameGate=createIOSFrameGate(20);
  const traceDock=new URLSearchParams(location.search).get('diagnostico')==='1';
  const frustum=new THREE.Frustum(),projection=new THREE.Matrix4(),point=new THREE.Vector3();
  let stage='probe',skinTextures=[],skinTextureIndex=0;
  controller.setLocked(true,{haltMomentum:true});
  const newWarmup=()=>createIOSDockWarmup({
    collect:()=>collectIOSDrawables(scene,camera,frustum,projection,point,character.model),
    draw:renderScene,ticketsPerFrame:12,maxFrames:180,
    canWarm:()=>!graphicsContextLost&&!document.hidden
  });
  iosWarmup=newWarmup();
  const reset=()=>{frameGate.reset();stage='probe';skinTextureIndex=0;skinTextures=[];iosWarmup=newWarmup();};
  canvas.addEventListener('webglcontextrestored',reset);
  const fail=()=>{
    canvas.removeEventListener('webglcontextrestored',reset);
    markIOS('Erro ao preparar a doca em lotes');
    clearTimeout(window.__brooklynWatchdog);
    const explain=document.getElementById('loadingMessage');
    explain.textContent='Não foi possível preparar a doca. Você pode tentar novamente.';
    document.getElementById('bootRetry').hidden=false;
  };
  function frame(now){
    if(document.hidden||graphicsContextLost||!frameGate.run(now)){requestAnimationFrame(frame);return;}
    try{
      if(stage==='probe'){
        // Separate low-level GPU creation/clear from scene shaders and textures.
        markIOS('Teste do motor 3D sem cenário');
        renderer.render(emptyScene,camera);
        if(renderer.getContext().isContextLost())return requestAnimationFrame(frame);
        markIOS('Motor 3D desenhou sem cenário');
        stage='view';return requestAnimationFrame(frame);
      }
      if(stage==='view'){
        markIOS('Posicionando a câmera da doca');
        controller.update(1/60);
        stage='index';
        markIOS('Separando cenário próximo da doca');
        document.getElementById('loadingMessage').textContent='Preparando a doca em partes…';
        return requestAnimationFrame(frame);
      }
      if(stage==='index'){
        // Do not warm even one world frame until the static-cell filter covers
        // all indexed scenery; otherwise a late cell still floods the GPU.
        visibilityStreaming.update(0,iosGroundScenery);
        if(visibilityStreaming.indexed){
          skinTextures=collectIOSSkinnedTextures(character.model);
          stage='skin';
        }
        return requestAnimationFrame(frame);
      }
      if(stage==='skin'){
        if(skinTextureIndex<skinTextures.length){
          markIOS('Preparando Carter · textura '+(skinTextureIndex+1)+' de '+skinTextures.length);
          renderer.initTexture(skinTextures[skinTextureIndex++]);
          return requestAnimationFrame(frame);
        }
        stage='scene';
        markIOS('Desenhando Carter antes do cenário');
      }
      let prior=iosWarmup.snapshot();
      if(traceDock)markIOS('Doca · antes do quadro '+(prior.frames+1));
      else if(prior.frames===0)markIOS('Carter · primeiro desenho 3D');
      else if(prior.frames%6===0)markIOS('Doca em lotes · quadro '+(prior.frames+1));
      const next=iosWarmup.step();
      if(renderer.getContext().isContextLost())return requestAnimationFrame(frame);
      if(traceDock)markIOS('Doca · quadro '+next.frames+' enviado');
      if(next.stalled){fail();return;}
      if(next.done){
        markIOS('Doca carregada em partes');
        canvas.removeEventListener('webglcontextrestored',reset);
        controller.setLocked(false);
        finishEntry();
        requestAnimationFrame(animate);
      }else requestAnimationFrame(frame);
    }catch{
      fail();
    }
  }
  requestAnimationFrame(frame);
}
try {
  if(appleTouch){startIOSDock();}
  else {renderScene();finishEntry();requestAnimationFrame(animate);}
  // Touch clients warm interiors via existing proximity rules, not all at once on the dock.
  if(!isTouchDevice&&walkableHouseEnabled&&roomWarmProgressive&&!previousTrainingEntry?.active)
    for(const name of CONNECTED_INTERIORS)requestRoomWarmup(name);
  if(isTouchDevice&&!appleTouch){
    const warmStaff=()=>{if(!document.hidden)void inventory.preloadStaff();};
    if(typeof requestIdleCallback==='function')requestIdleCallback(warmStaff,{timeout:2500});
    else setTimeout(warmStaff,1200);
  }
  // Do not make shader compilation a prerequisite for entering the house.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(graphicsContextLost||appleTouch||(isTouchDevice&&!renderer.extensions.has('KHR_parallel_shader_compile')))return;
    void magicSystem.prepare(renderer).catch(error=>console.warn('Pré-aquecimento de HA-DI indisponível:',error));
    void divineWords?.prepare(renderer,()=>!graphicsContextLost&&!character.amaxMotionStatus&&!waltPilot?.active()).catch(error=>console.warn('Pré-aquecimento dos efeitos de magia indisponível:',error));
  }));
} catch (error) {
  console.error(error);
  throw error;
}
