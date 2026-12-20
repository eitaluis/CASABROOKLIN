export function createFreakScreenSteering(){
 let active=false,anchor=null,turn=0;
 const reset=()=>{anchor=null;turn=0;};
 return {
   enable(on){active=Boolean(on);reset();},
   start(id,x,width){
     if(!active||anchor||!Number.isFinite(x))return false;
     anchor={id,x,range:Math.max(36,Math.min(96,width*.14))};
     return true;
   },
   move(id,x){
     if(anchor?.id!==id||!Number.isFinite(x))return false;
     const delta=x-anchor.x,dead=8;
     turn=Math.sign(delta)*Math.min(1,Math.max(0,(Math.abs(delta)-dead)/anchor.range));
     return true;
   },
   release(id){if(anchor?.id!==id)return false;reset();return true;},
   reset,get active(){return active;},get value(){return turn;}
 };
}
