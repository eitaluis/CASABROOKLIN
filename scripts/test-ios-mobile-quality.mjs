import assert from 'node:assert/strict';
import {createIOSMobileQuality,iosQualityRatio,iosQualityCeiling} from '../src/ios-mobile-quality.mjs';
const drive=(q,n,ms=33.333,opts={})=>{for(let i=0;i<n;i++)q.sample(ms,opts);};
const q=createIOSMobileQuality();
drive(q,12,33.333,{eligible:false});assert.equal(q.tier,'ios-entry');
drive(q,6);assert.equal(q.tier,'ios-clarity');
drive(q,100);assert.equal(q.tier,'ios-clarity');
drive(q,210);assert.equal(q.tier,'ios-sharp');
drive(q,310);assert.equal(q.tier,'ios-hd');
drive(q,340);assert.equal(q.tier,'ios-fullhd');
assert.equal(q.snapshot().lastReason,'sustained-fast');
drive(q,110,55);assert.equal(q.tier,'ios-hd');
drive(q,600,33.333);assert.equal(q.tier,'ios-hd','cooldown blocks oscillation');
drive(q,500,33.333);assert.equal(q.tier,'ios-fullhd');
drive(q,70,33.333);drive(q,2,200);assert.equal(q.tier,'ios-clarity');
assert.equal(q.snapshot().lastReason,'frame-stall');
drive(q,30,33.333);assert.equal(q.tier,'ios-clarity');
const high=createIOSMobileQuality({preference:'high'});
drive(high,1000);assert.equal(high.tier,'ios-fullhd');
assert(high.hold('room-warmup'));assert.equal(high.tier,'ios-clarity');
drive(high,1000,33.333,{ceiling:2});assert.equal(high.tier,'ios-sharp');
high.sample(33.333,{ceiling:1});assert.equal(high.tier,'ios-clarity');
for(const opts of [{preference:'balanced'},{restartGuard:true}]){
 const normal=createIOSMobileQuality(opts);drive(normal,3000);assert.equal(normal.tier,'ios-clarity');
}
const slow=createIOSMobileQuality();drive(slow,5000,110);assert.equal(slow.tier,'ios-clarity');
const fresh=createIOSMobileQuality();drive(fresh,5);assert(!fresh.hold('resize'));
drive(fresh,5);assert.equal(fresh.tier,'ios-entry');drive(fresh,1);assert.equal(fresh.tier,'ios-clarity');
for(const [w,h,dpr] of [[844,390,3],[390,844,3],[750,342,3],[1024,768,2],[1920,1080,1]]){
 const r=iosQualityRatio('ios-fullhd',w,h,dpr);
 assert(Math.max(w,h)*r<=1920+1e-6);assert(w*h*r*r<=2073600+1e-6);assert(r<=dpr);
}
assert.equal(iosQualityRatio('ios-fullhd',844,390,3),1920/844);
assert.equal(iosQualityRatio('ios-fullhd',390,844,3),1920/844);
assert.equal(iosQualityRatio('ios-clarity',750,342,3),1.2);
assert.equal(iosQualityRatio('ios-fullhd',750,342,3,{lite:true}),.5);
assert.equal(iosQualityCeiling({gpuTextures:302}),1);assert.equal(iosQualityCeiling({gpuTextures:235}),2);
assert.equal(iosQualityCeiling({drawCalls:1350}),3);assert.equal(iosQualityCeiling({gpuTextures:110,drawCalls:440}),4);
console.log('Adaptive Apple quality passes 900px normal, progressive 1280/1600/1920, portrait, budget, slow/stall fallback, load/resize reset, preference and restart guard.');
