// At natural input rates (60/90/120 Hz) submit no more than 30 fps to WebKit.
// Simulation keeps the elapsed time of accepted frames; hidden tabs reset.
export function createIOSFrameGate(hz=30){
 const step=1000/hz;
 let last=-Infinity;
 return {
  reset(){last=-Infinity;},
  run(now){
   if(!Number.isFinite(now))return false;
   if(now<last)last=-Infinity;
   if(now-last+.5<step)return false;
   last=now;return true;
  }
 };
}
export function createIOSEntryGate({readyFrames=4,extrasFrames=45,extrasMs=1800}={}){
 let frames=0,first=null,opened=false,extras=false;
 return {
  advance(now){
   first??=now;frames++;
   const ready=!opened&&frames>=readyFrames;
   const optional=!extras&&frames>=extrasFrames&&now-first>=extrasMs;
   if(ready)opened=true;
   if(optional)extras=true;
   return {ready,optional,frames};
  }
 };
}
