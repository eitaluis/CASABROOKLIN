// A legal physical jump does not withdraw from a duel. The lateral arena
// boundary remains identical, and only a verified fighter jump gets headroom.
export function duelArenaHeight(y,floor,actor,airborne,npcAirborne=false){
 if(!Number.isFinite(y)||!Number.isFinite(floor))return false;
 const delta=y-floor;
 return Math.abs(delta)<1.1 || (((actor==='carter'&&airborne===true)||(actor==='npc'&&npcAirborne===true))&&delta>=0&&delta<2.4);
}
export function duelArenaAvailable(zone,active,canStart){
 return zone==='training'&&(active===true||canStart===true);
}
