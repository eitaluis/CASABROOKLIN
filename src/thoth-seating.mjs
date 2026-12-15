// Shared furniture dimensions / contact anchors for the two existing crescents.
export const THOTH_SEATING=Object.freeze({
  centerZ:-.5,floorY:13.175,cushionY:13.66,
  baseInnerRadius:2.66,baseOuterRadius:4.02,
  cushionInnerRadius:2.76,cushionOuterRadius:3.92,
  backRadius:2.89,backHalfDepth:.135,hipRadius:3.79,
  armRadius:3.42,exitRadius:4.63,
  arcs:Object.freeze([
    Object.freeze({start:.48,end:2.66,side:'leste'}),
    Object.freeze({start:3.62,end:5.80,side:'oeste'})
  ])
});
export function thothSeatPoint(angle,radius=THOTH_SEATING.hipRadius){
  return [Math.sin(angle)*radius,THOTH_SEATING.centerZ+Math.cos(angle)*radius];
}
export function thothSeatAnchor(angle){
  const [x,z]=thothSeatPoint(angle);
  return {x,y:THOTH_SEATING.cushionY,z,yaw:angle,floorY:THOTH_SEATING.floorY};
}
