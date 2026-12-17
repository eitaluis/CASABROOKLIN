import {EXTERIOR_FLIGHT} from './exterior-flight-altitude.mjs?v=exterior-flight-altitude-20261217';
// Pilot scale, not survey coordinates. The game places Manhattan toward +X;
// +Z follows the Brooklyn shore toward the Williamsburg Bridge.
const freeze = v => Object.freeze(v);
export const FALCON_BASE = freeze({minX:-27,maxX:91,minY:-.025,maxY:EXTERIOR_FLIGHT.falconDock,minZ:19,maxZ:56});
export const FALCON_WATERFRONT = freeze({minX:-27,maxX:110,minY:-.025,maxY:EXTERIOR_FLIGHT.falconWaterfront,minZ:19,maxZ:124});
export const CARRIAGE_WATERFRONT = freeze({
  x:freeze([31.8,110]),y:freeze([-.58,EXTERIOR_FLIGHT.carriageWaterfront]),z:freeze([17,124]),assemblyCeiling:EXTERIOR_FLIGHT.carriageWaterfront+EXTERIOR_FLIGHT.assemblyHeadroom,waterOnly:true
});
export const LOOKOUT = freeze({x:18,y:0,z:116});
export const LANDING = freeze({x:13,y:0,z:108,radius:4.25});
const PROMENADE = freeze({minX:17,maxX:28,minZ:66,maxZ:122});
const overlap = (a,b) => a.minX<b.maxX && a.maxX>b.minX && a.minY<b.maxY &&
  a.maxY>b.minY && a.minZ<b.maxZ && a.maxZ>b.minZ;
