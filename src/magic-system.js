import {createHadiChargeVfx} from './hadi-charge-vfx.mjs?v=approved-20261227-01';
import {createParticleFXShockwave,SHOCKWAVE_SECONDS} from './hadi-particlefx.mjs?v=approved-20261227-01';
import {HA_DI,makeHaDiMark,haDiTargetInMark} from './hadi-impact.mjs?v=approved-20261227-01';
import * as THREE from 'three';

// HA-DI — primeira habilidade jogável da Casa Brooklyn.
// O desenho do hieróglifo segue a sequência publicada por Frances Foster:
// ḥḏ = 𓉔𓆓 (O4 + I10). Os efeitos e tempos são adaptações de gameplay.
export function createMagicSystem({
  scene,
  camera,
  character,
  controller,
  trainingRoom,
  readGroundFocus=()=>null,
  canUseWorldCast=()=>true,
  canSpendEnergy = () => true,
  spendEnergy = () => true,
  onSpellAudio,
  onSpellResidue,
  getStaffMuzzle=()=>null,
  spellCost = 30
}) {
  const GOLD = 0xffd36a;
  const PALE_GOLD = 0xffefb2;
  const glyphGroup = new THREE.Group();
  glyphGroup.name = 'HA-DI · hieróglifo ḥḏ';
  glyphGroup.visible = false;
  scene.add(glyphGroup);

  const glyphCanvas = document.createElement('canvas');
  glyphCanvas.width = 768;
  glyphCanvas.height = 512;
  const glyphContext = glyphCanvas.getContext('2d');
  function drawGlyphTexture() {
    glyphContext.clearRect(0, 0, 768, 512);
    glyphContext.textAlign = 'center';
    glyphContext.textBaseline = 'middle';
    glyphContext.shadowColor = '#ffbd42';
    glyphContext.shadowBlur = 52;
    glyphContext.fillStyle = '#fff8dc';
    glyphContext.font = '190px "Noto Sans Egyptian Hieroglyphs", "Segoe UI Historic", serif';
    glyphContext.fillText('𓉔𓆓', 384, 222);
    glyphContext.shadowBlur = 24;
    glyphContext.fillStyle = '#ffe19a';
    glyphContext.font = '600 42px Georgia, serif';
    glyphContext.letterSpacing = '12px';
    glyphContext.fillText('HA-DI', 384, 420);
    glyphTexture.needsUpdate = true;
  }
  const glyphTexture = new THREE.CanvasTexture(glyphCanvas);
  glyphTexture.colorSpace = THREE.SRGBColorSpace;
  glyphTexture.anisotropy = 4;
  drawGlyphTexture();
  if (document.fonts?.load) {
    document.fonts.load('190px "Noto Sans Egyptian Hieroglyphs"')
      .then(drawGlyphTexture)
      .catch(() => {});
  }

  const glyphMaterial = new THREE.MeshBasicMaterial({
    map: glyphTexture,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });
  // Apenas a inscrição luminosa ḥḏ diante da mão; sem halo circular ou anéis externos.
  const glyphPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.62), glyphMaterial);
  glyphPlane.position.z = 0.012;
  glyphGroup.add(glyphPlane);

  // Sprites CC0 do Kenney Particle Pack: texturas e materiais são partilhados.
  function fallbackSprite(kind) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    if (kind === 'smoke') {
      gradient.addColorStop(0, 'rgba(220,190,140,0.48)');
      gradient.addColorStop(0.45, 'rgba(160,135,100,0.22)');
      gradient.addColorStop(1, 'rgba(120,100,75,0)');
    } else {
      gradient.addColorStop(0, 'rgba(255,255,235,1)');
      gradient.addColorStop(0.2, 'rgba(255,220,130,0.88)');
      gradient.addColorStop(0.55, 'rgba(255,170,55,0.35)');
      gradient.addColorStop(1, 'rgba(255,150,40,0)');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  const spriteTextures = {
    magic: fallbackSprite('magic'),
    smoke: fallbackSprite('smoke'),
    circle: fallbackSprite('magic'),
    spark: fallbackSprite('magic'),
    slash: fallbackSprite('magic')
  };
  const spriteConsumers = { magic: [], smoke: [], circle: [], spark: [], slash: [] };
  function useSprite(key, material) {
    material.map = spriteTextures[key];
    spriteConsumers[key].push(material);
  }
  const organicMaskMaterials = [];

  // Procedural GLSL masks keep billboard textures from exposing rectangular quad boundaries.
  function applyOrganicAlphaMask(material, shape) {
    const clock = { value: 0 };
    const previousCompile = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
      if (typeof previousCompile === 'function') previousCompile(shader, renderer);
      shader.uniforms.uHaDiTime = clock;
      const noiseFunctions = [
        'uniform float uHaDiTime;',
        'float haDiHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }',
        'float haDiNoise(vec2 p) {',
        '  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);',
        '  float a = haDiHash(i); float b = haDiHash(i + vec2(1.0, 0.0));',
        '  float c = haDiHash(i + vec2(0.0, 1.0)); float d = haDiHash(i + vec2(1.0, 1.0));',
        '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
        '}',
        'float haDiFbm(vec2 p) {',
        '  float value = 0.0; float amplitude = 0.5;',
        '  for (int octave = 0; octave < 4; octave++) {',
        '    value += amplitude * haDiNoise(p); p = p * 2.03 + vec2(13.7, 7.1); amplitude *= 0.5;',
        '  } return value;',
        '}'
      ].join('\n');
      shader.fragmentShader = shader.fragmentShader.replace('void main() {', noiseFunctions + '\nvoid main() {');
      const shapeMasks = {
        smoke: [
          'float haDiLobes = sin(haDiAngle * 7.0 + uHaDiTime * 0.32) * 0.045 + sin(haDiAngle * 11.0 - uHaDiTime * 0.21) * 0.025;',
          'float haDiEdge = 0.78 + (haDiNoiseValue - 0.5) * 0.24 + haDiLobes;',
          'haDiMask = (1.0 - smoothstep(haDiEdge - 0.24, haDiEdge + 0.035, haDiRadius)) * (0.68 + haDiNoiseValue * 0.32);'
        ].join('\n'),
        slash: [
          'float haDiCurve = 0.14 * sin(haDiP.x * 2.5 + uHaDiTime * 0.35) + 0.045 * haDiP.x;',
          'float haDiWidth = mix(0.19, 0.035, smoothstep(0.02, 0.95, abs(haDiP.x)));',
          'float haDiDistance = abs(haDiP.y - haDiCurve);',
          'haDiMask = (1.0 - smoothstep(haDiWidth * 0.42, haDiWidth, haDiDistance)) * (1.0 - smoothstep(0.72, 0.99, abs(haDiP.x)));'
        ].join('\n'),
        spark: [
          'float haDiCurve = 0.035 * sin(haDiP.x * 5.0 + uHaDiTime);',
          'float haDiWidth = mix(0.16, 0.018, smoothstep(0.0, 0.94, abs(haDiP.x)));',
          'float haDiDistance = abs(haDiP.y - haDiCurve);',
          'haDiMask = (1.0 - smoothstep(haDiWidth * 0.36, haDiWidth, haDiDistance)) * (1.0 - smoothstep(0.76, 0.99, abs(haDiP.x)));'
        ].join('\n'),
        ring: [
          'float haDiRingRadius = 0.62 + (haDiNoiseValue - 0.5) * 0.035;',
          'float haDiRingDistance = abs(haDiRadius - haDiRingRadius);',
          'haDiMask = 1.0 - smoothstep(0.035, 0.13, haDiRingDistance);'
        ].join('\n'),
        core: [
          'float haDiEdge = 0.82 + (haDiNoiseValue - 0.5) * 0.15 + sin(haDiAngle * 9.0 + uHaDiTime * 0.28) * 0.025;',
          'haDiMask = 1.0 - smoothstep(haDiEdge - 0.23, haDiEdge + 0.025, haDiRadius);'
        ].join('\n')
      };
      const maskBlock = [
        '#include <map_fragment>',
        'vec2 haDiP = vMapUv * 2.0 - 1.0;',
        'float haDiRadius = length(haDiP);',
        'float haDiAngle = atan(haDiP.y, haDiP.x);',
        'float haDiNoiseValue = haDiFbm(haDiP * 4.3 + vec2(uHaDiTime * 0.11, -uHaDiTime * 0.07));',
        'float haDiMask = 0.0;',
        shapeMasks[shape],
        'diffuseColor.a *= clamp(haDiMask, 0.0, 1.0);',
        'if (diffuseColor.a < 0.003) discard;'
      ].join('\n');
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', maskBlock);
      material.userData.haDiCompiledShader = shader;
    };
    material.customProgramCacheKey = () => 'ha-di-organic-mask-' + shape + '-20261127a';
    material.userData.haDiClock = clock;
    organicMaskMaterials.push(material);
    material.needsUpdate = true;
  }

  function updateOrganicMaskTime(time) {
    for (const material of organicMaskMaterials) {
      const shader = material.userData.haDiCompiledShader;
      if (shader && shader.uniforms.uHaDiTime) shader.uniforms.uHaDiTime.value = time;
    }
  }

  async function loadKenneySprite(key, filename) {
    try {
      const response = await fetch(new URL('../assets/vfx/' + filename + '.b64', import.meta.url));
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const encoded = (await response.text()).replace(/\s/g, '');
      const image = new Image();
      image.src = 'data:image/png;base64,' + encoded;
      if (image.decode) await image.decode();
      else await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
      });
      const texture = new THREE.Texture(image);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 2;
      texture.needsUpdate = true;
      const previous = spriteTextures[key];
      spriteTextures[key] = texture;
      for (const material of spriteConsumers[key]) {
        material.map = texture;
        material.needsUpdate = true;
      }
      previous?.dispose?.();
    } catch (error) {
      console.warn('HA-DI: usando textura procedural de fallback para ' + filename, error);
    }
  }

  loadKenneySprite('magic', 'kenney-magic-01.png');
  loadKenneySprite('smoke', 'kenney-smoke-03.png');
  loadKenneySprite('circle', 'kenney-circle-03.png');
  loadKenneySprite('spark', 'kenney-spark-07.png');
  loadKenneySprite('slash', 'kenney-slash-02.png');

  let casting = false;
  let castElapsed = 0;
  let activeTarget = null;
  let castZone = null;
  let impactApplied = false;
  let impactActive = false;
  let impactAge = 0;

  // Impacto persistente: o conjunto visual é reutilizado em cada conjuração.
  const impactGroup = new THREE.Group();
  impactGroup.name = 'HA-DI · explosão de poeira original';
  impactGroup.visible = false;
  scene.add(impactGroup);
  const officialShockwave=createParticleFXShockwave(THREE);impactGroup.add(officialShockwave.sprite);
  let officialImpact=false;

  const impactFlash = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 24, 16),
    new THREE.MeshBasicMaterial({
      color: 0xffefb8, transparent: true, opacity: 0.98,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
    })
  );
  impactGroup.add(impactFlash);

  const impactShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 22, 16),
    new THREE.MeshBasicMaterial({
      color: 0xffc34f, transparent: true, opacity: 0.78, wireframe: true,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
    })
  );
  impactGroup.add(impactShell);

  const impactCoreMaterial = new THREE.SpriteMaterial({
    color: 0xffe6a0, transparent: true, opacity: 0.98,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
  });
  useSprite('magic', impactCoreMaterial);
  applyOrganicAlphaMask(impactCoreMaterial, 'core');
  const impactCoreSprite = new THREE.Sprite(impactCoreMaterial);
  impactCoreSprite.scale.set(0.9, 0.9, 1);
  impactGroup.add(impactCoreSprite);

  const floorSigilMaterial = new THREE.MeshBasicMaterial({
    color: 0xffc04b, transparent: true, opacity: 0.82,
    blending: THREE.AdditiveBlending, depthWrite: false,
    side: THREE.DoubleSide, toneMapped: false
  });
  useSprite('circle', floorSigilMaterial);
  applyOrganicAlphaMask(floorSigilMaterial, 'ring');
  const floorSigil = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), floorSigilMaterial);
  floorSigil.rotation.x = -Math.PI / 2;
  impactGroup.add(floorSigil);

  const shockwave = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.035, 8, 64),
    new THREE.MeshBasicMaterial({
      color: 0xffe3a0, transparent: true, opacity: 0.98,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
    })
  );
  impactGroup.add(shockwave);

  const groundWave = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.026, 8, 64),
    new THREE.MeshBasicMaterial({
      color: GOLD, transparent: true, opacity: 0.94,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
    })
  );
  groundWave.rotation.x = -Math.PI / 2;
  impactGroup.add(groundWave);

  const slashMaterial = new THREE.SpriteMaterial({
    color: 0xffd36a, transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
  });
  useSprite('slash', slashMaterial);
  applyOrganicAlphaMask(slashMaterial, 'slash');
  const slash = new THREE.Sprite(slashMaterial);
  slash.scale.set(1.9, 1.15, 1);
  slash.material.rotation = -0.35;
  impactGroup.add(slash);

  const impactRayCount = 18;
  const impactSparkCount = 22;
  const impactSmokeCount = 24;
  const rayInstances = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.008, 0.032, 1, 5, 1),
    new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.94,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
    }),
    impactRayCount
  );
  rayInstances.frustumCulled = false;
  impactGroup.add(rayInstances);

  const sparkMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.98,
    blending: THREE.AdditiveBlending, depthWrite: false,
    side: THREE.DoubleSide, toneMapped: false
  });
  useSprite('spark', sparkMaterial);
  applyOrganicAlphaMask(sparkMaterial, 'spark');
  const sparkInstances = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1), sparkMaterial, impactSparkCount
  );
  sparkInstances.frustumCulled = false;
  impactGroup.add(sparkInstances);

  const smokeMaterial = new THREE.MeshBasicMaterial({
    color: 0xc5af91, transparent: true, opacity: 0.40,
    blending: THREE.NormalBlending, depthWrite: false,
    side: THREE.DoubleSide, toneMapped: false
  });
  useSprite('smoke', smokeMaterial);
  applyOrganicAlphaMask(smokeMaterial, 'smoke');
  const smokeInstances = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1), smokeMaterial, impactSmokeCount
  );
  smokeInstances.frustumCulled = false;
  impactGroup.add(smokeInstances);
  for(const old of [impactShell,floorSigil,shockwave,slash,rayInstances])old.visible=false;

  const impactRayStates = Array.from({ length: impactRayCount }, (_, i) => ({
    direction: new THREE.Vector3(),
    length: 0.72 + Math.random() * 0.72,
    pale: i % 4 === 0
  }));
  const impactSparkStates = Array.from({ length: impactSparkCount }, (_, i) => ({
    position: new THREE.Vector3(),
    velocity: new THREE.Vector3(),
    baseSize: 0.075 + Math.random() * 0.12,
    spin: Math.random() * Math.PI * 2,
    pale: i % 4 === 0
  }));
  const impactSmokeStates = Array.from({ length: impactSmokeCount }, () => ({
    position: new THREE.Vector3(),
    velocity: new THREE.Vector3(),
    baseSize: 0.44 + Math.random() * 0.38,
    phase: Math.random() * Math.PI * 2
  }));

  const instanceDummy = new THREE.Object3D();
  const instanceUp = new THREE.Vector3(0, 1, 0);
  const instanceZ = new THREE.Vector3(0, 0, 1);
  const instanceSpin = new THREE.Quaternion();
  const instanceCameraSpin = new THREE.Quaternion();

  for (let i = 0; i < impactRayCount; i++) {
    rayInstances.setColorAt(i, new THREE.Color(impactRayStates[i].pale ? PALE_GOLD : GOLD));
  }
  for (let i = 0; i < impactSparkCount; i++) {
    sparkInstances.setColorAt(i, new THREE.Color(impactSparkStates[i].pale ? 0xfff3c0 : 0xffbd42));
  }
  rayInstances.instanceColor.needsUpdate = true;
  sparkInstances.instanceColor.needsUpdate = true;

  function createImpact(position, floorHeight = position.y - 1) {
    onSpellResidue?.({point:position,zone:controller.zone,spell:"ha-di",floor:floorHeight});
    impactGroup.position.copy(position);
    impactGroup.visible = true;
    impactAge = 0;
    impactActive = true;
    officialImpact=officialShockwave.ready();
    officialShockwave.sprite.position.set(0,floorHeight-position.y+.05,0);
    for(const layer of [impactFlash,impactCoreSprite,groundWave,sparkInstances,smokeInstances])layer.visible=!officialImpact;
    if(officialImpact){officialShockwave.update(0);return;}
    officialShockwave.sprite.visible=false;

    impactFlash.scale.setScalar(0.18);
    impactFlash.material.opacity = 0.98;
    impactShell.scale.setScalar(0.18);
    impactShell.material.opacity = 0.78;
    impactCoreSprite.scale.set(0.9, 0.9, 1);
    impactCoreMaterial.opacity = 0.98;
    floorSigil.position.y = floorHeight - position.y + 0.025;
    floorSigil.scale.setScalar(0.34);
    floorSigilMaterial.opacity = 0.82;
    shockwave.quaternion.copy(camera.quaternion);
    shockwave.scale.setScalar(0.3);
    shockwave.material.opacity = 0.98;
    groundWave.position.y = floorHeight - position.y + 0.045;
    groundWave.scale.setScalar(0.24);
    groundWave.material.opacity = 0.94;
    slash.scale.set(1.1, 0.8, 1);
    slash.material.rotation = -0.35;
    slashMaterial.opacity = 0.9;

    for (const ray of impactRayStates) {
      ray.direction.set(
        Math.random() * 2 - 1,
        0.12 + Math.random() * 1.15,
        Math.random() * 2 - 1
      ).normalize();
    }
    for (const spark of impactSparkStates) {
      spark.velocity.set(
        Math.random() * 2 - 1,
        Math.random() * 1.8 - 0.05,
        Math.random() * 2 - 1
      ).normalize();
      spark.position.copy(spark.velocity).multiplyScalar(0.12 + Math.random() * 0.18);
      spark.velocity.multiplyScalar(2.8 + Math.random() * 4.8);
      spark.spin = Math.random() * Math.PI * 2;
    }
    for (const [i,puff] of impactSmokeStates.entries()) {
      const column=i>=18;
      const theta=(i/impactSmokeStates.length)*(Math.PI*2)+Math.random()*.15;
      const radial=column?.03+Math.random()*.17:.20+Math.random()*.27;
      puff.position.set(Math.cos(theta)*radial,floorHeight-position.y+.075+Math.random()*.14,Math.sin(theta)*radial);
      const speed=column?.14+Math.random()*.35:2.45+Math.random()*.76;
      puff.velocity.set(Math.cos(theta)*speed,column?.69+Math.random()*.42:.17+Math.random()*.28,Math.sin(theta)*speed);
      smokeInstances.setColorAt(i,new THREE.Color(column?0xb7adaa:i%3===0?0xc5ad91:0xf8eee0));
      puff.phase=Math.random()*Math.PI*2;
    }
  }

  function updateImpact(dt) {
    if (!impactActive) return;
    impactAge += dt;
    if(officialImpact){
      officialShockwave.update(impactAge);
      if(impactAge>=SHOCKWAVE_SECONDS){impactActive=false;impactGroup.visible=false;}
      return;
    }
    updateOrganicMaskTime(impactAge);
    const t = Math.min(1, impactAge / 1.42);
    const fade = 1 - t;
    const brief=end=>1-THREE.MathUtils.smoothstep(impactAge,0,end);

    impactFlash.scale.setScalar((0.18 + t * 3.1)*1.55);
    impactFlash.material.opacity = .84*brief(.09);
    impactShell.scale.setScalar(0.18 + t * 2.9);
    impactShell.material.opacity = 0.78 * fade;
    impactCoreSprite.scale.setScalar((0.35 + t * 2.3)*1.55);
    impactCoreMaterial.opacity = .73*brief(.14);
    floorSigil.scale.setScalar(0.34 + t * 2.55);
    floorSigilMaterial.opacity = 0.82 * fade;
    shockwave.scale.setScalar(0.3 + t * 3.8);
    shockwave.material.opacity = 0.98 * fade;
    groundWave.scale.setScalar(.28+3.65*THREE.MathUtils.smoothstep(impactAge,0,.31));
    groundWave.material.opacity = .47*brief(.24);
    slash.scale.set((1.1 + t * 2.5)*1.55, (0.8 + t * 1.1)*1.55, 1);
    slashMaterial.opacity = 0.9 * fade;
    slashMaterial.rotation += dt * 1.8;

    rayInstances.material.opacity = 0.94 * fade;
    for (let i = 0; i < impactRayCount; i++) {
      const ray = impactRayStates[i];
      instanceDummy.position.copy(ray.direction).multiplyScalar(0.2 + t * 0.48);
      instanceDummy.quaternion.setFromUnitVectors(instanceUp, ray.direction);
      instanceDummy.scale.set(1, ray.length * (0.82 + t * 0.9), 1);
      instanceDummy.updateMatrix();
      rayInstances.setMatrixAt(i, instanceDummy.matrix);
    }
    rayInstances.instanceMatrix.needsUpdate = true;

    sparkMaterial.opacity = .64*brief(.36);
    instanceCameraSpin.copy(camera.quaternion);
    for (let i = 0; i < impactSparkCount; i++) {
      const spark = impactSparkStates[i];
      spark.velocity.y -= 5.4 * dt;
      spark.position.addScaledVector(spark.velocity, dt);
      spark.spin += dt * 7;
      const size = spark.baseSize * (0.78 + fade * 0.4);
      instanceSpin.setFromAxisAngle(instanceZ, spark.spin);
      instanceDummy.position.copy(spark.position);
      instanceDummy.quaternion.copy(instanceCameraSpin).multiply(instanceSpin);
      instanceDummy.scale.set(size, size, 1);
      instanceDummy.updateMatrix();
      sparkInstances.setMatrixAt(i, instanceDummy.matrix);
    }
    sparkInstances.instanceMatrix.needsUpdate = true;

    smokeMaterial.opacity = .85*THREE.MathUtils.smoothstep(impactAge,0,.09)*(1-THREE.MathUtils.smoothstep(impactAge,.32,1.42));
    smokeInstances.instanceColor.needsUpdate=true;
    for (let i = 0; i < impactSmokeCount; i++) {
      const puff = impactSmokeStates[i];
      puff.position.addScaledVector(puff.velocity, dt);
      puff.velocity.x*=Math.exp(-dt*.9);puff.velocity.z*=Math.exp(-dt*.9);
      puff.position.y += Math.sin(impactAge * 3.2 + puff.phase) * dt * 0.08;
      const size = puff.baseSize * (.92 + t * 1.95);
      instanceSpin.setFromAxisAngle(instanceZ, impactAge * 0.35 + puff.phase);
      instanceDummy.position.copy(puff.position);
      instanceDummy.quaternion.copy(instanceCameraSpin).multiply(instanceSpin);
      instanceDummy.scale.set(size, size, 1);
      instanceDummy.updateMatrix();
      smokeInstances.setMatrixAt(i, instanceDummy.matrix);
    }
    smokeInstances.instanceMatrix.needsUpdate = true;

    if (t >= 1) {
      impactActive = false;
      impactGroup.visible = false;
    }
  }

  async function prepare(renderer) {
    if (!renderer || typeof renderer.compileAsync !== 'function') return false;
    const warmScene = new THREE.Scene();
    const warmCamera = new THREE.PerspectiveCamera(55, 1, 0.1, 50);
    warmCamera.position.set(0, 0, 5);
    warmCamera.lookAt(0, 0, 0);
    for (const live of [glyphGroup, impactGroup]) {
      const object=live.clone(true);
      object.visible=true;
      object.position.set(0, 0, 0);
      warmScene.add(object);
    }
    try {
      await renderer.compileAsync(warmScene, warmCamera);
      if(officialShockwave.ready())renderer.initTexture?.(officialShockwave.texture);
      return true;
    } catch (error) {
      console.warn('HA-DI: pré-compilação indisponível; o feitiço continuará com compilação normal.', error);
      return false;
    }
  }

  let fixedMark=null,duelMarkLife=0,duelHandAge=-1;
  // A formal impact still needs a legible tactical warning. It is a floor
  // outline matching the real hit radius, not another large hieroglyph.
  const warning=new THREE.Mesh(new THREE.RingGeometry(HA_DI.hitRadius-.028,HA_DI.hitRadius,48),new THREE.MeshBasicMaterial({
    color:PALE_GOLD,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));
  warning.name='HA-DI · aviso de impacto no duelo';warning.rotation.x=-Math.PI/2;warning.visible=false;scene.add(warning);
  const strikeCharge=createHadiChargeVfx({T:THREE,root:scene,camera,applySpark:material=>useSprite('spark',material)});
  function presentCastGlyph(t=castElapsed,arena=false){
    const muzzle=arena?getStaffMuzzle('strike'):null;
    // The formal duel never displays a hand-origin cast if its required staff is unavailable.
    if(arena&&!muzzle){glyphGroup.visible=false;strikeCharge.hide('player');return;}
    const hand=muzzle?.origin??character.getCastPalmPosition?.('Left');
    if(!hand){strikeCharge.hide('player');return;}
    strikeCharge.present('player',hand,t);
    const forward=character.getForward?.().setY(0).normalize();
    if(!forward||forward.lengthSq()<.8)return;
    const opacity=THREE.MathUtils.smoothstep(t,.11,.25)*(1-THREE.MathUtils.smoothstep(t,.49,.58));
    glyphGroup.visible=opacity>.01;
    glyphGroup.position.copy(hand);
    if(!arena)glyphGroup.position.addScaledVector(forward,.18).y+=.085;
    glyphGroup.quaternion.copy(camera.quaternion);
    glyphGroup.scale.setScalar(.63);glyphMaterial.opacity=opacity*.95;
  }
  function duelHaDi(phase,point,duration,actor){
    if(phase==='charge'){strikeCharge.present(actor,point,duration);return;}
    if(phase==='cast'){duelHandAge=0;}
    else if(phase==='mark'){
      duelMarkLife=Math.max(.16,duration??.32);
      warning.position.copy(point);warning.position.y=point.y-.94+.025;warning.visible=true;warning.material.opacity=.83;
    }
    else if(phase==='impact'){duelMarkLife=0;warning.visible=false;createImpact(point,point.y-.94);}
  }
  function finishCast() {
    strikeCharge.hide('player');
    glyphGroup.visible = false;
    glyphMaterial.opacity = 0;
    if(character.amaxMotionStatus?.mode==='strike')character.stopAmaxMotion?.();
    casting = false;
    activeTarget = null;fixedMark=null;
    castZone = null;
    impactApplied = false;
  }

  function targetPosition(target){
    if(!target)return null;
    if(target.kind==='ground-focus')return target.position;
    return target.kind==='spell-prop'?target.position:target.state?.group?.position.clone()
      .add(new THREE.Vector3(0,1.05*target.state.fullScale,0));
  }
  function canCastHaDi() {
    return !casting && !character.amaxMotionStatus && !character.activeActionId && canUseWorldCast() && canSpendEnergy(spellCost);
  }
  function findWorldTarget(){
    const context={position:controller.getPosition(),forward:controller.getForward(),zone:controller.zone};
    return trainingRoom.findHaDiTarget(context) ?? readGroundFocus(context);
  }

  function castHaDi() {
    if (casting) return { success: false, message: 'Carter já está conjurando HA-DI.' };
    if (!canSpendEnergy(spellCost)) {
      return { success: false, message: 'Energia insuficiente para conjurar HA-DI. Aguarde a recarga.' };
    }
    if(!canUseWorldCast())return {success:false,message:'Volte ao chão antes de conjurar HA-DI.'};
    const target = findWorldTarget();
    if (!target) {
      return {
        success: false,
        message: 'Não há ponto livre à frente para marcar HA-DI.'
      };
    }

    if(character.amaxMotionStatus||character.activeActionId)return {success:false,message:'Termine o gesto atual para conjurar HA-DI.'};
    if(!character.startGrimoireMotion?.('strike',{centerStrike:true}))return {success:false,message:'Aguarde o gesto de conjuração do HA-DI carregar.'};
    if (!spendEnergy(spellCost)) {
      character.stopAmaxMotion?.();
      return { success: false, message: 'Não foi possível consumir a energia necessária para HA-DI.' };
    }
    activeTarget = target;
    castZone = controller.zone;
    casting = true;
    castElapsed = 0;
    impactApplied = false;
    glyphGroup.visible = false;fixedMark=null;
    glyphGroup.scale.setScalar(0.12);
    glyphMaterial.opacity = 1;
    controller.setCastBraced?.(true);
    character.lookAt?.(null);
    character.faceTarget?.(target.position);
    onSpellAudio?.('conjure',controller.getPosition());

    return { success: true, message: 'HA-DI! O impacto será marcado perto do alvo.' };
  }

  function update(dt) {
    strikeCharge.resetNpc();
    if (casting) {
      castElapsed += dt;
      if (controller.zone !== castZone) {
        finishCast();
      } else {
        if(!fixedMark&&castElapsed>=HA_DI.release&&castElapsed<HA_DI.release+dt*1.1){
          const current=targetPosition(activeTarget);
          if(current)fixedMark=activeTarget.kind==='ground-focus'?current:makeHaDiMark(controller.getPosition(),current);
        }
        // Cast cue belongs to the actual KinemIQ casting hand. The distinct
        // destination data is used by the impact, not drawn as a large glyph.
        presentCastGlyph();
        if(castElapsed>=HA_DI.impact&&!impactApplied){
          impactApplied=true;glyphGroup.visible=false;
          const current=targetPosition(activeTarget);
          if(current&&haDiTargetInMark(current,fixedMark)){
            const floor=activeTarget.kind==='spell-prop'||activeTarget.kind==='ground-focus'?activeTarget.impactFloor:activeTarget.state.group.position.y;
            if(activeTarget.kind==='ground-focus'||trainingRoom.applyHaDi(activeTarget)){
              const point=new THREE.Vector3(fixedMark.x,fixedMark.y,fixedMark.z);
              onSpellAudio?.('impact',point);createImpact(point,floor);
            }
          }
        }
        if (castElapsed >= 1.68) finishCast();
      }
    }
    if(duelMarkLife>0){
      duelMarkLife=Math.max(0,duelMarkLife-dt);
      warning.visible=duelMarkLife>0;warning.material.opacity=.83*THREE.MathUtils.clamp(duelMarkLife/.13,0,1);
    }
    if(!casting&&duelHandAge>=0){
      duelHandAge+=dt;presentCastGlyph(duelHandAge,true);
      if(duelHandAge>=.58){duelHandAge=-1;strikeCharge.hide('player');}
    }
    updateImpact(dt);
  }

  return {
    castHaDi,duelHaDi,chargeDiagnostics:()=>strikeCharge.status(),impactDiagnostics:()=>({original:officialImpact,assetReady:officialShockwave.ready(),frame:officialShockwave.frame()}),
    canCastHaDi,
    cloneHiNehmGoldSpark() {
      const mat = sparkMaterial.clone();
      mat.onBeforeCompile = sparkMaterial.onBeforeCompile;
      mat.customProgramCacheKey = sparkMaterial.customProgramCacheKey.bind(sparkMaterial);
      mat.color.setHex(GOLD);
      return mat;
    },
    update,
    prepare,
    get isCasting() { return casting; }
  };
}
