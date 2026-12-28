import {residentCapabilities} from './resident-capabilities.mjs?v=approved-20261227-01';
import {libraryApproachPoint} from './library-approach.js?v=approved-20261227-01';
import {stairTravelSpeed} from './stair-gait.mjs?v=approved-20261227-01';
import {playableResidents,playableResidentImportSpec} from './playable-roster.mjs?v=solo-recovery-dec28';
import {HALL_HQ as plan,firstHallStairAnchors} from './hall-hq-plan.mjs?v=approved-20261227-01';
import {canSocialGesture,readSocialGesture} from './social-personal-motion.mjs?v=approved-20261227-01';
import {AMAX_BODY_HIT_SECONDS} from './resident-chest-hit.mjs?v=approved-20261227-01';
import {INFIRMARY_RECOVERY} from './physical-house-additions.mjs?v=approved-20261227-01';
import {createPracticeShabtis} from './practice-shabti.mjs?v=solo-recovery-dec28';
import {createResidentCourtRoute} from './resident-court-route.mjs?v=approved-20261227-01';
import {createResidentExhibition} from './resident-exhibition.mjs?v=solo-recovery-dec28';
import {createConversationAudio} from './combat-audio.mjs?v=approved-20261227-01';
import {hallSofaSeat} from './hall-social-layout.mjs?v=approved-20261227-01';
import {turnAnnouncement} from './layla-turn.mjs?v=approved-20261227-01';
import {conversationBeat} from './maya-conversation.mjs?v=approved-20261227-01';
import {firstYasminPhase,yasminScroll} from './yasmin-study.mjs?v=approved-20261227-01';
import {createPracticeMage} from "./practice-mage.mjs?v=solo-recovery-dec28";
import {createPracticeMageView} from "./practice-mage-view.mjs?v=solo-recovery-dec28";
import {createResidentStudy,scrollPoint,blendExpression} from "./resident-expression.mjs?v=approved-20261227-01";
import {createExhibitionRig} from './resident-exhibition-rig.mjs?v=approved-20261227-01';
import { createImportedResidents } from './imported-house-residents.js?v=solo-recovery-dec28';

// Ambient residents use existing imported rigs; their local nearby rehearsal
// never owns the player’s class, combat state, or physical colliders.
// Keep age legible from the gameplay camera: each age has its own body plan,
// not a uniformly scaled adult. Dimensions are local to the existing rig.
const AGES = Object.freeze({
  child:{scale:.81,leg:.65,torso:.405,neck:.092,width:.85,headX:1.17,headY:1.06,jaw:.83,arm:.86,shoe:.85,eye:1.17},
  teen:{scale:.92,leg:.87,torso:.405,neck:.095,width:.92,headX:.99,headY:.98,jaw:.93,arm:.93,shoe:.96,eye:1.04},
  adult:{scale:1,leg:.86,torso:.45,neck:.10,width:1,headX:1,headY:1,jaw:1,arm:1,shoe:1,eye:1},
  shabti:{scale:1.05,leg:.86,torso:.45,neck:.10,width:1,headX:1,headY:1,jaw:1,arm:1,shoe:1,eye:1},
});

