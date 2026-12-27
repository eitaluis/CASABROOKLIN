import {VEIL_ACQUIRE,VEIL_SECONDS} from './veil-stealth.mjs?v=approved-20261227-01';
import {HA_DI} from './hadi-impact.mjs?v=approved-20261227-01';
import {QUICK_WARD} from './quick-ward-clock.mjs?v=approved-20261227-01';
import {AMAX_DONOR,LMUN_WRAP_RELEASE} from './carter-spell-motion.mjs?v=approved-20261227-01';
export const MAGE_KIT=Object.freeze({
 'a-max':Object.freeze({id:'a-max',kind:'push',cost:17,impact:.87,recover:AMAX_DONOR.duration,minRange:1.2,maxRange:11,minFacing:.79,push:.64}),
 'ha-di':Object.freeze({id:'ha-di',kind:'push',...HA_DI,fixedImpact:true}),
 'l-mun':Object.freeze({id:'l-mun',kind:'veil',cost:14,duration:VEIL_SECONDS,release:LMUN_WRAP_RELEASE,acquire:VEIL_ACQUIRE,cooldown:18,recover:1.03}),
 protection:Object.freeze({id:'protection',kind:'ward',cost:QUICK_WARD.energyCost,duration:QUICK_WARD.windowMs/1000,cooldown:QUICK_WARD.cooldownMs/1000})
});
export function mageFrontalWard(pos,forward,source){
 if(!pos||!forward||!source)return false;
 const x=source.x-pos.x,z=source.z-pos.z,den=Math.hypot(x,z)*Math.hypot(forward.x,forward.z);
 return den>.00001&&(x*forward.x+z*forward.z)/den>=Math.cos(53*Math.PI/180)-1e-7;
}
