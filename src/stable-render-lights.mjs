// Technical render optimization: stable shader light counts without changing
// any authored source's intensity, position, enabled state or gameplay.
export function createStableRenderLights(T,scene,{mobile=false}={}){
 const point=new T.Vector3(),pads={point:[],spot:[]},group=new T.Group();
 group.name='Render light signature (zero energy)';group.visible=false;scene.add(group);
 function pad(kind,n){
  const list=pads[kind];
  while(list.length<n){
   const l=kind==='point'?new T.PointLight(0,0):new T.SpotLight(0,0);
   l.castShadow=false;group.add(l);list.push(l);
  }
  for(let i=0;i<list.length;i++)list[i].visible=i<n;
 }
 function draw(camera,zone,submit){
  const points=[],spots=[];
  scene.traverseVisible(l=>{
   if(!(l.isPointLight||l.isSpotLight)||!l.layers.test(camera.layers))return;
   l.getWorldPosition(point);
   const d=point.distanceTo(camera.position),range=l.distance||16;
   const score=l.intensity<=0?1e6+d:l.userData?.iosPriorityLight?-100+d:Math.max(0,d-range)*2+d;
   (l.isSpotLight?spots:points).push({l,score});
  });
  // Desktop keeps every original light; overflow is never muted.
  // Touch retains the original WebKit local-light ranking and count.
  const pBudget=mobile?6:zone==='dock'?40:10,sBudget=mobile?2:2;
  const muted=mobile?[...points.sort((a,b)=>a.score-b.score).slice(pBudget),...spots.sort((a,b)=>a.score-b.score).slice(sBudget)].map(({l})=>[l,l.layers.mask]):[];
  const p=mobile?Math.min(points.length,pBudget):points.length,s=mobile?Math.min(spots.length,sBudget):spots.length;
  pad('point',Math.max(0,pBudget-p));pad('spot',Math.max(0,sBudget-s));
  group.visible=true;
  try{
   for(const [l] of muted)l.layers.mask=0;
   return submit({available:points.length+spots.length,active:p+s,signature:[Math.max(p,pBudget),Math.max(s,sBudget)]});
  }finally{
   group.visible=false;
   for(const [l,mask] of muted)l.layers.mask=mask;
  }
 }
 return {draw};
}
