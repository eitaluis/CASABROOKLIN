// KinemIQ/Quaternius Sword heavy combo: 131 frames at 30 fps (4.3333 s).
// The four forward strike windows are keyed at 12–15, 32–35, 54–55,
// and 77–79. Keep exact source motion and release once per strike.
export const HAWI_ACTION='carter-moves/sword_heavy_combo';
export const HAWI_STRIKES=Object.freeze([14,34,54,78].map(f=>f/30));
export const HAWI_SPELL=Object.freeze({id:'ha-wi',kind:'push',cost:4,impact:.34,recover:.42,minRange:.45,maxRange:12.5,minFacing:.40,push:.22});
export function createHawiCombo(fire){
 let swing=null;
 return {
   start(play){if(swing||!play())return false;swing={next:0,last:0};return true;},
   tick(action,age,allowed=true){
     if(!swing)return;
     if(!allowed||action!==HAWI_ACTION||!Number.isFinite(age)||age<swing.last){swing=null;return;}
     swing.last=age;
     while(swing.next<HAWI_STRIKES.length&&age+1e-7>=HAWI_STRIKES[swing.next]){
       const index=++swing.next;fire(index);
     }
   },
   cancel(){swing=null;},
   active:()=>!!swing,
   snapshot:()=>swing?{released:swing.next,age:swing.last}:null
 };
}
