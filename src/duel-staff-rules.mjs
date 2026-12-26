// Gameplay rule: only projected offensive magic requires a held staff in a duel.
// Personal wards, concealment and rituals (including wax shabti) do not.
export const STAFF_DUEL_SPELLS=Object.freeze({'a-max':'ember','ha-di':'strike','ha-wi':'hawi'});
export function requiresDuelStaff(id){return Object.hasOwn(STAFF_DUEL_SPELLS,id);}
export function duelStaffReady(id,inventory){
 const mode=STAFF_DUEL_SPELLS[id];
 return !mode||Boolean(inventory?.usesStaffChannel?.(mode));
}
export function duelStaffHint(id){return requiresDuelStaff(id)?'Equipe o cajado pelo inventário antes de conjurar.':'';}
