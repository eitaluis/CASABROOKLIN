import {residentCapabilities,residentCanCast,residentElementalSpells} from './resident-capabilities.mjs?v=approved-20261227-01';
import {createElementalSpecials} from './elemental-specials.mjs?v=solo-recovery-dec28';
import {restrictFirePrison} from './fire-specials.mjs?v=solo-recovery-dec28';
import {stairTravelSpeed} from './stair-gait.mjs?v=approved-20261227-01';
import {chooseSummonThreat,summonAim,snapshotSummon,summonImpactHits,summonName} from './duel-summon-targets.mjs?v=approved-20261227-01';
import {createNpcCombatJump,npcJumpMotion,npcJumpClipTime} from './npc-combat-jump.mjs?v=approved-20261227-01';
import {createHawiCombo,HAWI_ACTION,HAWI_SPELL,HAWI_STRIKES} from './hawi-combo.mjs?v=approved-20261227-01';
import {duelArenaHeight,duelArenaAvailable} from './duel-airborne.mjs?v=approved-20261227-01';
import {createExhibitionRig} from './resident-exhibition-rig.mjs?v=approved-20261227-01';
import {AMAX_BODY_HIT_SECONDS,RESIDENT_SUMMON_HITS,AMAX_BODY_HIT_MODE,residentImpactSeconds} from './resident-chest-hit.mjs?v=approved-20261227-01';
import {haDiTargetInMark} from './hadi-impact.mjs?v=approved-20261227-01';
import {duelProjectileHits} from './duel-projectile-dodge.mjs?v=approved-20261227-01';
import {MAGE_KIT} from './shared-mage-kit.mjs?v=approved-20261227-01';
import {HA_DI_FALL_SECONDS} from './hadi-knockdown.mjs?v=approved-20261227-01';
import {attachResidentDuelLook,RESIDENT_DUEL_NAMES} from './resident-duel-look.js?v=approved-20261227-01';
import {AMAX_DONOR} from './carter-spell-motion.mjs?v=approved-20261227-01';
import {requiresDuelStaff,duelStaffHint} from './duel-staff-rules.mjs?v=approved-20261227-01';
import {createVeilBodyFade} from './veil-refraction.mjs?v=approved-20261227-01';
import {createDuelBoundaryImpact,createFrontWardVisual,frontWardImpact} from './ward-field.mjs?v=approved-20261227-01';
import {createWaltJaguar,JAGUAR_RULES} from './walt-jaguar.js?v=approved-20261227-01';
import {createWaltEscort,WALT_RINGS,WALT_CARVING,canAcceptDirectWalt} from './walt-escort.mjs?v=direct-vs-fix-dec28';
import {createCircleDuel,DUEL_SPELLS,circleEntry} from './walt-circle-duel.mjs?v=solo-recovery-dec28';
import {ELEMENTAL_SPELLS} from './elemental-specials.mjs?v=solo-recovery-dec28';
import {createWaltSkeletons,BONES} from './walt-skeletons.mjs?v=approved-20261227-01';
import {HI_NEHM} from './hi-nehm.js?v=approved-20261227-01';
import { HALL_TRAINING_WALKWAY as corridor } from './hall-training-walkway.mjs?v=approved-20261227-01';
import {QUICK_WARD} from './quick-ward-clock.mjs?v=approved-20261227-01';

const ID='Walt Stone', tint={carter:0x7bf3dd,npc:0xffbe65,shield:0x8bf4fc,force:0xffcc6a};
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const cover=(p,b,r,h=1.62)=>p.x+r>b.minX&&p.x-r<b.maxX&&p.z+r>b.minZ&&p.z-r<b.maxZ&&p.y+.14<b.maxY&&p.y+h>b.minY;
const insideCourt=(p,r)=>p.x-r>-34.2&&p.x+r<-18.8&&p.z-r>-13.3&&p.z+r<13.2;
const label={
 craft:'WALT · Conversar', ask:'WALT · Convidar para um duelo',
 escort:'WALT · Siga pela escada oeste', arrive:'CÍRCULO TURQUESA · Entre para começar',
 active:'DUELO COM WALT · HA-DI · Q escudo · F cajado'
};

// Original lightweight blockout, not an imported/licensed character model.
// Independent rig keeps Walt's pose and amulet gestures out of ambient residents.
function buildVisual(T){
  const avatar=new T.Group();avatar.name='Walt Stone · estudo jogável';
  const body=new T.Group();avatar.add(body);
  const mat=(c,r=.78,m=.05)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});
  const skin=mat(0x704635), hair=mat(0x1c1816), shirt=mat(0x253f47), hem=mat(0x19272c),
    pants=mat(0x332d29), linen=mat(0xbbb59b), bronze=mat(0xbe8046,.33,.6),
    eye=new T.MeshBasicMaterial({color:0x161312}), stone=mat(0x3a9e93,.36,.32);
  const gs=new T.SphereGeometry(1,12,9), gb=new T.BoxGeometry(1,1,1),
    cyl=new T.CylinderGeometry(1,1,1,12), tor=new T.TorusGeometry(1,.12,6,20);
  function mesh(g,m,p,x,y,z,sx=1,sy=1,sz=1){
    const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o;
  }
  const pivot=(p,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;};
  mesh(gs,shirt,body,0,1.32,0,.328,.414,.177);
  mesh(gs,hem,body,0,1.03,-.002,.255,.14,.151);
  mesh(cyl,skin,body,0,1.658,.01,.071,.14,.066);
  const head=pivot(body,0,1.72,.014);
  mesh(gs,skin,head,0,.123,0,.131,.172,.111);
  mesh(gs,hair,head,0,.21,-.018,.135,.116,.111);
  for(const side of [-1,1]){
    mesh(gs,skin,head,side*.128,.122,0,.026,.044,.023);
    mesh(gs,eye,head,side*.049,.136,.099,.015,.007,.008);
  }
  mesh(gs,skin,head,0,.104,.113,.022,.023,.019);
  for(const side of [-1,1]){
    const sash=mesh(gb,linen,body,side*.083,1.533,.144,.021,.23,.017);
    sash.rotation.z=-side*.53;
  }
  const pendant=pivot(body,0,1.409,.186);
  mesh(tor,bronze,pendant,0,0,0,.033,.040,.04);
  mesh(gs,stone,pendant,0,0,.005,.023,.029,.012);
  const cuffs=[];
  const arms=[-1,1].map(side=>{
    const joint=pivot(body,side*.29,1.49,0);
    mesh(gs,shirt,joint,0,-.055,0,.105,.146,.104);
    mesh(gs,skin,joint,0,-.155,0,.079,.145,.079);
    const lower=pivot(joint,0,-.265,0);joint.userData.lower=lower;
    mesh(gs,skin,lower,0,-.111,0,.067,.126,.066);
    mesh(gs,skin,lower,0,-.222,.01,.058,.071,.04);
    mesh(cyl,bronze,lower,0,-.171,0,.073,.065,.072);
    const point=mesh(gs,side>0?stone:bronze,lower,0,-.174,.070,.027,.029,.02);
    cuffs.push(point);return joint;
  });
  const legs=[-1,1].map(side=>{
    const joint=pivot(body,side*.129,1.01,0);
    mesh(gs,pants,joint,0,-.220,0,.111,.25,.107);
    const lower=pivot(joint,0,-.447,0);joint.userData.lower=lower;
    mesh(gs,pants,lower,0,-.232,0,.083,.26,.086);
    const foot=pivot(lower,0,-.476,0);joint.userData.foot=foot;
    mesh(gs,hem,foot,0,-.025,.055,.081,.047,.151);
    mesh(gs,linen,foot,0,-.051,.057,.080,.022,.15);
    return joint;
  });
  const carried=mesh(tor,bronze,arms[0].userData.lower,0,-.252,.054,.036,.043,.04);
  let runBlend=0,motionBlend=0,gait=0;
  function animate(t,dt,{crafting=false,moving=false,pace='idle',noticing=false,casting=false,warding=false,ready=false,carrying=false}={}){
    motionBlend+=(Number(moving)-motionBlend)*Math.min(1,dt*8);
    runBlend+=(Number(pace==='run')-runBlend)*Math.min(1,dt*7);
    gait+=dt*(8.2+4*runBlend);
    const stride=Math.sin(gait)*(.51+.19*runBlend)*motionBlend;
    body.rotation.x=.12*runBlend*motionBlend+(ready||warding||casting?.045:0);
    body.position.y=.036*motionBlend*Math.abs(Math.sin(gait))+Math.sin(t*2.1)*.008*(1-motionBlend);
    carried.visible=carrying;carried.position.set(0,-.252,.054);carried.rotation.set(0,0,0);
    head.rotation.x=crafting&&!noticing?.19:-.035+Math.sin(t*2)*.04;
    head.rotation.z=crafting&&!noticing?-.095:Math.sin(t*1.2)*.035;
    pendant.rotation.x=Math.sin(t*(moving?8:2))*(moving?.26:.05);
    arms.forEach((a,i)=>{
      const mirrored=i?1:-1;
      a.rotation.x=crafting&&!noticing?-.89+Math.sin(t*3.3+i)*.11:
        warding?(i===0?-1.34:-.80):casting?(i===0?-1.56:-.52):ready?-.47:carrying&&i===0?-.44+stride*.10:mirrored*stride*.72;
      a.rotation.z=mirrored*(crafting&&!noticing?.31:warding?.24:casting||ready?.20:.085);
      a.userData.lower.rotation.x=crafting&&!noticing?-.37:warding?(i===0?-.98:-.67):casting?(i===0?-.44:-.86):ready?-.91:carrying&&i===0?-.87:-.17-.55*runBlend;
    });
    legs.forEach((a,i)=>{
      a.rotation.x=(i?1:-1)*stride;
      a.userData.lower.rotation.x=moving?Math.max(0,-a.rotation.x)*.55:0;
      a.userData.foot.rotation.set(0,0,0);
    });
    cuffs[0].material.emissive?.setHex(casting?tint.force:0);
    cuffs[1].material.emissive?.setHex(warding?tint.shield:0);
  }
  const table=new T.Group();table.name='Bancada dos amuletos de Walt';
  const wood=mat(0x50342a);
  mesh(gb,wood,table,0,.96,0,.98,.10,.50);
  for(const x of [-.39,.39])for(const z of [-.18,.18])mesh(gb,wood,table,x,.48,z,.075,.95,.075);
  mesh(gb,linen,table,0,1.02,.03,.62,.022,.32);
  for(let i=0;i<4;i++){
    const o=mesh(tor,i===2?stone:bronze,table,-.22+i*.14,1.046,.1,.035,.037,.038);
    o.rotation.x=Math.PI/2;
  }
  return {avatar,table,animate,body,arms,legs,held:carried,head,pendant,cuffs,feet:legs.map(l=>l.userData.foot)};
}