const box=(x,y,z,w,h,d)=>({minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2,minZ:z-d/2,maxZ:z+d/2});
const sweep=(a,b,r)=>({
  minX:Math.min(a.x,b.x)-r,maxX:Math.max(a.x,b.x)+r,minY:Math.min(a.y,b.y)+.12,maxY:Math.max(a.y,b.y)+.65,
  minZ:Math.min(a.z,b.z)-r,maxZ:Math.max(a.z,b.z)+r
});
export function clearWaterfrontFalcon(a,b,obstacles=[],margin=.43) {
  const v=FALCON_WATERFRONT;
  if (b.x<v.minX||b.x>v.maxX||b.y<v.minY||b.y>v.maxY||b.z<v.minZ||b.z>v.maxZ) return false;
  if ((a.z>56||b.z>56)&&Math.min(a.x,b.x)-margin<-17.5) return false;
  const space=sweep(a,b,margin);
  // Respect both the coping and the water surface. No skim through the river,
  // shoreline or under the promenade; dry landing is deliberately separate.
  if (space.maxX>30.05 && space.minY<2.75) return false;
  return !obstacles.some(c=>overlap(space,c));
}
export function waterfrontLanding(p,zone,obstacles=[],walkReady=true) {
  if(zone!=='dock'||!p||Math.abs(p.y)>.08) return false;
  const legacy=p.x>=-26&&p.x<=28&&p.z>=20&&p.z<=55;
  const plaza=walkReady&&Math.hypot(p.x-LANDING.x,p.z-LANDING.z)<=LANDING.radius;
  return (legacy||plaza)&&clearWaterfrontFalcon(p,{...p,y:p.y+.95},obstacles,.60);
}
export function installWilliamsburgFlightSector({THREE,waterfront,walkPilot,walkablePlatforms}) {
  if(!walkPilot?.dryLanding||walkPilot.dryLanding[0]!==LANDING.x||walkPilot.dryLanding[2]!==LANDING.z)return null;
  const get=name=>waterfront.getObjectByName(name);
  const shore=get('solo urbano do Brooklyn');
  const bridge=get('aproximação do Brooklyn à Williamsburg Bridge — tabuleiro maciço da pista de aproximação');
  const quay=get('muro de cais do Brooklyn');
  if(!shore||!bridge||!quay)return null;
  const worldBox=new THREE.Box3();
  const read=node=>{
    const {min,max}=worldBox.setFromObject(node);
    return {minX:min.x,maxX:max.x,minY:min.y,maxY:max.y,minZ:min.z,maxZ:max.z};
  };
  const ground=read(shore),deck=read(bridge),seawall=read(quay);
  const landY=0;
  // Fail shut if existing geometry is renamed/shifted or bridge crowds this sector.
  if(ground.minX>-18||ground.maxX<28||ground.maxZ<124||ground.minZ>56||
    Math.abs(ground.maxY-landY)>.1||seawall.minX<28||deck.minZ<=FALCON_WATERFRONT.maxZ+.5)return null;
  const newObstacles=[];
  const visibleSolids=/fábrica de tijolo|platibanda de fábrica|pilar retangular de concreto|deck de madeira|estaca|defensas|aproximação do Brooklyn à Williamsburg Bridge|coroamento de pedra do cais do Brooklyn|muro de cais do Brooklyn|pilastra de cantaria|cabeço de amarração do cais principal/i;
  const collisionTop=Math.max(FALCON_WATERFRONT.maxY+1,CARRIAGE_WATERFRONT.assemblyCeiling);
  const region=box(46,collisionTop/2,75,140,collisionTop+2,102);
  waterfront.traverse(node=>{
    if(!node.isMesh||!visibleSolids.test(node.name))return;
    const solid=read(node);
    if(overlap(solid,region))newObstacles.push(solid);
  });
  if(!waterfrontLanding(LANDING,'dock',newObstacles))return null;
  const materials={
    path:new THREE.MeshStandardMaterial({color:0x998a6e,roughness:.89}),
    rails:new THREE.MeshStandardMaterial({color:0x2d3b3a,roughness:.64}),
    stone:new THREE.MeshStandardMaterial({color:0x766f62,roughness:.86}),
    wood:new THREE.MeshStandardMaterial({color:0x8c532e,roughness:.84}),
    soil:new THREE.MeshStandardMaterial({color:0x574332,roughness:1}),
    green:new THREE.MeshStandardMaterial({color:0x587353,roughness:.88}),
    lamp:new THREE.MeshStandardMaterial({color:0xf0c980,emissive:0xbc7934,emissiveIntensity:.38})
  };
  const instances = new Map();
  function put(name,x,y,z,w,h,d,material,{solid=false}={}) {
    if(!instances.has(material))instances.set(material,[]);
    instances.get(material).push({name,x,y,z,w,h,d});
    if(solid)newObstacles.push(box(x,y,z,w,h,d));
  }
  const {minX,maxX,minZ,maxZ}=PROMENADE;
  const pathX=(minX+maxX)/2;
  // Preserve the existing transverse street between the two walking sections.
  for(const [from,to] of [[minZ,75.3],[84.7,maxZ]]) {
    put('Passeio de Williamsburg · laje da orla',pathX,-.025,(from+to)/2,maxX-minX,.12,to-from,'path');
    walkablePlatforms.push({minX,maxX,minZ:from,maxZ:to,height:.035});
  }
  put('Praça da orla · terra firme',LANDING.x,-.029,LANDING.z,9.5,.11,10,'path');
  // Inlaid navigation marker: not a live network/ad asset or interacting collider.
  const ring=new THREE.Mesh(new THREE.RingGeometry(2.45,2.55,36),new THREE.MeshBasicMaterial({color:0xd6a05a,side:THREE.DoubleSide}));
  ring.name='Praça da orla · marco de pouso do falcão';ring.rotation.x=-Math.PI/2;ring.position.set(LANDING.x,.034,LANDING.z);waterfront.add(ring);
  for(const z of [89,99,111,120]){
    put('Passeio de Williamsburg · haste do lampião',25.6,1.35,z,.17,2.7,.17,'rails',{solid:true});
    put('Passeio de Williamsburg · cúpula âmbar',25.6,2.74,z,.36,.29,.36,'lamp',{solid:true});
  }
  for(const z of [93,114]){
    put('Passeio de Williamsburg · canteiro baixo',20.4,.26,z,2.3,.52,1.25,'stone',{solid:true});
    put('Passeio de Williamsburg · terra de plantio',20.4,.52,z,2.16,.06,1.1,'soil');
    put('Passeio de Williamsburg · vegetação do canteiro',20.4,.73,z,1.8,.39,.72,'green',{solid:true});
  }
  for(const z of [95.8,115.8]) {
    put('Mirante de Williamsburg · banco',22.8,.48,z,1.27,.15,.52,'wood',{solid:true});
    put('Mirante de Williamsburg · pés de banco',22.8,.22,z,.82,.44,.31,'rails',{solid:true});
  }
  // Visible rail segments remain on dry land, far from the water-borne carriage.
  for(const [from,to] of [[87,104],[111,122]]) {
    put('Mirante de Williamsburg · guarda-corpo baixo',27.6,1.00,(from+to)/2,.11,.15,to-from,'rails',{solid:true});
    for(let z=from;z<to;z+=3)put('Mirante de Williamsburg · montante',27.6,.52,z,.14,1.04,.14,'rails',{solid:true});
  }
  const unitBox=new THREE.BoxGeometry(1,1,1);
  const dummy=new THREE.Object3D();
  for(const [material,parts] of instances) {
    const batch=new THREE.InstancedMesh(unitBox,materials[material],parts.length);
    batch.name='Orla de Williamsburg · instâncias de '+material;
    batch.receiveShadow=true;
    parts.forEach(({x,y,z,w,h,d},i)=>{
      dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();
      batch.setMatrixAt(i,dummy.matrix);
    });
    batch.instanceMatrix.needsUpdate=true;
    batch.computeBoundingBox();batch.computeBoundingSphere();
    waterfront.add(batch);
  }
  // These solids are separate from indoor/default colliders. Feet use their
  // walker-only fence list, aircraft use independent geometry envelopes.
  return freeze({
    name:'Orla de Williamsburg', falconVolume:FALCON_WATERFRONT,
    carriageBounds:CARRIAGE_WATERFRONT, landing:LANDING, lookout:LOOKOUT,
    obstacles:freeze(newObstacles),
    walkingObstacles:freeze(newObstacles.filter(c=>c.maxY<4&&overlap(c,box(21,1,104,18,3,38))))
  });
}
