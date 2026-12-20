// Local licensed diffuse maps; neither room adds a light, a camera effect or a remote request.
// ambientCG Tiles139, Poly Haven Walnut Veneer 02 and Beige Wall 001 (CC0). The treasury retains
// its own Sandstone Blocks 05 wall and loading pipeline.
const images={
 linenStone:'tile-limestone-beige/color.webp',
 mineralWall:'plaster-smooth-beige/color.webp',
 cedarGrain:'wood-walnut/color.webp',
};
const near=(a,b,r)=>Math.max(0,1-Math.abs(a-b)/r);
const shadow=(x,z,cx,cz,rx,rz)=>near(x,cx,rx)*near(z,cz,rz);
export function finishTrainingAnnexes(T,ward,arsenal){
 const colors=(hex)=>new T.Color(hex);
 const assets={};
 const renderer=typeof globalThis.document?.createElementNS==='function';
 const materials=new Map(),textures=new Map();
 const material=(key,base,hex,roughness,asset)=>{
   if(materials.has(key))return materials.get(key);
   const m=new T.MeshStandardMaterial({color:hex,roughness,vertexColors:true});
   if(asset)m.userData.asset=asset;
   if(base?.side!==undefined)m.side=base.side;
   materials.set(key,m);
   return m;
 };
 const floorLight=(room,x,z)=>{
  if(room===ward){
   // Neutral morning light nearest the true windows, warm secondary contact toward Jaz.
   const reach=Math.pow(near(x,-15.3,5.5),1.35),bays=Math.max(near(z,-25.15,1.63),near(z,-21.78,1.63));
   const foundation=.72-.12*near(x,-24.8,1.15)-.11*near(z,-27.23,1);
   let contact=.09*shadow(x,z,-16.24,-21.32,.95,1.02)+.20*shadow(x,z,-17.13,-25.68,1.49,1.49);
   for(const bx of [-23.64,-21.30])for(const bz of [-22.50,-25.27])contact+=.20*shadow(x,z,bx,bz,1.05,1.49);
   return colors(0xc8d2da).multiplyScalar(foundation+.39*reach*bays-contact);
  }
  const workshop=shadow(x,z,-21.79,20.23,2.73,2.68),niche=shadow(x,z,-19.19,24.14,2.75,3.12);
  const underBench=shadow(x,z,-21.79,20.23,1.01,1.39);
  const edge=.075*Math.max(near(x,-24.8,1.28),near(x,-15.65,1.28));
  return colors(0xf1d3a7).multiplyScalar(.61+.20*workshop+.20*niche-.19*underBench-edge);
 };
 const pending=new Map([[ward,new Set()],[arsenal,new Set()]]),entryFloor=new Map();
 const finish=(room,m,kind,dimensions)=>{
   const isWard=room===ward;
   const {width:w,height:h,depth:d}=dimensions;
   if(kind==='floor'){
     const old=m.geometry;
     // Subdivide only the two large floors for baked highlights/contact, not a second plane.
     if(w*d>20){
       m.geometry=new T.BoxGeometry(w,h,d,Math.ceil(w/.44),1,Math.ceil(d/.44));
       old.dispose();
     }
   }
   const p=m.geometry.attributes.position,n=m.geometry.attributes.normal,uv=m.geometry.attributes.uv,data=[];
   for(let i=0;i<p.count;i++){
     const x=p.getX(i)+m.position.x, y=p.getY(i), z=p.getZ(i)+m.position.z;
     const lx=p.getX(i), lz=p.getZ(i), brick=kind==='stone';
     let u,v,col;
     if(kind==='floor'){
       u=x/(isWard?2.65:3.12);v=z/(isWard?2.65:2.8);
       col=floorLight(room,x,z);
     }else{
       // Size/grain stays consistent across differently sized boards, bays and lintels.
       const side=Math.abs(n.getX(i))>.5,top=Math.abs(n.getY(i))>.5;
       u=(side?z:x)/(brick?3.01:3.62);
       v=top?z/(brick?3.01:.83):(m.position.y+y)/(brick?3.30:1.43);
       const height=(y+h/2)/h;
       if(brick)col=colors(isWard?0xefebe4:0xefdbbd).multiplyScalar(.76+.24*height);
       else col=colors(isWard?0xe9ccaf:0xd9a376).multiplyScalar(.80+.19*height);
       // Low-amplitude per-piece tonal variation follows the world grid.
       col.multiplyScalar(.97+.03*Math.sin(m.position.x*4.1+m.position.z*3.2+Math.abs(lx+lz)*.39));
     }
     uv.setXY(i,u,v);data.push(col.r,col.g,col.b);
   }
   uv.needsUpdate=true;
   m.geometry.setAttribute('color',new T.Float32BufferAttribute(data,3));
   if(kind==='floor')m.material=material(isWard?'ward-floor':'arsenal-floor',m.material,
       isWard?0xf5ecdf:0xaea193,isWard?.68:.92,'linenStone');
   if(kind==='stone')m.material=material(isWard?'ward-walls':'arsenal-walls',m.material,
       isWard?0xd4c7b5:0xc8a98f,isWard?.94:.97,isWard?'mineralWall':'linenStone');
   if(kind==='wood')m.material=material(isWard?'ward-cedar':'arsenal-timber',m.material,
       isWard?0xc69e7d:0xbe9473,.80,'cedarGrain');
   pending.get(room).add(m.material);
 };
 for(const room of [ward,arsenal])for(const m of room.children){
   if(!m.isMesh||m.geometry.type!=='BoxGeometry')continue;
   const name=m.name, dim=m.geometry.parameters;
   if(/piso de calcário|patamar dos acompanhantes|limiar de entrega/.test(name)){
     finish(room,m,'floor',dim);
     if(!entryFloor.has(room))entryFloor.set(room,m);
   }else if(/parede |Retorno|Batente axial|Pilar de calcário|Peitoril|Verga|Pilastra estrutural|Fundo do nicho/.test(name) &&
       !(room===arsenal&&name==='Arsenal • parede posterior')){
     // Treasury already owns the rear-wall material and source credit.
     finish(room,m,'stone',dim);
   }else if(/forro de cedro|teto do |Viga|viga |travessa|Travessa|Moldura da janela|Cornija|Longarina|Cabeceira|cedro · |Montante|Prateleira|Mesa de Jaz/.test(name)){
     finish(room,m,'wood',dim);
   }
 }
 // Queue assets on the first real render of that annex, never during the mobile dock boot.
 for(const [room,floor] of entryFloor){
   const before=floor.onBeforeRender;
   floor.onBeforeRender=function(...args){
     floor.onBeforeRender=before;
     before?.apply(this,args);
     if(!renderer)return;
     for(const mat of pending.get(room)){
       const asset=mat.userData.asset;
       if(!asset)continue;
       if(!textures.has(asset)){
         const waiters=new Set();
         const texture=new T.TextureLoader().load(new URL('../assets/textures/'+images[asset],import.meta.url).href,map=>{
           map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=2;
           for(const item of waiters){item.map=map;item.needsUpdate=true;}
           waiters.clear();
         },undefined,()=>{waiters.clear();textures.delete(asset);});
         textures.set(asset,{texture,waiters});
       }
       const entry=textures.get(asset);
       if(entry.texture.image){mat.map=entry.texture;mat.needsUpdate=true;}
       else entry.waiters.add(mat);
     }
   };
 }

}
