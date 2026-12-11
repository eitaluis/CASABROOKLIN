const unit=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const k=unit(x);return k*k*(3-2*k);};
export function turnAnnouncement(frame){
 if(frame?.state!=='between-bouts')return 0;
 const t=frame.breakAge-1.21;
 return smooth(t/.20)*(1-smooth((t-.55)/.57));
}
