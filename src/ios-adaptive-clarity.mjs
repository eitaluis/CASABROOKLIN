// Do not grow the initial WebGL buffer. Raise clarity only after a steady
// sequence of presented frames, with a small bounded buffer and hysteresis.
export function createIOSAdaptiveClarity({ratios=[.5,.75,1],blocked=false,onTrial=()=>{},onSettled=()=>{}}={}){
  let tier=0,span=0,frames=0,fast=0,slow=0,trial=0,rest=0;
  let limit=blocked?0:ratios.length-1;
  function reset(){span=frames=fast=slow=0;}
  function sample(ms,{eligible=true}={}){
    if(!Number.isFinite(ms)||ms<=0)return false;
    if(trial>0)trial+=Math.min(ms,100);
    if(trial>=10000){trial=0;onSettled();}
    if(rest>0)rest=Math.max(0,rest-ms);
    span+=Math.min(ms,150);frames++;
    if(span<2000)return false;
    const mean=span/frames;span=frames=0;
    slow=mean>48?slow+1:0;
    fast=eligible&&mean<=37&&rest===0?fast+1:0;
    if(slow>=2&&tier){
      tier--;limit=Math.min(limit,tier);trial=0;onSettled();rest=12000;reset();return true;
    }
    if(fast>=3&&tier<limit){
      tier++;trial=1;rest=9000;onTrial();reset();return true;
    }
    return false;
  }
  function fallback(){tier=0;limit=0;trial=0;onSettled();reset();}
  return {sample,reset,fallback,get ratio(){return ratios[tier];}};
}
export function boundedIOSRatio(base,w,h){
  return Math.min(base,Math.sqrt(460000/Math.max(1,w*h)));
}
