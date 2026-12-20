const ease=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};
// The two grounded clip strokes, followed by one in-air stroke. Pulses live
// in the same normalized clock as the source animation and physical tow.
export function freakLaunchProfile(u){
 return {
  birdY:2.58*ease(.09,.29,u)+2.55*ease(.42,.65,u)+4.035*ease(.70,.97,u),
  birdX:1.62*ease(.18,.34,u)+3.1*ease(.43,.68,u)+6.45*ease(.72,1.10,u),
  boatY:2.29*ease(.19,.41,u)+2.29*ease(.48,.72,u)+1.55*ease(.75,1,u),
  boatX:.75*ease(.22,.41,u)+2.40*ease(.50,.74,u)+4.46*ease(.77,1.06,u),
  impulse:Math.max(ease(.16,.22,u)*(1-ease(.26,.34,u)),
    ease(.47,.54,u)*(1-ease(.61,.70,u)),ease(.74,.83,u)*(1-ease(.90,.98,u)))
 };
}
