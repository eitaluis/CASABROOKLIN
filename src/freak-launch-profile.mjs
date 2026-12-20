const ease=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};
const pull=(a,b,u)=>{const t=Math.max(0,Math.min(1,(u-a)/(b-a)));return t*t*t*(10+t*(-15+t*6));};
// The two grounded clip strokes, followed by one in-air stroke. Pulses live
// in the same normalized clock as the source animation and physical tow.
export function freakLaunchProfile(u){
 return {
  birdY:5.0*pull(.08,.33,u)+5.7*pull(.41,.68,u)+7.2*pull(.70,.98,u),
  birdX:2.4*pull(.16,.38,u)+3.8*pull(.43,.70,u)+8.3*ease(.72,1.06,u),
  boatY:4.3*pull(.19,.42,u)+4.8*pull(.47,.73,u)+5.5*pull(.75,1,u),
  boatX:1.4*pull(.22,.45,u)+3.0*pull(.50,.75,u)+7.1*ease(.76,1.05,u),
  impulse:Math.max(ease(.16,.22,u)*(1-ease(.26,.34,u)),
    ease(.47,.54,u)*(1-ease(.61,.70,u)),ease(.74,.83,u)*(1-ease(.90,.98,u)))
 };
}
