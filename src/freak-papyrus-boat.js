import {createFreakBoatMagic} from './freak-boat-magic.mjs?v=freak-three-deep-pulls-20261219';
import {FREAK_SEAT_FIT as seatFit} from './freak-seat-fit.mjs?v=freak-three-pull-20261219';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const CANOE_ASSET=new URL('../assets/models/vinish-freak-papyrus-canoe-open.glb',import.meta.url).href;
// Segunda embarcação da Brooklyn House: canoa/trenó aberto de papiro para Freak.
// Casco de papiro: Egyptian Reed Boat de Vinish.Dev, CC BY 4.0, adaptado para reboque.
// Não substitui o barco de chegada de Carter e Sadie em src/papyrus-boat.js.
export function buildFreakPapyrusBoat({ THREE, scene, interactables, berth=null }) {
  const boat = new THREE.Group();
  boat.name = 'barco de papiro de Freak — trenó aberto';
  const basePosition = new THREE.Vector3(berth?.x??33.4,berth?.y??-.58,berth?.z??41.1);
  boat.position.copy(basePosition);
  const idleYaw=berth?berth.yaw+Math.PI:0;
  boat.rotation.y=idleYaw;
  scene.add(boat);

  const weaveCanvas = document.createElement('canvas');
  weaveCanvas.width = 512;
  weaveCanvas.height = 512;
  const context = weaveCanvas.getContext('2d');
  context.fillStyle = '#b99461';
  context.fillRect(0, 0, 512, 512);
  let seed = 88421;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let y = 0; y < 512; y += 8) {
    context.strokeStyle = y % 16 === 0 ? '#d5b67d' : '#8c6940';
    context.lineWidth = 2 + random() * 2;
    context.globalAlpha = 0.54 + random() * 0.3;
    context.beginPath();
    context.moveTo(0, y + random() * 3);
    context.bezierCurveTo(150, y - 3, 340, y + 4, 512, y + random() * 2);
    context.stroke();
  }
  for (let x = 0; x < 512; x += 10) {
    context.strokeStyle = x % 20 === 0 ? '#e0c28e' : '#715334';
    context.lineWidth = 1.4 + random() * 1.4;
    context.globalAlpha = 0.4 + random() * 0.25;
    context.beginPath();
    context.moveTo(x + random() * 2, 0);
    context.lineTo(x - 3 + random() * 5, 512);
    context.stroke();
  }
  context.globalAlpha = 1;
  const weave = new THREE.CanvasTexture(weaveCanvas);
  weave.colorSpace = THREE.SRGBColorSpace;
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(2.1, 1.7);
  weave.anisotropy = 8;

  const reedMaterials = [
    new THREE.MeshStandardMaterial({ color: 0xd3b17a, map: weave, roughness: 0.96 }),
    new THREE.MeshStandardMaterial({ color: 0xb88e58, map: weave, roughness: 0.98 }),
    new THREE.MeshStandardMaterial({ color: 0xc7a16b, map: weave, roughness: 0.97 })
  ];
  const ropeMaterial = new THREE.MeshStandardMaterial({ color: 0x694c2d, roughness: 1 });
  const darkRopeMaterial = new THREE.MeshStandardMaterial({ color: 0x473522, roughness: 1 });
  const matMaterial = new THREE.MeshStandardMaterial({ map: weave, color: 0xe1c99b, roughness: 1, side: THREE.DoubleSide });

  function tube(name, points, material, radius, segments = 56, radial = 7) {
    const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, radial, false), material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    boat.add(mesh);
    return mesh;
  }

  // Casco leve construído por feixes vegetais paralelos, afinados e erguidos nas pontas.
  const offsets = [-0.72, -0.54, -0.36, -0.18, 0, 0.18, 0.36, 0.54, 0.72];
  offsets.forEach((offset, index) => {
    const points = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const z = -3.7 + t * 7.4;
      const taper = 0.24 + 0.76 * Math.pow(Math.sin(Math.PI * t), 0.62);
      const rise = Math.pow(Math.abs(2 * t - 1), 3.0) * 0.62;
      const edgeLift = Math.pow(Math.abs(offset) / 0.72, 2) * 0.12;
      points.push([offset * taper, 0.24 + rise + edgeLift, z]);
    }
    tube('feixe longitudinal de papiro ' + (index + 1), points,
      reedMaterials[index % reedMaterials.length], index === 0 || index === 8 ? 0.105 : 0.125, 64, 8);
  });

  // Rolos laterais e amarrações transversais mantêm a leitura de fibras amarradas.
  for (const side of [-1, 1]) {
    tube('rolo de borda do casco', [
      [side * 0.58, 0.42, -3.48], [side * 0.78, 0.58, -2.6],
      [side * 0.82, 0.54, -1.2], [side * 0.82, 0.52, 1.2],
      [side * 0.78, 0.58, 2.6], [side * 0.58, 0.42, 3.48]
    ], reedMaterials[1], 0.16, 64, 8);
    tube('amarração longitudinal da borda', [
      [side * 0.66, 0.55, -3.3], [side * 0.84, 0.68, -2.2],
      [side * 0.86, 0.66, 0], [side * 0.84, 0.68, 2.2],
      [side * 0.66, 0.55, 3.3]
    ], ropeMaterial, 0.047, 64, 6);
  }
  for (let i = 0; i < 8; i++) {
    const z = -3.0 + i * 0.86;
    tube('laço transversal de fibra', [
      [-0.77, 0.52, z - 0.12], [-0.79, 0.38, z],
      [-0.48, 0.27, z + 0.03], [0, 0.23, z],
      [0.48, 0.27, z - 0.03], [0.79, 0.38, z],
      [0.77, 0.52, z + 0.12]
    ], i % 2 ? ropeMaterial : darkRopeMaterial, 0.039, 34, 6);
  }

  // Piso interno e dois assentos baixos trançados; a canoa continua aberta, sem cabana.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 6.0), matMaterial);
  floor.name = 'esteira do piso interno do barco de Freak';
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, seatFit.floorY, 0);
  floor.receiveShadow = true;
  boat.add(floor);
  // Preserve these low-cost stand-ins until the authored hull has loaded.
  const fallbackHull=boat.children.slice();
  const benchMat=matMaterial.clone();benchMat.color.setHex(0x42615b);
  for (const z of [seatFit.aftZ, -seatFit.aftZ]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.34, seatFit.benchHeight, .48), benchMat);
    seat.name = 'banco transversal de papiro trançado';
    seat.position.set(0, seatFit.benchTop-seatFit.benchHeight/2, z);
    seat.castShadow = true;
    seat.receiveShadow = true;
    boat.add(seat);
    for (const side of [-1, 1]) {
      const standHeight=seatFit.benchTop-seatFit.benchHeight-seatFit.floorY;
      const stand=new THREE.Mesh(new THREE.BoxGeometry(.13,standHeight,.34),reedMaterials[1]);
      stand.name='pé de madeira do banco';
      stand.position.set(side*.52,seatFit.floorY+standHeight/2,z);
      stand.castShadow=true;stand.receiveShadow=true;boat.add(stand);
      tube('amarração do assento ao casco', [
        [side * .55, seatFit.benchTop-.035, z-.17], [side * .65, seatFit.floorY+.07, z],
        [side * .55, seatFit.benchTop-.035, z+.17]
      ], ropeMaterial, .022, 16, 5);
    }
  }

  // Laços reforçados na proa: pontos de conexão previstos para o reboque futuro.
  const towAnchors = [];
  const yoke=new THREE.Mesh(new THREE.BoxGeometry(.82,.12,.17),reedMaterials[1]);
  yoke.name='travessa dos olhais';yoke.position.set(0,.655,3.32);yoke.visible=false;boat.add(yoke);
  let hullState='waiting',authoredHull=null,disposed=false;
  const disposeHull=model=>model?.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
  function prepareHull(){
    if(disposed||hullState!=='waiting')return;
    hullState='loading';
    new GLTFLoader().load(CANOE_ASSET,({scene:model})=>{
      if(disposed){disposeHull(model);return;}
      const box=new THREE.Box3().setFromObject(model);
      const length=box.max.z-box.min.z;
      if(!Number.isFinite(length)||Math.abs(length-7.4)>.15){disposeHull(model);hullState='fallback';return;}
      model.name='Canoa aberta de papiro · Vinish.Dev';
      model.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});
      authoredHull=model;boat.add(model);
      for(const m of fallbackHull)m.visible=false;
      yoke.visible=true;hullState='vinish';
    },undefined,()=>{if(!disposed)hullState='fallback';});
  }
  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.024, 8, 20), ropeMaterial);
    loop.name = 'olhal trançado para cabo de reboque';
    loop.position.set(side * 0.34, 0.72, 3.32);
    loop.rotation.x = Math.PI / 2;
    loop.castShadow = true;
    boat.add(loop);
    const anchor = new THREE.Object3D();
    anchor.name = side < 0 ? 'FreakTowAnchorLeft' : 'FreakTowAnchorRight';
    anchor.position.copy(loop.position);
    boat.add(anchor);
    towAnchors.push(anchor);
  }

  // Uma amarra discreta liga a canoa ao cabeço já existente junto à margem.
  // Ela permanece estática enquanto o barco está atracado; não é o cabo de voo.
  const tieStart = berth?new THREE.Vector3(berth.x+2.45,berth.y+.63,berth.z+.70):new THREE.Vector3(basePosition.x - 0.74, basePosition.y + 0.55, basePosition.z - 2.9);
  const tieMid = (berth?new THREE.Vector3(berth.x+2.55,berth.y+.20,berth.z+1.35):new THREE.Vector3(31.2,-.15,40.3));
  const tieEnd = (berth?new THREE.Vector3(berth.x+2.79,berth.y+.44,berth.z+2.80):new THREE.Vector3(28.7,.62,41));
  const mooringCurve = new THREE.CatmullRomCurve3([tieStart, tieMid, tieEnd]);
  const mooringRope = new THREE.Mesh(new THREE.TubeGeometry(mooringCurve, 28, 0.028, 6, false), ropeMaterial);
  mooringRope.name = 'cabo de amarração do barco de Freak ao cabeço do píer';
  mooringRope.castShadow = true;
  scene.add(mooringRope);

  const interactable = {
    kind: 'freak-papyrus-boat',
    label: 'Barco de Freak',
    name: 'Canoa de papiro de Freak',
    description: 'Uma canoa comprida e aberta, formada por feixes de papiro amarrados, com piso e assentos de esteira. Os dois olhais da proa prendem os cabos de reboque de Freak.',
    prompt: 'E / INTERAGIR · examinar barco de Freak',
    position: boat.position,
    radius: berth?5.5:10.2,
    onInteract: () => 'A canoa de papiro está atracada. Aproxime-se para embarcar.'
  };
  interactables.push(interactable);

  // A pulled cable reuses the existing rope material and the two modeled tow eyes.
  const ropeGeometry = new THREE.CylinderGeometry(.031, .031, 1, 6);
  const links = towAnchors.map((_,i) => Array.from({length:4},(_,segment)=>{
    const cable = new THREE.Mesh(ropeGeometry, ropeMaterial);
    cable.name = (i ? 'amarração direita até Freak' : 'amarração esquerda até Freak')+' · '+segment;
    cable.visible = false;
    scene.add(cable);
    return cable;
  }));
  const vertical = new THREE.Vector3(0, 1, 0);
  const eye = new THREE.Vector3(), delta = new THREE.Vector3(), a=new THREE.Vector3(), b=new THREE.Vector3();

  let boatMagic=null;
  function applyRidePose(hull, yaw, moored, {pitch=0,bank=0}={}) {
    if(berth&&!boatMagic)boatMagic=createFreakBoatMagic(THREE,scene,boat);
    boat.position.set(hull.x, hull.y, hull.z);
    boat.rotation.set(-pitch, yaw, bank,'YXZ');
    mooringRope.visible = moored;
  }

  function setTowEndpoint(endpoint,tension=0) {
    const sag=.08+.36*(1-THREE.MathUtils.clamp(tension,0,1));
    for (let i=0;i<links.length;i++) {
      if(endpoint)towAnchors[i].getWorldPosition(eye);
      for(let j=0;j<links[i].length;j++){
        const cable=links[i][j];
        cable.visible=Boolean(endpoint);
        if(!endpoint)continue;
        const t=j/links[i].length,u=(j+1)/links[i].length;
        a.copy(eye).lerp(endpoint,t);a.y-=sag*Math.sin(Math.PI*t);
        b.copy(eye).lerp(endpoint,u);b.y-=sag*Math.sin(Math.PI*u);
        delta.copy(b).sub(a);
        const length=delta.length();
        if(length<.01){cable.visible=false;continue;}
        cable.position.copy(a).addScaledVector(delta,.5);
        cable.quaternion.setFromUnitVectors(vertical,delta.divideScalar(length));
        cable.scale.set(1,length+.004,1);
      }
    }
  }

  function getRideSeat(target){
    return boat.localToWorld(target.set(0,seatFit.riderY,seatFit.riderZ));
  }

  function resetRidePose() {
    boatMagic?.clear();
    boat.position.copy(basePosition);
    boat.rotation.set(0,idleYaw,0);
    mooringRope.visible=true;
    setTowEndpoint(null);
  }

  function update(time) {
    if(berth)return;
    boat.position.y = basePosition.y + Math.sin(time * 0.82) * 0.025;
    boat.rotation.z = Math.sin(time * 0.7) * 0.0035;
    boat.rotation.x = Math.cos(time * 0.61) * 0.0025;
  }

  function dispose() {
    disposed=true;disposeHull(authoredHull);boatMagic?.dispose();
    scene.remove(boat);
    scene.remove(mooringRope, ...links.flat());
    ropeGeometry.dispose();
    const index = interactables.indexOf(interactable);
    if (index >= 0) interactables.splice(index, 1);
  }

  return { boat, basePosition, interactable, towAnchors, applyRidePose, getRideSeat, setTowEndpoint, resetRidePose, update, dispose,prepareHull,hullStatus:()=>hullState,
    updateMagic:(dt,phase,progress,bank)=>boatMagic?.update(dt,phase,progress,bank),magicStatus:()=>boatMagic?.snapshot()??null };
}