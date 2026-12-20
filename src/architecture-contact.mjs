// Low-resolution authored contact, no per-object shadow lights or render path.
export function architectureContactMap(T,{centerX,centerZ,width,depth,shapes,edge=null}){
 const size=128,data=new Uint8Array(size*size*4);
 for(let row=0;row<size;row++)for(let col=0;col<size;col++){
  const x=centerX+((col+.5)/size-.5)*width,z=centerZ+(.5-(row+.5)/size)*depth;
  let a=0;
  for(const [sx,sz,rx,rz,weight] of shapes){
   const d=((x-sx)/rx)**2+((z-sz)/rz)**2;
   a=Math.max(a,weight*Math.max(0,1-d)**2);
  }
  if(edge)a=Math.max(a,edge(x,z));
  const i=(row*size+col)*4;
  data[i]=19;data[i+1]=16;data[i+2]=18;data[i+3]=Math.round(255*Math.min(.43,a));
 }
 const t=new T.DataTexture(data,size,size,T.RGBAFormat);
 t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.needsUpdate=true;
 return t;
}
export function placeArchitectureContact(T,parent,name,floor,config){
 const {centerX,centerZ,width,depth}=config;
 const mesh=new T.Mesh(new T.PlaneGeometry(width,depth),new T.MeshBasicMaterial({
   map:architectureContactMap(T,config),transparent:true,depthWrite:false
 }));
 mesh.name=name;mesh.position.set(centerX,floor+.009,centerZ);mesh.rotation.x=-Math.PI/2;
 mesh.renderOrder=1;parent.add(mesh);return mesh;
}
