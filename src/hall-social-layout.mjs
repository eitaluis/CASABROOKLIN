import {HALL_HQ as plan} from './hall-hq-plan.mjs?v=approved-20261227-01';
// The illustrated lounge is on the right of arrivals, opposite Thoth.
export const HALL_LOUNGE=Object.freeze({
  table:Object.freeze({x:10.95,z:3.90,span:2.06}),
  sofas:Object.freeze([
    Object.freeze({x:11.18,z:1.15,rotation:0,side:'norte',width:4.25,depth:2.05}),
    Object.freeze({x:11.18,z:6.62,rotation:Math.PI,side:'sul',width:4.25,depth:2.05}),
  ]),
  hearth:plan.hearth,
});
export function hallSofaSeat(angle){
 const south=angle>=Math.PI,p=HALL_LOUNGE.sofas[Number(south)],dx=angle<1||angle>4.3?-.58:.58;
 return {x:p.x+dx, y:13.635,z:p.z+(south?-.12:.12),floorY:13.175,yaw:south?0:Math.PI};
}
