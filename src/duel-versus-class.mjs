// Presentation-only class catalogue. The class card never changes combat,
// spell eligibility or character appearance in the actual 3D arena.
const artRoot=new URL('../assets/duel-versus/',import.meta.url);
export const DUEL_CLASS_PRESENTATION=Object.freeze({
 combat:Object.freeze({id:'combat',label:'Mago de Combate',art:new URL('combat.webp?v=action-v2',artRoot).href,mark:'✦'}),
 elemental:Object.freeze({id:'elemental',label:'Mago Elemental',art:new URL('elemental.webp?v=action-v2',artRoot).href,mark:'◈'}),
 necromancy:Object.freeze({id:'necromancy',label:'Mago de Necromancia',art:new URL('necromancy.webp?v=action-v1',artRoot).href,mark:'☾'}),
 divine:Object.freeze({id:'divine',label:'Mago de Palavras Divinas',art:new URL('divine.webp?v=action-v2',artRoot).href,mark:'☀'}),
 amulets:Object.freeze({id:'amulets',label:'Mago de Amuletos',art:null,mark:'◆'}),
 healing:Object.freeze({id:'healing',label:'Mago de Cura',art:null,mark:'✚'}),
 neutral:Object.freeze({id:'neutral',label:'Mago',art:null,mark:'◇'})
});
const key=name=>String(name??'').trim().toLocaleLowerCase('pt-BR');
// The actual book/project specialties for the established cast. The routine
// NPCs share moves, but using one of those moves doesn't establish a class.
const confirmed=Object.freeze({
 'carter kane':'combat','sadie kane':'divine','walt':'amulets','walt stone':'amulets','jaz':'healing'
});
export function knownDuelClass(name){return confirmed[key(name)]??null;}
export function duelClassPresentation(name,explicitClass){
 const id=typeof explicitClass==='string'&&Object.hasOwn(DUEL_CLASS_PRESENTATION,explicitClass)
  ?explicitClass:explicitClass==null?knownDuelClass(name):'neutral';
 const profile=DUEL_CLASS_PRESENTATION[id]??DUEL_CLASS_PRESENTATION.neutral;
 // Walt already has an approved game portrait. Do not depict him as a
 // different class simply to fill the other half of the UI.
 const portrait=profile.id==='amulets'&&['walt','walt stone'].includes(key(name))
  ?new URL('../menu/walt-game.jpg',import.meta.url).href:null;
 return {...profile,art:profile.art??portrait,portrait:Boolean(portrait)};
}
