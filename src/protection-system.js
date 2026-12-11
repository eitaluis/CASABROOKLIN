import * as THREE from 'three';
import { createQuickWardClock, QUICK_WARD } from './quick-ward-clock.mjs?v=ndah-snap-20261211a';

// N'dah: brief all-direction guard. The gold ring is the approved game
// interpretation, not a claim about the shape of protection in the novels.
export function createProtectionSystem({
  THREE: Three = THREE, scene, character, controller, camera,
  canSpendEnergy = () => true, spendEnergy = () => true,
  energyCost = QUICK_WARD.energyCost, duration = QUICK_WARD.windowMs / 1000,
  now = () => performance.now()
}) {
  const heightScale = (character.height || 1.75) / 1.75;
  const rules = { ...QUICK_WARD, energyCost, windowMs: duration * 1000 };
  const clock = createQuickWardClock({ now, canSpend:canSpendEnergy, spend:spendEnergy, rules });
  let presented = false;
  let hitAt = -Infinity;
  const root = new Three.Group();
  root.name = 'CarterQuickGoldProtection';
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

  const glow = new Three.MeshBasicMaterial({
    color: 0xffcb74, transparent: true, opacity:0, depthWrite:false,
    blending:Three.AdditiveBlending, toneMapped:false
  });
  const gold = new Three.MeshBasicMaterial({
    color:0xffd688, transparent:true, opacity:0, depthWrite:false, toneMapped:false
  });
  const radius = 0.83 * heightScale;
  const ringGeometry = new Three.TorusGeometry(radius, .014 * heightScale, 6, 48);
  const auraGeometry = new Three.TorusGeometry(radius, .034 * heightScale, 6, 48);
  const rim = new Three.Mesh(ringGeometry,gold);
  const aura = new Three.Mesh(auraGeometry,glow);
  const sweep = new Three.Group();
  sweep.rotation.order = 'YXZ';
  sweep.rotation.x = -Math.PI / 2 + .29;
  sweep.add(aura,rim);
  root.add(sweep);
  rim.renderOrder=3;
  aura.renderOrder=2;
  // One reusable contact burst shows where the hit met the ward, not a
  // deflected projectile. Zero allocations or lights in the hit callback.
  const hitMaterial = new Three.LineBasicMaterial({
    color:0xffebad, transparent:true, opacity:0, depthWrite:false,
    blending:Three.AdditiveBlending, toneMapped:false
  });
  const sparkPoints=[];
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    const start=i%2 ? .028 : .015, end=i%2 ? .115 : .215;
    sparkPoints.push(Math.cos(a)*start,Math.sin(a)*start,0,Math.cos(a)*end,Math.sin(a)*end,0);
  }
  const hitGeometry=new Three.BufferGeometry();
  hitGeometry.setAttribute('position',new Three.Float32BufferAttribute(sparkPoints,3));
  const spark=new Three.LineSegments(hitGeometry,hitMaterial);
  spark.visible=false;
  spark.renderOrder=4;
  root.add(spark);
  const towardViewer=new Three.Vector3();
  const hitDirection=new Three.Vector3(), sparkFront=new Three.Vector3(0,0,1);
  const handPosition=new Three.Vector3(), handQuaternion=new Three.Quaternion();
  const smooth = (value,low,high) => Three.MathUtils.smoothstep(value,low,high);

  function finishPresentation() {
    if(!presented)return;
    presented=false;
    root.visible=false;
    wand.visible=false;
    spark.visible=false;
    character.setProtectionPose?.(false);
  }

  function refresh(snapshot) {
    if (!snapshot.active) { finishPresentation(); return; }
    const position=controller.getPosition();
    root.position.copy(position);
    const elapsed=rules.windowMs-snapshot.remainingMs;
    const reveal=smooth(elapsed,0,88);
    const fade=smooth(snapshot.remainingMs,0,145);
    sweep.position.y=(1.16+.20*reveal)*heightScale;
    if(camera?.position)towardViewer.copy(camera.position).sub(position);
    else towardViewer.copy(controller.getForward()).negate();
    // A slight presentation tilt toward the current camera retains the
    // ellipse silhouette without changing the omnidirectional hit logic.
    sweep.rotation.y=Math.atan2(towardViewer.x,towardViewer.z)+.16;
    sweep.scale.set(.62+.38*reveal,.65+.35*reveal,1);
    gold.opacity=(.70+.20*reveal)*fade;
    glow.opacity=(.25+.12*reveal)*fade;
    const pose=smooth(elapsed,0,76)*smooth(snapshot.remainingMs,0,415);
    character.setProtectionPoseWeight?.(pose);
    const hand=character.getHandWorldPosition?.('Right',handPosition) ||
      handPosition.copy(position).add(new Three.Vector3(.23,1.18,-.22));
    handQuaternion.identity();
    wand.position.copy(hand);
    wand.quaternion.copy(character.getHandWorldQuaternion?.('Right',handQuaternion) || handQuaternion);
    wand.rotateX(-.16);
    wand.rotateY(Math.PI/2);
    wand.scale.setScalar(heightScale);
    const impactAge=now()-hitAt;
    spark.visible=impactAge<155;
    if(spark.visible){
      spark.position.copy(hitDirection).multiplyScalar(radius);
      spark.position.y=1.26*heightScale;
      spark.quaternion.setFromUnitVectors(sparkFront,hitDirection);
      spark.scale.setScalar(heightScale*(.56+impactAge/112));
      hitMaterial.opacity=(1-impactAge/155)*.99;
    }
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
    hitAt=-Infinity;
    character.setProtectionPose?.(true);
    refresh(clock.snapshot());
    return {success:true,message:'N’dah · Proteção'};
  }

  function tryBlockHit(hit) {
    if (!clock.blocksHit()) { finishPresentation(); return false; }
    const source=hit?.attacker;
    if ([source?.x,source?.z].every(Number.isFinite)) {
      const player=controller.getPosition();
      hitDirection.set(source.x-player.x,0,source.z-player.z);
    } else {
      hitDirection.copy(controller.getForward()).negate().setY(0);
    }
    if(hitDirection.lengthSq()<.001)hitDirection.set(0,0,1);
    hitDirection.normalize();
    hitAt=now();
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
      for (const geometry of [ringGeometry,auraGeometry,hitGeometry])geometry.dispose();
      for (const material of [gold,glow,hitMaterial])material.dispose();
    }
  };
}
