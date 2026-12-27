export const FORMAL_CELEBRATION_SECONDS=4.28;
export function createFormalDuel({playerName='Carter Kane',playerClass=null,opponentClassFor=()=>null,launch=()=>false,eligible=()=>true,onReserve=()=>{},onIntro=()=>{},onStart=()=>{},onOutro=()=>{},onFinish=()=>{}}={}){
 let phase='idle',name=null,direction=null,opponentClass=null,age=0,expected=0,outcome=null,resultReason=null,health=null,roundId=0;
 const change=(p,t=0)=>{phase=p;age=0;expected=t;};
 const snap=()=>({phase,roundId,name,playerName,opponentName:name,playerClass,opponentClass,direction,outcome,resultReason,health,phaseSeconds:age,phaseRemaining:Math.max(0,expected-age),canAccept:phase==='offer'&&direction==='incoming',
  objective:phase==='travel'?'Vá à Sala de Treinamento e entre no seu círculo.':null});
 function finish(reason){
  if(phase==='idle')return false;
  const before=snap();change('idle');name=direction=opponentClass=outcome=resultReason=health=null;
  if(!['offer','reply'].includes(before.phase))onReserve(false);
  onFinish(before,reason);return true;
 }
 function open(n,d,meta){
  if(phase!=='idle'||!eligible(n,d))return false;
  roundId++;name=n;direction=d;opponentClass=meta?.mageClass??opponentClassFor(n)??null;outcome=null;change(d==='incoming'?'offer':'reply',d==='incoming'?16:.7);return true;
 }
 function accept(){
  if(!['offer','reply'].includes(phase))return false;
  if(!eligible(name,direction)||!launch(name)){finish('unavailable');return false;}
  change('travel',270);onReserve(true);return true;
 }
 function arrive(){if(phase!=='travel')return false;change('intro',2.65);onIntro(snap());return true;}
 function resolve(winner,reason){
  if(phase!=='active')return false;
  resultReason=reason??null;
  outcome=winner==='carter'?'player':winner==='npc'?'opponent':'draw';
  change('outro',reason==='ko'&&winner?FORMAL_CELEBRATION_SECONDS:3.15);onOutro(snap());return true;
 }
 function tick(dt){
  age+=Math.max(0,Math.min(dt,.15));
  if(phase==='reply'&&age>=expected)accept();
  else if(phase==='intro'&&age>=expected){change('active');onStart(snap());}
  else if(['offer','travel','outro'].includes(phase)&&age>=expected)finish(phase==='outro'?'complete':'expired');
  return snap();
 }
 return {snapshot:snap,offer:(name,meta)=>open(name,'incoming',meta),request:(name,meta)=>open(name,'outgoing',meta),accept,setHealth(value){health=value;},decline:()=>phase==='offer'&&finish('declined'),cancel:()=>finish('cancelled'),arrive,resolve,tick};
}
