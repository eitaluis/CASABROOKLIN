// Ambient rehearsal only. No imports from, or writes to, Carter's class state.
export const PRACTICE_CONTACT_REACH = 1.10;
const APPROACH = .65;
const HITS = [1.23, 2.37, 3.51];
const COUNTERS = [1.76, 2.89];
const BOUT = 6.65;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
const bump=(t,center,rise,fall)=>t<=center
  ? smooth((t-center+rise)/rise)
  : 1-smooth((t-center)/fall);
const maxBeat=(t,beats,rise,fall)=>Math.max(0,...beats.map(b=>bump(t,b,rise,fall)));

export function sampleAmbientPractice(elapsed, homeGap=1.6, startDelay=0) {
  const clock=Number.isFinite(elapsed)?Math.max(0,elapsed-startDelay):0;
  const bout=Math.floor(clock/BOUT),t=clock-bout*BOUT;
  const advance=smooth(t/APPROACH);
  const counter=maxBeat(t,COUNTERS,.30,.24);
  const reachAtImpact=Math.max(.06,homeGap-.57-.13);
  // A target outside the real weapon range can never take damage.
  const reaches=reachAtImpact<=PRACTICE_CONTACT_REACH;
  const impacts=reaches?HITS.filter(mark=>t>=mark).length:0;
  const broken=impacts===HITS.length;
  const breakAge=broken?t-HITS.at(-1):0;
  const retreat=broken?smooth((breakAge-.47)/.74):0;
  const recoil=impacts>0?.12*Math.sin(Math.PI*smooth((t-HITS[impacts-1])/.32)):0;
  const studentAdvance=mix(.57*advance,0,retreat);
  const shabtiAdvance=broken?0:counter*.13-recoil;
  const tipDepth=Math.min(PRACTICE_CONTACT_REACH,Math.max(.06,homeGap-studentAdvance-shabtiAdvance-.13));
  const attack=maxBeat(t,HITS,.28,.19);
  return {
    bout,t,approach:advance,retreat,studentAdvance,shabtiAdvance,
    strike:broken?bump(t,HITS.at(-1),.28,.19):attack,
    counter:broken?0:counter, impacts,broken,breakAge,recoil,
    tipDepth,reachAtImpact,
    state:broken?(breakAge<1.21?'breaking':'between-bouts'):t<APPROACH?'approach':attack>.15?'strike':counter>.15?'guard':'ready'
  };
}

// Room/class transitions pause the rehearsal rather than fast-forwarding it.
export function createAmbientPracticeClock() {
  let elapsed=0,last=null;
  return {update(time,active) {
    if(!active||!Number.isFinite(time)){last=null;return elapsed;}
    if(last!==null)elapsed+=clamp(time-last,0,.10);
    last=time;
    return elapsed;
  }};
}