export function createHousePopulation({ THREE, roomRoots, isTouchDevice = false, interactables = [], allowMobileMaya, onCombatSound = () => {}, voicePreview, transitRoot, readCurves, readStair, routeClear, readCharacter,onExhibitionDefeat,formalExhibitions=false, onExhibitionCue = () => {}, activePlayerId='carter', loadProfileSource, allowOptionalWork=()=>true }) {
  const palette = {
    linen:0xd9c8a7, indigo:0x30475d, teal:0x366c68, ochre:0xb58b50,
    plum:0x704d58, olive:0x6a7253, charcoal:0x373c40, gold:0xbc975a,
    ink:0x302b24, paper:0xe6cc95, bronze:0x876b43, clay:0x387c78
  };
  const p = palette;
  let directSocial=null,ambientSocial=null;
  const converse=createConversationAudio(onCombatSound,turn=>{ambientSocial=turn;});
  let samiReplies=0;
  const samiLines=[
    'A Layla disse que primeiro a gente aprende a acertar o alvo. Depois vem a magia de verdade.',
    'Vi o Freak no telhado. Fiquei aqui embaixo pra não atrapalhar.',
    'O Samir vai me mostrar como segurar a guarda sem fechar os olhos.'
  ];
  const exhibitionRig=createExhibitionRig(THREE,readCharacter);
  const namedResidents=playableResidents(activePlayerId);
  const namedImportSpecs=Object.fromEntries(namedResidents.map(n=>[n.name,playableResidentImportSpec(n)]));
  const namedByName=new Map(namedResidents.map(n=>[n.name,n]));
  const imported = createImportedResidents(THREE,isTouchDevice,{allowMobileMaya,exhibitionRig,protectedResidents:()=>held,profileSpecs:namedImportSpecs,loadProfileSource,allowOptionalWork});
  const person = (name, age, x,y,z,yaw, activity, skin, hair, clothes, extras={}) =>
    ({name,age,x,y,z,yaw,activity,skin,hair,clothes,...extras});
  const bench=(name,angle,skin,hair,clothes,age='adult',extras={})=>{
    const {x,y,z,yaw,floorY}=hallSofaSeat(angle);
    return person(name,age,x,y,z,yaw,'sit',skin,hair,clothes,{...extras,seatFloorY:floorY});
  };
  const specs = {
    hall:[
      bench('Nadia',.84,0x8b573b,0x211c1a,p.teal),
      bench('Amir',1.10,0xbb8761,0x3a261b,p.linen,'teen'),
      bench('Maya',4.12,0xa56d4c,0x251c19,p.plum,'adult',{seatPartner:'Samir'}),
      bench('Samir',4.46,0xd3a77f,0x433227,p.indigo,'teen',{seatPartner:'Maya'}),
      person('Leila','adult',-9.0,13.175,3.9,Math.PI/2,'talk',0x754a35,0x211a16,p.olive,{hairStyle:'bun'}),
      person('Ibrahim','adult',-7.65,13.175,3.9,-Math.PI/2,'listen',0xc08b66,0x47352b,p.ochre),
      person('Yasmin','child',5.6,13.175,3.7,.5,'read',0xb77c53,0x201915,p.plum,{hairStyle:'long'}),
      person('Omar','teen',6.9,13.175,4.8,-2.1,'walk',0x87553d,0x241e19,p.teal,{path:.65})
    ],
    library:[
      person('Hana','adult',-2.2,-17.4,1.3,Math.PI,'read',0xb78260,0x241c18,p.indigo,{hairStyle:'bun'}),
      person('Nour','teen',.5,-17.4,1.3,Math.PI,'read',0x845038,0x241b16,p.teal),
      person('Mina','child',2.35,-17.4,1.55,Math.PI,'read',0xcb926b,0x35251d,p.plum,{hairStyle:'long'}),
      person('Salim','adult',-1.5,-17.4,-2.35,0,'read',0x976349,0x29221c,p.linen),
      person('Jaz','teen',...INFIRMARY_RECOVERY.jaz,Math.PI/2,'talk',0x73472e,0x211b17,p.olive,{hairStyle:'long',homeOverride:'infirmary',mageClass:'healing'}),
      person('Rami','teen',6.85,-17.4,2.8,-Math.PI/2,'listen',0xd5a17d,0x573c28,p.ochre),
      // Keep the background slot's ordering stable for the established routines.
      person('Sami','child',5.65,13.175,4.75,-.5,'walk',0xa66e4c,0x2e2119,p.teal,{path:.50,homeOverride:'hall'})
    ],
    training:[
      person('Tariq','teen',-30.1,16.875,-6.7,0,'spar',0x8b563b,0x241b18,p.indigo),
      person('Shabti de prática A','shabti',-30.1,16.875,-5.1,Math.PI,'shabti',p.clay,p.indigo,p.clay),
      person('Zara','adult',-20.5,16.875,-6.7,0,'spar',0xbc865e,0x33241c,p.teal,{hairStyle:'bun'}),
      person('Shabti de prática B','shabti',-20.5,16.875,-5.1,Math.PI,'shabti',p.clay,p.indigo,p.clay),
      person('Farid','adult',-32.1,16.875,-3.1,2.35,'listen',0x77503a,0x25201c,p.linen),
      person('Layla','teen',-31.1,16.875,-3.8,-.75,'talk',0xca9871,0x3a2c21,p.plum,{hairStyle:'long'}),
      person('Nabil','teen',-19.5,16.875,8.1,Math.PI,'spar',0xa16a45,0x241d18,p.ochre),
      person('Shabti de prática C','shabti',-19.5,16.875,6.5,0,'shabti',p.clay,p.indigo,p.clay)
    ]
  };
  // Deterministic schedules preserve each resident's identity across room changes.
  // Both levels of the actual library staircase now connect the Hall and library;
  // residents move through these visible physical routes instead of hidden transit.
  // Samir remains in the mobile hall so the same seated vignette is readable.
  // These are approved distinct identities, never generic background bodies.
  const roster=Object.entries(specs).flatMap(([zone,list])=>list.map(n=>({...n,homeZone:n.homeOverride||zone})));
  // Append after all current room rosters so their deterministic phase/slot
  // indices and paths cannot shift simply because the selected mage changed.
  for(const {id,name,duty} of namedResidents){
    roster.push(person(name,duty.age,...duty.home,duty.yaw,duty.firstActivity,0,0,0,{profileId:id,exactIdentity:true,homeZone:duty.homeZone,mageClass:residentCapabilities(name).classId}));
  }
  const residentIndex=new Map(roster.map((n,i)=>[n.name,{...n,phase:i*1.71}]));
  const practiceActors=new Map(),practicePairs=[];
  let practiceActive=null,practiceView=null,practiceLastGeneration=0;
  // Every resident scheduled for practice uses the same kit. Bind each
  // training slot to its nearest free terracotta target, not a named person.
  const practiceTargets=roster.filter(n=>n.homeZone==='training'&&n.age==='shabti');
  for(const student of roster.filter(n=>n.homeZone==='training'&&n.activity==='spar'&&n.age!=='shabti')){
    practiceTargets.sort((a,b)=>Math.hypot(student.x-a.x,student.z-a.z)-Math.hypot(student.x-b.x,student.z-b.z));
    const target=practiceTargets.shift();if(!target)break;
    const pair={student,target,frame:null};
    pair.combat=createPracticeMage(pair,routeClear);
    practicePairs.push(pair);
    practiceActors.set(student.name,pair);practiceActors.set(target.name,pair);
  }

  const routines={
    Nour:[18,55,42,45], Hana:[92,78,58,36], Yasmin:[35,84,65,45], Amir:[128,45,54,58],
    Omar:[190,48,35,62],...Object.fromEntries(namedResidents.map(n=>[n.name,n.duty.routine]))
  };
  const libraryStair=[[7.2,-17.4,1.4],[10.35,-17.4,-.5],...Array.from({length:90},(_,j)=>{
    const i=89-j,a=-(i+.5)*2*Math.PI/90;
    return [10.35*Math.cos(a),-7-(i+1)*10.4/90,-.5+10.35*Math.sin(a)];
  }),[10.35,-7,-.5]];
  // Use the exact very same coordinates as the authored chamber, not a shortcut.
  const archiveDown=[ [plan.library.x,13.175,-15.86],...Array.from({length:121},(_,i)=>libraryApproachPoint(i/120)) ];
  const gateOutside=[plan.library.x,13.175,-14.56],gateInside=[plan.library.x,13.175,-12.22];
  const hallEntry=[archiveDown[0],gateOutside],archToHall=[...archiveDown].reverse();
  const hallToRest=rest=>[gateInside,[2,13.175,-12.22],[2,13.175,9.72],[rest[0],13.175,9.72],rest];
  const west=firstHallStairAnchors(-1);
  const hallStair=[...Object.values(west),[-8.3,16.875,plan.crossZ],[-8.3,16.875,-.5],[-12.55,16.875,-.5],[-13.95,16.875,-.5],[-15.45,16.875,-.5]];
  const trainingAccess=[[-15.45,16.875,-.5],[-17.2,16.875,-.5],[-18.4,16.875,2.2],[-18.4,16.875,4.5]];
  // The longer real 90-tread path must not allocate segment arrays every
  // animation frame on mobile. Cache immutable route lengths per schedule.
  const pathMetrics=new WeakMap();
  function metric(points){
    let m=pathMetrics.get(points);if(m)return m;
    const segments=points.slice(1).map((b,i)=>{
      const a=points[i],horizontal=Math.hypot(b[0]-a[0],b[2]-a[2]),dy=b[1]-a[1],d=Math.hypot(horizontal,dy),grade=horizontal>.001?dy/horizontal:0;
      // Straight Hall flights span many treads; each library segment is one
      // stair. Use the same step cadence as the player, not constant route speed.
      const treadDepth=Math.abs(grade)>.09?(horizontal>2?.39:horizontal):null;
      const speed=Math.abs(grade)>.09?Math.min(.95*horizontal/d,stairTravelSpeed({grade,treadDepth})):d>.001?.95*horizontal/d:0;
      return {duration:speed>.001?horizontal/speed:d/.95,grade,speed};
    });
    m={segments,total:segments.reduce((sum,d)=>sum+d.duration,0)};pathMetrics.set(points,m);return m;
  }
  const length=points=>metric(points).total;
  function walkPath(points,progress){
    const m=metric(points);
    let remaining=Math.max(0,Math.min(1,progress))*m.total;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],seg=m.segments[i-1],d=seg.duration;
      if(remaining<=d||i===points.length-1){
        const t=d?Math.min(1,remaining/d):0;
        const dx=b[0]-a[0],dz=b[2]-a[2],horizontal=Math.hypot(dx,dz);
        return {x:a[0]+dx*t,y:a[1]+(b[1]-a[1])*t,z:a[2]+dz*t,yaw:Math.atan2(dx,dz),activity:'walk',travel:true,grade:seg.grade,speed:seg.speed};
      }remaining-=d;
    }
  }
  const plans=new Map();
  let yasminFirstIndoorChosen=false;
  for(const [index,n] of roster.entries()){
    const r=routines[n.name];if(!r)continue;
    const named=namedByName.get(n.name);
    const [offset,studyTime,restTime,trainTime]=r, slot=named?['carter','sadie','alyssa','amos'].indexOf(named.id):index%4, lateral=(slot-1.5)*.75;
    const study=[5.1+lateral,-17.4,3.7+slot*.55],rest=[-5.65+lateral,13.175,8.9+slot*.4],train=[-18.4-lateral,16.875,4.5+slot*.55];
    if(n.name==='Yasmin')study.splice(0,3,1.63,-17.4,1.66);
    if(named){
      const point=named.duty.home;
      if(named.duty.homeZone==='library')study.splice(0,3,...point);
      if(named.duty.homeZone==='hall')rest.splice(0,3,...point);
      if(named.duty.homeZone==='training')train.splice(0,3,...point);
    }
    const lib=[study,...(n.name==='Yasmin'?[[1.63,-17.4,2.45]]:[]),...libraryStair],access=[rest,[-6.65,13.175,rest[2]],[-6.65,13.175,hallStair[0][2]],hallStair[0]],hall=[...access,...hallStair.slice(1)],court=[...trainingAccess,train];
    const segments=[];
    const hold=(zone,point,duration,activity,yaw)=>segments.push({zone,point,duration,activity,yaw});
    const walk=(zone,points,gate=false)=>segments.push({zone,points,duration:length(points),gate});
    const hallEntryToRest=hallToRest(rest),doorRoute=[gateOutside,gateInside];
    hold('library',study,studyTime,'read',n.name==='Yasmin'?-Math.PI/2:Math.PI);
    walk('library',lib);walk('archive',archToHall);walk('hall',hallEntry);walk('hall',doorRoute,true);
    walk('hall',hallEntryToRest);hold('hall',rest,restTime,'listen',-.65);
    if(trainTime){walk('hall',hall);walk('training',court);hold('training',train,trainTime,'observe',-Math.PI/2);
      walk('training',court.slice().reverse());walk('hall',hall.slice().reverse());}
    walk('hall',hallEntryToRest.slice().reverse());walk('hall',doorRoute.slice().reverse(),true);walk('hall',hallEntry.slice().reverse());walk('archive',archiveDown);walk('library',lib.slice().reverse());
    // Let the younger observer be discoverable on a first visit. She still
    // follows the same study / hall / training route on subsequent cycles.
    let phaseOffset=offset;
    if(n.name==='Yasmin'){
      const firstObserve=segments.findIndex(s=>s.activity==='observe');
      if(firstObserve>=0)phaseOffset=segments.slice(0,firstObserve).reduce((sum,s)=>sum+s.duration,3);
    }
    if(named){
      const first=segments.findIndex(seg=>seg.zone===named.duty.homeZone&&seg.activity===named.duty.firstActivity);
      if(first>=0)phaseOffset=segments.slice(0,first).reduce((sum,s)=>sum+s.duration,0)+1;
    }
    plans.set(n.name,{offset:phaseOffset,segments,total:segments.reduce((s,v)=>s+v.duration,0),relative:Boolean(named)});
  }
  let namedEpoch=null;
  function sample(n,time){
    const plan=plans.get(n.name);if(!plan)return {...n,zone:n.homeZone};
    const elapsed=plan.relative?Math.max(0,time-(namedEpoch??time)):time;
    let t=((elapsed+plan.offset)%plan.total+plan.total)%plan.total;
    for(const seg of plan.segments){
      if(t>=seg.duration){t-=seg.duration;continue;}
      if(!seg.zone)return null;
      const pose=seg.points?walkPath(seg.points,t/seg.duration):{x:seg.point[0],y:seg.point[1],z:seg.point[2],yaw:seg.yaw,activity:seg.activity};
      return {...n,...pose,zone:seg.zone,...(seg.gate?{gate:{age:t,from:seg.points[0],to:seg.points.at(-1)}}:{})};
    }return null;
  }
  const geometries = {
    round:new THREE.SphereGeometry(1,12,9),
    tube:new THREE.CylinderGeometry(1,1,1,10,1),
    taper:new THREE.CylinderGeometry(.72,1,1,10,1),
    box:new THREE.BoxGeometry(1,1,1)
  };
  const material = new THREE.MeshStandardMaterial({color:0xffffff,roughness:.83,metalness:.03});
  const practiceShabtis=createPracticeShabtis(THREE);
  const rooms = new Map();
  const pos = new THREE.Vector3(), scale = new THREE.Vector3(), up = new THREE.Vector3(0,1,0);
  const q = new THREE.Quaternion(), yawQ = new THREE.Quaternion(), localQ = new THREE.Quaternion();
  const matrix = new THREE.Matrix4(), color = new THREE.Color(), axis = new THREE.Vector3();
  let activeName = '', lastTick = -Infinity, visibleCount = 0, wasAllowed = false;
  function ensure(name) {
    if ((!specs[name]&&name!=='archive'&&name!=='infirmary') || rooms.has(name) || !(roomRoots[name]||(name==='archive'&&transitRoot))) return;
    const group = new THREE.Group(); group.name = 'Moradores da Casa · '+name;
    (roomRoots[name]??transitRoot).add(group);
    const people=[];
    const capacity=roster.filter(n=>n.homeZone===name||plans.has(n.name)).length;
    const batches={};
    for (const [key,geo] of Object.entries(geometries)) {
      const mesh=new THREE.InstancedMesh(geo,material,(capacity+2)*48);
      mesh.name='NPC batch · '+key; mesh.count=0; mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.castShadow=false; mesh.receiveShadow=false; group.add(mesh); batches[key]=mesh;
    }
    const room={name,group,people,batches}; rooms.set(name,room);
  }
  const currentResidents=new Map(),fireHits=new Map();
  function fireHit(name){
    const n=currentResidents.get(name);
    if(!n||!Number.isFinite(roomTime))return null;
    // Only a confirmed direct fireImpact enters here; the burn/update loop
    // cannot start a second recoil. Preserve schedules and safe locations.
    const last=fireHits.get(name);
    if(last===undefined||roomTime-last>=.16)fireHits.set(name,roomTime);
    lastTick=-Infinity;
    return name+' recua com o impacto.';
  }
  const route=createResidentCourtRoute({readCurves,clear:routeClear});
  const held=new Map(),heldOffset=new Map(),gateWaiting=new Set();
  let externalReservation=null;
  function hold(name){if(!held.has(name))held.set(name,roomTime);}
  function release(name){if(held.has(name)){heldOffset.set(name,(heldOffset.get(name)??0)+roomTime-held.get(name));held.delete(name);}}
  const scheduledPose=(n,time=roomTime)=>sample(n,(held.get(n.name)??time)-(heldOffset.get(n.name)??0));
  const readPose=(n,time=roomTime)=>{const pose=scheduledPose(n,time);return pose&&gateWaiting.has(n.name)?{...pose,activity:'listen',speed:0}:pose;};
  function updateGateWait(time){
    if(!routeClear)return;
    const point=(v)=>({x:v[0],y:v[1],z:v[2]});
    for(const n of roster){
      if(!plans.has(n.name)||held.has(n.name))continue;
      const p=scheduledPose(n,time);
      if(!p?.gate||routeClear(point(p.gate.from),point(p.gate.to))){gateWaiting.delete(n.name);continue;}
      // Freeze the scheduled time at the last safe point before the closed
      // door. The next actual open collision state resumes that same route.
      heldOffset.set(n.name,(heldOffset.get(n.name)??0)+Math.max(0,p.gate.age-.001));
      gateWaiting.add(n.name);
    }
  }
  function getResidentPose(name){
    const n=roster.find(p=>p.name===name);
    return currentResidents.get(name)??(n?readPose(n):null);
  }
  function reserveResident(name){
    if(name===externalReservation)return name?getResidentPose(name):null;
    if(externalReservation)release(externalReservation);
    externalReservation=null;
    if(!name||exhibition.occupants.has(name))return null;
    const p=getResidentPose(name);
    if(!p||p.age==='shabti'||(p.exactIdentity&&!imported.loadedActor(name)))return null;
    externalReservation=name;hold(name);currentResidents.delete(name);
    return p;
  }
  const exhibition=createResidentExhibition({
    plan:route.plan,clear:routeClear,readStair,hold,release,readyActor:name=>imported.warmActor(name).state==='ready',
    staffReady:imported.exhibitionStaffReady,sampleStaff:imported.sampleExhibitionStaff,
    list:()=>roster.filter(n=>!n.exactIdentity&&n.name!==externalReservation&&!held.has(n.name)).map(n=>readPose(n)).filter(Boolean).map(n=>{
      if(n.activity!=='walk'||n.travel)return n;
      const t=(roomTime+residentIndex.get(n.name).phase)*.65;
      return {...n,x:n.x+Math.sin(t)*(n.path||.6),z:n.z+Math.cos(t)*.36};
    }),
    onDefeat:onExhibitionDefeat,formalRounds:formalExhibitions,
    onInvite:(names,p)=>onExhibitionCue('invite',names,p),
    onRound:names=>onExhibitionCue('round',names)
  });
  const minaStudy=createResidentStudy();
  let minaCue=null, pairedReply=null, roomTime=0;

  const lines={read:'Estou estudando os hieróglifos. Cada palavra tem seu próprio poder.',talk:'A Casa está cheia de aprendizes hoje.',listen:'Depois do estudo, gosto de descansar um pouco.',sit:'Descansar também faz parte do treinamento.',spar:'A prova oficial começa no quadro da aula.',observe:'Estou observando a técnica dos magos antes de praticar.',walk:'Estou a caminho da minha próxima atividade.'};
  const residentLines={
    Mina:{read:'Estou seguindo os sinais com o dedo. Esse aqui parece uma coruja!'},
    Sami:{walk:'Já estudei hoje. Agora vou encontrar o pessoal no salão.'},
    Samir:{sit:'A Maya estava me contando como foi o treino dela.'},
    Layla:{talk:'Quando o Tariq terminar, é a vez do próximo. Observa como ele abre a guarda.'},
    Maya:{sit:'O Samir tem curiosidade sobre os shabtis. Estou contando como foi meu primeiro treino.'},
    Tariq:{spar:'Estou treinando com o shabti. Na sua prova, o pátio fica livre para você.'},
    Yasmin:{read:'Estou acompanhando os sinais. Depois quero ver como os mais velhos usam isso no treino.',observe:'Quero aprender o movimento. Por enquanto vou ficar aqui olhando.'}
  };
  for(const npc of roster){
    if(npc.age==='shabti')continue;
    const item={kind:'house-resident',zone:npc.homeZone,name:npc.name,label:'Conversar com '+npc.name,
      prompt:'E / INTERAGIR · Conversar com '+npc.name,
      position:new THREE.Vector3(npc.x,npc.y,npc.z),radius:1.3,
      isAvailable:()=>currentResidents.has(npc.name)&&(!npc.exactIdentity||Boolean(imported.loadedActor(npc.name)?.visible)),
      chest:()=>{
        const pose=currentResidents.get(npc.name)??npc;
        const body=AGES[pose.age]??AGES.adult, seated=pose.activity==='sit';
        const hip=seated?.11:body.leg;
        return new THREE.Vector3(item.position.x,pose.y+(hip+body.torso*.76)*body.scale,item.position.z);
      },
      onInteract:()=>{
        const live=currentResidents.get(npc.name),activity=live?.activity;
        if(canSocialGesture(live)){
          directSocial={room:activeName,start:roomTime,speaker:npc.name,listener:live.seatPartner,duration:2.60};
        }
        if(npc.name==='Sami'&&activeName==='hall')return 'Sami: '+samiLines[samiReplies++%samiLines.length];
        if(npc.name==='Layla'&&activity==='talk'){
          const cue=turnAnnouncement(practiceActors.get('Tariq')?.frame);
          return cue>.18?'Layla: O Tariq acabou. Quem é o próximo?':'Layla: Repara na guarda do Tariq. Depois a gente troca de turno.';
        }
        if(activity==='sit'&&activeName==='hall'&&['Maya','Samir'].includes(npc.name)){
          pairedReply={speaker:npc.name,start:roomTime};
          return npc.name==='Maya'
           ?'Maya: Samir, segura a guarda até o shabti terminar o ataque. A abertura vem depois.'
           :'Samir: Então eu não preciso recuar logo no primeiro golpe. Entendi.';
        }
        if(npc.name==='Mina'&&activity==='read')return 'Mina: '+minaStudy.speak();
        return npc.name+': '+(residentLines[npc.name]?.[activity]||lines[activity]||'Até logo!');
      }};
    npc.dialogueItem=item;interactables.push(item);
  }
  function drawRoom(room,time,player) {
    const {batches}=room;
    const counts={round:0,tube:0,taper:0,box:0};
    imported.begin();
    // Prioritize a nearby approved named identity before the background
    // residents compete for the single decode queue. Keep all existing
    // roster/draw order and deterministic phases unchanged.
    const namedNear=room.people.filter(n=>n.exactIdentity&&(!player||Math.hypot(n.x-player.x,n.z-player.z)<=(isTouchDevice?8:17)))
      .sort((a,b)=>player?Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z):0);
    for(const named of namedNear)imported.warmActor(named.name);
    practiceShabtis.begin();
    visibleCount=0;
    for(let i=0;i<room.people.length;i++){
      const n=room.people[i], phase=residentIndex.get(n.name).phase;
      const distance=player?Math.hypot(n.x-player.x,n.z-player.z):0;
      if(distance>27)continue;
      visibleCount++;
      const child=n.age==='child', teen=n.age==='teen', sh=n.age==='shabti';
      const rig=AGES[n.age]||AGES.adult, h=rig.scale;
      const sit=n.activity==='sit', reading=n.activity==='read', running=n.activity==='run', walking=n.activity==='walk'||running;
      const spar=n.activity==='spar'||sh, talk=n.activity==='talk', observing=n.activity==='observe';
      const partner=sit&&n.seatPartner?residentIndex.get(n.seatPartner):null;
      const t=time+phase;
      const fireAge=time-(fireHits.get(n.name)??-Infinity);
      const recoil=fireAge>=0&&fireAge<AMAX_BODY_HIT_SECONDS?Math.sin(Math.PI*fireAge/AMAX_BODY_HIT_SECONDS):0;
      const rehearsal=n.exhibition?null:practiceActors.get(n.name)?.frame;
      if(rehearsal?.mage.hidden&&!sh){visibleCount--;continue;}
      const bout=n.bout??rehearsal;
      const strike=bout?(sh?bout.counter:bout.strike):0;
      const guard=bout?(sh?bout.strike*.75:.42+bout.counter*.58):0;
      const sparWalk=bout&&(bout.state==='approach'||(bout.broken&&bout.retreat<.98));
      const walkPhase=t*(running?7.4:child?3.08:teen?2.64:2.5);
      const walkOrbit=t*.65;
      const move=bout?(sh?bout.shabtiAdvance:bout.studentAdvance):0;
      const dx=walking&&!n.travel?Math.sin(walkOrbit)*(n.path||.6):Math.sin(n.yaw)*move;
      const dz=walking&&!n.travel?Math.cos(walkOrbit)*.36:Math.cos(n.yaw)*move;
      let yaw=walking&&!n.travel?Math.atan2(Math.cos(walkOrbit)*(n.path||.6),-Math.sin(walkOrbit)*.36):n.yaw;
      const conversationalBeat=conversationBeat(time,pairedReply);
      const speaking=partner?(teen?conversationalBeat:1-conversationalBeat):0;
      if(partner){
        const toPartner=Math.atan2(partner.x-n.x,partner.z-n.z);
        const turn=Math.atan2(Math.sin(toPartner-yaw),Math.cos(toPartner-yaw));
        yaw+=Math.max(-.35,Math.min(.35,turn))*(.6+.4*speaking);
      }
      if(observing&&child){yaw-=.52+Math.sin(t*.63)*.12;}
      const cue=readSocialGesture(n,directSocial,time,room.name)??readSocialGesture(n,ambientSocial,time,room.name);
      if(cue&&player&&directSocial?.room===room.name&&directSocial.speaker===n.name&&time-directSocial.start<directSocial.duration&&!partner){
        const towards=Math.atan2(player.x-n.x,player.z-n.z);
        const angle=Math.atan2(Math.sin(towards-yaw),Math.cos(towards-yaw));
        yaw+=Math.max(-.48,Math.min(.48,angle))*cue.weight;
      }
      yawQ.setFromAxisAngle(up,yaw);
      const placement=rehearsal&&(sh?rehearsal.shabti:rehearsal.human);
      const opponent=rehearsal&&(sh?rehearsal.human:rehearsal.shabti);
      const originX=placement?.x??(n.x+dx), originY=n.y, originZ=placement?.z??(n.z+dz);
      if(placement){yaw=Math.atan2(opponent.x-originX,opponent.z-originZ);yawQ.setFromAxisAngle(up,yaw);}
      const breath=Math.sin(t*2.0)*.009+(walking?Math.abs(Math.sin(walkPhase))*(running?.067:.025):0);
      const hip=sit?.11:rig.leg+breath-(spar?.045+guard*.025:0);
      const shoulder=hip+rig.torso, neck=shoulder+rig.neck, headY=neck+.132;
      const torsoRatio=rig.torso/.45;
      const body=n.clothes, trim=sh?p.gold:(i%2?p.ochre:p.linen);
      const skin=n.skin, pants=sh?0x306763:(i%3===0?0x51534b:0x353b40);
      const width=rig.width;
      function part(kind,c,x,y,z,sx,sy,sz,rotation=null){
        const mesh=batches[kind], index=counts[kind]++;
        if(index>=mesh.instanceMatrix.count) return;
        pos.set(x*h,y*h,(z-recoil*.21*Math.max(0,y-.45))*h).applyQuaternion(yawQ);
        pos.x+=originX;pos.y+=originY;pos.z+=originZ;
        scale.set(sx*h,sy*h,sz*h);
        q.copy(yawQ);if(rotation)q.multiply(rotation);
        matrix.compose(pos,q,scale);mesh.setMatrixAt(index,matrix);
        mesh.setColorAt(index,color.setHex(c));
      }
      function orb(c,x,y,z,sx,sy,sz){part('round',c,x,y,z,sx,sy,sz);}
      function limb(c,a,b,r,tip=r){
        axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
        const len=axis.length(); if(len<.001)return;
        localQ.setFromUnitVectors(up,axis.multiplyScalar(1/len));
        part('taper',c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len+.018,tip,localQ);
      }
      if(sh&&bout?.broken){
        if(bout.breakAge>2.30){visibleCount--;continue;}
        // Same faience/color and existing instanced batch: no extra meshes or emissive lights.
        for(let piece=0;piece<7;piece++){
          const a=bout.breakAge, drift=Math.min(.55,a), angle=piece*2.399;
          const x=Math.cos(angle)*(.10+.48*drift), z=Math.sin(angle)*(.12+.57*drift);
          const fall=Math.max(.075,(piece<3?1.05:.56)+a*(.42+piece*.035)-5.4*a*a);
          axis.set(Math.cos(angle),.38,Math.sin(angle)).normalize();
          localQ.setFromAxisAngle(axis,angle+a*(piece%2?2:-2));
          part('taper',piece%4?p.clay:p.bronze,x,fall,z,.058+piece*.006,.080+(piece%3)*.038,.039+(piece%2)*.029,localQ);
        }
        continue;
      }
      if(sh&&practiceShabtis.draw({name:n.name,parent:room.group,x:originX,y:originY,z:originZ,yaw,bout,time:t,dt:Math.min(.1,Math.max(0,time-lastTick))}))continue;
      const study=reading&&n.name==='Mina'?minaCue:null;
      const yasminRead=reading&&n.name==='Yasmin';
      const studyHands=study?{
        l:scrollPoint(hip,h,.130,-.012),
        r:scrollPoint(hip,h,study.scan,.041-study.row*.036)
      }:yasminRead?yasminScroll(t):null;
      if(studyHands&&study?.gesture){
        // Lift only the tracing hand; the other hand stays on the parchment.
        studyHands.r[0]=blendExpression(studyHands.r[0],-.095,study.gesture);
        studyHands.r[1]+=study.gesture*.165;
        studyHands.r[2]-=study.gesture*.095;
      }
      function stampScroll(){
        if(yasminRead){
          // part() scales the world coordinates by h; reachPaper already uses world units.
          part('box',p.paper,0,.719/h,.251/h,.28/h,.012/h,.132/h);
          for(let j=0;j<3;j++)part('box',p.ink,-.015/h,.726/h,(.223+j*.027)/h,.145/h,.002/h,.006/h);
          return;
        }
        const scrollY=hip+.30;
        localQ.setFromAxisAngle(new THREE.Vector3(1,0,0),-.65);
        part('box',p.paper,0,scrollY+.012,.365,.34,.20,.016,localQ);
        for(const s of [-1,1]) part('tube',0xc3a16a,s*.17,scrollY+.012,.365,.024,.23,.024,localQ);
        for(let j=0;j<4;j++){
          if(study){
            const xyz=scrollPoint(hip,1,-.008,.041-j*.036,.011);
            part('box',j===study.row?0x5c4b2d:p.ink,...xyz,.18-(j%2)*.034,.006,.004,localQ);
          }else part('box',p.ink,-.015,scrollY+.065-j*.028,.381+j*.02,.18-(j%2)*.034,.006,.005);
        }
      }
      const newPractice=!rehearsal&&!sh&&spar&&bout?{
        strike,
        grip:[-(.20-.04*strike)*h,(hip+.34+strike*.13)*h,(.29+strike*.32)*h],
        guardGrip:[.19*h,(hip+.39+guard*.07)*h,(.27+guard*.09)*h]
      }:null;
      let importedGrip=null;
      if(imported.draw(room,rehearsal?{...n,bout:rehearsal.mage}:n,{
        x:originX,y:originY,z:originZ,yaw,time:t,distance,fireAge,speed:n.speed,grade:n.grade,stair:(walking||n.travel)?readStair?.({x:originX,y:originY,z:originZ},{x:Math.sin(yaw),z:Math.cos(yaw)}):null,practice:newPractice,staffContact(grip){importedGrip=grip.map(v=>v/h);},
        socialCue:fireAge==null||fireAge>=AMAX_BODY_HIT_SECONDS?cue:null,paperY:(hip+.322)*h,paperZ:.382*h,study,studyHands,turnCue:n.name==='Layla'?turnAnnouncement(practiceActors.get('Tariq')?.frame):0,speaking,pairedMaya:partner?.name==='Maya'
      })){
        if(reading)stampScroll(); // The original readable prop follows the original room pose.
        if(importedGrip){
          const hand=importedGrip;
          const end=[(hand[0]+.06)*(1-strike),hand[1]+(.35-strike*.20)*(1-strike)+(.97/h-hand[1])*strike,
            (hand[2]+.10)*(1-strike)+(bout.tipDepth/h)*strike];
          limb(0x826341,hand,end,.027);
          orb(0xb69b65,...end,.035,.035,.035);
        }
        continue;
      }
      // Never show the generic instanced placeholder as a named playable mage.
      if(n.exactIdentity||!sh&&room.name==='training'){visibleCount--;continue;}
      // Sculpted overlapping volumes, layered cloth, belt, collar and cuffs.
      orb(body,0,hip+.13*torsoRatio,0,.183*width,.19*torsoRatio,.116);
      part('taper',body,0,hip+.25*torsoRatio,0,.218*width,.42*torsoRatio,.14);
      orb(body,0,shoulder-.075*torsoRatio,0,.238*width,.15*torsoRatio,.13);
      part('tube',trim,0,hip+.065,0,.188*width,.045,.123);
      orb(trim,0,neck-.04,0,.128*width,.038,.109);
      orb(skin,0,neck+.006,0,.07*width,.09,.065);
      const tracing=reading&&child;
      const trace=.5-.5*Math.cos(t*1.9), row=.5+.5*Math.sin(t*.89);
      const nod=reading?-.049+Math.sin(t*.87)*(child?.028:.009):
        observing&&child?.018+Math.sin(t*1.5)*.025:Math.sin(t*.85)*.017;
      const headZ=reading?.055:observing&&child?.035:0;
      const faceX=study?Math.sin(study.look)*.060:tracing?(trace-.5)*.033:partner?(speaking-.5)*.022:0;
      // Keep facial features and hair attached while the child tracks the scroll.
      function headOrb(c,x,y,z,sx,sy,sz){
        orb(c,faceX+x*rig.headX,headY+nod+(study?.gaze||0)*.035+y*rig.headY,headZ+z,sx*rig.headX,sy*rig.headY,sz);
      }
      headOrb(skin,0,0,0,.117,.158,.115);
      headOrb(skin,0,-.075,.018,.091*rig.jaw,.073*rig.jaw,.092);
      headOrb(n.hair,0,.078,-.025,.125,.102,.116);
      headOrb(n.hair,0,.01,-.079,.12,.114,.065);
      if(n.hairStyle==='bun')headOrb(n.hair,0,.10,-.115,.067,.067,.065);
      if(n.hairStyle==='long')for(const s of [-1,1])headOrb(n.hair,s*.10,-.04,-.065,.048,.17,.067);
      for(const s of [-1,1]){
        headOrb(skin,s*.116,-.018,0,.023,.038,.025);
        if(child)headOrb(skin,s*.059,-.041,.059,.048,.040,.045);
        headOrb(sh?0xe0d29a:0x2b211c,s*.046,.012+(tracing?-.008:0),.105,.018*rig.eye,.011*rig.eye,.010);
        headOrb(n.hair,s*.046,.037,.104,.026,.005,.009);
      }
      headOrb(skin,0,-.021,.119,child?.016:.019,child?.021:.028,.024);
      headOrb(0x785349,0,child?-.057:-.069,.107,.036*rig.jaw,.007+speaking*.003,.009);
      if(sh){
        for(const s of [-1,1]){
          part('taper',p.indigo,s*.11,headY-.06,-.005,.059,.27,.078);
          part('tube',p.gold,s*.11,headY-.13,.025,.061,.025,.079);
        }
        orb(p.gold,0,headY+.12,.073,.027,.054,.019);
      }
      for(const s of [-1,1]){
        const x=s*.105*width;
        let knee,ankle;
        if(sit){
          knee=[x,hip-.033,.445/h];ankle=[x,(n.seatFloorY-originY)/h+.075,.515/h];
        }else{
          const step=walking||sparWalk?Math.sin((sparWalk?bout.t*13:walkPhase)+s*Math.PI/2)*(running?.29:child?.125:.16):0;
          const footwork=spar?s*(strike-guard*.5)*.11:0;
          knee=[x,rig.leg*.50,step*.50+(spar?.055+footwork*.55:0)];
          ankle=[x,.075+Math.max(0,step)*.18,step+footwork];
        }
        limb(pants,[x,hip,0],knee,.085*width);
        orb(pants,...knee,.071*width,.075,.071*width);
        limb(pants,knee,ankle,.061*width);
        orb(0x302b28,ankle[0],ankle[1]-.023,ankle[2]+.045,.077*rig.shoe,.052,.139*rig.shoe);
        const start=[s*.227*width,shoulder-.015,0];
        let elbow=[s*.26*width,hip+.19,.025], hand=[s*.24*width,hip+.015+(child?.06:0),.06], finger;
        if(reading){
          elbow=[s*.23*width,hip+.18,.17];hand=[s*.155,hip+.30,.37];
          if(studyHands){
            const anchor=studyHands[s===1?'r':'l'].map(x=>x/h);
            hand=anchor;
            if(s===1&&!study?.gesture){
              finger=anchor;hand=[anchor[0]+.021,anchor[1]+.009,anchor[2]+.026];
            }
          }else if(tracing&&s===1){
            // Glyph path lies on the same tilted scroll plane as the paper.
            const line=.041-.085*row;
            finger=[-.082+.17*trace,hip+.322+line*.796,.382-line*.605];
            hand=[finger[0]+.038,finger[1]-.032,finger[2]+.031];
          }
        }else if(sit){
          elbow=[s*.24*width,hip+.19,.16];hand=[s*.12,hip+.10,.33];
          if(partner&&teen&&s===1){
            elbow=[.235,hip+.19+speaking*.06,.145];
            hand=[.12+speaking*.08,hip+.10+speaking*.23,.33+speaking*.035];
          }
        }else if(spar){
          elbow=[s*.27*width,hip+.27,.12+strike*.12];
          hand=s===1?[s*(.20-.04*strike),hip+.34+strike*.13,.29+strike*.32]:
            [s*.19,hip+.39+guard*.07,.27+guard*.09];
        }else if(observing&&child){
          elbow=[s*.19,hip+.18,.085];hand=[s*.037,hip+.15,.205+Math.sin(t*.94)*.019];
        }else if(talk&&s===1){
          const g=.5+.5*Math.sin(t*2.1);elbow=[.25,hip+.27,.1];hand=[.19+g*.08,hip+.31+g*.15,.20+g*.1];
        }else if(walking){hand[2]=Math.sin(walkPhase-s*Math.PI/2)*(running?.24:.16); if(running)hand[1]=hip+.36;}
        orb(body,...start,.085*rig.arm,.092*rig.arm,.09*rig.arm);
        limb(body,start,elbow,.074*rig.arm);
        orb(body,...elbow,.058*rig.arm,.065*rig.arm,.061*rig.arm);
        limb(skin,elbow,hand,.048*rig.arm);
        orb(skin,...hand,.051*rig.arm,.061*rig.arm,.043*rig.arm);
        if(finger)limb(skin,hand,finger,.016);
        if(spar&&s===1&&(!rehearsal||sh)){
          const end=bout&&!sh
            ?[(hand[0]+.06)*(1-strike),hand[1]+(.35-strike*.20)*(1-strike)+(.97/h-hand[1])*strike,
              (hand[2]+.10)*(1-strike)+(bout.tipDepth/h)*strike]
            :[hand[0]+.06,hand[1]+.35-strike*.20,hand[2]+.10+strike*.35];
          limb(sh?p.bronze:0x826341,hand,end,.027);
          if(sh){
            const curve=[end[0]+.055,end[1]+.07,end[2]+.075];
            const tip=[curve[0]+.09,curve[1]+.015,curve[2]+.055];
            limb(p.gold,end,curve,.032);limb(p.bronze,curve,tip,.024);
          }else orb(0xb69b65,...end,.035,.035,.035);
        }
        if(sh&&s===-1){
          orb(p.gold,hand[0],hand[1],hand[2]+.07,.15,.21,.047);
          orb(p.clay,hand[0],hand[1],hand[2]+.105,.128,.183,.033);
          orb(p.gold,hand[0],hand[1],hand[2]+.14,.038,.038,.027);
        }
      }
      if(reading)stampScroll();
    }
    imported.endFrame();
    for(const [key,mesh] of Object.entries(batches)){
      mesh.count=Math.min(counts[key],mesh.instanceMatrix.count);
      mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }
  function exhibitionInView(name,n,player){
    if(n.zone===name)return true;
    if(!player||Math.hypot(n.x-player.x,n.y-player.y,n.z-player.z)>4.5)return false;
    const pair=(a,b)=>n.zone===a&&name===b||n.zone===b&&name===a;
    return pair('hall','training')&&Math.abs(n.y-16.875)<.24&&Math.abs(n.x+15.48)<1.5&&Math.abs(n.z)<.96
      ||pair('hall','archive')&&Math.abs(n.y-13.175)<.24&&Math.abs(n.x-plan.library.x)<1&&Math.abs(n.z-plan.library.mouthZ)<1.7
      ||pair('archive','library')&&Math.abs(n.y+7)<.24&&Math.abs(n.x-11.10)<1.45&&Math.abs(n.z+.5)<1.14
      ||pair('hall','bedroom')&&Math.abs(n.y-20.625)<.24&&Math.abs(n.x-15.08)<1.25&&Math.abs(n.z)<.92;
  }
  function update(name,time,player,trainingStatus,hidden=false,arena={}){
    const elapsed=Number.isFinite(arena.dt)?arena.dt:0;
    roomTime=time;if(namedEpoch===null)namedEpoch=time;
    updateGateWait(time);
    for(const [name,hitAt] of fireHits)if(time-hitAt>=AMAX_BODY_HIT_SECONDS)fireHits.delete(name);
    if(name==='archive'||name==='infirmary')ensure(name);
    exhibition.update(elapsed,{player:player&&{x:player.x,y:player.y,z:player.z,zone:name},
      blocked:!!(trainingStatus?.challengeActive||trainingStatus?.targetPracticeActive||arena.blocked),
      ready:arena.ready===true});

    if(name!=='hall') pairedReply=null;
    const room=rooms.get(name);
    if(!yasminFirstIndoorChosen&&room&&(name==='library'||name==='training')){
      const plan=plans.get('Yasmin');
      if(plan)plan.offset=firstYasminPhase(name,time,plan.offset);
      yasminFirstIndoorChosen=true;
    }
    const allowed=!!room && !(name==='training' && (arena.isolated||trainingStatus?.challengeActive||trainingStatus?.targetPracticeActive));
    const mina=residentIndex.get('Mina'), minaActive=allowed&&name==='library';
    const minaDistance=minaActive&&player&&!hidden?Math.hypot(player.x-mina.x,player.z-mina.z):Infinity;
    const toCarter=minaActive&&player&&!hidden?Math.atan2(player.x-mina.x,player.z-mina.z)-mina.yaw:0;
    minaCue=minaStudy.update(time,{active:minaActive,distance:minaDistance,look:Math.atan2(Math.sin(toCarter),Math.cos(toCarter))});

    const canPractice=allowed&&name==='training'&&!arena.blocked&&!!player
      &&!['preparing','exhibition'].includes(exhibition.state().phase);
    const near=pair=>canPractice&&!held.has(pair.student.name)&&!exhibition.occupants.has(pair.student.name)
      &&!!imported.loadedActor?.(pair.student.name)&&practiceShabtis.loaded(pair.target.name)
      &&Math.hypot(pair.student.x-player.x,pair.student.z-player.z)<9.4;
    const prior=practiceActive;
    if(practiceActive&&!near(practiceActive))practiceActive=null;
    practiceActive??=practicePairs.filter(near).sort((a,b)=>Math.hypot(a.student.x-player.x,a.student.z-player.z)-Math.hypot(b.student.x-player.x,b.student.z-player.z))[0]??null;
    if(prior!==practiceActive){practiceLastGeneration++;if(prior){prior.combat.reset();prior.frame=null;}}
    if(practiceActive){
       practiceActive.frame=practiceActive.combat.update(elapsed,true,player);
       practiceView??=createPracticeMageView(THREE,room.group,{touch:isTouchDevice,readActor:n=>imported.loadedActor(n),voicePreview});
    }
    practiceView?.update(practiceActive?.frame,practiceActive?.student.name,elapsed,practiceLastGeneration);
    for(const [key,r] of rooms)r.group.visible=key===name&&allowed;
    if(!allowed){directSocial=ambientSocial=null;converse(null,[],null,time);imported.begin();imported.endFrame();currentResidents.clear();visibleCount=0;activeName=name;wasAllowed=false;return;}
    if(!wasAllowed || activeName!==name || time-lastTick>=1/(isTouchDevice?12:20)){
      if(activeName!==name){if(directSocial?.room!==name)directSocial=null;if(ambientSocial?.room!==name)ambientSocial=null;}
      room.people=roster.filter(n=>!held.has(n.name)&&!exhibition.occupants.has(n.name)
        &&!held.has(practiceActors.get(n.name)?.student?.name))
        .map(n=>readPose(n,time)).filter(n=>n&&exhibitionInView(name,n,player));
      for(const moving of exhibition.occupants.values())if(exhibitionInView(name,moving,player))room.people.unshift(moving);

      currentResidents.clear();
      for(const n of room.people){
        if(!n.dialogueItem||n.exhibition)continue;
        if(player&&Math.hypot(n.x-player.x,n.z-player.z)>27)continue;
        const t=time+residentIndex.get(n.name).phase, orbit=t*.65;
        const walking=n.activity==='walk'&&!n.travel;
        const bout=practiceActors.get(n.name)?.frame, approach=bout?.studentAdvance||0;
        if(bout?.mage.hidden)continue;
        n.dialogueItem.position.set(n.x+(walking?Math.sin(orbit)*(n.path||.6):Math.sin(n.yaw)*approach),
          n.activity==='sit'?n.seatFloorY:n.y,n.z+(walking?Math.cos(orbit)*.36:Math.cos(n.yaw)*approach));
        if(bout?.human)n.dialogueItem.position.set(bout.human.x,bout.human.y,bout.human.z);
        n.dialogueItem.zone=name;currentResidents.set(n.name,n);
      }
      converse(name,room.people,player,time);
      drawRoom(room,time,player);lastTick=time;
    }
    activeName=name;wasAllowed=true;
  }
  return {ensure,update,fireHit,reserveResident,getResidentPose,getResidentClass:name=>residentCapabilities(name).classId??residentIndex.get(name)?.mageClass??null,getResidentCapabilities:residentCapabilities,getResidentRoute:route.plan,
    duty:(person,zone)=>!held.has(person)&&!exhibition.occupants.has(person)&&getResidentPose(person)?.zone===zone,
    loadedActor:name=>imported.loadedActor?.(name)??null, exhibitionState:exhibition.state,
    exhibitionRequest:(names,player)=>exhibition.start(player,names),
    getStatus:()=>({
    room:activeName,
    namedIdentities:namedResidents.map(n=>({id:n.id,name:n.name,zone:getResidentPose(n.name)?.zone??null,modelReady:Boolean(imported.loadedActor(n.name)),visible:Boolean(imported.loadedActor(n.name)?.visible)})),
    activePlayerId,
    visible:visibleCount,
    loadedRooms:rooms.size,
    scheduledResidents:plans.size,
    exhibition:exhibition.state(),
    imported:imported.status(),fireReactions:[...fireHits.keys()],
    expression:minaCue?{Mina:{mode:minaCue.mode,row:minaCue.row,gesture:minaCue.gesture,studyTime:minaCue.studyTime}}:{},
    ambientPractice:activeName==='training'&&wasAllowed?practicePairs.map(({student,target,frame})=>({student:student.name,target:target.name,...frame})):[],
    activities:[...currentResidents.values()].map(n=>({name:n.name,activity:n.activity}))
  })};
}
