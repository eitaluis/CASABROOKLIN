const assigned=Object.freeze({
  carter:Object.freeze(['a-max','ha-di','hi-nehm','l-mun','khefa']),
  // No N’dah, HI-NEHM or KUKÊ for Walt today: missing WAV or no accepted cast route.
  walt:Object.freeze(['a-max','ha-di','l-mun'])
});
const pilot=Object.freeze({'Carter':'carter','Carter Kane':'carter','Walt':'walt','Walt Stone':'walt'});
export const VOICE_PREVIEW_IDS=Object.freeze([
 ...Object.entries(assigned).flatMap(([actor,ids])=>ids.map(id=>'voice-studio-'+actor+'-'+id)),
 'voice-preview-breath-effort','voice-preview-breath-recoil','voice-studio-jaz-potion'
]);
export function createVoicePreview({enabled=false,play=()=>{},clock=()=>performance.now()}={}){
 const cooldown=new Map();let jazFirstLine=false;
 function one(kind,id,actor,pos,spacing,volume){
  if(!enabled||!actor||!pos||![pos.x,pos.y,pos.z].every(Number.isFinite))return false;
  const key=kind+'|'+actor,t=clock();
  if(t-(cooldown.get(key)??-Infinity)<spacing)return false;
  if(cooldown.size>100)cooldown.clear();
  cooldown.set(key,t);play(id,pos,volume);return true;
 }
 return {
   spell(id,actor,p){const role=Object.hasOwn(pilot,actor)?pilot[actor]:null;
     if(!role||!assigned[role].includes(id))return false;
     return one('speech','voice-studio-'+role+'-'+id,role,p,620,role==='carter'?.72:.70);},
   potionHandout({had=false,has=false,head}={}){
     if(had||!has||jazFirstLine)return false;
     jazFirstLine=one('line','voice-studio-jaz-potion','jaz',head,1000,.72);
     return jazFirstLine;
   },
   breath(kind,actor,p){return ['effort','recoil'].includes(kind)&&one('breath','voice-preview-breath-'+kind,actor,p,730,.43);}
 };
}
