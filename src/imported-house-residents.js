import {dressResident} from './resident-field-uniform.mjs?v=approved-20261227-01';
import {residentIdleMode,idlePhaseSeed} from './natural-idle-policy.mjs?v=approved-20261227-01';
import {trimMobileResidentMaps,canLoadMobileResident,chooseDormantResident} from './ios-resident-memory.mjs?v=approved-20261227-01';
import {createNpcDuelStaff} from './npc-duel-staff.mjs?v=approved-20261227-01';
import {createSoleContact} from './sole-contact.mjs?v=approved-20261227-01';
import {sampleSocialGesture} from './social-personal-motion.mjs?v=approved-20261227-01';
import {AMAX_BODY_HIT_SECONDS} from './resident-chest-hit.mjs?v=approved-20261227-01';
import { createResidentMotionBank } from './resident-locomotion.js?v=approved-20261227-01';
// Approved, resident-specific 3D pilot. Existing schedules, dialogue and props
// remain authoritative. Training residents use the existing drill timings.
const PILOT = {
  Nadia:{file:'nadia.glb',height:1.65,roaming:true,castWardrobe:true,assetVersion:'residents-cast-20261217a'},
  Amir:{file:'amir.glb',height:1.62,roaming:true,castWardrobe:true,assetVersion:'residents-cast-20261217a'},
  Leila:{file:'leila.glb',height:1.61,roaming:true,castWardrobe:true,assetVersion:'residents-cast-20261217a'},
  Ibrahim:{file:'ibrahim.glb',height:1.81,roaming:true,castWardrobe:true,assetVersion:'residents-cast-20261217a'},
  Omar:{file:'omar.glb',height:1.69,roaming:true,castWardrobe:true,assetVersion:'residents-cast-20261217a'},
  Hana:{file:'hana.glb',height:1.64,roaming:true,castWardrobe:true,assetVersion:'residents-cast-20261217a'},
  Salim:{file:'salim.glb',height:1.78,roaming:true,castWardrobe:true,assetVersion:'residents-cast-20261217a'},
  Rami:{file:'rami.glb',height:1.72,roaming:true,castWardrobe:true,assetVersion:'residents-cast-20261217a'},
  Tariq:{file:'tariq.glb',height:1.68,roaming:true,castWardrobe:true,assetVersion:'residents-cast-20261217a',practice:true},
  Zara:{file:'zara.glb',height:1.73,roaming:true,castWardrobe:true,assetVersion:'residents-cast-20261217a',practice:true},
  Farid:{file:'farid.glb',height:1.84,roaming:true,castWardrobe:true,assetVersion:'residents-cast-20261217a'},
  Nabil:{file:'nabil.glb',height:1.61,roaming:true,castWardrobe:true,assetVersion:'residents-cast-20261217a',practice:true},
  Jaz:{room:'infirmary',file:'jaz-bandana.glb',height:1.53,roaming:true,nativeClips:true,assetVersion:'jaz-bandana-20261217d'},
  Yasmin:{room:'library',file:'yasmin.glb',height:1.20},
  Layla:{room:'training',file:'layla.glb',height:1.51},
  Maya:{room:'hall',file:'maya.glb',height:1.68},
  Mina:{room:'library',file:'mina.glb',height:1.22},
  Sami:{room:'hall',file:'child-02.glb',height:1.25},
  Nour:{room:'library',file:'nour.glb',height:1.51},
  Samir:{room:'hall',file:'samir.glb',height:1.55},
};
const RIG = {
  head:['head'],
  lUpper:['lupperarm','leftupperarm','leftarm'], rUpper:['rupperarm','rightupperarm','rightarm'],
  lElbow:['lforearm','leftforearm','leftlowerarm'], rElbow:['rforearm','rightforearm','rightlowerarm'],
  lHand:['lhand','lefthand'], rHand:['rhand','righthand'],
  lHip:['lthigh','leftupleg','leftupperleg'], rHip:['rthigh','rightupleg','rightupperleg'],
  lKnee:['lcalf','leftleg','leftlowerleg'], rKnee:['rcalf','rightleg','rightlowerleg'],
  lFoot:['lfoot','leftfoot'], rFoot:['rfoot','rightfoot'],
  lToe:['ltoe0','lefttoebase','lefttoes'], rToe:['rtoe0','righttoebase','righttoes'],
};
const keyOf=name=>name.toLowerCase().replace(/[^a-z]/g,'').replace(/^(bip|mixamorig|armature)+/,'');

