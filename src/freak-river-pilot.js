import { connectPapyrusCarriage } from './papyrus-carriage-adapter.js?v=freak-river-20261211a';
import { FREAK_TOW_ALTITUDE,MOORING,RIVER_BOUNDS,RIVER_ROUTE,WALKING_EXIT,atDryExit,atRiverDock,clearWalkingExit,reachedWaypoint,sweepRiverAssembly,validateRiverCourse } from './freak-river-course.js?v=freak-river-20261211a';

export function createFreakRiverPilot({THREE,character,controller,camera,boat,freak,colliders,toast,canBoardCarter=()=>true}) {
  let routeLeg=0, tripStarted=false, cameraSet=false, dt=0;
  let flightObstacles=[];
  const target=new THREE.Vector3(), eye=new THREE.Vector3(), seatPoint=new THREE.Vector3(), forward=new THREE.Vector3();
  const toVector=p=>new THREE.Vector3(p.x,p.y,p.z);
  const distanceToBoat=p=>Math.hypot(p.x-MOORING.x,p.z-MOORING.z);
  const towOwner={};
  const rigReady=()=>typeof freak.canTow==='function'&&typeof freak.beginTow==='function'&&
    typeof freak.setTowPose==='function'&&typeof freak.endTow==='function'&&
    typeof freak.getCarriageTowPoint==='function'&&freak.canTow(towOwner)===true;
  const bridge=connectPapyrusCarriage({
    freakAltitude:FREAK_TOW_ALTITUDE,
    freakReady:rigReady,
    boatReady:()=>Boolean(boat.boat&&boat.towAnchors.length===2),
    readLaunch(){
      const rider=controller.getPosition();
      return {rider,hull:MOORING,yaw:MOORING.yaw,zone:controller.zone,bounds:RIVER_BOUNDS,
        grounded:!controller.isAirborne&&atDryExit(rider)};
    },
    canReachExistingSeat(rider,assembly,zone) {
      return zone==='dock'&&atDryExit(rider)&&distanceToBoat(rider)<=8.35&&
        canBoardCarter()&&clearWalkingExit(WALKING_EXIT,colliders);
    },
    sweepHullFreakAndTow: (from,to)=>sweepRiverAssembly(from,to,flightObstacles),
    validateDockAndReturn: ({hull,yaw},zone)=>zone==='dock'&&atRiverDock(hull,yaw),
    validateWalkingExit: (point,{hull,yaw},zone)=>zone==='dock'&&atRiverDock(hull,yaw)&&clearWalkingExit(point,colliders),
    readExit:()=>WALKING_EXIT,
    readNearbyDock:()=>bridge.snapshot().phase==='flight'&&routeLeg>=RIVER_ROUTE.length?MOORING:null,
    claimCarterAndFreakControls(){
      if(!canBoardCarter()||freak.beginTow(towOwner)!==true)return false;
      if(!character.sitDown?.()){freak.endTow(towOwner);return false;}
      character.lookAt?.(null);
      controller.setLocked(true);
      routeLeg=0;tripStarted=false;cameraSet=false;
      return true;
    },
    restoreCarterAndFreakControls(exit){
      boat.resetRidePose();
      freak.endTow(towOwner);
      const escape=exit&&clearWalkingExit(exit,colliders)?toVector(exit):null;
      if(escape)controller.placeAt(escape,escape.clone().add(new THREE.Vector3(1,0,0)));
      // Never leave a canceled seating callback/control lock behind on teleport.
      if(!character.standFromSeat?.(()=>controller.setLocked(false))) controller.setLocked(false);
      routeLeg=0;tripStarted=false;cameraSet=false;
    },
    hasCurrentRoomOwnership:()=>controller.zone==='dock',
    applyExistingTransforms({hull,boatYaw,freak:puller,flightYaw,seat,moored,wingMotion}){
      boat.applyRidePose(hull,boatYaw,moored);
      seatPoint.set(seat.x,seat.y,seat.z);
      character.model.position.copy(seatPoint);
      target.copy(seatPoint).add(forward.set(-Math.sin(flightYaw),0,-Math.cos(flightYaw)));
      character.faceTarget?.(target);
      freak.setTowPose(towOwner,{position:puller,yaw:flightYaw,wingMotion:wingMotion??'flap'});
      eye.set(hull.x+Math.sin(flightYaw)*7.8,hull.y+4.25,hull.z+Math.cos(flightYaw)*7.8);
      if(!cameraSet){camera.position.copy(eye);cameraSet=true;}
      else camera.position.lerp(eye,1-Math.exp(-6*dt));
      target.set(hull.x-Math.sin(flightYaw)*2.8,hull.y+1.5,hull.z-Math.cos(flightYaw)*2.8);
      camera.lookAt(target);
    },
    updateTowFromExistingAnchors(){},
    onTransportState(event){
      if(event==='flight') toast('Freak segue sobre o East River. A canoa volta ao atracadouro pela mesma margem.');
      if(event==='docked') toast('Canoa atracada. Interaja para desembarcar em terra firme.');
      if(event==='takeoff-obstructed'||event==='landing-obstructed') toast('Passagem obstruída. A canoa mantém a posição segura.');
    }
  });
  function isRiding(){return bridge.snapshot().occupied;}
  function interact(){
    const s=bridge.snapshot();
    if(!s.occupied){
      if(controller.zone!=='dock'||!atDryExit(controller.getPosition()))return 'Aproxime-se da margem pelo lado seco, junto ao cabeço de amarração.';
      if(!rigReady()){freak.prepareTow?.();return 'A canoa está atracada. Freak ainda não está pronto para rebocá-la.';}
      flightObstacles=colliders.filter(c=>c.maxX>=31&&c.minX<=75&&c.maxZ>=15&&c.minZ<=85&&c.minY<=14);
      if(!validateRiverCourse(flightObstacles))return 'Trecho obstruído. A canoa permanece atracada.';
      return bridge.interact()?'Carter se acomoda na canoa. Interaja novamente para decolar.':'Não é seguro embarcar agora.';
    }
    if(s.phase==='boarded'){
      if(tripStarted)return bridge.interact()?'Carter desembarcou na margem.':'Saída bloqueada; Carter permanece na canoa.';
      if(bridge.takeoff()){tripStarted=true;return 'Freak estica os cabos; a canoa deixa a água.';}
      tripStarted=true; // A failed launch should offer a dry exit, not trap Carter on board.
      return 'A saída está obstruída. Interaja para desembarcar.';
    }
    return 'Freak mantém o curso e retorna à margem do Brooklyn.';
  }
  function update(frameDt){
    dt=frameDt;
    let s=bridge.snapshot();
    if(!s.occupied)return s;
    if(s.phase==='flight'&&routeLeg<RIVER_ROUTE.length&&reachedWaypoint(s.pose,RIVER_ROUTE[routeLeg]))routeLeg++;
    if(s.phase==='flight'&&routeLeg>=RIVER_ROUTE.length)bridge.interact();
    s=bridge.update(dt,{waypoint:RIVER_ROUTE[routeLeg]});
    if(s.occupied)character.updateFallback?.(dt,0);
    return s;
  }
  function prompt(){
    const s=bridge.snapshot();
    if(s.phase==='boarded')return tripStarted?'E / INTERAGIR · desembarcar':'E / INTERAGIR · decolar';
    if(s.occupied)return 'FREAK · sobrevoo do East River e retorno à margem';
    return rigReady()?'E / INTERAGIR · embarcar na canoa de Freak':'E / INTERAGIR · examinar barco de Freak';
  }
  const cancelAtDock = () => bridge.snapshot().phase==='boarded' && bridge.interact();
  const refreshTow = () => { if (isRiding()) boat.setTowEndpoint(freak.getCarriageTowPoint()); };
  return {isRiding,interact,update,prompt,cancelAtDock,refreshTow,snapshot:bridge.snapshot};
}
