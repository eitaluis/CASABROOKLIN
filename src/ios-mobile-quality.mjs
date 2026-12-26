// Apple touch WebGL: prefer the existing, proven normal buffer. Increase
// ONLY after sustained presented-frame headroom; a high preference is not a
// promise to allocate Full HD when iOS/Safari is struggling.
import {iosFixedRenderRatio} from './ios-gpu-budget.mjs?v=ios-global-clarity-20261226';
export const IOS_QUALITY_TIERS=Object.freeze(['ios-entry','ios-clarity','ios-sharp','ios-hd','ios-fullhd']);
const LONG_EDGE=[0,0,1280,1600,1920];
const PIXEL_LIMIT=[0,0,921600,1440000,2073600];
const WINDOW_MS=1800, RESET_MS=2000, DROP_COOLDOWN_MS=24000;

export function iosQualityRatio(tier,width,height,dpr=1,{lite=false}={}){
 const index=IOS_QUALITY_TIERS.indexOf(tier);
 const w=Math.max(1,width),h=Math.max(1,height),native=Math.max(.1,Number(dpr)||1);
 if(lite||index<2)return Math.min(native,iosFixedRenderRatio(w,h,{lite,entry:index===0}));
 const target=Math.min(LONG_EDGE[index]/Math.max(w,h),Math.sqrt(PIXEL_LIMIT[index]/(w*h)),native);
 // A large display or DPR=1 emulation can make a tier redundant.
 return Math.min(native,Math.max(iosFixedRenderRatio(w,h),target));
}

// Conservative object-count guards are not estimates of bytes. These caps
// keep the optional larger framebuffer off already-heavy WebKit frames.
export function iosQualityCeiling({gpuTextures=0,drawCalls=0,saveData=false}={}){
 if(saveData||gpuTextures>=300||drawCalls>=1800)return 1;
 if(gpuTextures>=230)return 2;
 if(gpuTextures>=180||drawCalls>=1200)return 3;
 return 4;
}

export function createIOSMobileQuality({preference='auto',restartGuard=false}={}){
 let tier=0,entryFrames=0,span=0,count=0,onTime=0,verySlow=0;
 let fast=0,slow=0,settle=0,cooldown=0,lastMean=null,lastTimely=null;
 let lastReason='startup',transitions=0;
 const maxTier=preference==='balanced'||restartGuard?1:4;
 function resetSamples(){span=count=onTime=verySlow=fast=slow=0;settle=RESET_MS;}
 function change(next,reason){
  if(next===tier)return false;
  tier=next;lastReason=reason;transitions++;resetSamples();return true;
 }
 function hold(reason='room'){
  // Startup/explicit lite/recovery stay at their own established tiers.
  entryFrames=0;cooldown=0;resetSamples();
  return tier>1?change(1,reason):false;
 }
 function sample(ms,{eligible=true,ceiling=4}={}){
  if(!Number.isFinite(ms)||ms<=0)return false;
  ceiling=Math.max(1,Math.min(maxTier,Math.floor(ceiling)||1));
  if(!eligible){entryFrames=0;resetSamples();return false;}
  if(tier===0){
   if(++entryFrames>=6)return change(1,'entry-ready');
   return false;
  }
  if(tier>ceiling){cooldown=DROP_COOLDOWN_MS;return change(ceiling,'resource-guard');}
  // Account wall time in the accepted frame loop (normally ~33ms at 30Hz).
  // Ignore long hidden-tab gaps via the caller's visibility reset.
  const elapsed=Math.min(ms,250);
  cooldown=Math.max(0,cooldown-elapsed);
  if(settle>0){settle=Math.max(0,settle-elapsed);return false;}
  span+=elapsed;count++;if(ms<=42)onTime++;if(ms>130)verySlow++;
  if(tier>1&&verySlow>=2){cooldown=DROP_COOLDOWN_MS;return change(1,'frame-stall');}
  if(span<WINDOW_MS)return false;
  const average=span/count,timely=onTime/count;
  lastMean=average;lastTimely=timely;span=count=onTime=verySlow=0;
  const isFast=average<=37&&timely>=.86;
  const isSlow=average>=46||timely<.62;
  fast=isFast&&cooldown===0?fast+1:0;slow=isSlow?slow+1:0;
  if(tier>1&&slow>=2){cooldown=DROP_COOLDOWN_MS;return change(tier-1,'sustained-slow');}
  // Each tier needs several independently measured windows, even at maximum
  // preference. Loading a room/orientation change starts new evidence.
  const required=preference==='high'?3:(tier===1?4:5);
  if(tier<ceiling&&fast>=required)return change(tier+1,'sustained-fast');
  return false;
 }
 return {sample,hold,resetSamples,
  get tier(){return IOS_QUALITY_TIERS[tier];},get settled(){return tier>0;},
  snapshot:()=>({tier:IOS_QUALITY_TIERS[tier],preference,restartGuard,lastMean:lastMean===null?null:Number(lastMean.toFixed(2)),
    timelyRatio:lastTimely===null?null:Number(lastTimely.toFixed(3)),fastWindows:fast,slowWindows:slow,
    cooldownMs:Math.ceil(cooldown),lastReason,transitions})
 };
}
