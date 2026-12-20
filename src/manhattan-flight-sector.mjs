import {EXTERIOR_FLIGHT} from './exterior-flight-altitude.mjs?v=wide-city-sky-20261219';
// Technical flight corridor above the existing East River and Manhattan waterfront.
const freeze=Object.freeze;
export const MANHATTAN_RIVER_BOUNDS=freeze({
  x:freeze([31.8,675]), y:freeze([-.58,EXTERIOR_FLIGHT.carriageManhattan]), z:freeze([17,83]),
  assemblyCeiling:EXTERIOR_FLIGHT.carriageManhattan+EXTERIOR_FLIGHT.assemblyHeadroom, manhattan:true, eastCruiseReference:640
});
export const MANHATTAN_QUAY=freeze({edgeX:587.4,clearanceY:3.8});
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));

export function manhattanFlightMapPoint(p,bounds=MANHATTAN_RIVER_BOUNDS) {
  const riverFraction=clamp((p.x-33.4)/(590-33.4),0,1);
  const cityFraction=clamp((p.x-590)/(bounds.x[1]-590),0,1);
  const westFraction=clamp((p.x-bounds.x[0])/(33.4-bounds.x[0]),0,1);
  const x=p.x>590 ? 252+5*cityFraction : bounds.wideSky&&p.x<33.4?9+169*westFraction:178+74*riverFraction;
  return {x:clamp(x,8,257),y:clamp(140-(p.z-41.1)*.36,8,208)};
}

export function prepareManhattanFlightSector({THREE,waterfront,bridgeGroup,flightBounds=MANHATTAN_RIVER_BOUNDS}) {
  const ground=waterfront?.getObjectByName('solo urbano de Manhattan');
  const quay=waterfront?.getObjectByName('coroamento de pedra do cais de Manhattan');
  if(!ground?.isMesh||!quay?.isMesh||!bridgeGroup?.isGroup)return null;
  const bounds=flightBounds;
  const city=new THREE.Box3().setFromObject(ground);
  const west=waterfront.getObjectByName('solo urbano do Brooklyn');
  const westGround=west?new THREE.Box3().setFromObject(west):null;
  if(bounds.wideSky&&(!westGround||westGround.min.x>bounds.x[0]||
    westGround.min.z>bounds.z[0]||westGround.max.z<bounds.z[1]))return null;
  const wall=new THREE.Box3().setFromObject(quay);
  const bridge=new THREE.Box3().setFromObject(bridgeGroup);
  if(city.isEmpty()||wall.isEmpty()||bridge.isEmpty()||city.min.x<589||city.min.x>591||
    city.max.x<bounds.x[1]||city.min.z>bounds.z[0]||city.max.z<bounds.z[1]||
    wall.min.x<MANHATTAN_QUAY.edgeX||wall.max.y>MANHATTAN_QUAY.clearanceY-.5||
    bridge.min.z<(bounds.wideSky?85:bounds.z[1]+2))return null;
  const box=new THREE.Box3(),solids=[];
  // These existing named solids remain collision candidates even while their
  // render chunks are culled. Never inspect a district's assets every frame.
  const physical=/cais|fábrica de tijolo|platibanda|deck de madeira|estaca|defensas|tabuleiro maciço|pilar retangular/i;
  waterfront.traverse(n=>{
    if(!n.isMesh||!n.visible||n.isInstancedMesh||!physical.test(n.name))return;
    const {min,max}=box.setFromObject(n);
    if(max.x<=bounds.x[0]||min.x>=bounds.x[1]||max.z<=bounds.z[0]||
      min.z>=bounds.z[1]||min.y>=bounds.assemblyCeiling)return;
    solids.push(freeze({minX:min.x,maxX:max.x,minY:min.y,maxY:max.y,minZ:min.z,maxZ:max.z}));
  });
  if(!solids.length)return null;
  return freeze({bounds,solids:freeze(solids)});
}
