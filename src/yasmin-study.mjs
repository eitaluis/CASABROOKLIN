// First room selects one session phase, never resetting later room visits.
export function firstYasminPhase(room,time,originalOffset) {
 return room==='library'&&Number.isFinite(time)?2-time:originalOffset;
}
export function yasminScroll(t) {
 return {l:[.105,.734,.242],r:[-.073+.125*(.5+.5*Math.sin(t*.94)),.754,.256]};
}
