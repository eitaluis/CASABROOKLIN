import {createFreakCarriage} from './freak-carriage.js?v=flight-speed-hull-wave-20261219';

// Local-only wiring seam for existing boat, Freak and Carter controllers.
// Nothing is rendered by this adapter; apply() is supplied by the eventual game.
// Board only once existing rig is ready and can be staged beside the current craft.
// readLaunch() provides the authored dock hull pose, original assembly bounds and
// real grounded rider state; host.prepare() must not reposition the world if invalid.
export function connectPapyrusCarriage(host){
  const core=createFreakCarriage({
    freakAltitude:host.freakAltitude ?? 0,
    roofDeparture:host.roofDeparture??null,
    isReady:()=>host.freakReady() && host.boatReady(),
    canBoard:(rider,assembly,zone)=>host.canReachExistingSeat(rider,assembly,zone),
    sweep:(from,to,zone,phase)=>host.sweepHullFreakAndTow(from,to,zone,phase),
    canDock:(assembly,zone)=>host.validateDockAndReturn(assembly,zone),
    canExit:(point,assembly,zone)=>host.validateWalkingExit(point,assembly,zone),
  });
  let active=false, snapshot=core.snapshot();
  function apply(s){
    snapshot=s;
    if(!active||!s.pose)return;
    const {hull,freak,yaw,pullerYaw=yaw,attitude}=s.pose;
    // Existing canoe's tow eyes are at local +Z, unlike controller heading -Z.
    // Carter's passenger pose uses the existing aft seat (canoe local z=-1.25).
    const boatYaw=yaw+Math.PI;
    const seat={
      x:hull.x+Math.sin(boatYaw)*-1.25,y:hull.y+.65,z:hull.z+Math.cos(boatYaw)*-1.25
    };
    host.applyExistingTransforms({hull,boatYaw,freak,flightYaw:pullerYaw,seat,phase:s.phase,attitude,
      moored:s.moored,wingMotion:s.wingMotion,wingEffort:s.wingEffort,launchProgress:s.launchProgress});
    host.updateTowFromExistingAnchors({phase:s.phase});
  }
  function interact(){
    if(!active){
      const context=host.readLaunch();
      if(!context||!core.board(context))return false;
      // Host captures previous interaction/follow and camera states & avoids double updates.
      // If taking those controls is not safe, leave all gameplay unchanged.
      if(host.claimCarterAndFreakControls()!==true){core.reset();return false;}
      active=true;apply(core.snapshot());return true;
    }
    if(snapshot.phase==='boarded'){
      const exit=host.readExit(snapshot.pose);
      if(!exit||!core.leave(exit))return false;
      const leave=core.drainEvents().find(e=>e?.type==='leave');
      active=false;snapshot=core.snapshot();host.restoreCarterAndFreakControls(leave.position);
      return true;
    }
    if(snapshot.phase==='flight'){
      const nearbyDock=host.readNearbyDock(snapshot.pose);
      return !!nearbyDock&&core.land(nearbyDock,nearbyDock.yaw);
    }
    return false;
  }
  function takeoff(){
    if(!active||!core.takeoff())return false;
    apply(core.snapshot());return true;
  }
  function update(dt,input){
    if(!active)return snapshot;
    if(!host.hasCurrentRoomOwnership()){
      // The game placed Carter at a safe spawn on this route/death transition.
      abortAfterHostRespawn();return snapshot;
    }
    apply(core.update(dt,input));
    for(const event of core.drainEvents())host.onTransportState?.(event,snapshot);
    return snapshot;
  }
  function abortAfterHostRespawn(){
    if(active)host.restoreCarterAndFreakControls(null);
    active=false;core.reset();snapshot=core.snapshot();
  }
  return {interact,takeoff,update,snapshot:()=>snapshot,abortAfterHostRespawn};
}
