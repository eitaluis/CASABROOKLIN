// Reconstructed footprint. Horizontal sizes are gameplay estimates inferred
// from the Red Pyramid and Throne of Fire panels, not published dimensions.
export const HALL_HQ=Object.freeze({
  ground:13.175, width:29, front:10.50, rear:-13.50, naveWidth:15.2,
  roofCenterZ:-1.5, roofDepth:29, crossZ:-11.17, crossDepth:2.15,
  thoth:Object.freeze({x:-4.15,z:3.25,height:9.14}),
  hearth:Object.freeze({x:13.87,z:3.88}),
  library:Object.freeze({x:0,doorZ:-13.47,mouthZ:-15.72,enterZ:-16.05,leaveZ:-15.85,landZ:-16.35,
    minimumX:-1.02,maximumX:1.02}),
  first:Object.freeze({x:5.65,baseY:13.175,topY:16.875,startZ:-1.90,direction:-1,width:2.1,depth:.39,count:21,
    landingWidth:2.8,landingDepth:1.82,roundedLanding:true}),
});
export const firstHallStairAnchors=side=>{
 const a=HALL_HQ.first,x=side*a.x,end=a.startZ+a.direction*a.depth*a.count;
 return {foot:[x,a.baseY,a.startZ+.45],start:[x,a.baseY,a.startZ],top:[x,a.topY,end],landing:[x,a.topY,HALL_HQ.crossZ]};
};
