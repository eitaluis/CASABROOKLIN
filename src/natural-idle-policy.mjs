// Sadie and approved social NPCs retain A. Carter uses his original exploration
// idle at Luis’s request; B remains an alert stance, not a replacement for
// the held staff/sword, seated, reading, climbing, jumping or authored actions.
export const NATURAL_IDLE_A='carter-idle-neutral/neutral';
export const NATURAL_IDLE_B='carter-idle-relaxed/relaxed';
export function playerIdleId({has=()=>false,duel=false,held=null,injured=false,isCarter=false}={}){
 if(held||injured||(!duel&&isCarter))return 'idle';
 const wanted=duel?NATURAL_IDLE_B:NATURAL_IDLE_A;
 return has(wanted)?wanted:'idle';
}
export function residentIdleMode(n,pose){
 if(!n||pose?.stair||n.travel||n.exhibition||n.bout||pose?.practice||!['observe','listen'].includes(n.activity)&&!(n.activity==='talk'&&pose?.socialCue))return null;
 // Training observers can be engaged without assuming every resident is
 // constantly fighting. The social gestures still layer on their original arm/head.
 return n.zone==='training'&&n.activity==='observe'?'alert':'idle';
}
export function idlePhaseSeed(name){
 let h=2166136261;for(const c of String(name))h=Math.imul(h^c.charCodeAt(0),16777619);
 return (h>>>0)/4294967296;
}
