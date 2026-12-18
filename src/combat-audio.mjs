// Event adapter, not a combat simulator. No sound is triggered by merely aiming.
const CUES=Object.freeze({
 conjure:['spell-conjure',.57],release:['spell-release',.66],impact:['spell-impact',.78],punch:['melee-punch-contact',.84],
 kick:['melee-kick-contact',.77],clay:['clay-contact',.77],break:['shabti-break',.90],murmur:['nearby-murmur',.49],
});
export function createCombatSound(play){
 return (role,pos,multiplier=1)=>{
  const cue=CUES[role];
  if(!cue||!pos||![pos.x,pos.y,pos.z,multiplier].every(Number.isFinite))return false;
  play(cue[0],pos,cue[1]*Math.max(0,Math.min(1,multiplier)));return true;
 };
}
const floor=n=>n.activity==='sit'&&Number.isFinite(n.seatFloorY)?n.seatFloorY:n.y;
export function nearbyConversation(people,player){
 if(!player||!people?.length)return null;
 let nearest=null;const used=new Set();
 for(const a of people){
  if(!a||a.age==='shabti'||(a.activity!=='talk'&&!(a.activity==='sit'&&a.seatPartner)&&!(a.age==='child'&&['listen','observe'].includes(a.activity))))continue;
  for(const b of people){
   if(!b||a===b||b.age==='shabti'||(a.seatPartner?b.name!==a.seatPartner:!['listen','talk','observe'].includes(b.activity)))continue;
   const key=[a.name,b.name].sort().join('|');
   if(used.has(key))continue;
   used.add(key);
   const ay=floor(a),by=floor(b);
   if(Math.abs(ay-by)>.72||Math.hypot(a.x-b.x,a.z-b.z)>2.85)continue;
   const pos={x:(a.x+b.x)*.5,y:(ay+by)*.5+1.12,z:(a.z+b.z)*.5};
   if(Math.abs(player.y-(ay+by)*.5)>.92)continue;
   const distance=Math.hypot(pos.x-player.x,pos.z-player.z);
   if(distance<=4.25&&(!nearest||distance<nearest.distance))nearest={key,pos,distance,people:[a.name,b.name],speakers:[{x:a.x,y:ay+(a.age==='child'?.92:1.14),z:a.z},{x:b.x,y:by+(b.age==='child'?.92:1.14),z:b.z}],child:a.age==='child'||b.age==='child'};
  }
 }
 return nearest;
}
export function createConversationAudio(emit,onTurn=()=>{}){
 let next=0,lastRoom=null,enter=0,count=0;
 return (room,people,player,t)=>{
  if(!Number.isFinite(t))return false;
  if(room!==lastRoom){lastRoom=room;enter=t+.75;}
  if(!room||t<enter||t<next)return false;
  const pair=nearbyConversation(people,player);
  if(!pair)return false;
  next=t+(pair.child?4.9:5.65)+(count%3)*.93;
  const index=count++%2;
  emit('murmur',pair.speakers[index],.98-.43*pair.distance/4.25);
  onTurn({room,start:t,speaker:pair.people[index],listener:pair.people[1-index],duration:2.40});
  return true;
 };
}
