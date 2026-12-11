// The approved 100STYLE limp is an in-place clip. The existing player
// controller remains the sole authority for turning, displacement, and collisions.
const MOVING_THRESHOLD = 0.035;
const WALK_BLEND_SPEED = 0.42;
// Source take moves ~2.1 m in 3.8 s; use its cadence as the starting point.
const SOURCE_SPEED = 0.55;

export function createInjuryLocomotion({ THREE, mixer, idleClip, limpClip }) {
  mixer.stopAllAction();
  const idle = mixer.clipAction(idleClip);
  const limp = mixer.clipAction(limpClip);
  for (const action of [idle,limp]) {
    action.reset().setLoop(THREE.LoopRepeat,Infinity);
    action.clampWhenFinished = false;
    action.play();
  }
  idle.setEffectiveWeight(1);
  limp.setEffectiveWeight(0).setEffectiveTimeScale(0);
  let weight=0, stopped=false;
  const originalUpdate = mixer.update;
  const controller = {
    speed:0,
    stop() {
      if (stopped) return;
      stopped=true;
      if (mixer.update === advance) mixer.update = originalUpdate;
      idle.stop();
      limp.stop();
    }
  };
  function advance(dt) {
    if (stopped) return originalUpdate.call(mixer,dt);
    const speed = Number.isFinite(controller.speed) ? Math.max(0,controller.speed) : 0;
    const target = speed > MOVING_THRESHOLD ? Math.min(1,speed/WALK_BLEND_SPEED) : 0;
    weight += (target-weight) * (1-Math.exp(-Math.max(0,dt)/0.14));
    if (Math.abs(target-weight)<0.001) weight=target;
    idle.setEffectiveWeight(1-weight);
    limp.setEffectiveWeight(weight);
    limp.setEffectiveTimeScale(speed > MOVING_THRESHOLD
      ? THREE.MathUtils.clamp(speed/SOURCE_SPEED,0.50,1.48) : (weight > 0 ? 0.48 : 0));
    return originalUpdate.call(mixer,dt);
  }
  mixer.update = advance;
  return controller;
}