export function createWaltPilot({THREE:T,root,roomRoots,controller,character,colliders,interactables,trainingStatus,
    playerName='Carter Kane',playerClassId=null,playerElementId=null,playerVitals,canPlayerCast=()=>true,allowPlayerNecromancy=false,canProjectSpell=()=>false,readStair=()=>null,sharedMotion=false,available=()=>true,toast=()=>{},onFire=()=>{},onHawi=()=>{},getHawiMuzzle=()=>null,onFeedback=()=>{},voicePreview,onCombatSound=()=>{},onHaDi=()=>{},leopardPosition=()=>null,leopardReceive=()=>false,playerSummons=()=>[],stealth=null,residents=null,formal=null,npcElementalFloor=()=>null,npcElementalBounds=()=>null,npcElementalClear=()=>true,npcElementalOccupied=()=>false,onNpcElementalEffect=()=>{},onNpcElementalGroundStrike=()=>{},onPlayerElementalBalance=()=>{}}){
  const playerShort=playerName.split(' ')[0];
  const escort=createWaltEscort({canAdvance:(_from,to)=>
    Math.abs(to.x-corridor.toTrainingX)>2 || !colliders.some(c=>cover(to,c,.13))}), rings=WALT_RINGS;
  const visual=buildVisual(T);
  const directCombat=createExhibitionRig(T,()=>character);
  let visibleCombat=null,npcCastAge=Infinity,npcCastId=null,ambientFireAt=-Infinity;
  let npcElementalBalance=null,elementalSurface=()=>0,elementalNpcLift=0,npcElementalMotion=null;
  let npcFirePrison=null;
  function setFirePrison(target,active,data={}){
    if(target!=='npc')return false;
    if(!active){if(!npcFirePrison||data.id===npcFirePrison.id)npcFirePrison=null;return true;}
    if(phase!=='active'||!data.center?.isVector3)return false;
    npcFirePrison={...data,center:data.center.clone(),until:clock+data.duration};return true;
  }
  function setElementalBalance(target,active,data={}){
    if(target!=='npc')return false;
    if(!active){if(!npcElementalBalance||data.castId==null||data.castId===npcElementalBalance.castId)npcElementalBalance=null;return true;}
    if(phase!=='active'||residentCapabilities(opponent).elementId==='earth')return false;
    npcElementalBalance={castId:data.castId,started:clock,until:clock+Math.max(0,data.duration??4.8)};npcMoving=0;evadeUntil=-1;cancelNpcHawi();return true;
  }
  function setElementalSurfaceSampler(fn){elementalSurface=typeof fn==='function'?fn:()=>0;}

  const {avatar,table}=visual;
  const presentVeil=createVeilBodyFade(avatar);
  let sharedAnimator=null, appearance=null, appearanceStatus='off';
  if(sharedMotion){
    appearanceStatus='loading';
    void import('./walt-appearance.js?v=approved-20261227-01').then(m=>m.attachWaltAppearance(T,visual,directCombat)).then(a=>{appearance=a;appearanceStatus='ready';if(visitorLook)appearance?.show?.(false);}).catch(e=>{appearanceStatus='fallback';console.warn('[Walt Ara A]',e);});
  }
  if(sharedMotion)void import('./walt-shared-motion.js?v=approved-20261227-01').then(({createWaltSharedMotion})=>{
    sharedAnimator=createWaltSharedMotion({THREE:T,scene:root,visual,
      load:character.createSharedMotionDonor?({scene})=>character.createSharedMotionDonor(scene):undefined});
    void sharedAnimator.setup();
  }).catch(e=>console.warn('[Locomoção do Walt]',e));
  const v=(p)=>new T.Vector3(p.x,p.y,p.z);
  avatar.visible=false;root.add(avatar);
  // Stage shares the existing Hall floor; nothing new is inserted into colliders.
  table.position.set(WALT_CARVING[0]+.34,WALT_CARVING[1],WALT_CARVING[2]+.45);
  table.rotation.y=.54;
  roomRoots.hall.add(table);
  table.visible=false;
  const stage=new T.Group();stage.name='Círculos · Carter e Walt';stage.visible=false;roomRoots.training.add(stage);
  const boundary=createDuelBoundaryImpact({THREE:T,scene:stage});
  const carterWardRoot=new T.Group();stage.add(carterWardRoot);
  const carterField=createFrontWardVisual({THREE:T,parent:carterWardRoot,heightScale:(character.height||1.75)/1.75});
  const npcWardRoot=new T.Group();stage.add(npcWardRoot);
  const npcField=createFrontWardVisual({THREE:T,parent:npcWardRoot});
  let npcWardHitAge=Infinity,npcWardHitAngle=0;
  let carterWardAge=Infinity,wardHitAge=Infinity,wardHitAngle=0,npcFireHitAt=-Infinity,npcImpactMode='hit';
  const npcImpactSeconds=()=>residentImpactSeconds(npcImpactMode);
  const marks={}, pips={}, flashRing={}, breaks={}, fx={carter:0};
  const circleFx={carter:{hit:0,ended:-Infinity},npc:{hit:0,ended:-Infinity}};
  const cut=.09,parts=8;
  for(const [id,r] of Object.entries(rings)){
    const mark=new T.Mesh(new T.RingGeometry(r.radius-.065,r.radius+.018,54),
      new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,transparent:true,opacity:.82,depthWrite:false,toneMapped:false}));
    mark.rotation.x=-Math.PI/2;mark.position.copy(v(r.center));mark.position.y+=.023;stage.add(mark);marks[id]=mark;
    mark.name='Círculo branco de proteção · '+id;
    const glow=mark.clone();glow.geometry=new T.RingGeometry(r.radius-.113,r.radius+.071,52);
    glow.material=mark.material.clone();glow.material.opacity=.13;glow.position.y-=.003;
    stage.add(glow);flashRing[id]=glow;
    pips[id]=Array.from({length:4},(_,i)=>{
      const pip=new T.Mesh(new T.RingGeometry(r.radius+.077,r.radius+.139,5,1,Math.PI/2+(i-1.5)*.23-.064,.128),
        new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,transparent:true,opacity:.68,depthWrite:false,toneMapped:false}));
      pip.rotation.x=-Math.PI/2;pip.position.copy(mark.position);stage.add(pip);return pip;
    });
    breaks[id]=Array.from({length:parts},(_,i)=>{
      const angle=i*2*Math.PI/parts,segment=new T.Mesh(new T.RingGeometry(r.radius-.065,r.radius+.018,7,1,angle+cut,2*Math.PI/parts-2*cut),mark.material.clone());
      segment.rotation.x=-Math.PI/2;segment.visible=false;stage.add(segment);return {segment,angle};
    });

  }
  const flare=new T.Mesh(new T.TorusGeometry(.150,.013,6,25),new T.MeshBasicMaterial({
    color:0xffcb6f,transparent:true,opacity:0,depthWrite:false,toneMapped:false
  }));
  flare.name='Walt · amuleto dourado · carga';flare.visible=false;stage.add(flare);
  const pulse=new T.Mesh(new T.SphereGeometry(.128,10,7),new T.MeshBasicMaterial({
    color:0xffd071,transparent:true,opacity:0,depthWrite:false,toneMapped:false
  }));
  pulse.name='Walt · impulso do amuleto';pulse.visible=false;stage.add(pulse);
  const flash=new T.Mesh(new T.TorusGeometry(.25,.017,5,25),new T.MeshBasicMaterial({
    color:0xffdf9a,transparent:true,opacity:0,depthWrite:false,toneMapped:false
  }));
  flash.name='Walt · contato confirmado';flash.visible=false;roomRoots.training.add(flash);
  const palm=new T.Vector3(),exit=new T.Vector3(),target=new T.Vector3(),forwardAxis=new T.Vector3(0,0,1);
  const toward=new T.Vector3(),flashPoint=new T.Vector3(),flashNormal=new T.Vector3();
  let pulseAge=Infinity,pulseDuration=0,flashAge=Infinity,flashKind=null,guardAge=0,wardTell=0,emberCue=0;
  let phase='crafting', directDuel=false, talked=false, clock=0, startDelay=0, npc={...rings.npc.center}, checkDelay=0;
  let npcFallAt=-Infinity,npcFallYaw=0,evadeUntil=-1,evadeRest=0,evadeSign=1,evadeHeading=0,npcMoving=0,npcYaw=.63, lastWait=false, lastObstacle=null, latestEscort=escort.state();
  const npcJump=createNpcCombatJump();
  let npcJumpBoostAt=Infinity,npcJumpReadyAt=0,npcJumpThreats=0;
  const statePos=()=>controller.getPosition();
  let npcThreat=null,npcCastAlternate=null,nextThreatAt=0,lastSummonImpact=null,summonFrame=[];
  const summons=()=>summonFrame;
  const liveSummon=id=>summons().find(t=>t.id===id&&t.health>0)??null;
  const npcFocus=()=>npcThreat&&liveSummon(npcThreat.id);
  const canStand=(p,r=.25)=>insideCourt(p,r)&&!colliders.some(b=>cover(p,b,r));
  const ringOK=()=>Object.values(rings).every(({center,radius})=>canStand(center,radius+.30));
  const sweep=(_target,a,b)=>{
    if(npcFirePrison&&clock>=npcFirePrison.until)npcFirePrison=null;
    if(_target==='npc'&&npcFirePrison){const p=restrictFirePrison({T,from:v(a),to:v(b),...npcFirePrison});b={x:p.x,y:p.y,z:p.z};}
    let last=a;
    const count=Math.max(1,Math.ceil(flat(a,b)/.11));
    for(let i=1;i<=count;i++){
      const f=i/count,p={x:a.x+(b.x-a.x)*f,y:a.y,z:a.z+(b.z-a.z)*f};
      if(!canStand(p))break;
      last=p;
    }
    return last;
  };
  const lineOfSight=(a,b)=>{
    const count=Math.max(1,Math.ceil(flat(a,b)/.2));
    for(let i=1;i<count;i++){
      const f=i/count,p={x:a.x+(b.x-a.x)*f,y:a.y+.70,z:a.z+(b.z-a.z)*f};
      if(colliders.some(c=>cover(p,c,.04,.28)))return false;
    }
    return true;
  };
  function ctx(){
    const t=trainingStatus();
    return {zone:controller.zone,classActive:t.challengeActive,targetPractice:t.targetPracticeActive,alive:playerVitals.health>0};
  }
  // Grounded/idle is required only before starting the duel, not while
  // a live opponent is jumping or using the approved spell actions.
  const arenaAvailable=()=>duelArenaAvailable(controller.zone,phase==='active',available());
  const jaguar=createWaltJaguar({THREE:T,root:roomRoots.training,canStand,hand:()=>sourceWalt(),contact:(a,b)=>duel.jaguarContact(a,b)});
  const bones=createWaltSkeletons({THREE:T,root:roomRoots.training,canStand,lineOfSight,
    allowed:point=>flat(point,rings.carter.center)>rings.carter.radius+.53,
    intercept:(a,b)=>duel.snapshot().actors?.carter?.circle?.hits>0?
      circleEntry(a,b,{...rings.carter,radius:rings.carter.radius+.32}):null,
    hit:(point,style)=>{if(duel.skeletonStrike(point))onCombatSound(style==='kick'?'kick':'punch',point);},
    rival:()=>v(npc),rivalVisible:()=>canSeeWalt(),
    interceptRival:(a,b)=>duel.snapshot().actors?.npc?.circle?.hits>0?circleEntry(a,b,{...rings.npc,radius:rings.npc.radius+.32}):null,
    hitRival:(point,style)=>{if(duel.skeletonStrike(point,'carter')){onCombatSound(style==='kick'?'kick':'punch',point);return true;}return false;},
    onHit:(point,kind)=>{if(kind!=='fire'&&kind!=='ember')onCombatSound(kind==='fist'||kind==='wax-guardian'?'punch':'impact',point);},
    summonTargets:playerSummons,leopard:leopardPosition,hitLeopard:(point,reach)=>leopardReceive({attacker:point,reach,zone:'training'})});
  const rivalDistance=(from,to,edge)=>flat(from.position,edge??to.position);
  function alternateTarget(id,sample,poses,edge){
    if(id==='npc'){
      const focus=npcFocus();
      return focus&&summonAim(poses.npc,focus,sample,{visible:lineOfSight})?snapshotSummon(focus):null;
    }
    if(id!=='carter'||!['ha-di','a-max',HAWI_SPELL.id].includes(sample.id))return null;
    const from=poses.carter,to=poses.npc,aim=v(from.forward).setY(0).normalize(),delta=v(to.position).sub(v(from.position)).setY(0);
    // The locked skeleton is the intended target even when Walt stands on the
    // same line. The rival-circle perimeter is relevant only to free aim.
    if(controller.hasDuelTarget&&focusedBone!==null&&!repairDelay){
      const locked=bones.targets().find(t=>t.id===focusedBone);
      const gap=locked?flat(from.position,locked.position):Infinity;
      if(locked&&gap>=sample.minRange&&gap<=sample.maxRange&&Math.abs(locked.position.y-from.position.y)<.85&&lineOfSight(from.position,locked.position))
        return {id:locked.id,position:locked.position.clone(),chest:locked.chest()};
    }
    const onRival=canSeeWalt()&&delta.lengthSq()>.01&&delta.clone().normalize().dot(aim)>=sample.minFacing&&Math.abs(aim.x*delta.z-aim.z*delta.x)<.75;
    const target=bones.targetAlong(from.position,from.forward,{...sample,radius:sample.id==='ha-di'?.88:.60,
      limit:onRival?rivalDistance(from,to,edge):Infinity});
    return target?{id:target.id,position:target.position.clone(),chest:target.chest()}:null;
  }
  function refreshAlternate(id,sample,alternate,before){
    if(id==='carter'&&alternate){
      const live=bones.targets().find(t=>t.id===alternate.id);
      if(!live||flat(before.carter.position,live.position)>sample.maxRange+.2||!lineOfSight(before.carter.position,live.position))return null;
      return {id:live.id,position:live.position.clone(),chest:live.chest()};
    }
    if(id!=='npc'||!alternate?.exclusive)return null;
    const live=liveSummon(alternate.id);
    // Follow only the selected summon while winding up; released projectiles never home.
    return live&&summonAim(before.npc,live,sample,{visible:lineOfSight,ignoreFacing:true})?snapshotSummon(live):null;
  }
  function alternateImpact(id,sample,before,action){
    if(id==='npc'&&action.alternate?.exclusive){
      const selected=action.alternate,live=liveSummon(selected.id),source=action.source??before.npc.position;
      const point=action.projectileAim??selected.chest;
      const eligible=live&&(!sample.fixedImpact||action.mark)&&summonImpactHits(live,point,source,{spell:sample,mark:action.mark,haDiTargetInMark,lineOfSight});
      const hit=Boolean(eligible&&live.receiveHit?.({attacker:v(source),zone:'training',reach:sample.maxRange+.55,kind:sample.fixedImpact?'hadi':'projectile'}));
      if(hit)summonFrame=playerSummons()??[];
      lastSummonImpact={id:selected.id,kind:selected.kind,spell:sample.id,hit,clock,point:{...(live?.chest??point)}};
      if(hit){
        const at=v(point);
        if(sample.id==='a-max'){onFire('impact',{actor:'npc',point:at,chest:()=>v(liveSummon(selected.id)?.chest??at),key:selected.id,alive:()=>Boolean(liveSummon(selected.id))});}
        else if(sample.id===HAWI_SPELL.id){onHawi('impact',{actor:'npc',id:action.hawi?.id,swing:action.hawi?.swing,point:at});onCombatSound('impact',at);}
        else if(sample.fixedImpact){onHaDi('impact',v(action.mark).add(new T.Vector3(0,.94,0)),undefined,'npc');onCombatSound('impact',at);}
        else {flashAge=0;flashKind='push';flashPoint.copy(at);flashNormal.copy(v(source)).sub(at).setY(0).normalize();flash.quaternion.setFromUnitVectors(forwardAxis,flashNormal.lengthSq()>.001?flashNormal:forwardAxis);onCombatSound('impact',at);}
      }else{
        if(sample.id==='a-max')onFire('miss',{actor:'npc',point:v(point)});
        else if(sample.id===HAWI_SPELL.id)onHawi('miss',{actor:'npc',id:action.hawi?.id,swing:action.hawi?.swing,point:v(point),reason:'summon-evaded'});
      }
      // Never push, flinch or drain the human player for a strike against a summon.
      return true;
    }
    if(id!=='carter')return false;
    if(sample.id==='ha-di'&&action.mark&&action.source){
      const hits=bones.blast(action.mark,action.source,haDiTargetInMark);
      if(hits.length&&action.alternate)onHaDi('impact',v(action.mark).add(new T.Vector3(0,.94,0)),undefined,'npc');
      return hits.length>0;
    }
    if(!['a-max',HAWI_SPELL.id].includes(sample.id)||!action.alternate)return false;
    const target=bones.targets().find(b=>b.id===action.alternate.id),from=action.source??before.carter.position;
    const point=action.projectileAim?v(action.projectileAim):v(action.alternate.chest??action.alternate.position).add(new T.Vector3(0,action.alternate.chest?0:.97,0));
    const valid=target&&target.chest().distanceTo(point)<.82&&lineOfSight(from,target.position);
    if(sample.id===HAWI_SPELL.id){
      const data={actor:'carter',...action.hawi,point:valid?target.chest():point};
      if(valid&&bones.affect(target.id,'ha-wi',from)){onHawi('impact',data);onFeedback('hit');}
      else onHawi('miss',data);
    }else if(valid&&bones.affect(target.id,'fire',from)){
      onFire('impact',{actor:'carter',point:target.chest(),chest:target.chest,key:'walt-bone-'+target.id,alive:target.alive});
      onFeedback('hit');
    }else onFire('miss',{actor:'carter'});
    // Never damage Walt with a projectile that was aimed at a minion.
    return true;
  }
  const elementalProfile=id=>String(id==='carter'?playerName:opponent).trim().split(/\s+/)[0].toLowerCase();
  const elementalActorAllowed=(id,profile,spell)=>id==='carter'?canPlayerCast(spell):residentCanCast(opponent,spell)&&elementalProfile(id)===profile;
  function elementalAlternate(id,target){
    if(id==='carter'){
      const b=bones.targets().find(x=>'elemental-bone-'+x.id===target);
      return b?{id:target,position:b.position.clone(),chest:b.chest(),bone:b.id}:null;
    }
    const live=liveSummon(target);return live?{...live,id:live.id,position:v(live.position),chest:v(live.chest)}:null;
  }
  function elementalAlternateHit(id,live,s,origin,at){
    if(id==='carter'){const hit=bones.affect(live.bone,s.motion==='ice-trail'?'ice':s.motion==='water-wave'?'ha-di':s.id.startsWith('alyssa-')?'strike':'fire',v(origin),1);return hit?.freezeDuration>0?{hit:true,freezeDuration:hit.freezeDuration,targetPoint:v(live.position)}:Boolean(hit);}
    const hit=Boolean(live.receiveHit?.({attacker:v(origin),zone:'training',reach:s.range+(s.radius??.55),kind:s.knockdown?'hadi':'projectile'}));
    if(hit)summonFrame=playerSummons()??[];return hit;
  }
  function elementalTargets(id){
    if(phase!=='active')return [];
    const target=id==='carter'?'npc':'carter',a=duel.snapshot().actors?.[target];
    const people=a&&a.health!==0?[{id:target,zone:'training',position:v(a.position),chest:id==='carter'?chest():carterChest(),hidden:target==='npc'?!canSeeWalt():!canSeeCarter(),profile:elementalProfile(target),classId:target==='carter'?playerClassId:residentCapabilities(opponent).classId,elementId:target==='carter'?playerElementId:residentCapabilities(opponent).elementId,earthAligned:false,alive:true}]:[];
    const others=id==='carter'?bones.targets().map(b=>({id:'elemental-bone-'+b.id,zone:'training',position:b.position.clone(),chest:b.chest(),kind:'construct',alive:true})):
      summons().map(x=>({id:x.id,zone:'training',position:v(x.position),chest:v(x.chest),kind:'summon',alive:x.health>0}));
    return [...people,...others];
  }
  function elementalContact(req){
    const result=duel.elementalContact(req);
    if(result.kind==='blocked'&&result.point&&result.normal){
      // Existing ward field supplies exact surface contact when active.
      const impact=personalWardContact(req.target,req.origin,true);
      if(impact&&duel.snapshot().actors?.[req.target]?.protected){result.point=impact.point;result.normal=impact.normal;}
    }
    events();return {...result,point:result.point?v(result.point):null,normal:result.normal?v(result.normal):null,targetPoint:result.targetPoint?v(result.targetPoint):null};
  }
  const duel=createCircleDuel({
    elementalActorAllowed,elementalAlternate,elementalAlternateHit,formalHealth:()=>formal?.snapshot().phase==='active',sharedMage:true,uniqueWalt:()=>opponent===ID,alternateTarget,alternateImpact,npcFocus,refreshAlternate,arenaAvailable,npcEligible:(id)=>id===opponent,ringLayoutClear:ringOK,lineOfSight,sweepPush:sweep,
    npcSpell:'a-max',actorCanCast:(id,spell)=>id==='carter'?canPlayerCast(spell):(residentCanCast(opponent,spell)&&(!npcElementalMotion||npcElementalMotion.spell===spell)&&!npcJump.active()&&(!npcElementalBalance||spell==='protection')&&(!requiresDuelStaff(spell)||npcStaffReady())),startNpcElemental:({gap,turn})=>tryNpcElemental(gap,turn),startNpcHawi:()=>npcHawiCombo.start(()=>npcStaffReady()&&!npcJump.active()&&Math.abs(npc.y-rings.npc.center.y)<.15),projectileRelease:s=>s.id==='a-max'?AMAX_DONOR.release:null,projectileTravel:(s,gap)=>s.id==='a-max'?Math.min(.70,Math.max(.48,gap/12)):null,npcWard:'protection',hidden:id=>Boolean(stealth?.isHidden(id==='npc'?'walt':'carter')),tactical:true,npcSummonReady:()=>jaguar.ready(),npcSkeletonReady:()=>bones.canSummon(npc,statePos()),playerSkeletonReady:()=>allowPlayerNecromancy&&bones.canSummon(statePos(),npc),circleShields:true,
    insideArena:(p,id)=>insideCourt(p,.14)&&duelArenaHeight(p.y,rings.carter.center.y,id,controller.isAirborne,npcJump.airborne()),
    spells:{
      ...MAGE_KIT,[HAWI_SPELL.id]:HAWI_SPELL,
      'walt-pulse':{...DUEL_SPELLS['ha-di'],id:'walt-pulse',cost:28,impact:1.12,recover:1.83,push:1.07},
      [BONES.id]:{id:BONES.id,kind:'summon',cost:BONES.cost,recover:BONES.recover,minRange:2.8,maxRange:12,minFacing:.28},
      'necromancy-skeletons':{id:'necromancy-skeletons',kind:'summon',cost:BONES.cost,recover:BONES.recover,minRange:0,maxRange:12,minFacing:-1},
      'carter-leopard':{id:'carter-leopard',kind:'summon',cost:29,recover:1.15,minRange:0,maxRange:12,minFacing:-1}
    }
  });
  let carterLastSeen={...rings.carter.center},waltLastSeen={...rings.npc.center};
  const canSeeCarter=()=>!stealth?.isHidden('carter');
  const canSeeWalt=()=>!stealth?.isHidden('walt');
  function pose(){
    return {carter:{position:statePos(),forward:controller.getDuelForward?.()??character.getForward?.()??controller.getForward()},
      npc:{position:npc,forward:new T.Vector3(Math.sin(npcYaw),0,Math.cos(npcYaw))}};
  }
  let recoveryPoint=null,recoveryY=0,recoveryPitch=0;
  let opponent=ID,visitorLook=null,visitorWait=0,visitorLimit=100,visitorPath=[],visitorOriginal=[],visitorWalk=null,visitorZone=null,visitorGrade=0;
  const opponentName=()=>opponent===ID?'Walt':opponent;
  const npcPlan={'alyssa-earth':{mode:'npc-earth-wave',release:.8667,end:1.9333},'alyssa-quake':{mode:'npc-earth-quake',release:1.9667,end:4.74},'amos-lightning':{mode:'npc-air-lightning',release:.7667,end:1.5333},'amos-storm':{mode:'npc-air-storm',release:3.05,end:4.3}};
  function stopNpcElemental(){if(!npcElementalMotion)return;npcElementalMotion=null;liveLook()?.equipStaff?.(true);}
  const npcElemental=createElementalSpecials({T,readCaster:()=>({id:'npc',profile:elementalProfile('npc'),position:v(npc),forward:v({x:Math.sin(npcYaw),y:0,z:Math.cos(npcYaw)}),zone:'training',targetId:'carter',grounded:!npcJump.active(),alive:phase==='active',blocked:phase!=='active'||Boolean(duel.snapshot().actors?.npc?.frozen)||npcElementalBalance||npcJump.active()||clock-npcFallAt<HA_DI_FALL_SECONDS||clock-npcFireHitAt<npcImpactSeconds()}),canUseSpell:(_c,s)=>elementalActorAllowed('npc',s.actor,s.id),readTargets:()=>elementalTargets('npc'),readFloor:npcElementalFloor,readRoomBounds:npcElementalBounds,lineClear:npcElementalClear,isGroundOccupied:npcElementalOccupied,
    canSpend:(_cost,_c,s)=>duel.canElemental('npc',s.id),spend:(_cost,_c,s)=>duel.beginElemental('npc',s.id),
    beginMotion:(s,release)=>{if(npcElementalMotion||!npcPlan[s.id]||!visitorLook)return false;const plan=npcPlan[s.id];npcElementalMotion={spell:s.id,...plan,age:0,releaseFn:release,released:false};npcMoving=0;evadeUntil=-1;cancelNpcHawi();visitorLook.equipStaff(false);return true;},stopMotion:stopNpcElemental,
    previewContact:req=>{const p=duel.elementalPreview(req);return p?{...p,point:v(p.point),normal:v(p.normal)}:null;},resolveContact:elementalContact,
    onBalance:({target,active,...data})=>{if(target==='carter')onPlayerElementalBalance(active,data);},onGroundStrike:onNpcElementalGroundStrike,onEffect:onNpcElementalEffect});
  function tryNpcElemental(gap,turn){if(npcElementalMotion||!visitorLook||!canSeeCarter()||npcElementalBalance)return false;const opts=residentElementalSpells(opponent).filter(id=>gap<=ELEMENTAL_SPELLS[id].range);if(turn%2===1)opts.reverse();for(const id of opts)if(npcElemental.cast(id).ok)return true;return false;}
  function advanceNpcElementalMotion(dt){if(!npcElementalMotion)return null;const m=npcElementalMotion,prev=m.age;m.age+=dt;return {m,at:!m.released&&prev<m.release&&m.age>=m.release?m.release:m.age};}
  function applyNpcElementalRelease(sample){if(!sample||npcElementalMotion!==sample.m)return;const m=sample.m;if(!m.released&&m.age>=m.release){const pt=visitorLook?.getCastPalm?.(v(npc));if(!pt||!visibleCombat?.applied){npcElemental.cancel('native-pose-missing');stopNpcElemental();return;}m.released=true;m.releaseFn({position:pt});}if(m.age>=m.end)stopNpcElemental();}

  const waltLook=()=>appearance;
  const liveLook=()=>visitorLook??waltLook();
  function beginDefeatRecovery(spec){
    if(phase!=='formal-outro'||!spec?.bed||!spec.stand)return false;
    recoveryPoint=spec.zone;recoveryY=Number(spec.mattressHeight??.79);npcYaw=0;recoveryPitch=-Math.PI/2;
    npc={x:spec.bed[0],y:spec.bed[1],z:spec.bed[2]+.76};stage.visible=false;
    phase='formal-recovery';return true;
  }
  function recoveryStep(at,{zone,lying=false,yaw,walking=false}={}){
    if(phase!=='formal-recovery')return false;
    recoveryPoint=zone??recoveryPoint;recoveryPitch=lying?-Math.PI/2:0;if(!lying)recoveryY=0;
    npc={x:at[0],y:at[1],z:at[2]};if(Number.isFinite(yaw))npcYaw=yaw;npcMoving=walking?1.4:0;return true;
  }
  function endDefeatRecovery(){
    if(phase!=='formal-recovery')return false;
    recoveryPoint=null;recoveryY=recoveryPitch=0;npcMoving=0;goHome();return true;
  }
  function holdFormalWinner(){
    if(phase!=='formal-outro')return false;phase='formal-winner';stage.visible=false;return true;
  }
  function tryPotionHeal(amount){
    const f=formal?.snapshot().phase;
    if(!['active','intro','outro'].includes(f))return null;
    if(f!=='active'||phase!=='active')return {ok:false,amount:0,reason:'blocked'};
    return duel.potionHeal('carter',amount);
  }
  function restoreVisitor(){
    if(!visitorLook)return;
    visitorLook.dispose();visitorLook=null;visitorPath=[];visitorOriginal=[];visitorWalk=null;visitorZone=null;visiting(false);
    residents?.reserveResident(null);opponent=ID;
  }
  function visiting(active){appearance?.show?.(!active);table.visible=!active&&appearanceStatus==='ready';}
  function inviteResident(name,{direct=false}={}){
    if(phase!=='crafting'||!RESIDENT_DUEL_NAMES.includes(name)||!available()||!residents?.loadedActor)return false;
    const source=residents.loadedActor(name);
    if(!source)return 'Espere o modelo de '+name+' aparecer por inteiro e convide de novo.';
    const look=attachResidentDuelLook(T,avatar,source,name,directCombat);
    if(!look)return 'O modelo de '+name+' não está pronto para o duelo.';
    const point=source.getWorldPosition(new T.Vector3());
    const startingPose=residents.getResidentPose?.(name)??{zone:controller.zone,x:point.x,y:point.y,z:point.z,yaw:source.rotation.y};
    if(direct){
      if(!residents.reserveResident?.(name)){look.dispose();return name+' está em outra atividade agora.';}
      visitorLook=look;opponent=name;visitorWait=0;visiting(true);directDuel=true;
      visitorPath=[];visitorOriginal=[];visitorZone=controller.zone;phase='direct-wait';return name+': Desafio aceito.';
    }
    const route=residents.getResidentRoute?.(startingPose,1);
    if(Array.isArray(route)&&route.length>1)visitorPath=route.map(q=>({zone:q.zone??controller.zone,point:v(q.point??q)}));
    else {look.dispose();return 'Ainda não há um caminho livre até o círculo. Abra a passagem ou tente de novo na sala de treinamento.';}
    visitorOriginal=visitorPath.map(n=>({zone:n.zone,point:n.point.clone()}));
    const distance=visitorPath.slice(1).reduce((sum,n,i)=>sum+n.point.distanceTo(visitorPath[i].point),0);
    visitorLimit=T.MathUtils.clamp(distance/1.12+48,110,310);
    if(!residents.reserveResident?.(name)){look.dispose();return name+' está em outra atividade agora.';}
    visitorLook=look;opponent=name;visitorWait=0;visiting(true);
    const first=visitorPath.shift();npc={...first.point};visitorZone=first.zone;visitorWalk=v(npc);phase='visitor-walk';
    return name+': Vamos ao círculo da sala de treinamento.';
  }
  function inviteWalt({direct=false}={}){
    if(phase!=='crafting'||!available())return false;
    if(direct){if(!canAcceptDirectWalt(controller.zone,statePos(),escort.state()))return false;talked=true;directDuel=true;phase='direct-wait';return true;}
    if(!escort.request(controller.zone,statePos()))return false;
    talked=true;directDuel=false;phase='escorting';return true;
  }
  function stageDirect(){
    if(phase!=='direct-wait'||controller.zone!=='training'||!ringOK()||!available()||ctx().classActive||ctx().targetPractice)return false;
    const player=v(rings.carter.center),rival=v(rings.npc.center);
    if(controller.placeAt(player,rival)===false)return false;
    // Teleport clears the generic controls lock; the VS owns it until start.
    controller.setLocked(true,{haltMomentum:true});
    npc={...rings.npc.center};visitorZone='training';startDelay=0;phase='arrived';return true;
  }
  const item={kind:'house-resident',name:ID,position:v(latestEscort.point),radius:2.35,
    isAvailable:()=>avatar.visible&&(phase==='crafting'||phase==='escorting'),
    prompt:()=>phase==='escorting'?label.escort:(talked?label.ask:label.craft),
    onFire:()=>{if(phase!=='active')ambientFireAt=clock;return opponentName()+' recua com o impacto.';},
    onInteract:()=>{
      if(phase==='escorting')return 'Walt: Aqui, '+playerShort+'. Pela escada do lado oeste.';
      if(!talked){
        talked=true;
        return 'Walt: Este amuleto segura o impacto. O outro devolve. Quer ver a diferença?';
      }
      if(formal)return formal.request('Walt')?'Walt recebeu seu desafio.':'Walt: Agora não consigo duelar.';
      if(!escort.request(controller.zone,statePos()))return 'Walt: Chega mais perto da bancada.';
      phase='escorting';
      return 'Walt: Vamos treinar. Me segue pela escada. Eu espero se você ficar pra trás.';
    }
  };
  const chest=()=>v(npc).add(new T.Vector3(0,1.12,0));
  item.chest=()=>item.position.clone().add(new T.Vector3(0,1.12,0));
  const carterChest=()=>v(statePos()).add(new T.Vector3(0,1.14,0));
  function personalWardContact(target,source,requiresActive=false){
    const actor=duel.snapshot().actors?.[target];if(requiresActive&&!actor?.protected)return null;
    const player=target==='carter',pos=player?statePos():npc,f=player?(controller.getDuelForward?.()??character.getForward?.()??controller.getForward()):null;
    return frontWardImpact(pos,player?Math.atan2(f.x,f.z):npcYaw,source,player?(character.height||1.75)/1.75:1);
  }
  function wardStop(actor,source){const target=actor==='carter'?'npc':'carter';const impact=personalWardContact(target,source,true);return impact?v(impact.point):null;}
  const sourceWalt=()=>liveLook()?.getSpellSocket(new T.Vector3())??chest();
  function npcStaffReady(){return liveLook()?.staffReady?.()===true;}
  const sourceEmber=()=>liveLook()?.getStaffMuzzle?.(new T.Vector3())??null;
  let fireDelay=null,waltFireDelay=null,repairDelay=null;
  interactables.push(item);
  const hawiCombo=createHawiCombo(swing=>{
    // The cast is sampled from the held staff tip, never the fist or a guessed
    // center of the screen. A released shot survives subsequent interruption.
    const muzzle=getHawiMuzzle();
    if(muzzle?.origin?.isVector3&&duel.fireHawi(muzzle.origin,swing))events();
  });
  const npcHawiCombo=createHawiCombo(swing=>{
    // Sample precisely the same KinemIQ contact marker as Carter, before
    // reading the tip of the physically held, real staff on this opponent.
    const look=liveLook(),at=HAWI_STRIKES[swing-1];
    if(!npcStaffReady()||!look?.sampleCombat?.('ha-wi',at)||!look.poseStaff?.('ha-wi',at))return;
    const origin=look.getStaffMuzzle(new T.Vector3());
    if(origin?.isVector3&&duel.fireHawi(origin,swing,'npc'))events();
  });
  function cancelNpcHawi(){npcHawiCombo.cancel();duel.cancelHawi('npc');}
  function goHome(){npcFirePrison=null;controller.setElementalFrozen?.(false);npcElemental.cancel('duel-end');stopNpcElemental();npcElementalBalance=null;elementalNpcLift=0;focusedBone=null;repairDelay=null;npcThreat=null;npcCastAlternate=null;lastSummonImpact=null;summonFrame=[];if(npcJump.active())npc.y=rings.npc.center.y;npcJump.reset(rings.npc.center.y);npcJumpBoostAt=Infinity;hawiCombo.cancel();cancelNpcHawi();liveLook()?.equipStaff?.(false);if(fireDelay)onFire('cancel',{actor:'carter'});if(waltFireDelay)onFire('cancel',{actor:'npc'});jaguar.reset();bones.reset();stealth?.reveal('walt');stealth?.reveal('carter');if(directDuel){directDuel=false;if(visitorLook)restoreVisitor();else latestEscort=escort.reset();phase='crafting';stage.visible=false;npcMoving=0;fireDelay=waltFireDelay=null;flare.visible=pulse.visible=false;startDelay=0;return;}if(visitorLook){
      visitorWalk=v(npc);visitorZone=controller.zone;visitorPath=visitorOriginal.slice().reverse();visitorWait=0;phase='visitor-return';
      stage.visible=false;npcMoving=0;fireDelay=waltFireDelay=null;flare.visible=pulse.visible=false;return;
    }evadeUntil=-1;npcMoving=0;fireDelay=waltFireDelay=null;wardTell=emberCue=0;phase='returning';stage.visible=false;flare.visible=false;pulse.visible=false;pulseAge=Infinity;startDelay=0;fx.carter=0;escort.returnHome();}
  function events(){
    for(const e of duel.drainEvents()){
      // Human rivals read only a released projectile or a visible fixed impact mark.
      if(e.actor==='carter'&&!e.alternate&&((e.type==='projectile-release'&&e.target==='npc'&&['a-max',HAWI_SPELL.id].includes(e.spell))||(e.type==='hadi-mark'&&e.spell==='ha-di')))tryNpcJump(e);
      if(e.spell===HAWI_SPELL.id){
        const data={actor:e.actor,id:e.id,swing:e.swing,origin:e.origin?v(e.origin):null,reason:e.reason??null};
        if(e.type==='projectile-release'){
          const origin=v(e.origin),point=v(e.point),wardContact=e.alternate?null:()=>wardStop(e.actor,origin);
          onHawi('launch',{...data,origin,point,duration:e.seconds,wardContact});onCombatSound('conjure',origin);if(e.actor==='carter')onFeedback('cast');
        }else if(e.type==='circle-blocked'){
          const ring=rings[e.target],point=v(e.point??e.contact),normal=ring?point.clone().sub(v(ring.center)).setY(0).normalize():null;
          onHawi('blocked',{...data,point,normal});
        }else if(e.type==='blocked'){
          const impact=personalWardContact(e.target,e.source??statePos()),point=impact?v(impact.point):v(e.point);
          onHawi('blocked',{...data,point,normal:impact?v(impact.normal):null});
        }else if(e.type==='push'){
          onHawi('impact',{...data,point:v(e.point??e.from)});
        }else if(['miss','obstructed'].includes(e.type))onHawi('miss',{...data,point:e.point?v(e.point):null});
      }
      if(e.type==='veil-change'){
        const who=e.actor==='npc'?'walt':'carter';
        if(e.hidden)stealth?.hide(who);else stealth?.reveal(who);
      }
      if(e.type==='ward-tell'){wardTell=.18;toast('Walt leva a mão ao amuleto turquesa.');}
      if(e.type==='circle-blocked'){
        const ring=rings[e.target];
        if(ring&&e.contact){
          boundary.strike({center:ring.center,radius:ring.radius,point:{x:e.contact.x,y:ring.center.y+(['walt-jaguar','carter-leopard'].includes(e.spell)?.72:1.12),z:e.contact.z},color:0xe8f6ff});
          if(e.spell!=='a-max')onCombatSound('impact',v(e.contact).add(new T.Vector3(0,.9,0)));
        }
        if(e.spell==='a-max'&&e.contact&&ring){const hit=v(e.contact).add(new T.Vector3(0,1.12,0)),normal=v(e.contact).sub(v(ring.center)).setY(0).normalize();onFire('blocked',{actor:e.actor,point:hit,normal});}if(e.spell!=='a-max')onFeedback('block');
      }
      if(e.type==='circle-broken'){
        circleFx[e.target].ended=clock;
        toast(e.target==='carter'?'Seu círculo se desfez. N’dah ainda protege.':'O círculo de '+opponentName()+' se desfez.');
      }
      if(e.type==='projectile-release'&&e.spell==='a-max'){
        const delay=e.actor==='npc'?waltFireDelay:fireDelay;
        if(delay){delay.endpoint=v(e.point);delay.flight=e.seconds;delay.source=v(e.actor==='carter'?statePos():npc);delay.alternate=e.alternate??delay.alternate;}
        if(e.actor==='carter')onFeedback('cast');
      }
      if(['miss','obstructed'].includes(e.type)&&e.spell==='a-max'){onFire('miss',{actor:e.actor,point:e.point?v(e.point):null});if(e.reason==='evaded'&&e.target==='carter')toast('Esquivou do feitiço!');}
      if(e.type==='hadi-mark'){onHaDi('mark',v(e.mark).add(new T.Vector3(0,.94,0)),e.seconds);if(e.actor==='carter')onFeedback('cast');}
      if(e.type==='cast'){
        if(e.actor==='npc'){npcCastAge=0;npcCastId=e.spell;npcCastAlternate=e.alternate?.exclusive?e.alternate:null;}
        voicePreview?.spell(e.spell,e.actor==='npc'?opponentName():playerShort,e.actor==='npc'?chest():carterChest());
        if(e.spell==='l-mun'){if(e.actor==='npc')toast(opponentName()+' se escondeu com L’MUN.');
          else character.startGrimoireMotion?.('veil',{arena:true});}
        else if(e.spell!=='protection')stealth?.reveal(e.actor==='npc'?'walt':'carter');
        if(e.spell!=='a-max')onCombatSound('conjure',e.actor==='npc'?chest():statePos());
        if(e.actor==='npc'&&e.spell==='ha-di'){pulseAge=0;pulseDuration=e.impactAfter;toast(e.alternate?.exclusive?opponentName()+' mira HA-DI no '+summonName(e.alternate)+'.':'HA-DI: prepare N’dah ou saia da marca.');}
        if(e.actor==='npc'&&e.spell===BONES.id&&bones.summon(npc,statePos()))toast('Walt está invocando três esqueletos.');
        if(e.actor==='carter'&&e.spell==='necromancy-skeletons'&&bones.summon(statePos(),npc,BONES.windup,'ally'))toast(playerShort+' está invocando três esqueletos aliados.');
        if(e.spell==='walt-jaguar'&&jaguar.summon())toast(opponentName()+' ergue o cajado: vem uma onça-pintada.');
        if(e.spell==='walt-pulse'){pulseAge=0;pulseDuration=e.impactAfter;toast('O amuleto dourado de '+opponentName()+' começa a pulsar.');}
        if(e.actor==='npc'&&e.spell==='protection'){wardTell=0;guardAge=0;npcWardHitAge=Infinity;toast(opponentName()+' ergueu N’dah.');}
        if(e.actor==='npc'&&e.spell==='a-max'){
          waltFireDelay={left:AMAX_DONOR.release,flight:e.impactAfter-AMAX_DONOR.release,alternate:e.alternate};onFire('conjure',{actor:'npc',origin:sourceEmber,duration:AMAX_DONOR.release});
          toast(e.alternate?.exclusive?opponentName()+' mira a chama no '+summonName(e.alternate)+'.':'A chama se reúne na ponta do cajado de '+opponentName()+'. Prepare N’dah.');
        }
        if(e.actor==='carter'&&e.spell==='a-max'){
          character.startGrimoireMotion?.('ember',{arena:true});fireDelay={left:AMAX_DONOR.release,flight:e.impactAfter-AMAX_DONOR.release,alternate:e.alternate};onFire('conjure',{actor:'carter',requiredStaff:true,duration:AMAX_DONOR.release});
        }
        if(e.actor==='carter'&&e.spell==='protection'){carterWardAge=0;wardHitAge=Infinity;character.playProtectionBash?.();}
        if(e.actor==='carter'&&e.spell==='ha-di'){
          fx.carter=.82;character.startGrimoireMotion?.('strike',{centerStrike:true,arena:true});onHaDi('cast',statePos());
        }
      }
      if(e.actor==='npc'&&e.spell==='walt-pulse'&&['push','blocked','miss','obstructed'].includes(e.type)){
        pulseAge=Infinity;
        if(e.type==='push'||e.type==='blocked'){
          flashAge=0;flashKind=e.type;
          flashPoint.copy(v(e.from??statePos()));flashPoint.y+=1.09;
          flashNormal.set(npc.x-flashPoint.x,0,npc.z-flashPoint.z).normalize();
          flash.quaternion.setFromUnitVectors(forwardAxis,flashNormal.lengthSq()>.001?flashNormal:forwardAxis);
          flash.material.color.setHex(e.type==='blocked'?0xb9fff1:0xffdfa2);
        }
      }
      if(e.type==='push')(e.target==='npc'||playerShort==='Carter')&&voicePreview?.breath('recoil',e.target==='npc'?opponentName():playerShort,e.target==='npc'?chest():carterChest());
      if(e.spell!=='a-max'&&(e.type==='push'||e.type==='blocked'))onCombatSound('impact',e.target==='npc'?chest():v(e.from??statePos()).add(new T.Vector3(0,1.05,0)));
      if(e.type==='blocked'&&e.spell==='a-max'){const source=e.source??(e.actor==='carter'?statePos():npc),surface=personalWardContact(e.target,source);const point=surface?v(surface.point):(e.target==='carter'?carterChest():chest());onFire('blocked',{actor:e.actor,point,normal:surface?v(surface.normal):null});}
      if(e.type==='blocked'){
        if(e.spell!=='a-max')onFeedback('block');
        if(e.target==='carter'&&e.source){
          const f=character.getForward?.()??controller.getForward(),p=statePos(),dx=e.source.x-p.x,dz=e.source.z-p.z;
          wardHitAngle=Math.atan2(dx*f.z-dz*f.x,dx*f.x+dz*f.z);wardHitAge=0;
        }
        if(e.target==='npc'&&e.source){
          const dx=e.source.x-npc.x,dz=e.source.z-npc.z;
          npcWardHitAngle=Math.atan2(dx*Math.cos(npcYaw)-dz*Math.sin(npcYaw),dx*Math.sin(npcYaw)+dz*Math.cos(npcYaw));
          npcWardHitAge=0;
        }
        toast('N’dah segurou o impacto.');
      }
      if(e.type==='frozen'){
        if(e.target==='npc'){npcMoving=0;evadeUntil=-1;cancelNpcHawi();stopNpcElemental();npcCastId=null;npcCastAlternate=null;pulseAge=Infinity;wardTell=0;
          if(waltFireDelay){onFire('cancel',{actor:'npc'});waltFireDelay=null;}
        }else{controller.setElementalFrozen?.(true);hawiCombo.cancel();character.stopElementalMotion?.();if(fireDelay){onFire('cancel',{actor:'carter'});fireDelay=null;}}
        toast((e.target==='npc'?opponentName():'Você')+' · congelado por '+e.seconds.toFixed(1)+'s.');
      }
      if(e.type==='thawed'&&e.target==='carter')controller.setElementalFrozen?.(false);
      if(e.type==='push'){
        if(e.spell!=='a-max')onFeedback(e.target==='carter'?'received':'hit');
        if(e.knockdown&&e.mark)onHaDi('impact',v(e.mark).add(new T.Vector3(0,.94,0)));
        stealth?.reveal(e.target==='npc'?'walt':'carter');
        if(e.target==='npc'){
          cancelNpcHawi();npc={...e.to};
          if(e.knockdown&&!e.terminal){npcFallAt=clock;npcFallYaw=Math.atan2(e.from.x-e.to.x,e.from.z-e.to.z);evadeUntil=-1;npcMoving=0;}
          if(e.spell==='a-max'){if(!e.terminal){npcFireHitAt=clock;npcImpactMode=AMAX_BODY_HIT_MODE;}npcMoving=0;evadeUntil=-1;onFire('impact',{actor:e.actor,point:v(e.from).add(new T.Vector3(0,1.12,0)),chest,alive:()=>phase==='active'});}
          if(e.spell===HAWI_SPELL.id&&!e.terminal){npcFireHitAt=clock;npcImpactMode='hit';npcMoving=0;evadeUntil=-1;}
          if(ELEMENTAL_SPELLS[e.spell]&&!e.terminal&&!e.knockdown){npcFireHitAt=clock;npcImpactMode='hit';npcMoving=0;evadeUntil=-1;}
          if(RESIDENT_SUMMON_HITS[e.spell]&&!e.terminal){npcFireHitAt=clock;npcImpactMode=RESIDENT_SUMMON_HITS[e.spell];npcMoving=0;evadeUntil=-1;}
        }
        // Only hit displacement moves Carter, after the arena's swept collision check.
        else if(controller.zone==='training'&&canStand(e.to)){
          character.model.position.copy(v(e.to));controller.triggerHit();
          if(e.knockdown&&!e.terminal&&!character.playHaDiFall?.())character.playReaction?.('front');
          if((e.spell===BONES.id||e.spell===HAWI_SPELL.id||ELEMENTAL_SPELLS[e.spell]&&!e.knockdown)&&!e.terminal)character.playReaction?.('front');
          if(e.spell==='a-max'){if(!e.terminal)character.playAmaxHit?.();onFire('impact',{actor:e.actor,point:v(e.from).add(new T.Vector3(0,1.14,0)),chest:carterChest,key:'carter-duel-chest',alive:()=>phase==='active'});}
        }
      }
      if(e.type==='result'){
        controller.setElementalFrozen?.(false);
        if(npcJump.active())npc.y=rings.npc.center.y;npcJump.reset(rings.npc.center.y);npcJumpBoostAt=Infinity;
        hawiCombo.cancel();cancelNpcHawi();liveLook()?.equipStaff?.(false);bones.reset();
        if(e.reason!=='withdrawn'&&formal?.resolve(e.winner,e.reason)){phase='formal-outro';return;}
        toast(e.winner==='carter'?''+opponentName()+': Boa! Me tirou do círculo sem desperdiçar energia.':
          e.winner==='npc'?''+opponentName()+': Você saiu do círculo. Na próxima, espera o brilho dourado e ergue N’dah.':
          e.reason==='double-ring-out'?''+opponentName()+': Empate. Os dois saíram dos círculos.':''+opponentName()+': A gente tenta de novo quando quiser.');
        goHome();
      }
    }
  }
  function begin(){
    if(opponent===ID||allowPlayerNecromancy)void bones.prepare();
    void jaguar.prepare();
    if(duel.snapshot().phase==='resolved')duel.reset();
    if(duel.snapshot().phase==='idle'&&(!duel.invite(opponent,rings,ctx())||!duel.reply(opponent,true,ctx())))return false;
    if(!duel.ready(ctx(),pose()))return false;
    phase='active';npcJump.reset(rings.npc.center.y);npcJumpBoostAt=Infinity;npcJumpReadyAt=clock;npcJumpThreats=0;liveLook()?.equipStaff?.(true);
    for(const c of Object.values(circleFx)){c.ended=-Infinity;c.hit=.30;}
    events();
    toast(opponentName()+': Cada círculo segura quatro impactos ou 34 segundos. HA-DI, A’MAX e N’dah valem; fique na quadra.');
    return true;
  }
  function castBasicHeal(){
    if(phase!=='active'||!canPlayerCast('basic-heal')||controller.isAirborne||character.isProtectionPoseActive||character.activeActionId||character.amaxMotionStatus||hawiCombo.active())return {ok:false,message:'Cura indisponível neste momento.'};
    const actor=duel.snapshot().actors?.carter;
    if(!actor||!Number.isFinite(actor.health))return {ok:false,message:'Cura disponível em duelos formais.'};
    if(actor.health>=actor.maxHealth)return {ok:false,message:'Sua vida já está cheia.'};
    if(!duel.canUtility('carter',16))return {ok:false,message:'Energia insuficiente ou recarga.'};
    if(!character.startGrimoireMotion?.('knot',{arena:true})||!duel.spendUtility('carter',16,8,.6))return {ok:false,message:'Aguarde a conjuração.'};
    const heal=duel.potionHeal('carter',10);return {ok:heal.ok,message:heal.ok?'Cura básica · +'+heal.amount+' de vida':'Cura indisponível.'};
  }
  function castNecromancy(){
    if(!allowPlayerNecromancy||!canPlayerCast('necromancy-skeletons')||phase!=='active'||controller.isAirborne||character.isProtectionPoseActive||character.activeActionId||character.amaxMotionStatus||hawiCombo.active())return {ok:false,message:'Invocação indisponível neste momento.'};
    if(bones.snapshot().status==='idle'){void bones.prepare();return {ok:false,message:'Preparando os esqueletos. Tente novamente.'};}
    duel.update(0,ctx(),pose());events();
    if(!duel.canCast('carter','necromancy-skeletons'))return {ok:false,message:'Necessita energia, espaço livre e invocação disponível.'};
    if(!character.startGrimoireMotion?.('repair',{arena:true}))return {ok:false,message:'Aguarde a conjuração atual.'};
    if(!duel.cast('carter','necromancy-skeletons'))return {ok:false,message:'Invocação indisponível.'};
    events();return {ok:true,message:'Três esqueletos aliados emergirão dos portais.'};
  }
  function cast(spell){
    if(!canPlayerCast(spell))return false;    if(repairDelay&&spell!=='protection')return false;
    if(phase!=='active'||hawiCombo.active()&&spell!=='protection')return false;
    if(requiresDuelStaff(spell)&&!canProjectSpell(spell)){toast(duelStaffHint(spell));return false;}
    if(spell==='protection'&&canSeeWalt())controller.faceDuelTarget?.();
    duel.update(0,ctx(),pose());events();
    if(!duel.cast('carter',spell)&&phase==='active'){
      toast(spell==='ha-di'?'Olhe para '+opponentName()+' e espere o próximo feitiço.':'N’dah está recarregando.');
    }
    events();return true;
  }
  function castLmun(){
    if(repairDelay)return {ok:false,message:"Aguarde HI-NEHM concluir."};
    if(hawiCombo.active())return {ok:false,message:"Aguarde o combo HA-WI terminar."};
    if(phase!=='active')return {ok:false,message:'O duelo não está ativo.'};
    duel.update(0,ctx(),pose());events();
    if(!duel.cast('carter','l-mun'))return {ok:false,message:'Aguarde a recarga de L’MUN ou recupere energia.'};
    events();return {ok:true,message:'L’MUN: oculto por até 10 segundos.'};
  }
  function castHaDi(){
    if(repairDelay)return {success:false,message:"Aguarde HI-NEHM concluir."};
    if(hawiCombo.active())return {success:false,message:"Aguarde o combo HA-WI terminar."};
    if(phase!=='active')return {success:false,message:'O duelo não está ativo.'};
    if(!canProjectSpell('ha-di'))return {success:false,message:duelStaffHint('ha-di')};
    if(controller.hasDuelTarget)controller.faceDuelTarget?.();
    duel.update(0,ctx(),pose());events();
    if(!duel.cast('carter','ha-di'))return {success:false,message:'Aproxime-se, olhe para o oponente e espere a recarga de HA-DI.'};
    events();return {success:true,message:'Preparando HA-DI…'};
  }
  function castHawi(){
    if(repairDelay)return {ok:false,message:"Aguarde HI-NEHM concluir."};
    if(phase!=='active')return {ok:false,message:'O duelo não está ativo.'};
    if(hawiCombo.active())return {ok:false,message:'Combo HA-WI em andamento.'};
    if(!canProjectSpell(HAWI_SPELL.id))return {ok:false,message:duelStaffHint(HAWI_SPELL.id)};
    if(controller.isAirborne||character.isProtectionPoseActive)return {ok:false,message:'HA-WI precisa de uma postura de ataque.'};
    if(controller.hasDuelTarget)controller.faceDuelTarget?.();
    duel.update(0,ctx(),pose());events();
    if(!duel.canCast('carter',HAWI_SPELL.id))return {ok:false,message:'Mire no adversário e recupere energia.'};
    if(!hawiCombo.start(()=>character.attackStaffHawi?.()))return {ok:false,message:'Aguarde o movimento atual.'};
    return {ok:true,message:'HA-WI · combo com o cajado'};
  }
  function castAmax(){
    if(repairDelay)return {ok:false,message:"Aguarde HI-NEHM concluir."};
    if(hawiCombo.active())return {ok:false,message:"Aguarde o combo HA-WI terminar."};
    if(phase!=='active')return {ok:false,message:'O duelo não está ativo.'};
    if(!canProjectSpell('a-max'))return {ok:false,message:duelStaffHint('a-max')};
    if(controller.hasDuelTarget)controller.faceDuelTarget?.();
    duel.update(0,ctx(),pose());events();
    if(!duel.cast('carter','a-max'))return {ok:false,message:'Olhe para '+opponentName()+', sem obstáculos, e espere o próximo feitiço.'};
    events();return {ok:true,message:'Preparando A’MAX…'};
  }
  let focusedBone=null;
  function playerCombatFocus(){
    if(phase!=='active'){focusedBone=null;return null;}
    if(repairDelay){const remains=defeatedTarget(repairDelay.id,repairDelay.version,false);if(remains)return {kind:'remains',id:remains.id,position:remains.position};}
    const from=statePos(),near=bones.targets().map(t=>({t,d:flat(t.position,from)})).filter(x=>Math.abs(x.t.position.y-from.y)<1.2&&lineOfSight(from,x.t.position));
    const held=near.find(x=>x.t.id===focusedBone&&x.d<=6.3);
    const chosen=held??near.filter(x=>x.d<=5.4).sort((a,b)=>a.d-b.d)[0];
    focusedBone=chosen?.t.id??null;
    if(chosen)return {kind:'skeleton',id:chosen.t.id,position:chosen.t.position};
    return canSeeWalt()?{kind:'rival',position:v(npc)}:null;
  }
  function defeatedTarget(id=null,version=null,aimRequired=true){
    const from=pose().carter,aim=v(from.forward).setY(0).normalize();
    return bones.remainsTargets().filter(t=>id==null||t.id===id&&t.version===version).map(target=>{const delta=target.position.clone().sub(v(from.position)),d=delta.length(),flatDir=delta.clone().setY(0).normalize();return {target,d,facing:flatDir.dot(aim)};})
      .filter(x=>x.d<=HI_NEHM.range&&x.d>.12&&(!aimRequired||x.facing>=.48)&&lineOfSight(from.position,x.target.position)).sort((a,b)=>a.d-b.d)[0]?.target??null;
  }
  function castHiNehm(){
    if(!canPlayerCast('hi-nehm')||phase!=='active'||repairDelay||hawiCombo.active()||controller.isAirborne||character.isProtectionPoseActive||character.activeActionId||character.amaxMotionStatus)return {ok:false,message:'Aguarde o movimento atual.'};
    duel.update(0,ctx(),pose());events();
    const auto=controller.hasDuelTarget;
    const target=defeatedTarget()??(auto?defeatedTarget(null,null,false):null);
    if(!target)return {ok:false,message:'HI-NEHM só recompõe os ossos de um esqueleto derrotado. Mire nos restos próximos.'};
    if(!duel.canUtility('carter',HI_NEHM.cost))return {ok:false,message:'HI-NEHM precisa de 16 pontos de energia e recarga.'};
    if(auto){controller.setDuelTarget(target.position);controller.faceDuelTarget?.();}
    if(!character.startGrimoireMotion?.('repair',{arena:true}))return {ok:false,message:'Aguarde a conjuração atual.'};
    repairDelay={id:target.id,version:target.version,auto};onCombatSound('conjure',statePos());voicePreview?.spell('hi-nehm',playerShort,carterChest());
    return {ok:true,message:'HI-NEHM · reunindo os ossos do esqueleto derrotado…'};
  }
  function advanceRepair(){
    if(!repairDelay)return;
    const motion=character.amaxMotionStatus;
    if(motion?.mode!=='repair'){repairDelay=null;return;}
    if(motion.elapsed<motion.release)return;
    const pending=repairDelay;repairDelay=null;
    const target=defeatedTarget(pending.id,pending.version,!pending.auto);
    if(!target||target.id!==pending.id||target.version!==pending.version||!duel.canUtility('carter',HI_NEHM.cost)){
      toast('Os restos saíram do alcance de HI-NEHM.');return;
    }
    if(bones.repair(pending.id,pending.version)&&duel.spendUtility('carter',HI_NEHM.cost,HI_NEHM.cooldown,.55)){
      onCombatSound('release',target.position);toast('HI-NEHM · Esqueleto reconstituído como aliado!');
    }
  }
  function leave(){
    if(!['active','arrived','escorting','visitor-walk','direct-wait'].includes(phase))return false;
    if(phase==='active'){duel.cancel();events();}
    else {toast('Walt voltou para a bancada.');goHome();}
    return true;
  }
  function tryNpcJump(event){
    if(phase!=='active'||npcElementalMotion||npcJump.active()||clock<npcJumpReadyAt||clock-npcFallAt<HA_DI_FALL_SECONDS||clock-npcFireHitAt<npcImpactSeconds()||npcHawiCombo.active())return;
    const w=duel.snapshot().actors?.npc;
    if(!w||w.frozen||w.circle.hits>0||w.casting||w.protected||wardTell>0||Math.abs(npc.y-rings.npc.center.y)>.08||!(event.seconds>=.40))return;
    if(event.type==='hadi-mark'?!haDiTargetInMark(npc,event.mark):!event.point||!duelProjectileHits(npc,event.point))return;
    // Alternate reliable readable aerial evasion with the existing lateral/ward options.
    if(++npcJumpThreats%2===0)return;
    if(npcJump.start(rings.npc.center.y)){npcJumpBoostAt=residentCapabilities(opponent).maxJumps===2?clock+.20:Infinity;npcJumpReadyAt=clock+3.4;npcMoving=0;evadeUntil=-1;}
  }
  function advanceNpcJump(dt){
    if(!npcJump.active())return;
    if(clock>=npcJumpBoostAt){npcJump.boost();npcJumpBoostAt=Infinity;}
    const j=npcJump.advance(dt);npc.y=j.height;
  }
  function updateEvasion(dt,player){
    npcMoving=0;
    if(npcJump.active()||npcElementalBalance||npcElementalMotion)return;
    if(clock-npcFallAt<HA_DI_FALL_SECONDS)return;
    const veil=stealth?.amount('walt')??0;
    if(veil>.001&&veil<.999)return;
    const a=duel.snapshot().actors, w=a?.npc, c=a?.carter;
    if(!w||w.frozen||clock-npcFireHitAt<npcImpactSeconds()||w.circle.hits>0||w.casting||w.protected||wardTell>0||jaguar.snapshot().phase==='tell')return;
    // Do not circle the human while intentionally tracking an animal, only evade a real imminent player spell.
    const danger=c.casting&&c.castingIn>.36&&c.castingIn<.70;
    if(npcFocus()&&!danger){evadeUntil=-1;return;}
    const distance=flat(player,npc);
    if(durationReady()&&distance>1.3){
      if(danger||clock>evadeRest+.58){evadeSign=-evadeSign;evadeUntil=clock+(danger?.58:.77);evadeRest=evadeUntil+.75;}
    }
    if(clock>=evadeUntil)return;
    const x=(player.x-npc.x)/distance,z=(player.z-npc.z)/distance;
    if(!Number.isFinite(x)||!Number.isFinite(z))return;
    for(const dir of [evadeSign,-evadeSign]){
      const near=distance<2.6?-.62:distance>8.5?.45:.08;
      const step=Math.min(dt,.065)*2.76,q={x:npc.x+(-z*dir+x*near)*step,y:npc.y,z:npc.z+(x*dir+z*near)*step};
      if(a.carter.circle.hits>0&&flat(q,rings.carter.center)<rings.carter.radius+.32)continue;
      const resolved=sweep('npc',npc,q);
      if(flat(resolved,npc)<.003)continue;
      npcMoving=flat(resolved,npc)/Math.max(dt,.001);evadeHeading=Math.atan2(resolved.x-npc.x,resolved.z-npc.z);npc={...resolved};evadeSign=dir;break;
    }
    function durationReady(){return clock>=evadeUntil&&clock>=evadeRest;}
  }
  function leopardStep(from,to,{probe=false}={}){
    if(phase!=='active')return 'return';
    if(!canStand(to,.32))return 'wall';
    if(probe){
      const actor=duel.snapshot().actors?.npc;
      if(actor?.circle.hits&&flat(to,rings.npc.center)<rings.npc.radius+.32)return 'wall';
      return null;
    }
    if(duel.animalContact('carter',from,to)){events();return 'return';}
    duel.leopardApproach(to);events();return null;
  }
  function update(dt,speed=0){
    if(phase==='formal-winner'&&controller.zone!=='training'&&controller.zone!=='infirmary')goHome();
    boundary.update(dt);npcWardHitAge+=dt;carterWardAge+=dt;wardHitAge+=dt;clock+=dt;flashAge+=dt;guardAge+=dt;wardTell=Math.max(0,wardTell-dt);emberCue=Math.max(0,emberCue-dt);
    for(const c of Object.values(circleFx))c.hit=Math.max(0,c.hit-dt);checkDelay=Math.max(0,checkDelay-dt);
    const zone=controller.zone,p=statePos();
    if(phase!=='active')duel.update(dt,ctx()); // clear a previous result's cooldown
    if(['crafting','escorting','returning'].includes(phase)){
      latestEscort=escort.update(dt,{zone,position:p,speed});
      if(phase==='escorting'&&latestEscort.waiting&&zone===latestEscort.zone){
        if(latestEscort.obstacle&&!lastObstacle)toast('Walt: A porta está fechada. Pode abrir?');
        else if(!lastWait)toast('Walt parou no caminho para esperar '+playerShort+'.');
      }
      lastWait=latestEscort.waiting;lastObstacle=latestEscort.obstacle;
      if(latestEscort.phase==='arrived'){
        npc={...rings.npc.center};phase='arrived';
        toast('Walt: Fica no círculo turquesa. Eu vou para o dourado.');
      }else if(latestEscort.phase==='returning'||latestEscort.phase==='crafting')phase=latestEscort.phase;
    }
    if(['visitor-walk','visitor-return'].includes(phase)){
      const returning=phase==='visitor-return';
      visitorWait+=dt;const node=visitorPath[0],aim=node?.point;visitorGrade=0;
      if(visitorWait>visitorLimit||playerVitals.health<=0){if(returning){restoreVisitor();phase='crafting';}else goHome();}
      else if(!aim&&returning){restoreVisitor();phase='crafting';}
      else if(!aim){npc={...rings.npc.center};phase='arrived';toast(opponentName()+': Entre no seu círculo para começar.');}
      else {
        if(!returning&&zone!==visitorZone&&zone!==node.zone){npcMoving=0;}else{
        const delta=aim.clone().sub(visitorWalk),len=delta.length();visitorGrade=delta.y/Math.max(.01,Math.hypot(delta.x,delta.z));
        const horizontal=Math.hypot(delta.x,delta.z),dir=horizontal>.001?{x:delta.x/horizontal,z:delta.z/horizontal}:null;
        const stair=dir&&readStair(visitorWalk,dir);
        const pace=stair?stairTravelSpeed(stair)*Math.hypot(1,visitorGrade):1.64;
        const step=Math.min(len,Math.min(.065,dt)*pace);
        if(len<.04){visitorWalk.copy(aim);visitorZone=node.zone;visitorPath.shift();}
        else {
          const next=visitorWalk.clone().addScaledVector(delta,step/len);
          if(!colliders.some(b=>cover(next,b,.15))){visitorWalk.copy(next);npc={...visitorWalk};npcMoving=step/Math.max(dt,.001)*horizontal/len;evadeHeading=Math.atan2(delta.x,delta.z);}else npcMoving=0;
        }
        }
      }
    }
    if(phase==='arrived'){
      if((zone!=='training'&&formal?.snapshot().phase!=='travel')||ctx().classActive||ctx().targetPractice){
        toast('Walt: Vamos deixar o duelo para depois.');goHome();
      }else if(!ringOK()){
        if(!checkDelay){toast('Walt: Os círculos estão ocupados. Vou tentar mais tarde.');checkDelay=2;}
        goHome();
      }else if(available()&&Math.abs(p.y-rings.carter.center.y)<.26&&flat(p,rings.carter.center)<1.04){
        startDelay+=dt;
        if(startDelay>.70){
          const f=formal?.snapshot().phase;
          if(f==='travel')formal.arrive();
          else if(f!=='intro'&&!begin())startDelay=0;
        }
      }else startDelay=0;
    }
    let emberRelease=null;
    if(phase==='active'){
      liveLook()?.equipStaff?.(true);
      npcCastAge+=dt;
      if(canSeeCarter())carterLastSeen={x:p.x,y:p.y,z:p.z};
      if(canSeeWalt())waltLastSeen={...npc};
      const observed=canSeeCarter()?p:carterLastSeen;
      fx.carter=Math.max(0,fx.carter-dt);pulseAge+=dt;
      if(fireDelay){
        fireDelay.left-=dt;
        const pose=character.amaxMotionStatus;
        if(pose?.exact&&pose.elapsed>=pose.release&&fireDelay.endpoint){
          // The rendered fireball follows the same fixed endpoint as the arena hit test.
          const hitPoint=fireDelay.endpoint;
          const source=fireDelay.source??v(statePos()),wardContact=fireDelay.alternate?null:()=>wardStop('carter',source);
          onFire('launch',{actor:'carter',chest:()=>hitPoint,duration:fireDelay.flight,requiredStaff:true,wardContact});fireDelay=null;
        }
        else if(fireDelay.left<-.15&&!pose){onFire('cancel',{actor:'carter'});fireDelay=null;}
      }
      if(waltFireDelay)waltFireDelay.left-=dt;
      summonFrame=playerSummons()??[];
      if(clock>=nextThreatAt||(npcThreat&&!npcFocus())){npcThreat=chooseSummonThreat(summons(),npc,observed,{lineOfSight,previous:npcThreat,playerVisible:canSeeCarter()});nextThreatAt=clock+.12;}
      if(npcElementalBalance&&clock>=npcElementalBalance.until)npcElementalBalance=null;advanceNpcJump(dt);updateEvasion(dt,observed);
      const focus=npcFocus();if(focus&&npcMoving<=.1&&!npcJump.active()&&!duel.snapshot().actors?.npc?.frozen){
        const yaw=Math.atan2(focus.position.x-npc.x,focus.position.z-npc.z);
        const turn=Math.atan2(Math.sin(yaw-npcYaw),Math.cos(yaw-npcYaw));npcYaw+=turn*(1-Math.exp(-dt*13));
      }
      duel.update(dt,ctx(),pose());events();advanceRepair();
      hawiCombo.tick(character.activeActionId,character.activeActionElapsed,phase==='active'&&canProjectSpell(HAWI_SPELL.id)&&!controller.isAirborne&&!character.isProtectionPoseActive);
      if(waltFireDelay&&waltFireDelay.endpoint&&waltFireDelay.left<=.02){emberRelease=waltFireDelay;waltFireDelay=null;}
    }
    stage.visible=['arrived','active'].includes(phase)&&zone==='training';
    const view=duel.snapshot();
    if(phase==='active'&&(view.actors?.carter?.protected||wardHitAge<.28)){
      const f=controller.getDuelForward?.()??character.getForward?.()??controller.getForward(),remaining=Math.max(0,QUICK_WARD.windowMs-carterWardAge*1000,(.28-wardHitAge)*1000);
      carterWardRoot.position.copy(v(view.actors.carter.position));
      carterField.present(Math.atan2(f.x,f.z),carterWardAge*1000,remaining);
      carterField.hit(wardHitAngle,0,Math.max(0,1-wardHitAge/.25));
    }else carterField.hide();
    if(phase==='active'&&(view.actors?.npc?.protected||npcWardHitAge<.28)){
      const remaining=Math.max(0,MAGE_KIT.protection.duration*1000-guardAge*1000,(.28-npcWardHitAge)*1000);
      npcWardRoot.position.copy(v(view.actors.npc.position));
      npcField.present(npcYaw,guardAge*1000,remaining);
      npcField.hit(npcWardHitAngle,0,Math.max(0,1-npcWardHitAge/.25));
    }else npcField.hide();
    for(const id in marks){
      const a=view.actors?.[id];
      const ring=a?.circle, visible=phase==='arrived'||Boolean(phase==='active'&&ring?.hits>0),c=circleFx[id];
      marks[id].visible=flashRing[id].visible=visible;
      const warning=ring?.seconds>0&&ring.seconds<7 ? Math.sin(clock*9)**2*.20:0;
      marks[id].material.opacity=.57+.06*(ring?.hits??4)-warning;
      flashRing[id].material.opacity=.075;
      for(const [i,pip] of pips[id].entries())pip.visible=visible&&i<(ring?.hits??4);
      const age=clock-c.ended,partVisible=phase==='active'&&age<.58,r=rings[id];
      for(const {segment,angle} of breaks[id]){
        segment.visible=partVisible;
        if(!partVisible)continue;
        const dist=.10+age*1.24;
        segment.position.set(r.center.x+Math.cos(angle)*dist,r.center.y+.025+Math.sin(age*Math.PI/.58)*.21,r.center.z-Math.sin(angle)*dist);
        segment.material.opacity=(1-age/.58)*.92;
      }
    }
    const jaguarTell=jaguar.snapshot().phase==='tell';
    const bonesPose=bones.snapshot(), bonesTell=phase==='active'&&bonesPose.winding;
    const casting=phase==='active'&&['walt-pulse','ha-di'].includes(view.actors?.npc?.casting);
    const fireCasting=phase==='active'&&view.actors?.npc?.casting==='a-max';
    const npcHawiCasting=phase==='active'&&npcHawiCombo.active()&&npcCastAge<130/30;
    const warding=phase==='active'&&Boolean(view.actors?.npc?.protected||wardTell>0);
    const viewNpc=['arrived','active','formal-outro','formal-winner','formal-recovery','visitor-walk','visitor-return'].includes(phase), point=viewNpc?npc:latestEscort.point;
    const onSharedPortal=Math.abs(point.x-corridor.toTrainingX)<3.2&&Math.abs(p.x-corridor.toTrainingX)<5.2;
    avatar.visible=(phase==='formal-recovery'?recoveryPoint:viewNpc?(['visitor-walk','visitor-return'].includes(phase)?visitorZone:'training'):latestEscort.zone)===zone||(['hall','training'].includes(zone)&&onSharedPortal);
    avatar.visible=avatar.visible&&(visitorLook?true:appearanceStatus==='ready');
    table.visible=!visitorLook&&appearanceStatus==='ready';
    avatar.position.copy(v(point));
    const lift=phase==='active'&&!npcJump.active()&&(npcElementalBalance||residentCapabilities(opponent).elementId==='earth')?T.MathUtils.clamp(elementalSurface(v(point),'training')||0,0,.5):0;
    elementalNpcLift+=(lift-elementalNpcLift)*(1-Math.exp(-dt*16));if(phase!=='active')elementalNpcLift=0;avatar.position.y+=elementalNpcLift;
    if(phase==='formal-recovery')avatar.position.y+=recoveryY;
    const observed=phase==='active'&&!canSeeCarter()?carterLastSeen:p;
    const near=flat(observed,point)<3.3&&Math.abs(observed.y-point.y)<1.75;
    const fixedAlt=view.actors?.npc?.alternate?.exclusive?view.actors.npc.alternate:null;
    const aimPoint=phase==='active'?(fixedAlt?(liveSummon(fixedAlt.id)?.chest??fixedAlt.chest):(npcFocus()?.chest??observed)):observed;
    const targetYaw=npcMoving>.1?evadeHeading:avatar.visible&&(viewNpc||near&&!latestEscort.moving)
      ? Math.atan2(aimPoint.x-point.x,aimPoint.z-point.z):latestEscort.yaw;
    const initializedYaw=npcYaw;
    let angle=targetYaw-npcYaw;
    angle=Math.atan2(Math.sin(angle),Math.cos(angle));if(!view.actors?.npc?.frozen)npcYaw+=angle*(1-Math.exp(-dt*(npcMoving>.1?12:10)));
    const resultScene=formal?.snapshot();
    const celebrating=resultScene?.phase==='outro'&&resultScene.outcome==='opponent'&&resultScene.resultReason==='ko';
    const jumpPose=phase==='active'?npcJumpMotion(npcJump.snapshot()):null;
    const falling=phase==='active'&&!jumpPose&&clock-npcFallAt<HA_DI_FALL_SECONDS;
    const fireFlinch=phase==='active'&&!jumpPose&&!falling&&clock-npcFireHitAt<npcImpactSeconds();
    avatar.rotation.x=phase==='formal-recovery'?recoveryPitch:fireFlinch&&!sharedAnimator?.ready()?-.22*Math.sin(Math.PI*(clock-npcFireHitAt)/npcImpactSeconds()):0;
    if(phase==='formal-recovery'){npcYaw=initializedYaw;avatar.rotation.y=npcYaw;}
    else avatar.rotation.y=falling?npcFallYaw:npcYaw;
    if(view.actors?.npc?.frozen){avatar.rotation.z=.018*Math.sin(clock*39);avatar.position.x+=.018*Math.sin(clock*41);}else avatar.rotation.z=0;
    const carrying=phase==='escorting'&&(!sharedMotion||latestEscort.zone==='hall');
    const moving=(latestEscort.moving&&!viewNpc)||npcMoving>.1;
    const evade=npcMoving>.1;
    const track=avatar.visible&&(['escorting','returning'].includes(phase)||evade||Boolean(visitorLook));
    const gaitTracked=track&&sharedAnimator?.ready();
    visual.animate(clock,dt,{crafting:phase==='crafting',moving:moving&&!gaitTracked,pace:latestEscort.pace,
      carrying:sharedMotion?carrying:phase==='escorting'||phase==='returning',noticing:near,casting:(casting||fireCasting||jaguarTell||bonesTell)&&!warding,
      warding,ready:phase==='active'&&!casting&&!warding});
    if(sharedAnimator&&avatar.visible&&phase==='crafting'&&near)void sharedAnimator.setup();
    const duelMode=avatar.visible&&celebrating?'victory':avatar.visible&&phase==='active'&&!evade?(jumpPose|| (falling?'fall':fireFlinch?(npcImpactMode===AMAX_BODY_HIT_MODE?AMAX_BODY_HIT_MODE:'hit'):warding?'guard':jaguarTell?'throw':bonesTell?'summon':npcHawiCasting?'ha-wi':(casting||fireCasting)?'cast':'ready')):null;
    const progress=bonesTell?bonesPose.age/BONES.windup:jaguarTell?Math.min(jaguar.snapshot().age/JAGUAR_RULES.windup,1):casting&&pulseDuration>0?T.MathUtils.clamp(pulseAge/pulseDuration,0,1):0;
    const skeletalPose=sharedAnimator?.update(dt,{moving,pace:evade?(npcMoving>2.25?'run':'walk'):latestEscort.pace,carrying,speed:evade?npcMoving:latestEscort.gaitSpeed,grade:visitorLook?visitorGrade:evade?0:latestEscort.grade,track,
      stairSupport:(moving||visitorLook||phase==='escorting'||phase==='returning')?readStair(point,{x:Math.sin(npcYaw),z:Math.cos(npcYaw)}):null,
      duelMode,duelProgress:jumpPose?npcJumpClipTime(jumpPose,npcJump.snapshot().age,jumpPose==='jump-normal'?1.3333:jumpPose==='jump-flip'?.6667:1.2667)/(jumpPose==='jump-normal'?1.3333:jumpPose==='jump-flip'?.6667:1.2667):celebrating?resultScene.phaseSeconds/4:npcHawiCasting?T.MathUtils.clamp(npcCastAge/(130/30),0,1):falling?(clock-npcFallAt)/HA_DI_FALL_SECONDS:fireFlinch?(clock-npcFireHitAt)/npcImpactSeconds():warding?Math.min(guardAge/MAGE_KIT.protection.duration,1):progress});
    const npcElementSample=phase==='active'?advanceNpcElementalMotion(dt):null;
    visibleCombat=null;
    if(avatar.visible){
      const look=liveLook();
      const exactSummon=bonesTell&&bones.sampleCaster(visual);
      look?.sync(exactSummon?null:skeletalPose,dt,!visitorLook&&!moving&&!duelMode&&phase!=='formal-recovery'&&!exactSummon);
      if(exactSummon)visibleCombat={mode:'summon',age:bonesPose.age,applied:true,clip:'Spellcast_Summon'};
      // Actor audio, damage and projectile remain on the existing duel
      // resolver. Only the rig samples Carter's actual poses on the visible mesh.
      let mode=null,age=npcCastAge;
      if(jumpPose){mode=jumpPose;age=npcJump.snapshot().age;}
      else if(fireFlinch){mode=npcImpactMode;age=clock-npcFireHitAt;}
      else if(phase!=='active'&&clock-ambientFireAt<AMAX_BODY_HIT_SECONDS){mode=AMAX_BODY_HIT_MODE;age=clock-ambientFireAt;}
      else if(phase==='active'&&!evade&&!falling&&!celebrating){
        if(warding){mode='protection';age=guardAge;}
        else if(npcElementalBalance){mode='quake-balance';age=clock-npcElementalBalance.started;}
        else if(npcElementSample){mode=npcElementSample.m.mode;age=npcElementSample.at;}
        else if(npcHawiCasting){mode='ha-wi';}
        else if(npcCastId==='a-max'&&npcCastAge<AMAX_DONOR.duration){mode='a-max';if(emberRelease)age=AMAX_DONOR.release;}
        else if(npcCastId==='ha-di'&&npcCastAge<AMAX_DONOR.duration){mode='ha-di-native';}
        else if(npcCastId==='l-mun'&&npcCastAge<1.03)mode='l-mun';
        else if(!jaguarTell&&!casting&&!bonesTell){mode='ready';age=clock;}
      }
      if(mode)visibleCombat={mode,age,applied:look?.sampleCombat?.(mode,age)===true};
      look?.poseStaff?.(mode,age);
      if(npcElementSample)applyNpcElementalRelease(npcElementSample);
      if(mode==='ha-di-native'&&visibleCombat?.applied&&npcStaffReady()&&!stealth?.isHidden('walt')){
        // Sample after the approved actual visible rig/staff pose, no hand fallback.
        onHaDi('charge',sourceEmber(),age,'opponent');
      }
      if(npcHawiCombo.active()){
        if(!npcHawiCasting||mode!=='ha-wi'||!visibleCombat?.applied||!npcStaffReady()||Math.abs(npc.y-rings.npc.center.y)>=.15){cancelNpcHawi();}
        else{
          npcHawiCombo.tick(HAWI_ACTION,npcCastAge,true);
          // Restore the current visible frame after reading a marker sample.
          if(npcHawiCombo.active()){look?.sampleCombat?.('ha-wi',age);look?.poseStaff?.('ha-wi',age);}
        }
      }
    }
    if(emberRelease&&npcStaffReady()){const source=emberRelease.source??v(npc);onFire('launch',{actor:'npc',origin:sourceEmber,chest:()=>emberRelease.endpoint,duration:emberRelease.flight,wardContact:emberRelease.alternate?null:()=>wardStop('npc',source)});}
    if(phase==='active')npcElemental.update(dt);else if(npcElemental.status().pending||npcElemental.status().live.length)npcElemental.cancel('duel-end');
    if(phase==='active'){avatar.updateMatrixWorld(true);jaguar.update(dt,npc,observed);bones.update(dt,observed,canSeeCarter());events();}
    const lives=avatar.visible&&casting&&view.actors?.npc?.casting!=='ha-di'&&Number.isFinite(pulseAge);
    flare.visible=lives&&progress<.78;pulse.visible=lives&&progress>=.72;
    if(lives){
      if(liveLook())liveLook().getSpellSocket(palm);
      else visual.arms[0].userData.lower.localToWorld(palm.set(0,-.233,.06));
      if(npcCastAlternate?.exclusive)target.copy(v(npcCastAlternate.chest));
      else {target.copy(v((canSeeCarter()?duel.perimeter('npc'):null)??observed));target.y+=1.09;}toward.subVectors(target,palm).normalize();
      flare.position.copy(palm);flare.quaternion.setFromUnitVectors(forwardAxis,toward);
      flare.rotateZ(clock*2.1);flare.scale.setScalar(.55+.65*progress);
      flare.material.opacity=.34+.59*T.MathUtils.smoothstep(progress,0,.68);
      // Visual travel only, timed from the core cast event. The last fragment
      // never implies a hit: only the resolver may start the flash.
      const flight=T.MathUtils.smoothstep(progress,.72,1);
      exit.copy(palm).lerp(target,flight);exit.y+=Math.sin(Math.PI*flight)*.18;
      pulse.position.copy(exit);pulse.scale.setScalar(.56+.55*flight);
      pulse.material.opacity=.36+.58*flight;
    }
    if(avatar.visible&&emberCue>0&&npcStaffReady()){
      flare.visible=true;flare.position.copy(sourceEmber());
      flare.material.color.setHex(0xff7546);
      flare.material.opacity=.49+Math.sin(clock*25)*.29;
      flare.scale.setScalar(.39+(1-emberCue/.43)*.60);
    }else if(flare.visible)flare.material.color.setHex(0xffcb6f);
    flash.visible=zone==='training'&&flashAge<.24;
    if(flash.visible){
      flash.position.copy(flashPoint);flash.scale.setScalar(.54+flashAge*3.7);
      flash.material.opacity=(1-flashAge/.24)*.92;
    }
    const veil=phase==='active'?(stealth?.amount('walt')??0):0;
    presentVeil(veil);
    if(veil>=.999)avatar.visible=false;
    if(stealth?.isHidden('walt')){flare.visible=false;pulse.visible=false;}
    item.position.copy(avatar.position);item.zone=viewNpc?visitorZone??'training':latestEscort.zone;
  }
  return {update,cast,castAmax,castHawi,castHaDi,castLmun,castHiNehm,castNecromancy,castBasicHeal,leave,inviteResident,inviteWalt,stageDirect,tryPotionHeal,beginDefeatRecovery,recoveryStep,endDefeatRecovery,holdFormalWinner,formalReturn:()=>{if(phase==='formal-outro')goHome();else leave();},bookingCourt:()=>!['crafting','returning','visitor-return'].includes(phase),actorPosition:()=>v(npc),actorVisual:()=>avatar,leopardStep,
    canLaunchLeopard:()=>phase==='active'&&duel.canCast('carter','carter-leopard'),
    payLeopard:()=>{if(phase!=='active')return false;const result=duel.cast('carter','carter-leopard');events();return result;},
    playerCombatFocus,
    elementalTargets,setElementalBalance,setElementalSurfaceSampler,setFirePrison,isPlayerFrozen:()=>phase==='active'&&Boolean(duel.snapshot().actors?.carter?.frozen),npcElementalStatus:()=>({motion:npcElementalMotion?{spell:npcElementalMotion.spell,age:npcElementalMotion.age,released:npcElementalMotion.released}:null,...npcElemental.status()}),
    elementalCanSpend:(id,s)=>phase==='active'&&elementalActorAllowed(id,s.actor,s.id)&&duel.canElemental(id,s.id)&&!(id==='npc'?npcJump.active():controller.isAirborne),
    elementalSpend:(id,s)=>duel.beginElemental(id,s.id),
    elementalPreview:req=>{const p=duel.elementalPreview(req);return p?{...p,point:v(p.point),normal:v(p.normal)}:null;},
    elementalContact,
    boneFriendlyTargets:()=>phase==='active'?bones.alliedTargets():[],
    minionTargets:()=>phase==='active'?bones.targets():[],
    boneLeopardTargets:()=>phase==='active'?bones.targets().map(a=>({position:a.position,skeletonDuel:a.id})):[],
    boneLeopardStrike:(id,origin)=>{const a=bones.targets().find(x=>x.id===id);if(a&&flat(a.position,origin)<=1.85&&lineOfSight(origin,a.position)&&bones.affect(id,'leopardo',origin))return 'O leopardo acertou o esqueleto.';return null;},
    canMeleeBones:()=>phase==='active'&&bones.targets().length>0,
    meleeBones:(type,position,forward)=>{const a=bones.targetAlong(position,forward,{maxRange:type==='khefa'?2.35:type==='khopesh'?1.75:1.16,minFacing:.48,radius:.95});
      return a&&bones.affect(a.id,type,position,type==='khefa'?2:1)?'O esqueleto recuou com o golpe.':null;},
    boneGuardianTargets:()=>phase==='active'?bones.targets().map(a=>({...a,id:'duel-bone-'+a.id})):[],
    boneGuardianStrike:(id,source,hand)=>{const a=bones.targets().find(x=>'duel-bone-'+x.id===id);
      if(!a||flat(a.crown,source)>.18||Math.abs(source.y-a.crown.y)>.12||flat(a.crown,hand)>.20||Math.abs(hand.y-a.crown.y)>.18)return null;
      return bones.affect(a.id,'wax-guardian',source);},
    leopardTarget:()=>phase==='active'&&!stealth?.isHidden('walt')?{position:v(npc),waltDuel:true}:null,
    leopardStrike:origin=>{const hit=duel.leopardHit(origin);events();return hit?'O leopardo encontrou '+opponentName()+'.':null;},
    guardianTarget(){
      if(phase!=='active'||stealth?.isHidden('walt'))return null;
      const a=duel.snapshot().actors?.npc;if(!a||a.circle?.hits>0||a.health<=0||clock-npcFireHitAt<npcImpactSeconds())return null;
      const position=v(npc),skull=avatar.getObjectByName('Head')??avatar.getObjectByName('mixamorigHead');
      const crown=skull?.getWorldPosition(new T.Vector3())?.add(new T.Vector3(0,.11,0))??position.clone().add(new T.Vector3(0,1.75,0));
      return {id:'duel-rival',position,crown,health:a.health??100,recoiling:false,grip:.53};
    },
    guardianStrike(source,hand){
      const target=this.guardianTarget();
      if(!target||Math.hypot(target.crown.x-source.x,target.crown.z-source.z)>.18||Math.abs(source.y-target.crown.y)>.09||
        Math.hypot(target.crown.x-hand.x,target.crown.z-hand.z)>.20||Math.abs(hand.y-target.crown.y)>.17)return null;
      const result=duel.guardianHit(target.position.clone().set(source.x,target.position.y,source.z));events();return result;
    },
    active:()=>phase==='active',carterCircle:()=>phase==='active'?duel.snapshot().actors?.carter?.circle:null,usingCourt:()=>phase==='active'||phase==='arrived',canCast:spell=>(!requiresDuelStaff(spell)||canProjectSpell(spell))&&duel.canCast('carter',spell),snapshot:()=>({phase,opponent,npcThreat:snapshotSummon(npcFocus()),lastSummonImpact,npcYaw,npcMoving,npcAimDiagnostic:npcFocus()?{gap:flat(npc,npcFocus().position),amax:summonAim(pose().npc,npcFocus(),MAGE_KIT['a-max'],{visible:lineOfSight}),hadi:summonAim(pose().npc,npcFocus(),MAGE_KIT['ha-di'],{visible:lineOfSight}),hawi:summonAim(pose().npc,npcFocus(),HAWI_SPELL,{visible:lineOfSight})}:null,npcJump:npcJump.snapshot(),hawi:hawiCombo.snapshot(),npcHawi:npcHawiCombo.snapshot(),npcStaff:npcStaffReady(),visitor:visitorLook?{position:{...npc},zone:visitorZone,grade:visitorGrade,remaining:visitorPath.length}:null,escort:escort.state(),duel:duel.snapshot(),jaguar:jaguar.snapshot(),skeletons:bones.snapshot(),motion:sharedAnimator?.snapshot()??null,appearanceStatus,appearance:appearance?.snapshot()??null,visibleCombat,spell:{charging:flare.visible,traveling:pulse.visible,contact:flash.visible?flashKind:null}}),
    prompt:()=>{
      if(phase==='visitor-walk')return 'DUELO COM '+opponentName().toUpperCase()+' · Encontre o círculo na sala de treinamento';
      if(phase==='arrived'&&controller.zone==='training')return label.arrive;
      if(phase==='active'){const d=duel.snapshot(),a=d.actors;return a?label.active.replace('WALT',opponentName().toUpperCase())+' · '+Math.floor(d.seconds/60)+':'+String(Math.floor(d.seconds)%60).padStart(2,'0')+' · ESCUDO '+a.carter.circle.hits+'/'+a.npc.circle.hits+' · '+Math.ceil(Math.max(a.carter.circle.seconds,a.npc.circle.seconds))+'s · ENERGIA '+Math.floor(a.carter.energy)+' / '+Math.floor(a.npc.energy):label.active;}
      return '';
    }};
}
