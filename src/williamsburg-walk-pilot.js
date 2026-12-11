// Invisible, model-neutral pilot. The current exterior retains all rendering,
// materials and streaming; this only exposes a bounded piece of existing land.
const PARK = Object.freeze({ west: -18, east: 27, join: 56, end: 124 });
const PILOT_COLLIDERS_MAX_Y = 11; // Blocks Carter's jumps, not future flight.

export function installWilliamsburgWalkPilot({ THREE, waterfront, dock, walkablePlatforms }) {
  const find = name => waterfront.getObjectByName(name);
  const ground = find('solo urbano do Brooklyn');
  const quay = find('muro de cais do Brooklyn');
  const bridge = find('aproximação do Brooklyn à Williamsburg Bridge — tabuleiro maciço da pista de aproximação');
  const street = waterfront.children.find(node =>
    node.name === 'rua transversal do Brooklyn' && Math.abs(node.position.z - 80) < .5);
  if (!ground || !quay || !bridge || !street) return null;
  const boundsOf = node => new THREE.Box3().setFromObject(node);
  const land = boundsOf(ground), wall = boundsOf(quay), road = boundsOf(street), approach = boundsOf(bridge);
  const [minX, maxX, minZ, maxZ] = dock.bounds;
  const lookout = [18, land.max.y, 116];
  const landPad = [13, land.max.y, 108]; // Future dry player landing, never a boat mooring.
  const safeGeometry = land.min.x < PARK.west && land.max.x > PARK.east &&
    land.min.z < PARK.join && land.max.z > PARK.end && wall.min.x > PARK.east &&
    road.max.y - land.max.y <= .24 && road.min.z > PARK.join && road.max.z < PARK.end &&
    approach.min.z > PARK.end + 3 &&
    minX < PARK.west && maxX > PARK.east &&
    maxZ > PARK.join && maxZ < PARK.end;
  if (!safeGeometry) return null; // Changed waterfront geometry: leave the original dock untouched.

  const solid = (x0,x1,z0,z1,y0=-1,y1=PILOT_COLLIDERS_MAX_Y) => ({
    minX:x0,maxX:x1,minZ:z0,maxZ:z1,minY:y0,maxY:y1
  });
  dock.walkingBounds = [minX,maxX,minZ,PARK.end];
  // Restrict both wings of the shoreline extension; leave original roof,
  // portals, old harbor approaches and the river-pilot boarding dock untouched.
  dock.walkingColliders = [
    solid(minX-2,PARK.west,PARK.join,PARK.end+2),
    solid(PARK.east,maxX+2,PARK.join,PARK.end+2),
    solid(PARK.west,PARK.east,PARK.end,PARK.end+2)
  ];
  walkablePlatforms.push({
    minX:Math.max(PARK.west,road.min.x),maxX:Math.min(PARK.east,road.max.x),
    minZ:road.min.z,maxZ:road.max.z,height:road.max.y
  });
  // Flat dry ground stays at the existing exterior baseline (floor is ~5 cm
  // below that); only the higher modeled cross street needs an actual step.
  return Object.freeze({ lookout:Object.freeze(lookout), dryLanding:Object.freeze(landPad), region:PARK });
}
