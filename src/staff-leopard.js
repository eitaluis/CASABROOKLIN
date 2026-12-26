import {createSummonHitVisual} from './summon-hit-visual.mjs?v=duel-threat-dec26';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import {createStaffShaftAim} from './staff-shaft-axis.mjs?v=staff-tip-dart-20261226';
import {createStaffThrowArc,sampleStaffThrowArc,crossedStaffThrowApex,staffThrowForwardSpeed} from './staff-throw-arc.mjs?v=staff-tip-dart-20261226';

// Approved Leopard Animation Run by GremorySaiyan (CC BY 4.0). Native run; other takes adapted from Grab3D Snow Leopard CC0.
// Asset has the original skin, scaled uniformly to metres, +Y up, facing +Z.
const POUNCE_DURATION=.78,POUNCE_CONTACT=.78*(.31/1.0833334);
const LEOPARD_URLS = [
  './assets/models/leopard-gremory.glb?v=leopard-native-pounce-20261226a'
];
const LEOPARD_CREDIT='"Leopard Animation Run" by GremorySaiyan (https://sketchfab.com/3d-models/leopard-animation-run-5a36868106f843d4a24d87334f1550fe), CC BY 4.0; adapted animation clips: Grab3D Snow Leopard (CC0)';

export function createStaffLeopard({
  THREE,
  scene,
  colliders = [],
  deferAssets = false,
  addInteractable = () => {},
  removeInteractable = () => {},
  getTargets = () => [],
  targetVisible = () => true,
  attackTarget = () => null,
  onDuelMotion = () => null,
  onPickup = () => false,
  onMessage = () => {}
}) {
  const loader = new GLTFLoader();
  const shaftAim=createStaffShaftAim(THREE);
  const up = new THREE.Vector3(0, 1, 0);
  let sourceScene = null;
  let sourceClips = [];
  let loadState = 'unloaded';
  let loadError = null;
  let state = 'idle';
  let stateTime = 0;
  const maxHealth = 3;
  const vulnerable = () => Boolean(leopard && ['hunting','sniffing','lying','pouncing','recoiling'].includes(state));
  let health = 0;
  let hitGrace = 0;
  let returnToHand = false;
  let staff = null;
  let staffInteractable = null;
  let flight = null;
  let leopard = null,leopardChest=null,hitVisual=null,summonSerial=0;
  let mixer = null;
  let actions = {};
  let activeAction = null;
  let target = null;
  let attackTime = 0;
  let attackResolved = false;
  let attackCooldown = 0;
  let floorY = 0;
  let lastDirection = new THREE.Vector3(0, 0, 1);
  let summonZone = null, duelSummon=false;
  let summonBounds = null;
  let loadAttemptIndex = 0;
  let disposed = false;
  const reveal = { value: 1 };
  let spellVfx = null;
  const staffReveal = { value: 1 };

  // Original Three.js adaptation of the approved emissive-dissolve direction.
  // The alpha threshold changes the silhouette without moving skeletal joints.
  function addEmissiveDissolve(material, opacity = reveal) {
    if (!material.isMeshStandardMaterial || material.userData.staffDissolve) return;
    material.userData.staffDissolve = true;
    const baseCompile = material.onBeforeCompile;
    const baseKey = material.customProgramCacheKey();
    material.onBeforeCompile = function(shader, renderer) {
      baseCompile.call(this, shader, renderer);
      shader.uniforms.staffReveal = opacity;
      shader.vertexShader = 'varying vec3 vStaffRevealPos;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nvStaffRevealPos = position;'
      );
      shader.fragmentShader = `
        uniform float staffReveal;
        varying vec3 vStaffRevealPos;
        float staffGlyphNoise(vec3 p) {
          p = fract(p * vec3(0.1031, 0.1030, 0.0973));
          p += dot(p, p.yxz + 33.33);
          return fract((p.x + p.y) * p.z);
        }
        ` + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
          #include <emissivemap_fragment>
          if (staffReveal < 0.999) {
            if (staffReveal <= 0.001) discard;
            vec3 p = vStaffRevealPos;
            float field = staffGlyphNoise(floor(p * 125.0)) * 0.36
                          + staffGlyphNoise(floor(p * 19.0)) * 0.37
                          + clamp(p.y / 0.85, 0.0, 1.0) * 0.27;
            float cut = (1.0 - staffReveal) * 1.14 - 0.06;
            if (field < cut) discard;
            float rim = 1.0 - smoothstep(0.0, 0.082, field - cut);
            totalEmissiveRadiance += rim * vec3(2.85, 1.43, 0.31);
          }
        `);
    };
    material.customProgramCacheKey = () => baseKey + ':staff-emissive-dissolve-v1';
    material.needsUpdate = true;
  }

  function ensureSpellVfx() {
    if (spellVfx) return;
    const count = 28;
    const positions = new Float32Array(count * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    const sparksMaterial = new THREE.PointsMaterial({
      color: 0xffcf70, size: 0.093, opacity: 0, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false
    });
    const smokeMaterial = new THREE.SpriteMaterial({color:0xbd854e,opacity:0,transparent:true,depthWrite:false});
    const sparks = new THREE.Points(geo, sparksMaterial);
    sparks.name = 'Faíscas do cajado';
    sparks.frustumCulled = false;
    const smoke = new THREE.Sprite(smokeMaterial);
    smoke.name = 'Poeira do cajado';
    smoke.position.y = 0.2;
    const group = new THREE.Group();
    group.name='Transição cajado-leopardo';
    group.visible=false;
    group.add(sparks, smoke);
    scene.add(group);
    spellVfx = {group, sparks, smoke, positions, count};
    const textureLoader = new THREE.TextureLoader();
    for (const [file, material] of [['kenney-spark-07.png.b64',sparksMaterial],['kenney-smoke-03.png.b64',smokeMaterial]]) {
      // These CC0 sprites were already vendored for HA-DI. No new external fetch.
      fetch(new URL('../assets/vfx/' + file, import.meta.url))
        .then(response => response.ok ? response.text() : null)
        .then(base64 => {
          if (!base64 || disposed) return;
          textureLoader.load('data:image/png;base64,' + base64.trim(), texture => {
            if (disposed) { texture.dispose(); return; }
            texture.colorSpace = THREE.SRGBColorSpace;
            material.map = texture;
            material.needsUpdate = true;
          }, undefined, () => {});
        }).catch(() => {});
    }
    return spellVfx;
  }

  function showSpellVfx(position, progress, phase) {
    if (!spellVfx) return;
    const {group,sparks,smoke,positions,count} = spellVfx;
    const flightTrail = phase === 'flight';
    const reverse = phase === 'return';
    const pulse = flightTrail ? 0.52 : Math.sin(Math.PI * progress);
    group.visible = pulse > 0.02;
    if (!group.visible) return;
    group.position.copy(position);
    const age = reverse ? 1 - progress : progress;
    const radius = flightTrail ? 0.13 : 0.20 + 0.75 * age;
    for (let j = 0; j < count; j++) {
      const theta = j * 2.399963 + age * 4.1;
      const spread = radius * (0.35 + 0.65 * ((j * 13) % count) / count);
      const shift = flightTrail ? -((j % 8) / 8) * 0.63 : 0;
      positions[3*j] = Math.cos(theta) * spread + lastDirection.x * shift;
      positions[3*j+1] = flightTrail ? Math.sin(theta) * 0.09 : 0.08 + age * (0.12 + (j % 9) * 0.082);
      positions[3*j+2] = Math.sin(theta) * spread + lastDirection.z * shift;
    }
    sparks.geometry.attributes.position.needsUpdate = true;
    sparks.material.opacity = sparks.material.map ? pulse * 0.86 : 0;
    smoke.material.opacity = !flightTrail && smoke.material.map ? pulse * 0.22 : 0;
    smoke.scale.setScalar(0.55 + age * 1.2);
  }

  function hideSpellVfx() {
    if (spellVfx) spellVfx.group.visible = false;
  }

  function leopardCastsShadow(enabled) {
    leopard?.traverse(node => { if (node.isMesh) node.castShadow = enabled; });
  }

  let loadAttemptId = 0;
  function loadLeopardAsset() {
    const url = LEOPARD_URLS[loadAttemptIndex];
    const attemptId = ++loadAttemptId;
    let settled = false;
    loadState = 'loading';
    loadError = null;
    const failAttempt = (error) => {
      if (settled || disposed || attemptId !== loadAttemptId) return;
      settled = true;
      clearTimeout(timeoutId);
      loadError = error;
      if (loadAttemptIndex < LEOPARD_URLS.length - 1) {
        loadAttemptIndex += 1;
        if (state !== 'idle') onMessage('O primeiro endereço do leopardo falhou; tentando o endereço alternativo do mesmo modelo.');
        loadLeopardAsset();
        return;
      }
      loadState = 'error';
      console.warn('CASABROOKLIN: o modelo local do leopardo falhou.', error);
      const message = 'Não foi possível carregar o arquivo local do leopardo. O cajado ficará no chão para recolher.';
      if (state !== 'idle' && state !== 'staff-dropped') onMessage(message);
    };
    const timeoutId = setTimeout(() => failAttempt(new Error('Tempo limite de 15 segundos no GLB do leopardo.')), 15000);
    loader.load(
      url,
      (gltf) => {
        if (settled || disposed || attemptId !== loadAttemptId) {
          gltf.scene.traverse((node) => {
            if (node.geometry) node.geometry.dispose();
            if (node.material) {
              const materials = Array.isArray(node.material) ? node.material : [node.material];
              materials.forEach((material) => {
                for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
                material.dispose();
              });
            }
          });
          return;
        }
        settled = true;
        clearTimeout(timeoutId);
        sourceScene = gltf.scene;
        sourceClips = gltf.animations || [];
        loadState = 'loaded';
        sourceScene.traverse((node) => {
          if (!node.isMesh) return;
          node.castShadow = true;
          node.receiveShadow = true;
          if (node.material) {
            const mats = Array.isArray(node.material) ? node.material : [node.material];
            for (const mat of mats) {
              if ('roughness' in mat && mat.roughness < 0.42) mat.roughness = 0.42;
              addEmissiveDissolve(mat);
            }
          }
        });
      },
      undefined,
      failAttempt
    );
  }

  function prepare(retry=false){
    if(loadState==='unloaded'||(retry&&loadState==='error')){
      loadAttemptIndex=0;loadLeopardAsset();
    }
  }
  if(!deferAssets)prepare();
  // Warm the approved, already-local smoke and sparks before the first throw.
  ensureSpellVfx();

  function play(name, fade = 0.22, {once=false,duration=null}={}) {
    const action = actions[name];
    if (!action) return false;
    if (activeAction === action && action.isRunning()) return true;
    action.reset();
    action.enabled = true;
    action.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,once?1:Infinity);
    action.clampWhenFinished=once;
    action.setEffectiveTimeScale(duration?action.getClip().duration/duration:1);
    action.setEffectiveWeight(1);
    action.play();
    if (activeAction) activeAction.crossFadeTo(action, fade, false);
    activeAction = action;
    return true;
  }

  function findClip(name) {
    const wanted = name.toLowerCase();
    return sourceClips.find((clip) => clip.name.toLowerCase() === wanted)
      || sourceClips.find((clip) => clip.name.toLowerCase().includes(wanted));
  }

  function attachLeopard(position, direction) {
    if (!sourceScene) return false;
    if (leopard) {
      hitVisual?.dispose();hitVisual=null;leopardChest=null;
      scene.remove(leopard);
      mixer?.stopAllAction();
      leopard = null;
    }
    // The outer group owns world position, heading and transformation scale.
    // GLB animation tracks can only animate the cloned model below it.
    const model = cloneSkeleton(sourceScene);
    leopard = new THREE.Group();
    leopard.add(model);
    leopard.name = 'Leopardo invocado do cajado de Carter';
    leopard.position.copy(position);
    leopard.rotation.y = Math.atan2(direction.x, direction.z);
    leopard.scale.setScalar(1);
    leopard.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.receiveShadow = true;
    });
    scene.add(leopard);
    leopardChest=model.getObjectByName('Bip01_Spine1_07')??null;
    hitVisual=createSummonHitVisual(THREE,{root:leopard,model,height:.82,width:.50,scale:.19,maxHealth});
    mixer = new THREE.AnimationMixer(model);
    actions = {};
    activeAction = null;
    for (const key of ['idle', 'walk', 'run', 'sit', 'pounce', 'airborne']) {
      const clip = findClip(key);
      if (clip) actions[key] = mixer.clipAction(clip);
    }
    play('idle');
    return true;
  }

  function setDirection(direction) {
    const flat = direction.clone().setY(0);
    if (flat.lengthSq() < 0.0001) return;
    flat.normalize();
    lastDirection.copy(flat);
    if (leopard) leopard.rotation.y = Math.atan2(flat.x, flat.z);
  }

  function isBlocked(position) {
    if (summonBounds) {
      const [minX, maxX, minZ, maxZ] = summonBounds;
      if (position.x < minX + 0.18 || position.x > maxX - 0.18 ||
          position.z < minZ + 0.18 || position.z > maxZ - 0.18) return true;
    }
    return colliders.some((collider) =>
      position.x > collider.minX - 0.22 && position.x < collider.maxX + 0.22 &&
      position.z > collider.minZ - 0.22 && position.z < collider.maxZ + 0.22 &&
      position.y + 0.55 > collider.minY && position.y < collider.maxY
    );
  }

  function nearestTarget(position, zone) {
    const candidates = getTargets({ position: position.clone(), zone, duelSummon }) || [];
    let nearest = null;
    let best = zone === 'training' ? 45 : 24;
    for (const candidate of candidates) {
      if(!targetVisible(candidate))continue;
      const point = candidate.position || candidate.state?.group?.position;
      if (!point) continue;
      const distance = Math.hypot(point.x - position.x, point.z - position.z);
      if (distance < best) {
        best = distance;
        nearest = { ...candidate, position: point, distance };
      }
    }
    return nearest;
  }

  function removeStaffInteractable() {
    if (!staffInteractable) return;
    removeInteractable(staffInteractable);
    staffInteractable = null;
  }

  function makeStaffPickable(message = 'O leopardo voltou a ser o cajado. Aproxime-se para recolhê-lo.') {
    if (!staff) return;
    hideSpellVfx();
    state = 'staff-dropped';
    stateTime = 0;
    if (leopard) {
      hitVisual?.dispose();hitVisual=null;leopardChest=null;
      scene.remove(leopard);
      mixer?.stopAllAction();
      leopard = null;
      mixer = null;
      actions = {};
      activeAction = null;
    }
    staffReveal.value = 1;
    staff.visible = true;
    staff.position.y = floorY + 0.055;
    staff.quaternion.setFromUnitVectors(up, lastDirection);
    staff.updateMatrixWorld(true);
    if (!staffInteractable) {
      staffInteractable = {
        name: 'Cajado de Carter no chão',
        label: 'Cajado mágico',
        description: 'O cajado voltou à forma de bastão e está no chão. Aproxime-se para recolhê-lo.',
        prompt: 'E / INTERAGIR · recolher cajado',
        position: staff.position,
        radius: 1.85,
        onInteract: () => {
          if (state !== 'staff-dropped' || !staff) return null;
          const pickedUp = onPickup();
          if (!pickedUp) return 'Não foi possível recolher o cajado agora.';
          removeStaffInteractable();
          staff = null;
          state = 'idle';
          stateTime = 0;
          summonZone = null;
          summonBounds = null;
          onMessage('Cajado recolhido. Ele voltou para a mão de Carter.');
          return 'Cajado recolhido.';
        }
      };
      addInteractable(staffInteractable);
    }
    onMessage(message);
  }

  function prepareStaffMaterials() {
    // Keep the same uniform if the approved GLB finishes swapping in for its fallback mid-flight.
    staff.traverse(node => {
      if (!node.isMesh) return;
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      for (const material of materials) if (material) addEmissiveDissolve(material, staffReveal);
    });
  }

  function summon({ staff: staffObject, position, forward, zone, floor, bounds, duel=false }) {
    if (state !== 'idle' || !staffObject || !zone) return false;
    if (loadState === 'unloaded') prepare();
    if (loadState === 'error') {
      loadAttemptIndex = 0;
      onMessage('O modelo do leopardo falhou antes. Tentando carregar novamente.');
      loadLeopardAsset();
    }
    health = maxHealth; hitGrace = 0; returnToHand = false;summonSerial++;
    staff = staffObject;
    staffReveal.value = 1;
    reveal.value = 1;
    summonZone = zone;duelSummon=duel;
    floorY = Number.isFinite(floor) ? floor : position.y;
    summonBounds = bounds || null;
    setDirection(forward);
    const start = staff.position.clone();
    const direction = lastDirection.clone();
    const lastSafe = position.clone();
    lastSafe.y = floorY;
    const arc=createStaffThrowArc(start.y,floorY);
    flight = {
      arc, position: start,
      lastSafe,
      velocity: direction.multiplyScalar(staffThrowForwardSpeed(zone)).add(new THREE.Vector3(0, arc.launchY, 0)),
      elapsed: 0,
      morphStarted: null
    };
    // First visible release sample already points crystal-first along the exact launch tangent.
    shaftAim.align(staff,flight.velocity);
    state = 'staff-flight';
    stateTime = 0;
    removeStaffInteractable();
    onMessage('Carter arremessa o cajado em arco.');
    return true;
  }

  function beginHunt(nextTarget) {
    target = nextTarget;
    state = 'hunting';
    stateTime = 0;
    play('run');
  }

  function beginSniffing() {
    target = null;
    state = 'sniffing';
    stateTime = 0;
    play('idle');
  }

  function beginResting() {
    state = 'lying';
    stateTime = 0;
    // Keep the approved rig in its native idle pose. The old additive
    // per-frame bone rotations could fold unkeyed bones and spin the body.
    play('idle');
  }

  function beginPounce(nextTarget) {
    target = nextTarget;
    state = 'pouncing';
    stateTime = 0;
    attackTime = 0;
    attackResolved = false;
    setDirection(target.position.clone().sub(leopard.position));
    // A real source pounce: crouch, stretch forelimbs, contact, then land.
    play('pounce',0.08,{once:true,duration:POUNCE_DURATION});
  }

  function receiveHit({attacker, zone, reach,kind='melee'} = {}) {
    if (!vulnerable() || hitGrace > 0 || !attacker || zone !== summonZone ||
        !Number.isFinite(reach) || (kind==='melee'&&Math.abs(attacker.y-leopard.position.y) > 1.05) ||
        Math.hypot(attacker.x-leopard.position.x,attacker.z-leopard.position.z) > reach) return false;
    health=Math.max(0,health-1); hitGrace=.55;hitVisual?.trigger(attacker);
    if (health <= 0) {
      returnToHand=true;
      leopardCastsShadow(false); state='transforming-back';stateTime=0;target=null;
      onMessage('O leopardo cedeu. O cajado está voltando à sua mão.');
    } else {
      target=null;state='recoiling';stateTime=0;play('idle',.08);
      onMessage('O leopardo foi atingido · vitalidade '+health+'/'+maxHealth);
    }
    return true;
  }

  function update(dt, playerPosition, forward, zone) {
    if (disposed || state === 'idle') return;
    if(target&&!targetVisible(target)&&(state==='hunting'||state==='pouncing'))beginSniffing();
    stateTime += dt;
    attackCooldown = Math.max(0, attackCooldown - dt);
    hitGrace=Math.max(0,hitGrace-dt);
    if (state === 'returning-to-hand') {
      // Inventory may still be finishing another equip/store operation.
      staffReveal.value=1;
      if (onPickup()) {
        staff=null;state='idle';stateTime=0;summonZone=null;summonBounds=null;duelSummon=false;
        returnToHand=false;
        onMessage('O cajado voltou para a mão de Carter.');
      }
      return;
    }

    // Hold the skeletal pose while the leopard dissolves back into the staff.
    if (state !== 'transforming-back') mixer?.update(dt);
    if(leopard)hitVisual?.update(dt,health,duelSummon&&vulnerable());
    if(state==='recoiling'){if(stateTime>=.38){state='hunting';stateTime=0;}return;}

    if (state === 'staff-flight' && flight && staff) {
      prepareStaffMaterials();
      const before=flight.elapsed;
      const sample=sampleStaffThrowArc(flight.arc,before+dt);
      const advanced=sample.t-before;
      flight.elapsed=sample.t;
      const previous=flight.position.clone();
      flight.position.x+=flight.velocity.x*advanced;
      flight.position.z+=flight.velocity.z*advanced;
      flight.position.y=sample.y;
      flight.velocity.y=sample.vy;
      // Check the horizontal path at paw height, not just the airborne staff:
      // the leopard must never materialize inside a wall or furniture.
      const steps = Math.max(1, Math.ceil(Math.hypot(flight.position.x - previous.x, flight.position.z - previous.z) / 0.12));
      let blocked = false;
      for (let i = 1; i <= steps; i++) {
        const point = previous.clone().lerp(flight.position, i / steps);
        point.y = floorY;
        if (isBlocked(point)||(duelSummon&&onDuelMotion(previous,point,{probe:true}))) { blocked = true; break; }
        flight.lastSafe.copy(point);
      }
      if (blocked) {
        // Stop outside the obstacle, but preserve the remaining vertical arc.
        flight.position.x = flight.lastSafe.x;
        flight.position.z = flight.lastSafe.z;
        flight.velocity.x = 0;
        flight.velocity.z = 0;
      }
      const landed=sample.landed;
      staff.position.copy(flight.position);
      // The crystal leads the current tangent, including at the apex and on the
      // downward leg. Minimal incremental swing preserves twist without lag.
      if(flight.velocity.lengthSq()>.01)shaftAim.align(staff,flight.velocity);
      const morphDuration=.26;
      // The first descending sample crosses the actual apex; both forms remain attached to the same ballistic coordinate and velocity.
      if (!landed && !leopard && sourceScene && crossedStaffThrowApex(flight.arc,before,flight.elapsed) &&
          attachLeopard(flight.position, lastDirection)) {
        flight.morphStarted = flight.arc.apexTime;
        play('airborne',.04,{once:true,duration:flight.arc.travelTime-flight.arc.apexTime});
        reveal.value = 0;
        leopardCastsShadow(false);
        onMessage('O cajado se transforma em um leopardo no ar.');
      }

      if (leopard) {
        leopard.position.copy(flight.position);
        const phase = THREE.MathUtils.clamp((flight.elapsed - flight.morphStarted) / morphDuration, 0, 1);
        reveal.value = THREE.MathUtils.smoothstep(phase, 0, 1);
        staffReveal.value = 1 - THREE.MathUtils.smoothstep(phase, 0.22, 0.84);
        staff.visible = phase < 0.84;
        if (phase < 1) showSpellVfx(leopard.position, Math.max(0.045, phase), 'enter');
        else showSpellVfx(leopard.position, flight.elapsed, 'flight');
      } else {
        showSpellVfx(staff.position, flight.elapsed, 'flight');
      }
      if (landed) {
        flight = null;
        hideSpellVfx();
        if (!leopard) {
          makeStaffPickable('Não deu tempo de transformar. Recolha o cajado e tente de novo.');
          return;
        }
        staff.visible = false;
        reveal.value = 1;
        leopard.position.y = floorY;
        leopardCastsShadow(true);
        play('run',.14);
        state = 'hunting';
        stateTime = 0;
      }
      return;
    }

    if(duelSummon&&leopard&&['hunting','pouncing','sniffing','lying'].includes(state)&&onDuelMotion(leopard.position,leopard.position,{probe:true})==='return'){
      leopardCastsShadow(false);state='transforming-back';stateTime=0;
    }
    if (state === 'hunting' || state === 'sniffing' || state === 'lying') {
      const nextTarget = nearestTarget(leopard?.position || playerPosition, summonZone || zone);
      if (nextTarget) {
        if (state !== 'hunting' && state !== 'pouncing') beginHunt(nextTarget);
        target = nextTarget;
      } else if (state === 'hunting') {
        beginSniffing();
      }
    }

    if (state === 'hunting' && leopard && target) {
      if(duelSummon&&onDuelMotion(leopard.position,leopard.position)==='return'){
        leopardCastsShadow(false);state='transforming-back';stateTime=0;return;
      }
      const destination = target.position.clone();
      destination.y = floorY;
      const toTarget = destination.sub(leopard.position);
      const distance = Math.hypot(toTarget.x, toTarget.z);
      if (distance <= 1.45 && attackCooldown <= 0) {
        beginPounce(target);
        return;
      }
      if (distance > 0.08) {
        const direction = toTarget.setY(0).normalize();
        setDirection(direction);
        const step = Math.min(distance - 1.15, 4.2 * dt);
        if (step > 0) {
          const candidate = leopard.position.clone().addScaledVector(direction, step);
          const court=duelSummon?onDuelMotion(leopard.position,candidate):null;
          if(court==='return'){leopardCastsShadow(false);state='transforming-back';stateTime=0;return;}
          if (!isBlocked(candidate)&&court!=='wall') {
            leopard.position.copy(candidate);
          } else {
            const side = new THREE.Vector3(-direction.z, 0, direction.x);
            const alternatives = [side, side.clone().negate()]
              .map(offset => leopard.position.clone().addScaledVector(direction, step * 0.35).addScaledVector(offset, step * 0.94))
              .filter(point => !isBlocked(point)&&(!duelSummon||onDuelMotion(leopard.position,point,{probe:true})==null))
              .sort((a, b) => a.distanceToSquared(target.position) - b.distanceToSquared(target.position));
            if (alternatives.length) leopard.position.copy(alternatives[0]);
          }
        }
        play('run');
      }
      return;
    }

    if (state === 'pouncing' && leopard && target) {
      attackTime += dt;
      const phase = THREE.MathUtils.clamp(attackTime / POUNCE_DURATION, 0, 1);
      const direction = target.position.clone().sub(leopard.position).setY(0);
      if (direction.lengthSq() > 0.001) setDirection(direction);
      // The donor has its own airborne pose and lift. Only safe horizontal approach belongs to the gameplay group.
      const distance=Math.hypot(direction.x,direction.z);
      const travel=phase<.43?Math.min(Math.max(0,distance-.67),dt*2.9):0;
      const lungePosition=leopard.position.clone().addScaledVector(lastDirection,travel);
      lungePosition.y = floorY;
      const court=duelSummon?onDuelMotion(leopard.position,lungePosition):null;
      if(court==='return'){leopardCastsShadow(false);state='transforming-back';stateTime=0;return;}
      if (!isBlocked(lungePosition)&&court!=='wall') leopard.position.copy(lungePosition);
      leopard.position.y=floorY;
      // Source pounce forepaws reach forward between 0.25 and 0.35 seconds.
      if (!attackResolved && attackTime >= POUNCE_CONTACT) {
        attackResolved = true;
        const livePosition = target.state?.group?.position || target.position;
        const inReach = Math.hypot(livePosition.x - leopard.position.x, livePosition.z - leopard.position.z) <= 1.85;
        if (inReach) {
          const message = attackTarget(target.state || target, lastDirection.clone(),leopard.position.clone());
          if (message) onMessage(message);
        }
        attackCooldown = duelSummon ? .9 : 2.30;
      }
      if (attackTime >= POUNCE_DURATION) {
        leopard.position.y = floorY;
        state = 'hunting';
        stateTime = 0;
        play('run');
      }
      return;
    }

    if (state === 'sniffing' && leopard) {
      play('idle');
      if (stateTime >= 3.2) beginResting();
      return;
    }

    if (state === 'lying' && leopard) {
      play('idle');
      if (stateTime >= 6.5) {
        leopardCastsShadow(false);
        state = 'transforming-back';
        stateTime = 0;
      }
      return;
    }

    if (state === 'transforming-back' && leopard && staff) {
      const phase = THREE.MathUtils.clamp(stateTime / 0.72, 0, 1);
      reveal.value = 1 - THREE.MathUtils.smoothstep(phase, 0.06, 0.94);
      showSpellVfx(leopard.position, phase, 'return');
      if (stateTime >= 0.72) {
        const dropPosition = leopard.position.clone();
        // Preserve the last movement heading; animation cannot rotate the staff.
        lastDirection.set(Math.sin(leopard.rotation.y), 0, Math.cos(leopard.rotation.y));
        hitVisual?.dispose();hitVisual=null;leopardChest=null;
      scene.remove(leopard);
        mixer?.stopAllAction();
        leopard = null;
        mixer = null;
        actions = {};
        activeAction = null;
        staff.position.copy(dropPosition);
        staff.quaternion.setFromUnitVectors(up, lastDirection);
        if(returnToHand){ staffReveal.value=1;hideSpellVfx();state='returning-to-hand';stateTime=0;staff.visible=false; }
        else makeStaffPickable();
      }
      return;
    }

  }

  return {
    summon,
    prepare,
    update,
    receiveHit,
    combatPosition(zone){return summonZone===zone&&vulnerable()?leopard.position.clone():null;},
    combatTarget(zone){
      if(!duelSummon||summonZone!==zone||!vulnerable()||health<=0)return null;
      const chest=leopardChest?.getWorldPosition(new THREE.Vector3())??leopard.position.clone().add(new THREE.Vector3(0,.40,0));
      const feet=leopard.position.clone();feet.y=Math.max(floorY,chest.y-.42);
      return {id:'leopard-'+summonSerial,kind:'leopard',position:feet,chest,radius:.53,health,maxHealth,engaged:Boolean(target?.waltDuel&&['hunting','pouncing'].includes(state)),receiveHit};
    },
    get pickupInteractable() {
      return state === 'staff-dropped' ? staffInteractable : null;
    },
    get status() {
      return { state, health, maxHealth, loadState, loadError, modelUrl: LEOPARD_URLS[loadAttemptIndex], credit: LEOPARD_CREDIT,
        animation:activeAction?.getClip()?.name??null,
        flight:flight?{elapsed:flight.elapsed,apex:flight.arc.apexTime,apexY:flight.arc.apexY,travelTime:flight.arc.travelTime,
          position:flight.position.toArray(),velocity:flight.velocity.toArray(),morphAt:flight.morphStarted,staffVisible:staff?.visible,animalVisible:Boolean(leopard),reveal:reveal.value,shaft:shaftAim.measure(staff,flight.velocity)}:null };
    },
    get active() {
      return state !== 'idle' && state !== 'staff-dropped';
    }
  };
}
