import {HALL_HQ as plan} from './hall-hq-plan.mjs?v=approved-20261227-01';
// Named physical anchors shared by the room builder, player, and future escorts.
export const HALL_TRAINING_WALKWAY = Object.freeze({
  floorY:16.875, centerZ:0, innerX:-12.38, farX:-16.48,
  toTrainingX:-15.45, toHallX:-14.05, halfOpening:.58,
  hallStart:Object.freeze([-12.38,16.875,0]),
  trainingArrival:Object.freeze([-18.8,16.875,0])
});
const spec=HALL_TRAINING_WALKWAY;

export function isHallTrainingPair(a,b) {
  return (a==='hall'&&b==='training')||(a==='training'&&b==='hall');
}

// Prepare before the gallery crossing. Draw the neighbor along the actual sight
// corridor, not only inside the door trigger. Use a small outer band once drawn
// so pacing along its edge does not flash the neighboring room on and off.
export function hallTrainingProximity(zone,point,touch=false,shownRoom=null) {
  if((zone!=='hall'&&zone!=='training')||!point
    ||point.y<spec.floorY-.43||point.y>spec.floorY+1.8) return {prepare:null,secondary:null};
  const other=zone==='hall'?'training':'hall';
  const z=Math.abs(point.z-spec.centerZ);
  const warm=z<=6.2&&point.x>=-24&&point.x<=-6.5;
  const held=shownRoom===other ? .85 : 0;
  const depth=zone==='hall' ? (touch?-8.8:-7.8) : (touch?-20.4:-21.7);
  const show=warm&&z<=(touch?2.6:3.4)+held&&(zone==='hall'?point.x<=depth+held:point.x>=depth-held);
  return {prepare:warm?other:null,secondary:show?other:null};
}

/** One always-open stone doorway with a floor shared by both rooms.
 * No visual portal, screen overlay, third zone, controls or spawn point.
 */
export function installHallTrainingWalkway({THREE,root,stone,wood,bronze,colliders,groundSurfaces,walkablePlatforms}){
  const make=(name,x,y,z,w,h,d,material,solid=false)=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    mesh.name=name;mesh.position.set(x,y,z);mesh.receiveShadow=true;root.add(mesh);
    if(solid)colliders.push({minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2,minZ:z-d/2,maxZ:z+d/2});
    return mesh;
  };
  const y=spec.floorY;
  // One visual floor: stop precisely at the edge of the room's hardwood.
  const trainingWoodEdge=-15.15;
  const floor=make('Piso contínuo de nogueira · Grande Salão e Treino',
    (spec.innerX+trainingWoodEdge)/2,y-.111,0,spec.innerX-trainingWoodEdge,.220,1.84,wood);
  root.userData.trainingThreshold=floor;
  groundSurfaces.push(floor);
  walkablePlatforms.push({minX:-16.65,maxX:spec.innerX,minZ:-.92,maxZ:.92,height:y});
  for(const side of [-1,1]){
    make('Alvenaria maciça do corredor',-15.28,y+1.38,side*1.01,2.52,2.76,.19,stone,true);
    make('Guarnição de bronze à altura dos ombros',-15.28,y+1.55,side*.904,2.50,.062,.045,bronze);
    make('Ombreira da porta aberta do treino',-16.50,y+1.42,side*.99,.36,2.84,.24,stone,true);
    // Both opened leaves nest against the solid sides, never across the opening.
    make('Folha de nogueira aberta',-15.95,y+1.37,side*.895,.79,2.48,.082,wood);
    for(const bandY of [.63,1.88])
      make('Ferragem de bronze da folha aberta',-15.95,y+bandY,side*.848,.77,.046,.026,bronze);
  }
  make('Forro baixo do corredor do treino',-15.28,y+2.86,0,2.52,.24,2.21,stone,true);
  make('Verga da porta aberta do treino',-16.50,y+2.82,0,.39,.30,2.22,stone,true);
  make('Verga de entrada desde a galeria',-14.10,y+2.90,0,.30,.22,2.20,wood,true);
  return root;
}

// Project the same walnut grain across the junction at the same scale.
export function matchTrainingThreshold(root,trainingFloor) {
  const threshold=root.userData.trainingThreshold;
  if(!threshold||!trainingFloor)return;
  const {width,depth}=trainingFloor.geometry.parameters;
  const p=threshold.geometry.getAttribute('position'),uv=threshold.geometry.getAttribute('uv');
  for(let i=0;i<p.count;i++){
    const u=(p.getX(i)+threshold.position.x-trainingFloor.position.x)/width+.5;
    const v=.5-(p.getZ(i)+threshold.position.z-trainingFloor.position.z)/depth;
    uv.setXY(i,u,v);
  }
  uv.needsUpdate=true;
  threshold.material=trainingFloor.material;
}

// Reuse the house's existing connected coordinates: no new room spawns.
export function otherHouseProximity(zone,p,touch=false,shownRoom=null){
  if(!p)return {prepare:null,secondary:null};
  const inBand=(n,c,w)=>Math.abs(n-c)<=w;
  if((zone==='hall'||zone==='bedroom')&&inBand(p.y,20.625,.75)&&inBand(p.z,0,4.7)){
    const other=zone==='hall'?'bedroom':'hall';
    if(inBand(p.x,18.37,7.2)){
      const held=shownRoom===other ? .65 : 0;
      return {prepare:other,
        secondary:inBand(p.z,0,(touch?2.2:2.75)+held)&&inBand(p.x,18.37,(touch?4.6:5.6)+held)?other:null};
    }
  }
  // Stair itself stays visible in hall, archive and library; only keep the
  // room at the open end visible while the player is still at that end.
  if(zone==='archive'&&inBand(p.y,13.175,.88)&&inBand(p.x,plan.library.x,1.38)&&inBand(p.z,plan.library.mouthZ,touch?1.25:1.9))
    return {prepare:'hall',secondary:'hall'};
  if(zone==='archive'&&inBand(p.y,-7,.70)&&inBand(p.z,-.5,2.6)&&inBand(p.x,11,5.4)){
    // The stair landing is always drawn in both rooms, so only the heavier
    // library interior needs a draw window from the bottom archive flight.
    const held=shownRoom==='library' ? .6 : 0;
    return {prepare:'library',secondary:inBand(p.z,-.5,1.35+held)&&inBand(p.x,11,(touch?2.2:2.8)+held)?'library':null};
  }
  return {prepare:null,secondary:null};
}