export function createImportedResidents(THREE, isTouchDevice, {assetFetch, loaderFactory, allowMobileMaya = () => true, movementData, exhibitionRig, staffLoad, protectedResidents=()=>new Set(),profileSpecs={},loadProfileSource,allowOptionalWork=()=>true} = {}){
  const enabled=!!loaderFactory||typeof window!=='undefined';
  const entries=new Map();
  const pilot={...PILOT,...profileSpecs};
  const movement=createResidentMotionBank(THREE,movementData?{getData:movementData}:{});
  let inFlight=false, loader=null,lastEvict=-Infinity,evicted=0,evictedBytes=0;
  const now=()=>performance.now();
  const retryDelays=[3000,10000];
  const V=()=>new THREE.Vector3(), Q=()=>new THREE.Quaternion();
  const hipPoint=V(), kneePoint=V(), anklePoint=V(), target=V(), line=V(), pole=V(), bend=V();
  const p=V(), at=V(), end=V(), goal=V(), old=V(), forward=V();
  const shoulderAt=V(),elbowAt=V(),wristAt=V(),armTarget=V(),armLine=V(),armPole=V(),armBend=V();
  const paperAt=V(),wristTarget=V(),fingerAt=V(),adjust=V(),turnQ=Q();
  const axisY=new THREE.Vector3(0,1,0);

  const worldQ=Q(), parentQ=Q(), delta=Q(), headQ=Q();
  const axisX=new THREE.Vector3(1,0,0);
  const load=assetFetch||(async url=>{
    const ctrl=new AbortController();
    const timer=setTimeout(()=>ctrl.abort(),15000);
    try{
      const response=await fetch(url,{signal:ctrl.signal});
      const content=response.ok?await response.arrayBuffer():null;
      return {ok:response.ok,status:response.status,arrayBuffer:()=>content};
    }finally{clearTimeout(timer);}
  });

  function dispose(model){
    const images=new Set(),skeletons=new Set();
    model?.traverse(o=>{
      if(o.isSkinnedMesh&&o.skeleton)skeletons.add(o.skeleton);
      o.geometry?.dispose?.();
      for(const m of (Array.isArray(o.material)?o.material:[o.material])){
        if(!m)continue;
        for(const value of Object.values(m))if(value?.isTexture){if(value.image)images.add(value.image);value.dispose();}
        m.dispose?.();
      }
    });
    for(const skeleton of skeletons)skeleton.dispose?.();
    for(const image of images)try{image.close?.();}catch{}
  }
  const waitForOptionalWork=async()=>{while(!allowOptionalWork())await new Promise(r=>setTimeout(r,125));};
  async function request(name,entry){
    inFlight=true;entry.state='loading';
    entry.attempts=(entry.attempts||0)+1;
    let transient=false;
    const spec=pilot[name];
    let model;
    try{
      if(!loader){
        if(loaderFactory)loader=await loaderFactory();
        else {
          const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
          loader=new GLTFLoader();
        }
      }
      let scene,animations=[];
      if(spec.createSource){
        if(!loadProfileSource)throw Error('Approved character source is unavailable');
        const source=await loadProfileSource(spec.profile,{lowMemory:isTouchDevice});
        scene=source.scene;animations=source.animations??[];entry.runtimeSource=source;
      }else{
        const url=spec.absoluteSource?new URL(spec.absoluteSource,import.meta.url):new URL('../assets/models/house-npcs/' +spec.file+(spec.assetVersion?'?v='+spec.assetVersion:name==='Yasmin'?'?v=yasmin-library-20261211a':name==='Layla'?'?v=layla-routine-20261211a':name==='Maya'?'?v=maya-routine-20261211a':'?v=mixed-npc-pilot-20261211a'),import.meta.url);
        let response;
        try { response=await load(url); }
        catch(error) { transient=true; throw error; }
        if(!response.ok){
          transient=response.status===408||response.status===429||response.status>=500;
          throw Error('GLB HTTP '+response.status);
        }
        await waitForOptionalWork();
        ({scene,animations=[]}=await loader.parseAsync(await response.arrayBuffer(),new URL('.',url).href));
      }
      if(!scene)throw Error('missing scene');
      model=scene;
      // Decoding may finish during a spell; defer the texture resize, clothing
      // preparation and rig attachment until the cast is complete.
      await waitForOptionalWork();
      entry.height=entry.runtimeSource?.height??spec.height;
      if(isTouchDevice)entry.textureBudget=trimMobileResidentMaps(model);
      entry.uniform=await dressResident(THREE,model);
      const byName=new Map(),paperBones={};
      let skinCount=0;
      model.traverse(o=>{
        if(o.isBone){
          byName.set(keyOf(o.name),o);
          if(name==='Mina'||name==='Yasmin'){
            const marker=o.name.toLowerCase().replace(/^bip\d+\s*/,'').replace(/[^a-z0-9]/g,'');
            if(marker==='lfinger1')paperBones.lPaper=o;
            if(marker==='rfinger12')paperBones.rPaper=o;
          }
        }
        if(o.isSkinnedMesh){
          const a=o.geometry?.attributes;
          if(!a?.position?.count||!a.skinWeight||!a.skinIndex||!o.skeleton?.bones?.length)return;
          skinCount++;
          o.castShadow=false;o.receiveShadow=false;
          o.frustumCulled=false; // wrapper is gated by the existing room/distance profiles
        }
      });
      const bones={...paperBones};
      for(const [id,aliases] of Object.entries(RIG)){
        bones[id]=aliases.map(alias=>byName.get(alias)).find(Boolean);
      }
      if(!skinCount||['lUpper','rUpper','lElbow','rElbow','lHand','rHand','lHip','rHip','lKnee','rKnee','lFoot','rFoot'].some(id=>!bones[id])){
        throw Error('invalid skinned humanoid rig');
      }
      // Baked FBX exports are normalized to standing on y=0 and face +Z.
      const group=new THREE.Group();group.name='NPC GLB · '+name;group.visible=false;group.add(model);
      entry.group=group;entry.bones=bones;
      entry.soles=createSoleContact(THREE,group);
      group.getWorldQuaternion(parentQ).invert();
      entry.shoeRest=['l','r'].map(side=>({foot:bones[side+'Foot'],toe:bones[side+'Toe'],
        orientation:parentQ.clone().multiply(bones[side+'Foot'].getWorldQuaternion(new THREE.Quaternion())),
        ankleHeight:group.worldToLocal(bones[side+'Foot'].getWorldPosition(new THREE.Vector3())).y-entry.soles.localMinimum(),
        toeRest:bones[side+'Toe']?.quaternion.clone()}));
      entry.gait=movement.attach(group);
      entry.exhibition=exhibitionRig?.attach(group);
      if(spec.nativeClips){
        const idle=animations.find(clip=>clip.name.toLowerCase()==='idle');
        const walk=animations.find(clip=>clip.name.toLowerCase()==='walk');
        if(!idle||!walk)throw Error('missing NPC idle or walk');
        entry.mixer=new THREE.AnimationMixer(model);
        entry.actions={idle:entry.mixer.clipAction(idle),walk:entry.mixer.clipAction(walk)};
      }
      entry.rest=[...new Set(Object.values(bones).filter(Boolean))].map(b=>[b,b.quaternion.clone()]);
      entry.state='ready';
    }catch(error){
      entry.uniform?.dispose?.();entry.uniform=null;entry.runtimeSource?.dispose?.();entry.runtimeSource=null;
      dispose(model);
      const delay=(transient||Boolean(spec.createSource))&&retryDelays[entry.attempts-1];
      if(delay){
        entry.state='retry';entry.retryAt=now()+delay;
        console.warn('[Moradores] Download temporariamente indisponível para '+name+'; visual provisório mantido.',error.message);
      } else {
        entry.state='fallback';
        console.warn('[Moradores] Sem modelo 3D para '+name+'; visual existente mantido.',error.message);
      }
    }finally{inFlight=false;}
  }

  function aim(group,bone,next,x,y,z){
    if(!bone||!next)return;
    bone.getWorldPosition(at);next.getWorldPosition(end);
    old.subVectors(end,at);
    goal.set(x,y,z);group.localToWorld(goal);forward.subVectors(goal,at);
    if(old.lengthSq()<1e-8||forward.lengthSq()<1e-8)return;
    delta.setFromUnitVectors(old.normalize(),forward.normalize());
    bone.getWorldQuaternion(worldQ);
    bone.parent.getWorldQuaternion(parentQ);
    bone.quaternion.copy(parentQ.invert().multiply(delta).multiply(worldQ));
    bone.updateWorldMatrix(false,true);
  }
  function flatRestFoot(group,rest){
    group.getWorldQuaternion(worldQ);
    rest.foot.parent.getWorldQuaternion(parentQ).invert();
    rest.foot.quaternion.copy(parentQ.multiply(worldQ).multiply(rest.orientation));
    if(rest.toe)rest.toe.quaternion.copy(rest.toeRest);
    rest.foot.updateWorldMatrix(false,true);
  }
  function toeAim(group,foot,toe){
    if(!foot||!toe)return;
    foot.getWorldPosition(p);
    group.worldToLocal(p);
    aim(group,foot,toe,p.x,p.y-.015,p.z+.10);
  }
  function seatedLeg(group,hip,knee,ankle,localFloor,reachForward=.37){
    hip.getWorldPosition(hipPoint);group.worldToLocal(hipPoint);
    knee.getWorldPosition(kneePoint);group.worldToLocal(kneePoint);
    ankle.getWorldPosition(anklePoint);group.worldToLocal(anklePoint);
    const l1=hipPoint.distanceTo(kneePoint),l2=kneePoint.distanceTo(anklePoint);
    if(l1<.01||l2<.01)return;
    target.set(hipPoint.x,localFloor+.075,hipPoint.z+reachForward);
    line.subVectors(target,hipPoint);
    const distance=Math.max(Math.abs(l1-l2)+.001,Math.min(l1+l2-.001,line.length()));
    line.normalize();
    const along=(l1*l1-l2*l2+distance*distance)/(2*distance);
    const off=Math.sqrt(Math.max(0,l1*l1-along*along));
    pole.set(0,0,1).addScaledVector(line,-line.z).normalize();
    bend.copy(hipPoint).addScaledVector(line,along).addScaledVector(pole,off);
    aim(group,hip,knee,bend.x,bend.y,bend.z);
    target.copy(hipPoint).addScaledVector(line,distance);
    aim(group,knee,ankle,target.x,target.y,target.z);
  }
  // Native bodies have different leg lengths from Carter. Keep the exact
  // donor foot's X/Z and knee direction, correcting only sole height in the
  // idle stance. This runs for idle/alert only, never walk, jump, stairs or seat.
  function plantedIdleLeg(group,hip,knee,ankle,rest,localFloor){
    if(!hip||!knee||!ankle||!Number.isFinite(rest.ankleHeight))return;
    hip.getWorldPosition(hipPoint);group.worldToLocal(hipPoint);
    knee.getWorldPosition(kneePoint);group.worldToLocal(kneePoint);
    ankle.getWorldPosition(anklePoint);group.worldToLocal(anklePoint);
    const l1=hipPoint.distanceTo(kneePoint),l2=kneePoint.distanceTo(anklePoint);
    if(l1<.01||l2<.01)return;
    target.copy(anklePoint);target.y=localFloor+rest.ankleHeight;
    if(Math.abs(target.y-anklePoint.y)<.003)return;
    line.subVectors(target,hipPoint);
    const reach=Math.max(Math.abs(l1-l2)+.001,Math.min(l1+l2-.001,line.length()));line.normalize();
    const along=(l1*l1-l2*l2+reach*reach)/(2*reach);
    const off=Math.sqrt(Math.max(0,l1*l1-along*along));
    pole.subVectors(kneePoint,hipPoint).addScaledVector(line,-pole.dot(line));
    if(pole.lengthSq()<1e-6)pole.set(0,0,1).addScaledVector(line,-line.z);
    pole.normalize();bend.copy(hipPoint).addScaledVector(line,along).addScaledVector(pole,off);
    aim(group,hip,knee,bend.x,bend.y,bend.z);
    target.copy(hipPoint).addScaledVector(line,reach);aim(group,knee,ankle,target.x,target.y,target.z);
  }
  function toLocal(group,bone,out){
    bone.getWorldPosition(out);return group.worldToLocal(out);
  }
  function reachPaper(group,upper,elbow,hand,marker,anchor,sign){
    paperAt.fromArray(anchor);wristTarget.copy(paperAt);
    const hasMarker=!!marker;
    for(let attempt=0;attempt<(hasMarker?3:1);attempt++){
      toLocal(group,upper,shoulderAt);toLocal(group,elbow,elbowAt);toLocal(group,hand,wristAt);
      const l1=shoulderAt.distanceTo(elbowAt),l2=elbowAt.distanceTo(wristAt);
      if(l1<.01||l2<.01)break;
      armLine.subVectors(wristTarget,shoulderAt);
      const reach=Math.max(Math.abs(l1-l2)+.001,Math.min(l1+l2-.001,armLine.length()));
      armLine.normalize();
      const along=(l1*l1-l2*l2+reach*reach)/(2*reach);
      const off=Math.sqrt(Math.max(0,l1*l1-along*along));
      armPole.set(sign*.55,-.75,-.12).addScaledVector(armLine,-armPole.dot(armLine)).normalize();
      armBend.copy(shoulderAt).addScaledVector(armLine,along).addScaledVector(armPole,off);
      aim(group,upper,elbow,armBend.x,armBend.y,armBend.z);
      armTarget.copy(shoulderAt).addScaledVector(armLine,reach);
      aim(group,elbow,hand,armTarget.x,armTarget.y,armTarget.z);
      if(hasMarker){
        toLocal(group,hand,wristAt);
        aim(group,hand,marker,wristAt.x-sign*.025,wristAt.y+.023,wristAt.z+.045);
        toLocal(group,marker,fingerAt);
        adjust.subVectors(paperAt,fingerAt);
        wristTarget.addScaledVector(adjust,.89);
      }
    }
    return toLocal(group,marker||hand,fingerAt).distanceTo(paperAt);
  }
  function warmActor(name){
    let entry=entries.get(name);
    if(!entry){entry={state:'idle',seen:false};entries.set(name,entry);}
    entry.lastWanted=now();
    const allowed=enabled&&Boolean(pilot[name])&&(!isTouchDevice||name!=='Maya'||Boolean(allowMobileMaya()));
    if(allowed&&allowOptionalWork()&&!inFlight&&(entry.state==='idle'||(entry.state==='retry'&&now()>=entry.retryAt)))void request(name,entry);
    return entry;
  }
  const socialRow=[],socialAt=V(),socialEnd=V(),socialAxis=V(),socialGoal=V();
  function socialPose(entry,pose){
    const cue=pose.socialCue,source=sampleSocialGesture(cue,socialRow);
    if(!source)return;
    const g=entry.group,b=entry.bones;
    entry.socialRest=[];
    if(cue.mode!=='listen'){
      for(const [side,j] of [['l',0],['r',6]])for(const [before,after,i] of [
        [b[side+'Upper'],b[side+'Elbow'],j],[b[side+'Elbow'],b[side+'Hand'],j+3]]){
        if(!before||!after)continue;
        entry.socialRest.push([before,before.quaternion.clone()]);
        g.worldToLocal(before.getWorldPosition(socialAt));
        g.worldToLocal(after.getWorldPosition(socialEnd));
        const length=socialAt.distanceTo(socialEnd);
        socialAxis.set(socialRow[i],socialRow[i+1],socialRow[i+2]);
        socialGoal.copy(socialAt).addScaledVector(socialAxis,length);
        socialEnd.lerp(socialGoal,cue.weight*(cue.mode==='seat'?.71:.78));
        aim(g,before,after,socialEnd.x,socialEnd.y,socialEnd.z);
      }
    }
    if(b.head?.parent){
      entry.socialRest.push([b.head,b.head.quaternion.clone()]);
      g.getWorldQuaternion(worldQ);forward.copy(axisX).applyQuaternion(worldQ);
      headQ.setFromAxisAngle(forward,THREE.MathUtils.clamp(socialRow[cue.mode==='listen'?0:12],-.43,.43)*cue.weight);
      b.head.getWorldQuaternion(worldQ);b.head.parent.getWorldQuaternion(parentQ);
      b.head.quaternion.copy(parentQ.invert().multiply(headQ).multiply(worldQ));
    }
    entry.contact={...entry.contact,social:source,socialRole:cue.mode,weight:+cue.weight.toFixed(3)};
  }
  function drawModel(room,n,pose){
    if(!enabled)return false;
    const spec=pilot[n.name];
    const moving=['walk','run'].includes(n.activity);
    const sharedTravel=moving&&(n.travel||n.activity==='run');
    if(!spec||(!spec.roaming&&spec.room!==n.zone&&!sharedTravel&&!n.exhibition&&n.zone!=='training')||!(moving||((spec.practice||n.exhibition)?['read','listen','talk','observe','sit','spar']:spec.castWardrobe?['read','listen','talk','observe','sit']:spec.roaming?['read','listen','talk','observe']:['read','listen','talk','sit']).includes(n.activity)))return false;
    const distance=pose.distance;
    if(distance>(n.zone==='training'?27:isTouchDevice?(n.name==='Maya'?5.5:13):17))return false;
    const cached=entries.get(n.name);
    if(isTouchDevice&&spec.createSource&&distance>8&&cached?.state!=='ready')return false;
    if(isTouchDevice&&!canLoadMobileResident(distance,Boolean(n.exhibition||n.bout?.state==='exhibition'),cached?.state==='ready'))return false;
    const entry=warmActor(n.name);
    if(entry.state!=='ready')return false;
    if(!entry.group.parent&&!allowOptionalWork())return false;
    entry.seen=true;entry.contact=null;
    const staffOn=n.bout?.state==='exhibition';
    if(staffOn&&!entry.staff)entry.staff=createNpcDuelStaff(THREE,entry.group,staffLoad?{load:staffLoad}:{});
    entry.staff?.resetPose();entry.staff?.equip(staffOn);
    if(entry.socialRest){for(const [joint,rest] of entry.socialRest)joint.quaternion.copy(rest);entry.socialRest=null;}
    const group=entry.group,b=entry.bones,h=entry.height??spec.height,t=pose.time;
    if(group.parent!==room.group)room.group.add(group);
    group.visible=true;
    group.rotation.x=0;
    if(n.bout?.state==='recovery'&&n.bout.lying){
      entry.gait?.reset();entry.exhibition?.restore();entry.mixer?.stopAllAction();entry.lastAction=null;
      group.position.set(pose.x,pose.y+.79,pose.z);group.rotation.set(-Math.PI/2,pose.yaw,0);
      entry.contact={action:'infirmary-rest'};return true;
    }
    if(n.bout?.state==='exhibition'&&!moving&&entry.exhibition){
      entry.mixer?.stopAllAction();entry.lastAction=null;entry.gait?.reset();
      group.position.set(pose.x,pose.y,pose.z);group.rotation.y=pose.yaw;
      const {motion='ready',motionAge=pose.time}=n.bout;
      if(entry.exhibition.sample(motion,motionAge,{staff:entry.staff?.ready()})){
        // Keep the authored crouch, not the donor's absolute shoe penetration.
        if(['ha-wi','a-max'].includes(motion))group.position.y=pose.y+entry.soles.correction(.6);
        entry.exhibitionUsed=true;entry.contact={action:'exhibition',motion};return true;
      }
    }
    if(entry.exhibitionUsed){entry.exhibition.restore();entry.exhibitionUsed=false;}
    const idleMode=residentIdleMode(n,pose);
    if((moving&&movement.ready()||idleMode&&movement.idleReady())&&entry.gait&&entry.lastAction){entry.mixer?.stopAllAction();entry.lastAction=null;}
    const gait=entry.gait?.draw(idleMode??n.activity,{...pose,idleSeed:idlePhaseSeed(n.name),speed:pose.speed??n.speed,grade:pose.grade??n.grade},h);
    if(gait){
      entry.lastT=t;entry.contact=gait;
      if(idleMode&&!pose.stair){
        // The source mocap keeps its planted stance; compensate only actual
        // shoe geometry for diverse skeleton proportions, not an ankle guess.
        flatRestFoot(group,entry.shoeRest[0]);flatRestFoot(group,entry.shoeRest[1]);
        group.position.y=pose.y+entry.soles.correction(.16);group.updateWorldMatrix(true,true);
        const localFloor=pose.y-group.position.y;
        for(const [i,side] of ['l','r'].entries()){
          plantedIdleLeg(group,b[side+'Hip'],b[side+'Knee'],b[side+'Foot'],entry.shoeRest[i],localFloor);
          flatRestFoot(group,entry.shoeRest[i]);
        }
        group.position.y=pose.y+entry.soles.correction(.16);group.updateWorldMatrix(true,true);
        const ankleErrors=['l','r'].map((side,i)=>b[side+'Foot'].getWorldPosition(new THREE.Vector3()).y-pose.y-entry.shoeRest[i].ankleHeight);
        entry.contact={...gait,soleClearance:+(group.position.y+entry.soles.localMinimum()*group.scale.y-pose.y).toFixed(4),ankleErrors:ankleErrors.map(v=>+v.toFixed(4))};socialPose(entry,pose);
      }
      return true;
    }
    if(entry.mixer){
      const name=moving?'walk':'idle';
      if(name!==entry.lastAction){
        entry.mixer.stopAllAction();
        entry.actions[name].reset().play();
        entry.lastAction=name;
      }
      group.position.set(pose.x,pose.y,pose.z);
      group.rotation.y=pose.yaw;
      entry.mixer.update(entry.lastT===undefined?0:Math.max(0,Math.min(.05, t-entry.lastT)));
      entry.lastT=t;
      entry.contact={action:name};
      if(!moving){socialPose(entry,pose);group.position.y+=entry.soles.correction();}
      return true;
    }
    entry.contact=null;
    const walking=moving,reading=n.activity==='read',talk=n.activity==='talk',sitting=n.activity==='sit';
    const layla=n.name==='Layla'&&talk;
    const phase=t*(walking?6.5:1.6),swing=walking?Math.sin(phase):0;
    group.position.set(pose.x,pose.y+(walking?Math.abs(swing)*.028:0),pose.z);
    group.rotation.y=pose.yaw;
    for(const [joint,q] of entry.rest)joint.quaternion.copy(q);
    group.updateWorldMatrix(true,true);
    if(sitting){
      b.lHip.getWorldPosition(p);group.worldToLocal(p);
      group.position.y+=.105-p.y; // bench anchor is the seat; root of standing GLB is at the feet
      group.updateWorldMatrix(true,true);
    }
    const localFloor=(n.seatFloorY??(pose.y-.485))-group.position.y;
    const maya=sitting&&n.name==='Maya',pairedSeats=maya||pose.pairedMaya;
    const practice=spec.practice&&pose.practice;
    for(const side of ['l','r']){
      const sign=side==='l'?1:-1,step=swing*sign;
      const knee=b[side+'Knee'],foot=b[side+'Foot'];
      if(sitting)seatedLeg(group,b[side+'Hip'],knee,foot,localFloor,.52);
      else if(walking){
        knee.getWorldPosition(p);group.worldToLocal(p);
        const kneeY=p.y;
        aim(group,b[side+'Hip'],knee,p.x,kneeY+Math.max(0,step)*.035,step*.088);
        foot.getWorldPosition(p);group.worldToLocal(p);
        aim(group,knee,foot,p.x,Math.max(.045,p.y+Math.max(0,step)*.029),step*.16);
      }
      if(walking)toeAim(group,foot,b[side+'Toe']);
      else flatRestFoot(group,entry.shoeRest[side==='l'?0:1]);
      const elbow=b[side+'Elbow'],hand=b[side+'Hand'];
      if(reading&&pose.studyHands?.[side]){
        entry.contact??={};
        entry.contact[side]=reachPaper(group,b[side+'Upper'],elbow,hand,b[side+'Paper'],pose.studyHands[side],sign);
      }else if(reading){
        const trace=(.5-.5*Math.cos(t*1.9)),row=.5+.5*Math.sin(t*.89);
        const line=.041-.085*row;
        aim(group,b[side+'Upper'],elbow,sign*.18,h*.58,.095);
        if(side==='r')aim(group,elbow,hand,-.067+.137*trace,pose.paperY+line*.645,pose.paperZ-line*.490);
        else aim(group,elbow,hand,.127,pose.paperY-.015,pose.paperZ-.004);
      }else if(practice){
        const anchor=side==='r'?practice.grip:practice.guardGrip;
        aim(group,b[side+'Upper'],elbow,anchor[0]*1.25,h*.66,.12+practice.strike*.12);
        aim(group,elbow,hand,...anchor);
      }else if(sitting){
        const gesture=side==='r'?(pairedSeats?Math.pow(pose.speaking||0,3):Math.pow(.5+.5*Math.sin(t*1.22),3))*h*.12:0;
        aim(group,b[side+'Upper'],elbow,sign*.185,h*.66+gesture*.45,.11);
        aim(group,elbow,hand,sign*.12,h*(pairedSeats?.68:.56)+gesture,(pairedSeats?.145:.28)+gesture*.25);
      }else{
        const gesture=talk&&side==='r'?(layla?(pose.turnCue||0)*.34:(.5+.5*Math.sin(phase))*h*.13):0;
        aim(group,b[side+'Upper'],elbow,sign*.155,h*.67+gesture*.25,-step*.055);
        aim(group,elbow,hand,sign*(.138+(layla?gesture*.46:0)),h*.48+gesture,-step*.12+gesture*.48);
      }
    }
    if(!walking&&!sitting)group.position.y+=entry.soles.correction();
    if(practice){
      b.rHand.getWorldPosition(p);group.worldToLocal(p);
      pose.staffContact?.(p.toArray());
      entry.contact={action:'spar',grip:p.toArray()};
    }
    if(b.head&&reading){
      // Apply a visual nod around the actor’s lateral axis, not the FBX bone's arbitrary local axes.
      group.getWorldQuaternion(worldQ);
      forward.copy(axisX).applyQuaternion(worldQ);
      const gaze=pose.study?.gaze||0;
      headQ.setFromAxisAngle(forward,.14*(1-gaze)+Math.sin(t*.87)*.045*(1-gaze));
      if(pose.study?.look)headQ.premultiply(turnQ.setFromAxisAngle(axisY,pose.study.look));
      b.head.getWorldQuaternion(worldQ);
      b.head.parent.getWorldQuaternion(parentQ);
      b.head.quaternion.copy(parentQ.invert().multiply(headQ).multiply(worldQ));
    }
    if(b.head&&layla){
      entry.contact={turn:pose.turnCue||0};
      headQ.setFromAxisAngle(axisY,.35*(pose.turnCue||0));
      b.head.getWorldQuaternion(worldQ);b.head.parent.getWorldQuaternion(parentQ);
      b.head.quaternion.copy(parentQ.invert().multiply(headQ).multiply(worldQ));
    }
    if(b.head&&maya){
      entry.contact={speaking:pose.speaking||0,look:.22+(pose.speaking||0)*.22,
        ankles:[b.lFoot.getWorldPosition(p).y,b.rFoot.getWorldPosition(p).y]};
      headQ.setFromAxisAngle(axisY,.22+(pose.speaking||0)*.22);
      b.head.getWorldQuaternion(worldQ);b.head.parent.getWorldQuaternion(parentQ);
      b.head.quaternion.copy(parentQ.invert().multiply(headQ).multiply(worldQ));
    }
    if(!walking&&!reading&&!practice)socialPose(entry,pose);
    return true;
  }
  function draw(room,n,pose){
    const rendered=drawModel(room,n,pose);
    if(!rendered)return rendered;
    const entry=entries.get(n.name);
    if(entry?.staff?.ready())entry.staff.pose(n.bout?.motion??'ready',n.bout?.motionAge??0);
    if(entry?.runtimeSource){const dt=Math.max(0,Math.min(.12,pose.time-(entry.runtimeTime??pose.time)));entry.runtimeTime=pose.time;entry.runtimeSource.update?.(dt,n.activity==='walk'?1:n.activity==='run'?3:0);}
    if(!(pose.fireAge>=0&&pose.fireAge<AMAX_BODY_HIT_SECONDS)||n.bout?.state==='exhibition')return rendered;
    if(!entry?.seen||n.bout?.state==='recovery')return rendered;
    if(entry.exhibition?.sample(n.activity==='sit'?'hit-stomach-seated':'hit-stomach',pose.fireAge)){
      entry.exhibitionUsed=true;entry.contact={action:'hit_stomach',age:pose.fireAge};
    }
    return rendered;
  }
  function begin(){for(const entry of entries.values())entry.seen=false;}
  function endFrame(){
    for(const entry of entries.values())if(entry.group&&!entry.seen){entry.staff?.equip(false);entry.group.visible=false;}
    if(!isTouchDevice||inFlight||now()-lastEvict<1200)return;
    const protectedNames=protectedResidents();
    const dormantExact=[...entries].find(([name,e])=>pilot[name]?.exactIdentity&&e.state==='ready'&&!e.seen&&!e.group?.visible&&!protectedNames.has(name)&&now()-(e.lastWanted??now())>12000)?.[0];
    const name=dormantExact??chooseDormantResident(entries,now(),{protectedNames});
    if(!name)return;
    const entry=entries.get(name);lastEvict=now();entry.staff?.dispose();entry.mixer?.stopAllAction();
    entry.uniform?.dispose?.();entry.uniform=null;entry.runtimeSource?.dispose?.();entry.runtimeSource=null;entry.group.removeFromParent();dispose(entry.group);evicted++;evictedBytes+=entry.textureBudget?.retainedBytes??0;
    entries.delete(name);
  }
  function status(){
    const budgets=[...entries.values()].filter(e=>e.textureBudget).map(e=>e.textureBudget);
    return {decodedTextureBytes:budgets.reduce((n,b)=>n+b.retainedBytes,0),originalTextureBytes:budgets.reduce((n,b)=>n+b.originalBytes,0),evicted,evictedBytes,motion:movement.snapshot(),loaded:[...entries].filter(([,e])=>e.state==='ready').map(([n])=>n),
      active:[...entries].filter(([,e])=>e.group?.visible&&e.seen).map(([n])=>n),
      contact:Object.fromEntries([...entries].filter(([,e])=>e.seen&&e.contact).map(([n,e])=>[n,{...e.contact}])),
      fallback:[...entries].filter(([,e])=>e.state==='fallback').map(([n])=>n)};
  }
  function loadedActor(name){const entry=entries.get(name);return entry?.state==='ready'?entry.group:null;}
  function exhibitionStaffReady(name){const e=entries.get(name);return Boolean(e?.group?.visible&&e?.staff?.ready()&&e?.exhibition);}
  function sampleExhibitionStaff(name,mode,age,position,direction){
    const e=entries.get(name);
    if(!exhibitionStaffReady(name))return null;
    e.staff.resetPose();e.gait?.reset();
    e.group.position.set(position.x,position.y,position.z);
    e.group.rotation.set(0,Math.atan2(direction.x,direction.z),0);
    if(!e.exhibition.sample(mode,age,{staff:true}))return null;
    if(['ha-wi','a-max'].includes(mode))e.group.position.y=position.y+e.soles.correction(.6);
    if(!e.staff.pose(mode,age))return null;
    const tip=e.staff.getMuzzle(new THREE.Vector3());
    return tip&&[tip.x,tip.y,tip.z].every(Number.isFinite)?tip:null;
  }
  return {draw,begin,endFrame,status,loadedActor,warmActor,exhibitionStaffReady,sampleExhibitionStaff};
}
