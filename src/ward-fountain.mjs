// Still pool, curved water jets and bounded surface ripple animation.
export function mountWardFountain(T,room,{x,y,z}){
 const group=new T.Group();group.name='Fonte de Sekhmet · água viva';group.position.set(x,y,z);room.add(group);
 const poolMat=new T.MeshStandardMaterial({color:0x26888a,roughness:.17,metalness:.16,transparent:true,opacity:.89,depthWrite:false});
 const jetMat=new T.MeshBasicMaterial({color:0x88e4de,transparent:true,opacity:.77,depthWrite:false});
 const glintMat=new T.MeshBasicMaterial({color:0xe5ffef,transparent:true,opacity:.87,depthWrite:false});
 const pool=new T.Mesh(new T.CircleGeometry(1.065,48),poolMat);
 pool.name='Lâmina de água realçada';pool.rotation.x=-Math.PI/2;pool.position.y=.02;pool.renderOrder=3;group.add(pool);
 const streams=[[-.54,.56],[0,.88],[.54,.56]].map(([a,b],i)=>{
  const path=new T.QuadraticBezierCurve3(new T.Vector3(a*.53,1.12,.34),new T.Vector3(a*.8,1.30,b*.74+.18),new T.Vector3(a,.054,b));
  const beam=new T.Mesh(new T.TubeGeometry(path,18,i===1?.019:.014,6,false),jetMat);
  beam.name='Jato de água '+(i+1);beam.renderOrder=5;group.add(beam);
  const comet=new T.Mesh(new T.SphereGeometry(.032,6,4),glintMat);comet.renderOrder=7;group.add(comet);
  const ringMat=new T.MeshBasicMaterial({color:0xbcf5e7,transparent:true,opacity:.4,side:T.DoubleSide,depthWrite:false});
  const ripple=new T.Mesh(new T.RingGeometry(.089,.105,24),ringMat);
  ripple.name='Ondulação dos jatos';ripple.rotation.x=-Math.PI/2;ripple.position.set(a,.032,b);
  ripple.renderOrder=6;group.add(ripple);return {path,comet,ripple};
 });
 function update(t){
  for(let i=0;i<streams.length;i++){
   const {path,comet,ripple}=streams[i],at=(t*1.65+i*.27)%1;
   path.getPoint(at,comet.position);
   const phase=(t*.95+i*.23)%1;
   ripple.scale.setScalar(.6+phase*2);ripple.material.opacity=.62*(1-phase);
  }
  poolMat.color.setRGB(.042+Math.sin(t*.8)*.011,.238,.25);
 }
 update(0);
 return {group,update};
}
