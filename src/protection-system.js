import {createFrontWardVisual,isWithinFrontWard} from './ward-field.mjs?v=ward-gold-hex-20261217';
import * as THREE from 'three';
import { createQuickWardClock, QUICK_WARD } from './quick-ward-clock.mjs?v=ndah-snap-20261211a';

// N’dah: brief front-only guard. The angular amber sector is a gameplay visual, not a canon description.
export function createProtectionSystem({
  THREE: Three = THREE, scene, character, controller, camera,
  canSpendEnergy = () => true, spendEnergy = () => true,
  energyCost = QUICK_WARD.energyCost, duration = QUICK_WARD.windowMs / 1000,
  now = () => performance.now()
}) {
  const heightScale = (character.height || 1.75) / 1.75;
  const rules = { ...QUICK_WARD, energyCost, windowMs: duration * 1000 };
  const clock = createQuickWardClock({ now, canSpend:canSpendEnergy, spend:spendEnergy, rules });
  let presented=false, usingBash=false;
  let hitAt=-Infinity,contactAngle=NaN,contactHeight=0;
  const root = new Three.Group();
  root.name = 'CarterQuickFrontProtection';
  root.visible = false;
  scene.add(root);

  // V2: meia presa achatada, curva e gravada. Relevo original inspirado
  // em varinhas apotropaicas; não reproduz nem declara hieróglifos canônicos.
  const wand = new Three.Group();
  wand.name = 'CarterApotropaicIvoryWandV2';
  wand.visible = false;
  scene.add(wand);
  const wandModel = new Three.Group();
  wandModel.position.y = 0.16 * heightScale;
  wand.add(wandModel);

  const ivory = new Three.MeshStandardMaterial({ color: 0xd9cdae, roughness: 0.82, metalness: 0 });
  const ivoryEdge = new Three.MeshStandardMaterial({ color: 0xb7a985, roughness: 0.9, metalness: 0 });
  const engraved = new Three.MeshStandardMaterial({ color: 0x928467, roughness: 0.92, metalness: 0 });

  const tuskShape = new Three.Shape();
  tuskShape.moveTo(-0.038, -0.16);
  tuskShape.quadraticCurveTo(-0.082, -0.035, -0.035, 0.095);
  tuskShape.quadraticCurveTo(0.015, 0.205, 0.145, 0.205);
  tuskShape.quadraticCurveTo(0.094, 0.12, 0.075, 0.035);
  tuskShape.quadraticCurveTo(0.052, -0.075, 0.035, -0.16);
  tuskShape.quadraticCurveTo(-0.002, -0.183, -0.038, -0.16);
  const tuskGeometry = new Three.ExtrudeGeometry(tuskShape, {
    depth: 0.022, bevelEnabled: true, bevelSegments: 3,
    bevelSize: 0.006, bevelThickness: 0.005, curveSegments: 20
  });
  const tuskMesh = new Three.Mesh(tuskGeometry, [ivory, ivoryEdge]);
  tuskMesh.name = 'FlattenedCurvedHippoIvoryHalfTusk';
  tuskMesh.position.z = -0.011;
  tuskMesh.castShadow = true;
  wandModel.add(tuskMesh);

  const wandEngravingGeometries = [];
  function addEngraving(points, radius = 0.0015) {
    const curve = new Three.CatmullRomCurve3(points.map(([x, y]) => new Three.Vector3(x, y, 0.013)));
    const geometry = new Three.TubeGeometry(curve, 22, radius, 5, false);
    const mesh = new Three.Mesh(geometry, engraved);
    mesh.name = 'IncisedProtectiveMotif';
    wandModel.add(mesh);
    wandEngravingGeometries.push(geometry);
  }
  addEngraving([[-0.022, -0.105], [-0.004, -0.065], [0.025, -0.035], [0.045, 0.005]]);
  addEngraving([[0.045, 0.005], [0.063, 0.048], [0.092, 0.078], [0.119, 0.105]]);
  addEngraving([[-0.015, 0.045], [0.014, 0.07], [0.045, 0.083], [0.074, 0.105]]);
  addEngraving([[0.019, -0.105], [0.032, -0.072], [0.047, -0.047], [0.062, -0.018]], 0.0011);

  const field=createFrontWardVisual({THREE:Three,parent:root,heightScale});
  const forward=new Three.Vector3(),sourceDirection=new Three.Vector3();
  const handPosition=new Three.Vector3(),handQuaternion=new Three.Quaternion();
  const armFallback=new Three.Vector3(.23,1.18,-.22);
  const smooth=(value,low,high)=>Three.MathUtils.smoothstep(value,low,high);
  function facing() {
    const body=character.getForward?.(forward);
    forward.copy(body??controller.getForward()).setY(0);
    if(forward.lengthSq()<.001)forward.set(0,0,-1);
    return forward.normalize();
  }

  function finishPresentation() {
    if(!presented)return;
    presented=false;
    usingBash=false;
    root.visible=false;
    wand.visible=false;
    field.hide();
    character.setProtectionPose?.(false);
  }

  function refresh(snapshot) {
    if (!snapshot.active) { finishPresentation(); return; }
    const position=controller.getPosition();
    root.position.copy(position);
    const elapsed=rules.windowMs-snapshot.remainingMs;
    const hand=character.getHandWorldPosition?.('Right',handPosition) || handPosition.copy(position).add(armFallback);
    const direction=facing();
    field.present(Math.atan2(direction.x,direction.z),elapsed,snapshot.remainingMs);
    field.hit(contactAngle,contactHeight,1-smooth(now()-hitAt,0,250));
    const pose=smooth(elapsed,0,92)*smooth(snapshot.remainingMs,0,290);
    if(!usingBash)character.setProtectionPoseWeight?.(pose,elapsed);
    handQuaternion.identity();
    wand.position.copy(hand);
    wand.quaternion.copy(character.getHandWorldQuaternion?.('Right',handQuaternion) || handQuaternion);
    // Reuse the approved engravings and geometry; pivot the curved wand out of
    // the hand instead of having it stick up like a second forearm.
    wand.rotateX(-.28);
    wand.rotateY(Math.PI/2);
    wand.rotateZ(.19);
    wand.scale.setScalar(heightScale);
  }

  function activate() {
    if (!controller.getPosition()) return {success:false};
    const result=clock.trigger();
    if(!result.ok)return {success:false,message:result.reason==='energy'
      ? 'Energia insuficiente para erguer a proteção.'
      : 'A proteção ainda está se dissipando.'};
    presented=true;
    root.visible=true;
    wand.visible=true;
    hitAt=-Infinity;contactAngle=NaN;contactHeight=0;
    usingBash=character.playProtectionBash?.()===true;
    if(!usingBash)character.setProtectionPose?.(true);
    refresh(clock.snapshot());
    return {success:true,message:'N’dah · Proteção'};
  }

  function tryBlockHit(hit) {
    if (!clock.blocksHit()) { finishPresentation(); return false; }
    const player=controller.getPosition();
    const dir=facing();
    const source=hit?.attacker??hit?.sourcePosition;
    if(!isWithinFrontWard(player,dir,source))return false;
    sourceDirection.set(source.x-player.x,0,source.z-player.z).normalize();
    contactAngle=Math.atan2(sourceDirection.x*dir.z-sourceDirection.z*dir.x,
      sourceDirection.x*dir.x+sourceDirection.z*dir.z);
    const impactY=hit?.contact?.y??hit?.point?.y;
    contactHeight=Number.isFinite(impactY)?impactY-(player.y+1.12*heightScale):0;
    hitAt=now();
    field.hit(contactAngle,contactHeight,1);

    return true;
  }

  return {
    activate,
    tryBlockHit,
    update() { if(presented)refresh(clock.snapshot()); },
    get isActive() { return clock.blocksHit(); },
    get energyCost() { return energyCost; },
    dispose() {
      finishPresentation();
      root.removeFromParent();
      wand.removeFromParent();
      tuskGeometry.dispose();
      ivory.dispose();
      ivoryEdge.dispose();
      engraved.dispose();
      for (const geometry of wandEngravingGeometries) geometry.dispose();
      field.dispose();
    }
  };
}
