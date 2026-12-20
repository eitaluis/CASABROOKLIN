import {followFreakFlightCamera,freakCameraOrbit} from './freak-flight-camera.mjs?v=freak-camera-pitch-20261219';
import {FREAK_ROOF_BERTH,FREAK_ROOF_LAUNCH,atRoofBerth,onRoofBoardingLane,roofFlightBounds,roofReturnWaypoints} from './freak-roof-berth.mjs?v=freak-three-deep-pulls-20261219';
import { connectPapyrusCarriage } from './papyrus-carriage-adapter.js?v=freak-three-deep-pulls-20261219';
import { FREAK_TOW_ALTITUDE,MOORING,RIVER_BOUNDS,WALKING_EXIT,atRiverDock,clearBoardingBank,clearWalkingExit,reachedWaypoint,riverReturnWaypoints,sweepRiverAssembly,validateRiverCourse } from './freak-river-course.js?v=freak-three-pull-20261219';

export function createFreakRiverPilot({THREE,character,controller,camera,boat,freak,colliders,toast,canBoardCarter=()=>true,riverBounds=RIVER_BOUNDS,riverSolids=[],spatialSolids=null,roofBerth=false,fixedCamera=()=>false}) {
  const station=roofBerth?FREAK_ROOF_BERTH:MOORING;
  const leaveAt=roofBerth?station.exit:WALKING_EXIT;
  const atStation=roofBerth?atRoofBerth:atRiverDock;
  const stationName=roofBerth?'ninho no telhado':'doca';
  const dryFooting=p=>!colliders.some(c=>p.x+.32>c.minX&&p.x-.32<c.maxX&&p.z+.32>c.minZ&&p.z-.32<c.maxZ&&p.y+1.72>c.minY&&p.y+.06<c.maxY);
  const clearExit=p=>roofBerth?onRoofBoardingLane(p)&&dryFooting(p):clearWalkingExit(p,colliders);
  if(roofBerth)riverBounds=roofFlightBounds(riverBounds);
  let routeLeg=0, tripStarted=false, cameraSet=false, dt=0;
  let returnPath=null, returnStall=0, previewOwns=false, usingView=false;
  let followView=null;
  let flightObstacles=[], towTension=0, riderPitch=0, riderBank=0, wideSkyEdge=false;
  let boarding=null,boardingCamera=null;
  const aimCamera=new THREE.PerspectiveCamera(), boardingLook=new THREE.Vector3();
  const smooth=t=>{t=THREE.MathUtils.clamp(t,0,1);return t*t*(3-2*t);};
  function startBoardingStep(stage){
    stage.part='step';stage.age=0;
    const started=character.startFreakBoardStep?.(()=>{
      if(boarding!==stage)return;
      boarding=null;
      character.model.position.copy(seatPoint);
      return character.sitDown?.()!==true;
    });
    if(!started){stage.part='fallback';stage.duration=.48;}
  }
  const chaseFocus=new THREE.Vector3();
  const target=new THREE.Vector3(), eye=new THREE.Vector3(), cameraAnchor=new THREE.Vector3(), seatPoint=new THREE.Vector3(), forward=new THREE.Vector3();
  const toVector=p=>new THREE.Vector3(p.x,p.y,p.z);
  const distanceToSkyEdge=p=>Math.min(p.x-riverBounds.x[0],riverBounds.x[1]-p.x,p.z-riverBounds.z[0],riverBounds.z[1]-p.z);
  const distanceToBoat=p=>Math.hypot(p.x-MOORING.x,p.z-MOORING.z);
  const towOwner={};
  const onBoardingBank=(p=controller.getPosition())=>controller.zone==='dock'&&
    (roofBerth?onRoofBoardingLane(p)&&dryFooting(p):distanceToBoat(p)<=8.35&&clearBoardingBank(p,colliders));
  const canApproach=()=>!controller.isAirborne&&onBoardingBank();
  const canClaimCarter=()=>canApproach()&&canBoardCarter()&&clearExit(leaveAt);
  const rigReady=()=>typeof freak.canTow==='function'&&typeof freak.beginTow==='function'&&
    typeof freak.setTowPose==='function'&&typeof freak.endTow==='function'&&
    typeof freak.getCarriageTowPoint==='function'&&freak.canTow(towOwner)===true;
  const bridge=connectPapyrusCarriage({
    freakAltitude:FREAK_TOW_ALTITUDE,
    roofDeparture:roofBerth?FREAK_ROOF_LAUNCH:null,
    freakReady:rigReady,
    boatReady:()=>Boolean(boat.boat&&boat.towAnchors.length===2),
    readLaunch(){
      const rider=controller.getPosition();
      return {rider,hull:station,yaw:station.yaw,zone:controller.zone,bounds:riverBounds,
        grounded:!controller.isAirborne&&onBoardingBank(rider)};
    },
    canReachExistingSeat(rider,assembly,zone) {
      return zone==='dock'&&onBoardingBank(rider)&&canClaimCarter();
    },
    sweepHullFreakAndTow: (from,to)=>sweepRiverAssembly(from,to,flightObstacles,riverBounds,spatialSolids),
    validateDockAndReturn: ({hull,yaw},zone)=>zone==='dock'&&atStation(hull,yaw),
    validateWalkingExit: (point,{hull,yaw},zone)=>zone==='dock'&&atStation(hull,yaw)&&clearExit(point),
    readExit:()=>leaveAt,
    readNearbyDock:()=>bridge.snapshot().phase==='flight'&&returnPath&&routeLeg>=returnPath.length?station:null,
    claimCarterAndFreakControls(){
      if(!canBoardCarter()||(!previewOwns&&freak.beginTow(towOwner)!==true))return false;
      const from=character.model.position.clone();
      const duration=character.freakBoardStepDuration||0;
      if(!duration&&!character.sitDown?.()){
        if(!previewOwns)freak.endTow(towOwner);
        return false;
      }
      if(duration){
        const reach=from.clone();
        if(roofBerth){
          // Pilot approaches the aft bench from the ninho's dry south deck.
          reach.set(station.x-Math.sin(station.yaw+Math.PI)*.794,station.y-.035,station.z+1.35);
        }
        const distance=from.distanceTo(reach);
        boarding={from,reach,age:0,duration,walkTime:distance/2.5,part:'walk'};
        if(distance<.10)startBoardingStep(boarding);
      }
      boardingCamera={at:camera.position.clone(),q:camera.quaternion.clone(),age:0,
        duration:Math.max(.88,(boarding?.walkTime??0)+duration)};
      previewOwns=false;
      character.lookAt?.(null);
      controller.setLocked(true);
      routeLeg=0;tripStarted=false;cameraSet=false;returnPath=null;returnStall=0;
      return true;
    },
    restoreCarterAndFreakControls(exit){
      boat.resetRidePose();
      character.model.rotation?.set(0,character.model.rotation.y,0);
      towTension=riderPitch=riderBank=0;wideSkyEdge=false;
      if(boarding)character.stopAction?.();
      boarding=boardingCamera=null;
      freak.endTow(towOwner);
      const escape=exit&&clearExit(exit)?toVector(exit):null;
      if(escape)controller.placeAt(escape,escape.clone().add(new THREE.Vector3(1,0,0)));
      // Never leave a canceled seating callback/control lock behind on teleport.
      if(!character.standFromSeat?.(()=>controller.setLocked(false))) controller.setLocked(false);
      routeLeg=0;tripStarted=false;cameraSet=false;returnPath=null;returnStall=0;
    },
    hasCurrentRoomOwnership:()=>controller.zone==='dock',
    applyExistingTransforms({hull,boatYaw,freak:puller,flightYaw,seat,phase,moored,attitude,wingMotion,wingEffort,launchProgress,forwardSpeed,verticalSpeed}){
      riderPitch=attitude.pitch; riderBank=attitude.bank;
      towTension=attitude.tension;
      boat.applyRidePose(hull,boatYaw,moored,attitude);
      if(boat.getRideSeat)boat.getRideSeat(seatPoint);
      else seatPoint.set(seat.x,seat.y,seat.z);
      if(boarding?.part==='walk'){
        const u=Math.min(1,boarding.age/Math.max(.01,boarding.walkTime));
        character.model.position.copy(boarding.from).lerp(boarding.reach,u);
        if(u>=1)startBoardingStep(boarding);
      }else if(boarding){
        const {reach,age,duration,part}=boarding;
        const u=Math.min(1,age/duration);
        character.model.position.copy(reach).lerp(seatPoint,smooth((u-.08)/.84));
        character.model.position.y=THREE.MathUtils.lerp(reach.y,seatPoint.y,smooth((u-.13)/.66));
        if(u>=1&&part==='fallback'){boarding=null;character.sitDown?.();}
      }else character.model.position.copy(seatPoint);
      const ahead=forward.set(Math.sin(boatYaw),0,Math.cos(boatYaw));
      target.copy(seatPoint).add(ahead);
      if(boarding?.part==='walk'){
        boardingLook.copy(boarding.reach).sub(boarding.from).normalize().add(character.model.position);
        character.faceTarget?.(boardingLook);
      }else if(boarding){
        boardingLook.copy(seatPoint).sub(boarding.reach).setY(0).normalize()
          .lerp(ahead,smooth((boarding.age/boarding.duration-.56)/.44))
          .add(character.model.position);
        character.faceTarget?.(boardingLook);
      }else character.faceTarget?.(target);
      freak.setTowPose(towOwner,{position:puller,yaw:flightYaw,wingMotion:wingMotion??'flap',phase,
        phaseProgress:phase==='takeoff'?(launchProgress??THREE.MathUtils.clamp((hull.y-station.y)/1.25,0,1)):
          phase==='landing'?1-THREE.MathUtils.clamp(Math.hypot(hull.x-station.x,hull.y-station.y,hull.z-station.z)/(roofBerth?5.85:2.35),0,1):null,
        roofTakeoff:roofBerth&&Number.isFinite(launchProgress),
        pitch:attitude.pullerPitch,bank:attitude.pullerBank,effort:wingEffort});
      let view=phase==='flight'&&!returnPath?controller.getActiveFlightView?.():null;
      const fixed=phase==='flight'&&!returnPath&&fixedCamera();
      if(fixed){
        followView=followFreakFlightCamera(followView,{yaw:flightYaw,speed:forwardSpeed,verticalSpeed},dt);
        view=followView;
      }else followView=null;
      if(view){
        chaseFocus.set(hull.x,hull.y,hull.z).lerp(target.set(puller.x,puller.y,puller.z),.48);
        if(!usingView)cameraAnchor.copy(chaseFocus);
        else cameraAnchor.lerp(chaseFocus,1-Math.exp(-8*dt));
        const pose=fixed?freakCameraOrbit(view.pitch):
          {distance:11.4,height:4.1-Math.sin(view.pitch)*2,lookHeight:.85+Math.tan(view.pitch)*5};
        eye.set(cameraAnchor.x+Math.sin(view.yaw)*pose.distance,Math.max(.60,cameraAnchor.y+pose.height),
          cameraAnchor.z+Math.cos(view.yaw)*pose.distance);
        target.set(cameraAnchor.x,cameraAnchor.y+pose.lookHeight,cameraAnchor.z);
        camera.position.copy(eye);
      } else {
        // Off-axis chase remains for embarkation and assisted return.
        eye.set(hull.x+Math.sin(flightYaw)*7.35-Math.cos(flightYaw)*3.4,hull.y+3.95,
          hull.z+Math.cos(flightYaw)*7.35+Math.sin(flightYaw)*3.4);
        if(!boardingCamera){
          if(!cameraSet)camera.position.copy(eye);
          else camera.position.lerp(eye,1-Math.exp(-6*dt));
        }
        target.set(hull.x-Math.sin(flightYaw)*3.3,hull.y+1.72,hull.z-Math.cos(flightYaw)*3.3);
      }
      usingView=Boolean(view);cameraSet=true;
      if(boardingCamera){
        const t=smooth(boardingCamera.age/boardingCamera.duration);
        aimCamera.position.copy(eye);aimCamera.lookAt(target);
        camera.position.copy(boardingCamera.at).lerp(eye,t);
        camera.quaternion.copy(boardingCamera.q).slerp(aimCamera.quaternion,t);
        if(t>=1)boardingCamera=null;
      }else camera.lookAt(target);
    },
    updateTowFromExistingAnchors(){},
    onTransportState(event){
      if(event==='flight'&&roofBerth){toast('Freak avança sozinho. Você controla a direção e a altura. Voltar leva ao ninho.');return;}
      if(event==='flight') toast(riverBounds.manhattan
        ? 'Suba e atravesse o East River para sobrevoar a orla de Manhattan. Voltar leva à doca do Brooklyn.'
        : 'Mova-se e incline a câmera para subir ou descer. Selecione Voltar para atracar.');
      if(event==='docked') toast(roofBerth?'Canoa pousada no ninho. Interaja para desembarcar no convés.':'Canoa atracada. Interaja para desembarcar em terra firme.');
      if(event==='takeoff-obstructed'||event==='landing-obstructed') toast('Passagem obstruída. A canoa mantém a posição segura.');
    }
  });
  const stillTakingSeat=()=>Boolean(boarding)||character.activeActionId==='sit_down';
  function isRiding(){return bridge.snapshot().occupied;}
  function interact(){
    const s=bridge.snapshot();
    if(!s.occupied){
      if(!canApproach())return roofBerth?'Suba ao ninho de Freak e aproxime-se pelo lado da canoa.':'Vá pela margem seca até a corda da canoa, junto ao cabeço de amarração.';
      if(!canClaimCarter())return 'Não é seguro embarcar com uma ação ativa. Fique de pé e encerre a magia.';
      if(!rigReady()){
        const retry=Boolean(freak.nativeStatus?.().error);
        freak.prepareTow?.({retry});
        return retry?'Tentando carregar Freak de novo. O barco continua no ninho.':'A canoa está atracada. Freak ainda não está pronto para rebocá-la.';
      }
      flightObstacles=riverBounds===RIVER_BOUNDS
        ? colliders.filter(c=>c.maxX>=31&&c.minX<=75&&c.maxZ>=15&&c.minZ<=85&&c.minY<=RIVER_BOUNDS.assemblyCeiling)
        : [...colliders,...riverSolids].filter(c=>c.maxX>=riverBounds.x[0]-1&&
          c.minX<=riverBounds.x[1]+1&&c.maxZ>=riverBounds.z[0]-2&&c.minZ<=riverBounds.z[1]+2&&
          c.minY<=(riverBounds.assemblyCeiling??14));
      if(!roofBerth&&!validateRiverCourse(flightObstacles,riverBounds))return 'Trecho obstruído. A canoa permanece atracada.';
      return bridge.interact()?(boarding?'Carter está embarcando. Aguarde antes de decolar.':'Carter se acomoda na canoa. Interaja novamente para decolar.'):'Não é seguro embarcar agora.';
    }
    if(s.phase==='boarded'){
      if(tripStarted)return bridge.interact()?(roofBerth?'Carter desembarcou no convés do ninho.':'Carter desembarcou na margem.'):'Saída bloqueada; Carter permanece na canoa.';
      if(stillTakingSeat())return 'Carter ainda está se acomodando no banco.';
      if(bridge.takeoff()){tripStarted=true;return roofBerth?'Freak salta do ninho, estica os cabos e ergue a canoa.':'Freak estica os cabos; a canoa deixa a água.';}
      tripStarted=true; // A failed launch should offer a dry exit, not trap Carter on board.
      return 'A saída está obstruída. Interaja para desembarcar.';
    }
    if(s.phase==='flight'&&!returnPath){returnPath=roofBerth?roofReturnWaypoints(s.pose,riverBounds):riverReturnWaypoints(s.pose,riverBounds);routeLeg=0;returnStall=0;return 'Freak iniciou o retorno assistido: '+stationName+'.';;}
    return returnPath?('Retorno assistido: '+stationName+'.'):'Freak prepara a canoa para o voo.';
  }
  function update(frameDt,input={}) {
    dt=frameDt;
    let s=bridge.snapshot();
    if(!s.occupied)return s;
    if(boarding)boarding.age+=dt;
    if(boardingCamera)boardingCamera.age+=dt;
    if(s.phase==='flight'&&returnPath&&routeLeg<returnPath.length&&reachedWaypoint(s.pose,returnPath[routeLeg]))routeLeg++;
    if(s.phase==='flight'&&returnPath&&routeLeg>=returnPath.length)bridge.interact();
    const before=s.pose;
    const waypoint=returnPath?.[routeLeg];
    s=bridge.update(dt,waypoint?{waypoint}:returnPath?{hold:true}:{manual:true,...input});
    if(returnPath&&s.phase==='flight'){
      const moved=Math.hypot(s.pose.hull.x-before.hull.x,s.pose.hull.y-before.hull.y,s.pose.hull.z-before.hull.z);
      const turned=Math.abs(Math.sin(s.pose.yaw-before.yaw));
      returnStall=moved>.0001||turned>.0001?0:returnStall+dt;
      if(returnStall>1.6){returnPath=null;toast('Retorno interrompido por uma obstrução. Você voltou a pilotar.');}
    }
    if(s.phase==='flight'&&riverBounds.wideSky&&!returnPath){
      const {freak,hull}=s.pose;
      const edge=Math.min(distanceToSkyEdge(freak),distanceToSkyEdge(hull));
      // Only the true world edge gets a warning. Interior crossings stay open.
      if(edge<37&&!wideSkyEdge){wideSkyEdge=true;toast('Fim da área construída. Vire Freak para continuar explorando.');}
      else if(edge>55)wideSkyEdge=false;
    }
    if(s.occupied){
      character.updateFallback?.(dt,boarding?.part==='walk'?2.5:0);
      const rotation=character.model.rotation;
      if(rotation)rotation.set(riderPitch,rotation.y,-riderBank,'YXZ');
    }
    return s;
  }

  function preview({allowed=true}={}){
    const p=controller.getPosition();
    if(roofBerth){
      if(allowed&&!isRiding()&&controller.zone==='dock'&&p.y>10&&Math.hypot(p.x-station.x,p.z-station.z)<15){boat.prepareHull?.();freak.prepareTow?.();}
      return;
    }
    const nearby=allowed&&!isRiding()&&controller.zone==='dock'&&
      p.x>=21&&p.x<=30.5&&p.z>=30&&p.z<=51&&Math.abs(p.y)<1.6;
    if(!nearby){if(previewOwns){freak.endTow(towOwner);previewOwns=false;}return;}
    boat.prepareHull?.();
    if(!rigReady()){freak.prepareTow?.();return;}
    if(!previewOwns)previewOwns=freak.beginTow(towOwner)===true;
    // Lift the waiting rig above the opaque quay coping, so the player can
    // actually see Freak from dry footing without needing to board first.
    if(previewOwns)freak.setTowPose(towOwner,{
      position:{x:MOORING.x+2.65,y:MOORING.y+3.55,z:MOORING.z+5.15},
      yaw:MOORING.yaw,wingMotion:'flap',phase:'preview'
    });
  }
  function prompt(){
    const s=bridge.snapshot();
    if(s.phase==='boarded')return tripStarted?'E / INTERAGIR · desembarcar':stillTakingSeat()?'Carter está se acomodando no banco.':'E / INTERAGIR · decolar';
    if(s.phase==='flight'&&!returnPath)return 'FREAK · avanço automático · vire para os lados · E / VOLTAR: '+stationName;
    if(s.occupied)return returnPath?('FREAK · retorno assistido: '+stationName):'FREAK · decolando';
    if(!canApproach())return roofBerth?'CANOA DE FREAK · embarque pelo lado no ninho do telhado.':'CANOA DE FREAK · siga pela margem seca até a amarra.';
    if(!canClaimCarter())return 'CANOA DE FREAK · fique de pé e encerre a magia ativa.';
    return rigReady()?'E / INTERAGIR · embarcar na canoa de Freak':
      freak.nativeStatus?.().error?'Freak não carregou. Tente de novo para embarcar.':'Preparando Freak para o voo. Aguarde aqui.';
  }
  const isBoardingAvailable=()=>!isRiding()&&canClaimCarter()&&rigReady();
  const actionLabel=()=>{
    const s=bridge.snapshot();
    if(s.phase==='boarded')return tripStarted?'SAIR':boarding?'EMBARCANDO':stillTakingSeat()?'ACOMODANDO':'DECOLAR';
    if(!canApproach())return null;
    if(!canClaimCarter())return roofBerth?'EMBARCAR':null;
    if(rigReady())return 'EMBARCAR';
    if(!roofBerth)return null;
    return freak.nativeStatus?.().error?'TENTAR DE NOVO':'CARREGANDO FREAK';
  };
  const cancelAtDock = () => bridge.snapshot().phase==='boarded' && bridge.interact();
  const isPreviewing=()=>previewOwns;
  const isManual=()=>bridge.snapshot().phase==='flight'&&!returnPath;
  const refreshTow=()=>{
    const state=bridge.snapshot();
    if(!state.occupied)return;
    boat.setTowEndpoint(freak.getCarriageTowPoint(),towTension);
    boat.updateMagic?.(dt,state.phase,state.launchProgress,state.pose?.attitude.bank??0);
  };
  return {boardingStatus:()=>({part:boarding?.part??null,blend:boardingCamera?smooth(boardingCamera.age/boardingCamera.duration):null,clip:character.activeActionId}),cameraFollow:()=>followView,stationName,isRiding,isManual,isPreviewing,interact,update,preview,prompt,isBoardingAvailable,actionLabel,cancelAtDock,refreshTow,snapshot:bridge.snapshot};
}
