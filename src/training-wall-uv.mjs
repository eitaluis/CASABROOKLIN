// ShapeGeometry/ExtrudeGeometry default UVs are in metres, unlike PlaneGeometry.
// Reuse the end-wall texture at the same architectural scale across its vault
// extension. Otherwise 2.8 repeats *per metre* turns mortar into moiré.
export function alignTrainingGableUV(geometry,halfWidth,wallHeight){
 const pos=geometry.getAttribute('position'),uv=geometry.getAttribute('uv'),normal=geometry.getAttribute('normal');
 if(!pos||!uv||!(halfWidth>0&&wallHeight>0))return geometry;
 for(let i=0;i<pos.count;i++){
  // Keep the thickness/side-wall mapping; only visible flat cap/front faces.
  if(normal&&Math.abs(normal.getZ(i))<.5)continue;
  uv.setXY(i,(pos.getX(i)+halfWidth)/(2*halfWidth),1+pos.getY(i)/wallHeight);
 }
 uv.needsUpdate=true;
 return geometry;
}
