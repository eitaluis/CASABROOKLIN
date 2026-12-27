import {DUEL_JUMP_PROFILE} from './npc-combat-jump.mjs?v=approved-20261227-01';
import {cameraWalkDistance,shoulderDuelPose,followDuelYaw,shortestYaw,duelMotionResponse,duelAnalogSprint} from './shoulder-camera.mjs?v=approved-20261227-01';
import {stairBelow,stairTravelSpeed} from './stair-gait.mjs?v=approved-20261227-01';
import { limitHorusCamera } from './horus-avatar.js?v=approved-20261227-01';
import { createFreakScreenSteering } from './freak-screen-steering.mjs?v=approved-20261227-01';
import { adjustFalconView } from './falcon-view-controls.mjs?v=approved-20261227-01';

export function createThirdPersonController({ THREE, camera, canvas, character, zones, colliders = [], stairRamps = [], walkablePlatforms = [], walkableCurves = [], zonePortals = [], spiralStair = null, maxJumps=2, onZoneChange }) {
  const keys = new Set();
  const touch = { moveX: 0, moveY: 0, sprint: false };
  const position = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();
  const desiredCamera = new THREE.Vector3();
  const duelFocus=new THREE.Vector3(), duelCamera=new THREE.Vector3(), duelAnchor=new THREE.Vector3(), duelAim=new THREE.Vector3();
  let duelTarget=null, duelBlend=0, duelFocusReady=false;
  let duelYaw=0,duelYawReady=false,duelActive=false;
  function setDuelTarget(target,immediate=false){
    duelTarget=target;
    if(immediate){duelBlend=0;duelFocusReady=false;duelYawReady=false;}
    else if(!target)duelYawReady=false;
  }
  const smoothVelocity = new THREE.Vector3();
  let zoneName = 'dock';
  let cameraYaw = 0;
  let cameraPitch = 0.20;
  let cameraDistance = cameraWalkDistance(window.innerWidth/window.innerHeight);
  window.addEventListener('resize', () => { cameraDistance = cameraWalkDistance(window.innerWidth/window.innerHeight); });
  let pointerLocked = false;
  let controlsLocked = false, castBraced=false, elementalBalance=false,elementalFrozen=false;
  let firstCameraFrame = true;
  let fallbackSpeed = 0;
  let cameraCue = null;
  let airborne = false;
  let jumpCount=0,jumpAge=0;
  const {firstImpulse:jumpImpulse,secondImpulse,gravity:walkGravity}=DUEL_JUMP_PROFILE;
  let verticalVelocity = 0;
  let supportFallSpeed = 0;
  let jumpFloorHeight = 0;
  let cameraShakeRemaining = 0;
  let horusPreviousFov=null;
  const baseFov=()=>horusPreviousFov??camera.fov;
  window.addEventListener('resize',()=>{if(horusPreviousFov!==null)horusPreviousFov=window.innerHeight>window.innerWidth?70:58;});

  // Colisão de primeira passagem: cápsula vertical simplificada contra caixas estáticas.
  // Mantém o teste leve para funcionar também no celular.
  const characterRadius = 0.34;
  // Usa a altura real informada pelo rig Ara, mantendo fallback para avatares sem metadados.
  const characterHeight = Math.max(1.5, character.height || character.ara?.height || 1.72);
  const cameraFocusHeight = characterHeight * 0.56;
  function blockedAt(x, z, baseY) {
    const actorBottom = baseY + 0.08;
    const actorTop = baseY + characterHeight;
    const zone=zones[zoneName];
    const pilotColliders = zone.walkingColliders;
    const sharedCount = colliders.length;
    const obstacleCount = sharedCount + (pilotColliders?.length ?? 0);
    for (let i = 0; i < obstacleCount; i++) {
      const obstacle = i < sharedCount ? colliders[i] : pilotColliders[i - sharedCount];
      // The magical upper library overlaps the dock warehouse coordinates,
      // but not its physical world. Only the archive's authored rails and
      // the threshold assemblies take part while inside that room.
      if(zone.walkingCollisionClass&&obstacle.walkingCollisionClass!==zone.walkingCollisionClass)continue;
      if(obstacle.walkingZones&&!obstacle.walkingZones.includes(zoneName))continue;
      if (actorTop <= obstacle.minY || actorBottom >= obstacle.maxY) continue;
      if (
        x + characterRadius > obstacle.minX &&
        x - characterRadius < obstacle.maxX &&
        z + characterRadius > obstacle.minZ &&
        z - characterRadius < obstacle.maxZ
      ) return true;
    }
    return false;
  }

  function getPosition() {
    return character.human ? character.human.position : character.model.position;
  }

  function getWalkingSurface(x, z, currentY = zones[zoneName].base ?? 0, travelDirection = null) {
    const ramps = stairRamps.filter(item =>
      Math.abs(x - item.centerX) <= item.width * 0.5 &&
      currentY >= item.bottomY - 0.35 && currentY <= item.topY + 0.35 &&
      z >= Math.min(item.startZ, item.endZ) &&
      z <= Math.max(item.startZ, item.endZ) &&
      // A gallery landing can run alongside a different flight at the same X/Z.
      // Join only the adjacent tread, not a ramp that would snap Carter upstairs.
      Math.abs(currentY-(item.bottomY+(item.topY-item.bottomY)*
        THREE.MathUtils.clamp((z-item.startZ)/(item.endZ-item.startZ),0,1)))<=.46
    );
    // Adjacent flights meet on the same landing. When two ramps overlap in X/Z,
    // use the player's travel direction to select the flight that is being entered.
    if(ramps.length && travelDirection && Math.abs(travelDirection.z)>.05) {
      ramps.sort((a,b)=>{
        const aAligned=Math.sign(a.endZ-a.startZ)===Math.sign(travelDirection.z)?0:1;
        const bAligned=Math.sign(b.endZ-b.startZ)===Math.sign(travelDirection.z)?0:1;
        if(aAligned!==bAligned)return aAligned-bAligned;
        const aDist=Math.min(Math.abs(z-a.startZ),Math.abs(z-a.endZ));
        const bDist=Math.min(Math.abs(z-b.startZ),Math.abs(z-b.endZ));
        return aDist-bDist;
      });
    } else if(ramps.length) {
      ramps.sort((a,b)=>{
        const aDist=Math.min(Math.abs(currentY-a.bottomY),Math.abs(currentY-a.topY));
        const bDist=Math.min(Math.abs(currentY-b.bottomY),Math.abs(currentY-b.topY));
        return aDist-bDist;
      });
    }
    const ramp=ramps[0];
    if(ramp) {
      const t=THREE.MathUtils.clamp((z-ramp.startZ)/(ramp.endZ-ramp.startZ),0,1);
      return {
        height:ramp.bottomY+(ramp.topY-ramp.bottomY)*t,
        raised:true
      };
    }

    // A escada exterior é helicoidal. Guardamos a volta mais próxima e preservamos
    // sua continuidade quando Carter já está sobre os degraus.
    // O patamar inferior se sobrepõe em planta ao anel da escada; sem esta prioridade,
    // sua diferença vertical zero vence sempre e mantém Carter preso em y=0,16 m.
    let spiralSurface = null;
    if (spiralStair) {
      const dx = x - spiralStair.centerX;
      const dz = z - spiralStair.centerZ;
      const radius = Math.hypot(dx, dz);
      if (radius >= spiralStair.radius - 0.9 && radius <= spiralStair.radius + 0.9) {
        const rawAngle = Math.atan2(dz, dx);
        let closest = null;
        for (let turn = 0; turn <= 4; turn++) {
          const angle = rawAngle + turn * Math.PI * 2;
          const progress = angle - spiralStair.startAngle;
          if (progress < -0.2 || progress > spiralStair.totalAngle + 0.2) continue;
          const t = THREE.MathUtils.clamp(progress / spiralStair.totalAngle, 0, 1);
          const height = spiralStair.bottomY + (spiralStair.topY - spiralStair.bottomY) * t;
          const difference = Math.abs(height - currentY);
          if (!closest || difference < closest.difference) closest = { height, difference };
        }
        if (closest && closest.difference <= 1.35) {
          spiralSurface = {
            height: closest.height,
            raised: true,
            difference: closest.difference
          };
        }
      }
    }

    // Curved stair paths: project Carter onto each 3D path segment in X/Z.
    // The same sampled path drives the visible treads and the physical walk surface.
    let closestCurve = null;
    for (const curve of walkableCurves) {
      const points = curve.points || [];
      for (let i = 0; i < points.length - 1; i++) {
        const a = points[i], b = points[i + 1];
        const dx = b.x - a.x, dz = b.z - a.z;
        const lengthSq = dx * dx + dz * dz;
        if (lengthSq < 0.0001) continue;
        const t = THREE.MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) / lengthSq, 0, 1);
        const px = a.x + dx * t, pz = a.z + dz * t;
        const distance = Math.hypot(x - px, z - pz);
        if (distance > (curve.width || 2.4) * 0.5 + 0.38) continue;
        const height = a.y + (b.y - a.y) * t;
        const verticalDifference = Math.abs(height - currentY);
        if (verticalDifference > (curve.maxSnapHeight || 1.3)) continue;
        const score = curve.followCenterline
          ? distance*3+verticalDifference*.9
          : verticalDifference*1.8+distance;
        if (!closestCurve || score < closestCurve.score) closestCurve = { height, distance, score };
      }
    }
    if (closestCurve) return { height: closestCurve.height, raised: true };

    const platforms = walkablePlatforms
      .filter(item =>
        x >= item.minX && x <= item.maxX &&
        z >= item.minZ && z <= item.maxZ &&
        item.height <= currentY + 0.24
      )
      .sort((a, b) => Math.abs(a.height - currentY) - Math.abs(b.height - currentY));
    const platformSurface = platforms.length
      ? { height: platforms[0].height, raised: true }
      : null;
    // A diferença de até 42 cm absorve a transição entre os degraus (16,6 cm por
    // passo) e mantém a subida contínua; longe do anel, o patamar continua vencendo.
    if (spiralSurface && spiralSurface.difference <= 0.42) {
      return { height: spiralSurface.height, raised: true };
    }
    if (spiralSurface && platformSurface) {
      return Math.abs(spiralSurface.height - currentY) <= Math.abs(platformSurface.height - currentY)
        ? spiralSurface
        : platformSurface;
    }
    if (spiralSurface) return spiralSurface;
    if (platformSurface) return platformSurface;
    return { height: zones[zoneName].base ?? 0, raised: false };
  }

  function followWalkingSupport(position,surface,dt) {
    // A platform several floors below is a destination for gravity, not a step.
    // Adjacent treads and small seams still transfer support immediately.
    const drop=position.y-surface.height;
    if(drop <= .30 && (supportFallSpeed===0 || drop<=.035)) {
      const landed=supportFallSpeed>0;
      supportFallSpeed=0;
      position.y=surface.height;
      jumpFloorHeight=surface.height;
      if(landed)character.land?.();
      return;
    }
    supportFallSpeed=Math.min(18,supportFallSpeed+walkGravity*dt);
    position.y=Math.max(surface.height,position.y-supportFallSpeed*dt);
    if(position.y<=surface.height){
      supportFallSpeed=0;
      jumpFloorHeight=surface.height;
      character.land?.();
    }
  }

  function focusOnRoof(){
    const p=getPosition();
    cameraCue={
      elapsed:0,duration:1.65,hold:1.35,returnDuration:1.05,
      fromFocus:new THREE.Vector3(p.x,p.y+cameraFocusHeight,p.z),
      roofFocus:new THREE.Vector3(0,22.6,9.2),
      fromYaw:cameraYaw,fromPitch:cameraPitch,fromDistance:cameraDistance,
      roofYaw:0,roofPitch:0.18,roofDistance:9.2
    };
  }

  function teleport(name) {
    const zone = zones[name];
    if (!zone) return false;
    // Trocar de ambiente é uma ação explícita do jogador e não pode ser
    // descartada porque uma animação de inventário/interação bloqueou o movimento.
    controlsLocked = false;elementalBalance=false;elementalFrozen=false;
    keys.clear();
    touch.moveX = 0;
    touch.moveY = 0;
    touch.sprint = false;
    resetJoystick();
    character.resumeLocomotion?.();
    zoneName = name;
    setDuelTarget(null,true);duelActive=false;
    cameraCue = null;
    airborne = false;
    jumpCount=0;jumpAge=0;
    verticalVelocity = 0;
    supportFallSpeed = 0;
    cameraShakeRemaining = 0;
    character.model.position.set(...zone.pos);
    if (character.human) character.human.reset();
    else character.resetFallback?.();
    smoothVelocity.set(0, 0, 0);
    fallbackSpeed = 0;
    cameraYaw = zone.yaw ?? 0;
    cameraPitch = name==='hall' ? -.30 : .24;
    firstCameraFrame = true;
    onZoneChange?.(name, zone);
    return true;
  }

  // Place Carter at a precise interaction anchor (for example, a bench) without
  // changing rooms or rebuilding the approved Ara rig.
  function placeAt(target, facingTarget = null) {
    if (!target || !Number.isFinite(target.x) || !Number.isFinite(target.y) || !Number.isFinite(target.z)) return false;
    character.model.position.set(target.x,target.y,target.z);
    character.model.rotation.x=0;
    character.model.rotation.z=0;
    if(facingTarget) {
      const direction=facingTarget.clone().sub(target).setY(0);
      if(direction.lengthSq()>.0001) {
        direction.normalize();
        cameraYaw=Math.atan2(-direction.x,-direction.z);
        character.faceTarget?.(facingTarget);
      }
    }
    airborne=false;jumpCount=0;jumpAge=0;verticalVelocity=0;supportFallSpeed=0;jumpFloorHeight=target.y;
    smoothVelocity.set(0,0,0);fallbackSpeed=0;cameraCue=null;
    cameraShakeRemaining=0;firstCameraFrame=true;
    return true;
  }

  function capturePointer() {
    if(freakScreen.active)return;
    // Touch look already handles this input. Hybrid tablets may still lock
    // a real mouse when a fresh pointer gesture is present.
    if (window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches) return;
    if (navigator.userActivation?.isActive === false) return;
    if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
      try { canvas.requestPointerLock()?.catch?.(() => {}); }
      catch (error) { console.warn('Pointer lock indisponível:', error); }
    }
  }

  document.addEventListener('pointerlockchange', () => {
    pointerLocked = document.pointerLockElement === canvas;
    const status = document.getElementById('status');
    if (status) status.innerHTML = pointerLocked
      ? 'TERCEIRA PESSOA<br>MOUSE CAPTURADO · ESC PARA LIBERAR'
      : 'TERCEIRA PESSOA<br>CLIQUE NA CENA PARA GIRAR A CÂMERA';
  });

  let falconView = null;
  const freakScreen=createFreakScreenSteering();
  document.addEventListener('mousemove', (event) => {
    if (!pointerLocked||freakScreen.active) return;
    if(falconView){adjustFalconView(falconView,event.movementX,event.movementY,false);return;}
    if(duelTarget)return;
    cameraYaw -= event.movementX * 0.0027;
    cameraPitch = THREE.MathUtils.clamp(cameraPitch + event.movementY * 0.0018, -Math.PI / 2 + 0.01, Math.PI / 2 - 0.01);
  });

  // Em telas sensíveis ao toque, arrastar sobre a cena orbita a câmera sem Pointer Lock.
  let touchLook = null, flightTouchLook=null;
  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' || touchLook || falconView||freakScreen.active) return;
    touchLook = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!touchLook || touchLook.id !== event.pointerId) return;
    if(duelTarget){touchLook.x=event.clientX;touchLook.y=event.clientY;return;}
    const dx = event.clientX - touchLook.x;
    const dy = event.clientY - touchLook.y;
    cameraYaw -= dx * 0.006;
    cameraPitch = THREE.MathUtils.clamp(cameraPitch + dy * 0.004, -Math.PI / 2 + 0.01, Math.PI / 2 - 0.01);
    touchLook.x = event.clientX;
    touchLook.y = event.clientY;
  });
  const releaseTouchLook = (event) => {
    if (touchLook?.id === event.pointerId) touchLook = null;
  };
  canvas.addEventListener('pointerup', releaseTouchLook);
  canvas.addEventListener('pointercancel', releaseTouchLook);
  canvas.addEventListener('lostpointercapture', releaseTouchLook);

  // Safari/Chromium can cancel one of two simultaneous pointer gestures.
  // A native touch ID keeps the right-hand camera independent from the
  // left joystick's pointer capture and continues through HUD boundaries.
  canvas.addEventListener('touchstart',event=>{
    if((!falconView&&!freakScreen.active)||flightTouchLook)return;
    const bounds=canvas.getBoundingClientRect();
    for(const finger of event.changedTouches){
      if(freakScreen.active){
        if(freakScreen.start(finger.identifier,finger.clientX,bounds.width))event.preventDefault();
        break;
      }
      if(finger.clientX < bounds.left+bounds.width*.5)continue;
      flightTouchLook={id:finger.identifier,x:finger.clientX,y:finger.clientY};
      event.preventDefault();
      break;
    }
  },{passive:false});
  window.addEventListener('touchmove',event=>{
    if(freakScreen.active){
      for(const finger of event.changedTouches){
        if(freakScreen.move(finger.identifier,finger.clientX)){event.preventDefault();break;}
      }
      return;
    }
    if(!falconView||!flightTouchLook)return;
    for(const finger of event.changedTouches){
      if(finger.identifier!==flightTouchLook.id)continue;
      adjustFalconView(falconView,finger.clientX-flightTouchLook.x,finger.clientY-flightTouchLook.y);
      flightTouchLook.x=finger.clientX;flightTouchLook.y=finger.clientY;
      event.preventDefault();
      break;
    }
  },{passive:false});
  const releaseFlightTouch=event=>{
    for(const finger of event.changedTouches)freakScreen.release(finger.identifier);
    if(!flightTouchLook)return;
    for(const finger of event.changedTouches){
      if(finger.identifier===flightTouchLook.id){flightTouchLook=null;break;}
    }
  };
  window.addEventListener('touchend',releaseFlightTouch);
  window.addEventListener('touchcancel',releaseFlightTouch);

  canvas.addEventListener('click', () => {
    if (document.getElementById('startscreen')?.classList.contains('hidden')) capturePointer();
  });

  window.addEventListener('wheel', (event) => {
    cameraDistance = THREE.MathUtils.clamp(cameraDistance + Math.sign(event.deltaY) * 0.25, 1.2, 6.5);
  }, { passive: true });

  function startJump() {
    if (controlsLocked || castBraced || elementalFrozen || supportFallSpeed > 0) return false;
    if(airborne){
      // Exactly one second press; do not turn a held key into infinite flight.
      if(maxJumps<2||jumpCount!==1||jumpAge<.12)return false;
      if(!character.jump?.({second:true,nominalAirtime:2*secondImpulse/walkGravity}))return false;
      verticalVelocity=secondImpulse;jumpCount=2;return true;
    }
    const p = getPosition();
    const ground = getWalkingSurface(p.x, p.z, p.y).height;
    if (p.y < ground) p.y = ground;
    const started = character.jump?.({nominalAirtime:2*jumpImpulse/walkGravity});
    if (!started) return false;
    airborne = true;
    jumpCount=1;jumpAge=0;
    verticalVelocity = jumpImpulse;
    jumpFloorHeight = ground;
    return true;
  }

  window.addEventListener('keydown', (event) => {
    if (controlsLocked) {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
      return;
    }
    keys.add(event.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    if (event.code === 'Space' && !event.repeat) startJump();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur',()=>{keys.clear();freakScreen.reset();resetJoystick();});

  // Joystick analógico: direção e intensidade controlam a marcha sem passos digitais.
  const joystick = document.getElementById('joystick');
  const joystickKnob = document.getElementById('joystickKnob');
  let joystickPointer = null;
  function setJoystick(event) {
    if (!joystick || !joystickKnob) return;
    const rect = joystick.getBoundingClientRect();
    const ring = joystick.querySelector('.joystick-ring');
    const ringRect = ring?.getBoundingClientRect() || rect;
    const knobRect = joystickKnob.getBoundingClientRect();
    const radius = Math.max(8, Math.min(ringRect.width, ringRect.height) / 2
      - Math.max(knobRect.width, knobRect.height) / 2 - 3);
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = event.clientX - cx;
    let dy = event.clientY - cy;
    const length = Math.hypot(dx, dy);
    if (length > radius) {
      dx = dx / length * radius;
      dy = dy / length * radius;
    }
    const rawX = dx / radius;
    const rawY = dy / radius;
    const magnitude = Math.hypot(rawX, rawY);
    const deadZone = 0.12;
    const scaled = magnitude <= deadZone ? 0 : (magnitude - deadZone) / (1 - deadZone);
    const factor = magnitude > 0 ? scaled / magnitude : 0;
    touch.moveX = rawX * factor;
    touch.moveY = rawY * factor;
    joystickKnob.style.transform = `translate(${dx}px,${dy}px)`;
  }
  function resetJoystick() {
    joystickPointer = null;
    touch.moveX = 0;
    touch.moveY = 0;
    if (joystickKnob) joystickKnob.style.transform = 'translate(0,0)';
  }
  if (joystick) {
    joystick.addEventListener('pointerdown', event => {
      event.preventDefault();
      joystickPointer = event.pointerId;
      joystick.setPointerCapture?.(event.pointerId);
      setJoystick(event);
    });
    joystick.addEventListener('pointermove', event => {
      if (joystickPointer === event.pointerId) setJoystick(event);
    });
    joystick.addEventListener('pointerup', resetJoystick);
    joystick.addEventListener('pointercancel', resetJoystick);
    joystick.addEventListener('lostpointercapture', resetJoystick);
  }

  document.querySelectorAll('#mobile [data-action]').forEach((button) => {
    const action = button.dataset.action;
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      if (controlsLocked) return;
      if (action === 'run') touch.sprint = true;
      if (action === 'jump') startJump();
      button.setPointerCapture?.(event.pointerId);
    });
    const release = () => { if (action === 'run') touch.sprint = false; };
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
  });

  function inputDirection() {
    if (controlsLocked||castBraced||elementalBalance||elementalFrozen) return { forward: 0, strafe: 0, magnitude: 0, moving: false };
    let forward = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0)
      - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - touch.moveY;
    let strafe = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0)
      - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + touch.moveX;
    const magnitude = Math.hypot(forward, strafe);
    if (magnitude > 1) { forward /= magnitude; strafe /= magnitude; }
    return { forward, strafe, magnitude: Math.min(1, magnitude), moving: magnitude > 0.12 };
  }

  function walkingBoundsAt(p){
    const zone=zones[zoneName],bounds=zone.walkingBounds??zone.bounds;
    const deck=zone.elevatedDockDeck;
    if(!deck||p.y<deck.yMin||p.z<deck.minZ||p.z>deck.maxZ)return bounds;
    return [bounds[0],Math.max(bounds[1],deck.maxX),bounds[2],bounds[3]];
  }
  function limitToZone(pos, direction, stepLength) {
    const bounds=walkingBoundsAt(pos);
    const nextX = pos.x + direction.x * stepLength;
    const nextZ = pos.z + direction.z * stepLength;
    if (nextX < bounds[0] || nextX > bounds[1]) direction.x = 0;
    if (nextZ < bounds[2] || nextZ > bounds[3]) direction.z = 0;
    return direction;
  }

  function update(dt) {
    if(airborne)jumpAge+=dt;
    const input = inputDirection();
    const lockLive=Boolean(duelTarget&&!cameraCue&&zoneName==='training');
    if(lockLive){
      const at=getPosition(),dx=duelTarget.x-at.x,dz=duelTarget.z-at.z;
      if(!duelYawReady){duelYaw=cameraYaw;duelYawReady=true;}
      if(dx*dx+dz*dz>.16){
        const aim=Math.atan2(-dx,-dz);
        duelYaw=followDuelYaw(duelYaw,aim,dt);
        cameraYaw=duelYaw;
      }
    }
    // A câmera fica atrás do Carter; o eixo frontal do personagem aponta para -Z.
    const forward = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
    const right = new THREE.Vector3(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));
    const direction = forward.multiplyScalar(input.forward).add(right.multiplyScalar(input.strafe));
    if (direction.lengthSq() > 0.0001) direction.normalize();

    const injured = character.isInjured === true;
    const keyboardSprint = !injured && (keys.has('ShiftLeft') || keys.has('ShiftRight'));
    // No celular, empurrar o joystick progressivamente para frente aumenta a velocidade.
    // A corrida entra suavemente no trecho final do curso, sem botão separado.
    // Reserve the first 70% of the forward joystick travel for walking.
    // The final 30% progressively blends into a full sprint, giving mobile
    // players a much wider, more controllable walking range.
    const analogSprintBlend = !injured
      ? duelAnalogSprint(duelActive,touch.moveX,touch.moveY)
      : 0;
    const running = !controlsLocked && !injured && (keyboardSprint || touch.sprint || analogSprintBlend > 0.02);
    const injuryMultiplier = Number.isFinite(character.movementMultiplier) ? character.movementMultiplier : 1;
    const characterScale = (Number.isFinite(character.height) ? character.height : 1.75) / 1.78;
    // Keep normal walking below Ara's walk/run blend threshold, so the unarmed
    // sprint clip never bleeds into a regular walk cycle. The unarmed sprint uses
    // Ara's natural run pace; the approved staff sprint keeps its original speed.
    const walkSpeed = 1.5 * characterScale * 0.98;
    const runSpeed = character.isSprintArmed === true ? 4.2 : 3.7 * characterScale;
    const analogSpeed = walkSpeed + (runSpeed - walkSpeed) * analogSprintBlend;
    let speedTarget = input.moving
      ? (keyboardSprint || touch.sprint ? runSpeed : analogSpeed) * input.magnitude * injuryMultiplier
      : 0;
    const currentPosition = getPosition();
    const initialStair=!airborne?stairBelow(currentPosition,direction,stairRamps,walkableCurves):null;
    // Purposeful Shift/touch ascent gets a faster cadence, not the full flat
    // sprint. Descent keeps its old safe cap and support/collision logic.
    if(initialStair){
      const quickAscent=initialStair.grade>0&&(keyboardSprint||touch.sprint);
      // Preserve the validated library's generous centerline stride: its wide
      // curved treads are substantially longer than the Hall's short steps.
      const stepPace=stairTravelSpeed(initialStair,quickAscent);
      const cap=initialStair.id?Math.max(stepPace,walkSpeed*(quickAscent?1.50:1.10)):stepPace;
      speedTarget=Math.min(speedTarget,cap);
    }
    limitToZone(currentPosition, direction, Math.max(speedTarget, 2.25) * dt * 1.35);

    if (character.human) {
      // Resolve X/Z independently so the player can slide alongside furniture and gallery walls.
      if(direction.lengthSq()>0.0001) {
        const dx=direction.x*speedTarget*dt;
        const dz=direction.z*speedTarget*dt;
        const blockedX=Math.abs(dx)>0.00001 && blockedAt(currentPosition.x+dx,currentPosition.z,currentPosition.y);
        const blockedZ=Math.abs(dz)>0.00001 && blockedAt(currentPosition.x,currentPosition.z+dz,currentPosition.y);
        if(blockedX) direction.x=0;
        if(blockedZ) direction.z=0;
        if(direction.lengthSq()>0.0001) direction.normalize();
        else direction.set(0,0,0);
      }
      character.human.targetSpeed=direction.lengthSq()>0.0001?speedTarget:0;
      if(direction.lengthSq()>0.0001) {
        const currentForward=character.human.locomotion.body.state.forward.clone().setY(0).normalize();
        const turn=Math.atan2(
          new THREE.Vector3().crossVectors(currentForward,direction).y,
          currentForward.dot(direction)
        );
        character.human.targetHeading=character.human.heading+turn;
      }
      character.human.update(dt);
      // The Ara rig previously skipped the stair solver used by the fallback avatar.
      // Keep its root aligned with the same ramps, landings and elevated room floors.
      const updated=getPosition();
      const walkingSurface = getWalkingSurface(updated.x, updated.z, airborne ? jumpFloorHeight : updated.y, direction);
      if (airborne) {
        verticalVelocity -= walkGravity * dt;
        updated.y += verticalVelocity * dt;
        if (updated.y <= walkingSurface.height) {
          updated.y = walkingSurface.height;
          airborne = false;
          jumpCount=0;jumpAge=0;
          verticalVelocity = 0;
          jumpFloorHeight = walkingSurface.height;
          character.land?.();
        }
      } else followWalkingSupport(updated,walkingSurface,dt);
    } else {
      const targetVelocity = direction.clone().multiplyScalar(speedTarget);
      const response = duelMotionResponse(duelActive,input.moving);
      smoothVelocity.lerp(targetVelocity, 1 - Math.exp(-response * dt));
      const current = character.model.position;
      const nextX = current.x + smoothVelocity.x * dt;
      const nextZ = current.z + smoothVelocity.z * dt;
      const bounds=walkingBoundsAt(current);

      // Resolver cada eixo separadamente permite deslizar junto à parede em vez de travar diagonalmente.
      if (nextX >= bounds[0] && nextX <= bounds[1] && !blockedAt(nextX, current.z, current.y)) {
        current.x = nextX;
      } else {
        smoothVelocity.x = 0;
      }
      if (nextZ >= bounds[2] && nextZ <= bounds[3] && !blockedAt(current.x, nextZ, current.y)) {
        current.z = nextZ;
      } else {
        smoothVelocity.z = 0;
      }
      // As escadarias laterais elevam o Carter gradualmente até a galeria;
      // fora da plataforma, ele retorna ao piso principal sob gravidade.
      const walkingSurface = getWalkingSurface(current.x, current.z, airborne ? jumpFloorHeight : current.y, direction);
      if (airborne) {
        verticalVelocity -= walkGravity * dt;
        current.y += verticalVelocity * dt;
        if (current.y <= walkingSurface.height) {
          current.y = walkingSurface.height;
          airborne = false;
          jumpCount=0;jumpAge=0;
          verticalVelocity = 0;
          jumpFloorHeight = walkingSurface.height;
          character.land?.();
        }
      } else followWalkingSupport(current,walkingSurface,dt);

      fallbackSpeed = smoothVelocity.length();
      if (direction.lengthSq() > 0.0001) {
        // O modelo Ara começa com rotação PI; o root externo só gira no eixo Y.
        // Não adicionar pitch ou roll ao mudar de direção ou ao correr.
        const headingDirection=lockLive&&smoothVelocity.lengthSq()>.01?smoothVelocity:direction;
        const targetHeading = Math.atan2(-headingDirection.x, -headingDirection.z);
        const yaw = character.model.rotation.y + shortestYaw(character.model.rotation.y,targetHeading)*(1-Math.exp(-(lockLive?13:9.5)*dt));
        character.model.rotation.set(0, yaw, 0);
      } else {
        // Return to the opponent after a lateral run without making the legs slide sideways.
        if(lockLive&&!controlsLocked&&!character.isHaDiDown&&!character.isSitting&&fallbackSpeed<.15){
          const dx=duelTarget.x-current.x,dz=duelTarget.z-current.z;
          if(dx*dx+dz*dz>.16){
            const targetHeading=Math.atan2(-dx,-dz);
            character.model.rotation.y+=shortestYaw(character.model.rotation.y,targetHeading)*(1-Math.exp(-15*dt));
          }
        }
        // Elimina qualquer inclinação residual depois de soltar as teclas.
        character.model.rotation.x = 0;
        character.model.rotation.z = 0;
      }
      // Feet use actual displacement during braking and the actor's actual facing
      // when stopped, so standing on a stair does not blend back to a flat idle.
      const stairDirection=fallbackSpeed>.06?smoothVelocity.clone().setY(0).normalize():(character.getForward?.(new THREE.Vector3())??new THREE.Vector3(0,0,-1).applyQuaternion(character.model.quaternion)).setY(0).normalize();
      const stair=!airborne&&supportFallSpeed===0?stairBelow(current,stairDirection,stairRamps,walkableCurves):null;
      character.updateFallback(dt, fallbackSpeed, stair,{duelActive});
    }

    const p = getPosition();
    // Passagens entre ambientes contíguos preservam a posição do personagem.
    // Os limiares só são avaliados dentro da faixa aberta do portal correspondente.
    for (const portal of zonePortals) {
      if (zoneName !== portal.from || (portal.passable && !portal.passable())) continue;
      if ((portal.minY!=null&&p.y<portal.minY)||(portal.maxY!=null&&p.y>portal.maxY)) continue;
      const axisValue = p[portal.axis];
      if(portal.maxAxis!=null&&axisValue>portal.maxAxis)continue;
      const transverseValue = portal.axis === 'x' ? p.z : p.x;
      const inOpening = transverseValue >= portal.rangeMin && transverseValue <= portal.rangeMax;
      const crossed = portal.direction === 'lt'
        ? axisValue < portal.threshold
        : axisValue > portal.threshold;
      if (inOpening && crossed && zones[portal.to]) {
        const from=zoneName;
        zoneName = portal.to;
        onZoneChange?.(zoneName, zones[zoneName], {from, continuous:portal.continuous===true});
        // Rebind the Ara locomotion after an automatic room transition. The old
        // controller is stopped by resumeLocomotion() before a new one is created.
        if(!portal.continuous)character.resumeLocomotion?.();
        break;
      }
    }
    lookTarget.set(p.x, p.y + cameraFocusHeight, p.z);
    let renderYaw=cameraYaw,renderPitch=cameraPitch,renderDistance=cameraDistance;
    if(cameraCue){
      cameraCue.elapsed+=dt;
      const total=cameraCue.duration+cameraCue.hold+cameraCue.returnDuration;
      if(cameraCue.elapsed<cameraCue.duration){
        const t=THREE.MathUtils.clamp(cameraCue.elapsed/cameraCue.duration,0,1),e=t*t*(3-2*t);
        lookTarget.copy(cameraCue.fromFocus).lerp(cameraCue.roofFocus,e);
        renderYaw=THREE.MathUtils.lerp(cameraCue.fromYaw,cameraCue.roofYaw,e);
        renderPitch=THREE.MathUtils.lerp(cameraCue.fromPitch,cameraCue.roofPitch,e);
        renderDistance=THREE.MathUtils.lerp(cameraCue.fromDistance,cameraCue.roofDistance,e);
      }else if(cameraCue.elapsed<cameraCue.duration+cameraCue.hold){
        lookTarget.copy(cameraCue.roofFocus);
        renderYaw=cameraCue.roofYaw;renderPitch=cameraCue.roofPitch;renderDistance=cameraCue.roofDistance;
      }else if(cameraCue.elapsed<total){
        const t=THREE.MathUtils.clamp((cameraCue.elapsed-cameraCue.duration-cameraCue.hold)/cameraCue.returnDuration,0,1),e=t*t*(3-2*t);
        const home=new THREE.Vector3(p.x,p.y+cameraFocusHeight,p.z);
        lookTarget.copy(cameraCue.roofFocus).lerp(home,e);
        renderYaw=THREE.MathUtils.lerp(cameraCue.roofYaw,cameraCue.fromYaw,e);
        renderPitch=THREE.MathUtils.lerp(cameraCue.roofPitch,cameraCue.fromPitch,e);
        renderDistance=THREE.MathUtils.lerp(cameraCue.roofDistance,cameraCue.fromDistance,e);
      }else{
        cameraCue=null;
      }
    }
    const hVisual=character.horusVisual;
    const monument=zoneName==='dock';
    const monumentPortrait=monument&&camera.aspect<.82&&window.matchMedia('(pointer: coarse)').matches;
    const fit=hVisual?.ready&&!cameraCue?hVisual.fit:0;
    const fitting=fit>.006;
    if(fitting&&horusPreviousFov===null)horusPreviousFov=camera.fov;
    const halfY=(hVisual?.height??0)*(monument?(monumentPortrait?.58:.625):.60), halfX=(hVisual?.width??0)*.61;
    const verticalCoverage=Math.max(halfY,halfX/Math.max(.45,camera.aspect));
    if(fitting){
      const ideal=verticalCoverage / Math.tan(THREE.MathUtils.degToRad(baseFov())*.5)+.66;
      lookTarget.y=THREE.MathUtils.lerp(p.y+cameraFocusHeight,p.y+hVisual.height*(monument?(monumentPortrait?.486:.554):.535),fit);
      renderDistance=THREE.MathUtils.lerp(renderDistance,Math.max(renderDistance,ideal),fit);
      renderPitch=THREE.MathUtils.lerp(renderPitch,monument?Math.asin(THREE.MathUtils.clamp((p.y+hVisual.height*.265-lookTarget.y-.15)/renderDistance,-.94,.94)):-.105,fit);
    }
    const horizontalDistance=renderDistance*Math.cos(renderPitch);
    desiredCamera.set(
      lookTarget.x+Math.sin(renderYaw)*horizontalDistance,
      lookTarget.y+Math.sin(renderPitch)*renderDistance+0.15,
      lookTarget.z+Math.cos(renderYaw)*horizontalDistance
    );
    const duelLive=Boolean(duelTarget&&!cameraCue&&!fitting&&zoneName==='training');
    duelBlend=THREE.MathUtils.damp(duelBlend,duelLive?1:0,duelLive?12:9,dt);
    if(duelLive){
      if(!duelFocusReady){duelFocus.copy(duelTarget);duelFocus.y+=1.13;duelFocusReady=true;}
      else {const k=1-Math.exp(-20*dt);duelFocus.x+=(duelTarget.x-duelFocus.x)*k;duelFocus.z+=(duelTarget.z-duelFocus.z)*k;
       duelFocus.y+=(duelTarget.y+1.13-duelFocus.y)*k;}
    }else if(duelBlend<.008){duelFocusReady=false;}
    const shoulder=duelFocusReady&&duelBlend>.008&&!cameraCue&&!fitting&&zoneName==='training'?
      shoulderDuelPose(p,duelFocus,{aspect:camera.aspect,zoom:cameraDistance,yaw:duelYaw,groundY:airborne?jumpFloorHeight:p.y}):null;
    if(shoulder){
      const {camera:shot,focus,pivot}=shoulder;
      duelCamera.set(shot.x,shot.y,shot.z);
      duelAim.set(focus.x,focus.y,focus.z);
      duelAnchor.set(pivot.x,pivot.y,pivot.z);
      desiredCamera.lerp(duelCamera,duelBlend);
      lookTarget.lerp(duelAim,duelBlend);
    }
    const floorY = getWalkingSurface(p.x, p.z, airborne ? jumpFloorHeight : p.y).height;
    desiredCamera.y = Math.max(desiredCamera.y, floorY + 0.28);
    if(fitting)limitHorusCamera(lookTarget,desiredCamera,zoneName,zones,colliders,walkablePlatforms,p.y);
    if (firstCameraFrame) {
      camera.position.copy(desiredCamera);
      firstCameraFrame = false;
    } else {
      camera.position.lerp(desiredCamera, 1 - Math.exp(-(duelLive?13:8.5) * dt));
    }
    // Impacto: micro-tremor curto, amortecido e independente da simulação física.
    if (cameraShakeRemaining > 0) {
      cameraShakeRemaining = Math.max(0, cameraShakeRemaining - dt);
      const strength = 0.15 * (cameraShakeRemaining / 0.42);
      const phase = (0.42 - cameraShakeRemaining) * 58;
      camera.position.x += Math.sin(phase * 1.7) * strength;
      camera.position.y += Math.cos(phase * 2.1) * strength * 0.62;
      camera.position.z += Math.sin(phase * 1.3) * strength * 0.35;
    }
    // O clamp final elimina qualquer passagem da câmera pelo piso durante o smoothing.
    camera.position.y = Math.max(camera.position.y, floorY + 0.28);
    if(fitting){
      limitHorusCamera(lookTarget,camera.position,zoneName,zones,colliders,walkablePlatforms,p.y);
      const available=Math.max(.22,camera.position.distanceTo(lookTarget)-.28);
      const needed=THREE.MathUtils.radToDeg(2*Math.atan(verticalCoverage/available));
      const fov=THREE.MathUtils.lerp(baseFov(),THREE.MathUtils.clamp(needed,baseFov(),86),fit);
      camera.fov=THREE.MathUtils.damp(camera.fov,fov,8.1,dt);
      camera.updateProjectionMatrix();
    }else if(horusPreviousFov!==null){
      camera.fov=THREE.MathUtils.damp(camera.fov,horusPreviousFov,8.1,dt);
      if(Math.abs(camera.fov-horusPreviousFov)<.1){camera.fov=horusPreviousFov;horusPreviousFov=null;}
      camera.updateProjectionMatrix();
    }
    if(shoulder) {
      limitHorusCamera(duelAnchor,camera.position,zoneName,zones,colliders,walkablePlatforms,p.y);
      camera.position.y=Math.max(camera.position.y,floorY+.28);
    }
    camera.lookAt(lookTarget);
    return { position: p, speed: character.human ? character.human.speed : fallbackSpeed, zone: zoneName };
  }

  function setLocked(locked,{haltMomentum=false}={}) {
    controlsLocked = Boolean(locked);
    if (controlsLocked) {
      if(haltMomentum){smoothVelocity.set(0,0,0);fallbackSpeed=0;}
      keys.clear();
      touch.moveX = 0;
      touch.moveY = 0;
      touch.sprint = false;
      resetJoystick();
    }
  }

  return {
    update,
    teleport,
    placeAt,
    setLocked,
    clearUiInputs(){keys.clear();touch.sprint=false;resetJoystick();smoothVelocity.set(0,0,0);},
    setDuelTarget,
    setDuelActive(active){duelActive=Boolean(active);},
    get hasDuelTarget(){return Boolean(duelTarget&&zoneName==='training');},
    getDuelForward(){
      if(!duelTarget||zoneName!=='training')return null;
      const direction=duelTarget.clone().sub(getPosition()).setY(0);
      return direction.lengthSq()>.025?direction.normalize():null;
    },
    faceDuelTarget(){
      if(!duelTarget||zoneName!=='training'||controlsLocked||character.isHaDiDown)return false;
      character.faceTarget?.(duelTarget);return true;
    },
    setCastBraced(on){
      const next=Boolean(on);
      if(next&&!castBraced){smoothVelocity.set(0,0,0);fallbackSpeed=0;}
      castBraced=next;
    },
    capturePointer,
    getPosition,
    setElementalBalance(active){elementalBalance=Boolean(active);},
    setElementalFrozen(active){elementalFrozen=Boolean(active);},
    sampleMovementStick() { return {forward:-touch.moveY,turn:touch.moveX}; },
    setFalconView(active,initialYaw=cameraYaw) { touchLook=null;flightTouchLook=null;falconView=active?{yaw:initialYaw,pitch:0}:null; },
    setFreakScreenSteering(active){touchLook=null;flightTouchLook=null;resetJoystick();freakScreen.enable(active);},
    getFreakScreenSteer(){return freakScreen.value;},
    getActiveFlightView() { return falconView; },
    getFalconView() { return falconView || {yaw:cameraYaw,pitch:0}; },
    focusOnRoof,
    triggerHit() {
      cameraShakeRemaining = 0.42;
    },
    getForward() {
      return new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
    },
    get zone() { return zoneName; },
    get isAirborne() { return airborne; },
    get jumpStatus(){return {airborne,remaining:Math.max(0,maxJumps-jumpCount),maximum:maxJumps,stage:jumpCount};},
    get hasGroundContact() { return !airborne && supportFallSpeed===0; },
    get pointerLocked() { return pointerLocked; }
  };
}
