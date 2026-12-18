export const JAZ_POTION_HEAL=35;
export const JAZ_POTION_REFILL_SECONDS=65;
// A handout, not a store: one bottle at a time; stock refreshes after play.
export function createJazHealingPotion({heal,notify=()=>{},onChange=()=>{}}){
 let held=false,refill=0,interacting=false;
 function give(){
  if(held)return 'Jaz: Você já tem uma poção no inventário.';
  if(refill>0)return 'Jaz: Estou preparando a próxima dose. Volte daqui a pouco.';
  held=true;onChange(true);
  return 'Jaz entregou uma poção de cura. Abra o inventário para beber.';
 }
 function drink(){
  if(!held||interacting)return false;
  interacting=true;
  try{
   const result=heal?.(JAZ_POTION_HEAL);
   if(!result?.ok||!(result.amount>0)){
    const messages={
     blocked:'Não dá para beber agora. A poção continua no inventário.',
     defeated:'A poção não pode reanimar Carter depois do nocaute.',
     full:'A vida já está cheia. A poção foi guardada.',
     calm:'Guarde a poção para quando precisar durante um combate.'
    };
    notify(messages[result?.reason]??messages.blocked);return false;
   }
   held=false;refill=JAZ_POTION_REFILL_SECONDS;onChange(false);
   notify('Poção de cura · +'+Math.round(result.amount)+' de vida.');
   return true;
  }finally{interacting=false;}
 }
 function advance(dt){if(Number.isFinite(dt)&&dt>0)refill=Math.max(0,refill-dt);}
 return {give,drink,advance,has:()=>held};
}
