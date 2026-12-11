const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{const n=clamp(x);return n*n*(3-2*n);};
export function conversationBeat(time,reply) {
 const ambient=(1+Math.sin(time*1.22))/2;
 if(!reply)return ambient;
 const elapsed=time-reply.start;
 if(elapsed<0||elapsed>=1.65)return ambient;
 const blend=smooth(elapsed/.20)*(1-smooth((elapsed-1.1)/.55));
 const turn=reply.speaker==='Samir'?1:0;
 return ambient+(turn-ambient)*blend;
}
