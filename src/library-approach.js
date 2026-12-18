// Physical access from the Great Hall's northeast lower arch to the existing
// library stair landing. Coordinates are world-space; all surfaces keep their
// height across zone changes so neither end needs to reposition Carter.
export function buildLibraryApproach({THREE,scene,limestone,colliders,groundSurfaces,walkableCurves}) {
  const treadGeometry=new THREE.BoxGeometry(1,1,1);
  const blocks=[];
  const stone=new THREE.MeshStandardMaterial({color:0xc1b18f,map:limestone,roughness:.94});
  function brick(name,x,y,z,w,h,d,solid=false){
    blocks.push([x,y,z,w,h,d]);
    if(solid)colliders.push({minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2,minZ:z-d/2,maxZ:z+d/2});

  }
  const points=[
    [8.45,13.175,-11.8],[8.45,13.175,-16.1],
    [20.45,6.45,-16.1],[20.45,6.45,-19.25],
    [8.45,-.275,-19.25],[8.45,-.275,-22.4],
    [20.45,-7,-22.4],[20.45,-7,-.5],[10.35,-7,-.5]
  ];
  // Each level run is constrained by head-height limestone walls; top and
  // bottom openings stay clear for the original hall and library thresholds.
  const width=2.72, halfPad=width/2;
  const walkingPoints=[points[0]];
  for(let i=1;i<points.length;i++){
    const [ax,ay,az]=points[i-1],[bx,by,bz]=points[i];
    const across=ax!==bx,length=across?Math.abs(bx-ax):Math.abs(bz-az);
    const stair=ay!==by, steps=stair?40:1;
    // The entire square turning pad stays level. End the incline at its
    // actual edge instead of sending the top few steps through the slab.
    const padInset=stair?halfPad:0;
    const run=length-2*padInset;
    const dirX=(bx-ax)/length,dirZ=(bz-az)/length;
    const sx=ax+dirX*padInset,sz=az+dirZ*padInset;
    const ex=bx-dirX*padInset,ez=bz-dirZ*padInset;
    if(stair)walkingPoints.push([sx,ay,sz],[ex,by,ez]);
    walkingPoints.push([bx,by,bz]);
    for(let step=0;step<steps;step++){
      const t=(step+.5)/steps;
      blocks.push([sx+(ex-sx)*t,ay+(by-ay)*t-.175,sz+(ez-sz)*t,
        across?run/steps+.02:width,.35,across?width:run/steps+.02]);
    }
    // Walls end a little short of corners to clear the player's turn radius.
    for(const side of [-1,1]){
      const offset=side*(width/2+.08);
      if(stair){
        for(let n=0;n<8;n++){
          const t=(n+.5)/8;
          brick('lateral da escada de calcário',sx+(ex-sx)*t,ay+(by-ay)*t+.94,sz+offset,run/8+.06,3.20,.16,true);
        }
      }else{
        const w=across?Math.max(length-2.4,.5):.16,d=across?.16:Math.max(length-2.4,.5);
        brick('parede da passagem subterrânea',(ax+bx)/2+(across?0:offset),ay+1.35,(az+bz)/2+(across?offset:0),w,2.7,d,true);
      }
    }
    // A matching crown and backing close views to the world beyond the
    // underground stair. Clearance remains >2.9m over the original walkline.
    if(stair){
      const height=by-ay,cap=new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(run,height)+.12,.22,width+.36),stone);
      cap.name='Abóbada sobre o lance da Biblioteca';cap.position.set((sx+ex)*.5,(ay+by)*.5+3.08,sz);
      cap.rotation.z=Math.atan2(height,ex-sx);scene.add(cap);
    }else{
      brick('forro de calcário da passagem',(ax+bx)*.5,ay+3.08,(az+bz)*.5,across?length+.15:width+.32,.20,across?width+.32:length+.15);
    }
    // At turns a square slab fills the corner left by the orthogonal flights.
    if(i<points.length-1){blocks.push([bx,by-.175,bz,width,.35,width]);blocks.push([bx,by+3.08,bz,width+.36,.21,width+.36]);}
  }
  const batch=new THREE.InstancedMesh(treadGeometry,stone,blocks.length);
  batch.name='Escada de calcário da biblioteca';batch.receiveShadow=true;
  const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),scale=new THREE.Vector3(),rotation=new THREE.Quaternion();
  blocks.forEach(([x,y,z,w,h,d],i)=>{
    matrix.compose(position.set(x,y,z),rotation,scale.set(w,h,d));
    batch.setMatrixAt(i,matrix);
  });
  batch.instanceMatrix.needsUpdate=true;scene.add(batch);groundSurfaces.push(batch);
  walkableCurves.push({stair:true,points:walkingPoints.map(p=>new THREE.Vector3(...p)),width,maxSnapHeight:.9,followCenterline:true});
}
