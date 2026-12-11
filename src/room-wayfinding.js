// Small bronze-and-limestone direction plaque, keeping labels inside the 3D room
// rather than adding more buttons to the mobile HUD.
export function addRoomPlaque(THREE,parent,text,{x,y,z,yaw=0,width=2.1}){
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=88;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#2c251a';ctx.fillRect(0,0,384,88);
  ctx.strokeStyle='#b69b65';ctx.lineWidth=4;ctx.strokeRect(5,5,374,78);
  ctx.fillStyle='#f0e2bc';ctx.font='600 27px Georgia';ctx.textAlign='center';
  ctx.textBaseline='middle';ctx.fillText(text,192,45,346);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  const plaque=new THREE.Mesh(new THREE.PlaneGeometry(width,.39),new THREE.MeshBasicMaterial({map:texture}));
  plaque.name=text;plaque.position.set(x,y,z);plaque.rotation.y=yaw;
  parent.add(plaque);
}
