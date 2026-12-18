// Gardiner V17 (U+13383), sꜣ / protection. Authored outline based on
// https://thotsignlist.org/mysign?id=6338 and the Met's Sa Amulet (25.3.253).
export function makeWaxSaGlyph(THREE,model){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=192;
  const c=canvas.getContext('2d');
  c.lineCap='round';c.lineJoin='round';c.strokeStyle='white';c.lineWidth=5.5;
  for(const glow of [13,4,0]){
    c.shadowColor='white';c.shadowBlur=glow;
    c.beginPath();c.moveTo(41,176);c.bezierCurveTo(50,148,61,124,57,108);
    c.bezierCurveTo(55,90,44,71,41,45);c.bezierCurveTo(39,20,48,13,64,13);
    c.bezierCurveTo(80,13,89,20,87,45);c.bezierCurveTo(84,71,73,90,71,108);
    c.bezierCurveTo(67,124,78,148,87,176);
    c.moveTo(43,35);c.lineTo(28,35);c.lineTo(36,86);c.lineTo(53,86);
    c.moveTo(85,35);c.lineTo(100,35);c.lineTo(92,86);c.lineTo(75,86);
    c.moveTo(58,109);c.lineTo(70,109);c.moveTo(57,124);c.lineTo(71,124);
    c.stroke();
  }
  const tex=new THREE.CanvasTexture(canvas);
  const geo=new THREE.PlaneGeometry(.105,.160,8,12);
  const attr=geo.attributes.position;
  if(model){
    model.updateMatrixWorld(true);
    const rc=new THREE.Raycaster(),out=new THREE.Vector3(),dir=new THREE.Vector3(0,0,-1);
    for(let i=0;i<attr.count;i++){
      const x=attr.getX(i),y=attr.getY(i)+.285;
      rc.set(out.set(x,y,.37),dir);
      const z=rc.intersectObject(model,true)[0]?.point.z;
      attr.setXYZ(i,x,y,(z??.153)+.0025);
    }
  }else geo.translate(0,.337,.154);
  geo.computeVertexNormals();
  const mat=new THREE.MeshBasicMaterial({map:tex,color:0xc398ff,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
  const mesh=new THREE.Mesh(geo,mat);mesh.renderOrder=2;mesh.name='WaxGuardianSaProtectionV17';
  return {mesh,fade:age=>{
    const alpha=Math.max(0,Math.min(1,age/.2,(1.42-age)/.48));
    mesh.visible=alpha>0;mat.opacity=alpha*(.88+.1*Math.sin(age*12));
  },dispose:()=>{tex.dispose();mat.dispose();geo.dispose();}};
}
