import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {finishTrainingAnnexes} from './training-annex-finishes.mjs?v=approved-20261227-01';
import {FREAK_ROOF_BERTH} from './freak-roof-berth.mjs?v=approved-20261227-01';
import {mountArsenalTreasury} from "./arsenal-treasury.mjs?v=approved-20261227-01";
import {mountArsenalShelfAccents} from './arsenal-shelf-accents.mjs?v=approved-20261227-01';
import {mountWardFountain} from './ward-fountain.mjs?v=approved-20261227-01';
import {mountArsenalShield} from './arsenal-shield-display.mjs?v=approved-20261227-01';
// Training annexes share continuous geometry and collision on desktop and touch.
const Y=16.875,S=13.10,X=-19.2;
const f=Object.freeze;
export const INFIRMARY_RECOVERY=f({
 zone:'infirmary',bed:f([-21.30,Y,-22.50]),stand:f([-20.05,Y,-22.50]),look:f([-17.95,Y,-21.45]),
 jaz:f([-19.50,Y,-21.50]),entry:f([X,Y,-16.45]),
 courtRoute:f([[X,Y,-13.4],[X,Y,-17.9],[X,Y,-20.0],[-20.05,Y,-22.50]].map(f))
});
export const TRAINING_NEW_OPENINGS=f({
 north:f({x:X,width:2.30,height:2.9}),
 south:f({x:X,width:2.30,height:2.9})
});
export const ARSENAL_STAFF=f({
 zone:'arsenal',approach:f([X,Y,18]),rack:f([-22.4,Y,22.9]),retrieve:f([-22.4,Y,22.15])
});
export const FREAK_SHELTER=f({home:f([28.55,S,11.0]),landing:f([32.25,S,6.8])});

export function installPhysicalHouseAdditions({THREE,rooms,roof,materials,zones,portals,colliders,groundSurfaces,walkablePlatforms,interactables,plaque,onJazPotion,roofBoat=false}) {
 const {stone,wood,cedar,metal,brass}=materials;
 const shell=new THREE.MeshStandardMaterial({color:0xc7b49a,roughness:.87});
 const linen=new THREE.MeshStandardMaterial({color:0xe6dcca,roughness:.97});
 const teal=new THREE.MeshStandardMaterial({color:0x465854,roughness:.92});
 const slate=new THREE.MeshStandardMaterial({color:0x545557,roughness:.89});

 const glass=new THREE.MeshStandardMaterial({color:0xb6dde0,roughness:.12,metalness:.10,opacity:.13,transparent:true,depthWrite:false});
 const flame=new THREE.MeshBasicMaterial({color:0xffbd68});
 const gold=brass;
 const ward=new THREE.Group(),arsenal=new THREE.Group(),wardFurnishings=[];
 ward.name='BrooklynRoom:Enfermaria';arsenal.name='BrooklynRoom:Arsenal';
 rooms.infirmary=ward;rooms.arsenal=arsenal;
 const block=(x,y,z,w,h,d)=>colliders.push({minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2,minZ:z-d/2,maxZ:z+d/2});
 const mesh=(group,name,geo,mat,x,y,z)=>{
   const m=new THREE.Mesh(geo,mat);m.name=name;m.position.set(x,y,z);m.receiveShadow=true;group.add(m);return m;
 };
 const box=(g,n,m,x,y,z,w,h,d,solid=false)=>{
   const o=mesh(g,n,new THREE.BoxGeometry(w,h,d),m,x,y,z);
   if(solid)block(x,y,z,w,h,d);return o;
 };
 const cyl=(g,n,m,x,y,z,a,b,h,s=12)=>mesh(g,n,new THREE.CylinderGeometry(a,b,h,s),m,x,y,z);
 const round=(g,n,m,x,y,z,r,a,b,c)=>{
   const o=mesh(g,n,new THREE.SphereGeometry(r,12,8),m,x,y,z);o.scale.set(a,b,c);return o;
 };
 const floor=(g,n,m,l,r,b,t,y)=>{
   const o=box(g,n,m,(l+r)/2,y-.10,(b+t)/2,r-l,.20,t-b);
   groundSurfaces.push(o);walkablePlatforms.push({minX:l,maxX:r,minZ:b,maxZ:t,height:y});
 };
 const alongX=(g,n,m,l,r,y,z,h=3.6,t=.26)=>box(g,n,m,(l+r)/2,y+h/2,z,r-l,h,t,true);
 const alongZ=(g,n,m,l,r,y,x,h=3.6,t=.26)=>box(g,n,m,x,y+h/2,(l+r)/2,t,h,r-l,true);
 const register=(name,label,entry,interior,facing,minimum,maximum)=>{
   const north=facing<0,rangeMin=X-1.14,rangeMax=X+1.14,minY=Y-.3,maxY=Y+.50;
   zones[name]={label,pos:[X,Y,interior],yaw:north?0:Math.PI,bounds:[-25.0,-15.45,minimum,maximum],base:Y};
   portals.push(
    {from:'training',to:name,axis:'z',direction:north?'lt':'gt',threshold:entry+facing*.22,rangeMin,rangeMax,minY,maxY,continuous:true},
    {from:name,to:'training',axis:'z',direction:north?'gt':'lt',threshold:entry-facing*.12,rangeMin,rangeMax,minY,maxY,continuous:true});
 };
 register('infirmary','ENFERMARIA',-16.43,-19.1,-1,-27.36,-16.19);
 register('arsenal','ARSENAL',15.43,18.0,1,15.24,24.55);
 // The north annex is a compact ward, not one undifferentiated extension of Training.
 // The south annex frames a clear delivery aisle and two work bays already furnished by the treasury.
 for(const [g,n,zStart,zEnd,front,facing] of [[ward,'Enfermaria',-27.23,-16.28,-17.93,-1],[arsenal,'Arsenal',15.26,24.5,16.89,1]]){
   const wallH=g===ward?4.85:4.10;
   const min=-24.8,max=-15.65,back=facing===-1?zStart:zEnd,center=(back+front)/2,depth=Math.abs(back-front);
   floor(g,n+' • piso de calcário',stone,min,max,Math.min(back,front),Math.max(back,front),Y);
   if(g===ward){
     // The short threshold opens into a safe waiting alcove beside the north training wall.
     floor(g,'Enfermaria • patamar dos acompanhantes',stone,X-2.90,X+1.34,front,-16.28,Y);
     alongZ(g,'Retorno oeste do patamar',shell,front,-16.63,Y,X-2.90,3.22);
     alongX(g,'Fundo do nicho do banco',shell,X-2.90,X-1.34,Y,-16.63,3.22);
     alongZ(g,'Batente axial de pedra',shell,front,-16.32,Y,X+1.34,3.22);
     alongZ(g,'Batente axial de pedra',shell,-16.67,-16.33,Y,X-1.34,3.22);
     box(g,'Banco dos acompanhantes · assento de cedro',cedar,X-2.49,Y+.46,-17.28,.52,.11,.95,true);
     for(const z of [-17.62,-16.96])box(g,'Banco dos acompanhantes · pé',wood,X-2.49,Y+.20,z,.35,.40,.063);
     box(g,'Enfermaria • teto do patamar',cedar,X-.78,Y+3.22,-17.1,4.24,.17,1.66);
   }else{
     floor(g,'Arsenal • limiar de entrega',stone,X-1.34,X+1.34,15.26,front,Y);
     for(const x of [X-1.34,X+1.34])alongZ(g,'Batente axial de pedra',shell,15.30,front,Y,x,3.22);
     box(g,'Arsenal • teto do limiar',cedar,X,Y+3.22,16.07,2.68,.18,1.63);
   }
   alongX(g,'Retorno da entrada',shell,min,X-1.19,Y,front,wallH);
   alongX(g,'Retorno da entrada',shell,X+1.19,max,Y,front,wallH);
   alongX(g,n+' • parede posterior',shell,min,max,Y,back,wallH);
   alongZ(g,n+' • parede oeste',shell,Math.min(back,front),Math.max(back,front),Y,min,wallH);
   if(g===arsenal)alongZ(g,n+' • parede leste',shell,Math.min(back,front),Math.max(back,front),Y,max,wallH);
   else {
     // Recesses are real windows into the existing NY exterior, not printed backgrounds.
     const z0=back,z1=-26.79,z2=-23.98,z3=-23.30,z4=-20.49,z5=front;
     for(const [a,b] of [[z0,z1],[z2,z3],[z4,z5]])alongZ(g,'Pilar de calcário na face do rio',shell,a,b,Y,max,wallH);
     for(const [a,b] of [[z1,z2],[z3,z4]]){
       alongZ(g,'Peitoril',shell,a,b,Y,max,.83);
       alongZ(g,'Verga',shell,a,b,Y+3.65,max,wallH-3.65);
       box(g,'Janela alta para Nova York',glass,max,Y+2.24,(a+b)/2,.05,2.82,b-a,true);
       box(g,'Moldura da janela',cedar,max-.12,Y+2.24,(a+b)/2,.10,2.82,.10);
       for(const h of [.83,3.65])box(g,'Travessa de cedro da janela',cedar,max-.13,Y+h,(a+b)/2,.16,.11,b-a);

     }
   }
   box(g,n+' • forro de cedro',cedar,(min+max)/2,Y+wallH,center,max-min,.18,depth);
   for(let z=Math.min(back,front)+.65;z<Math.max(back,front);z+=1.45)box(g,'Viga aparente',wood,(min+max)/2,Y+wallH-.17,z,max-min,.22,.18);
   plaque(g,'SALA DE TREINAMENTO',{x:X,y:Y+2.57,z:front+facing*.18,yaw:facing===1?0:Math.PI,width:1.87});
 }
 // Four cedar bed bays: slim bronze runners and folded linen divide the beds,
 // while open access at the foot/right keeps the recovery animation and circulation clear.
 const curtain=new THREE.MeshStandardMaterial({color:0xc8c3aa,roughness:1,side:THREE.DoubleSide,vertexColors:true});
 const trim=new THREE.MeshStandardMaterial({color:0x716d50,roughness:.97});
 const cotton=new THREE.MeshStandardMaterial({color:0xf6ead4,roughness:.98});
 const ceramic=new THREE.MeshStandardMaterial({color:0xc9b892,roughness:.87});
 const amber=new THREE.MeshStandardMaterial({color:0x865938,roughness:.34,metalness:.12});
 const sage=new THREE.MeshStandardMaterial({color:0x6e9987,roughness:.48});
 const lightAmber=new THREE.MeshBasicMaterial({color:0xffdfaa});
 const railY=Y+2.64;
 const runner=(x0,z0,x1,z1)=>{
   const a=new THREE.Vector3(x0,railY,z0),b=new THREE.Vector3(x1,railY,z1);
   const o=mesh(ward,'Trilho fino de bronze',new THREE.CylinderGeometry(.025,.025,a.distanceTo(b),8),gold,
     (x0+x1)/2,railY,(z0+z1)/2);
   o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.sub(a).normalize());
 };
 const pleatedPanel=(x,z0,length,phase)=>{
   let shape=new THREE.PlaneGeometry(1,1,28,9);
   const p=shape.attributes.position,colors=[];
   for(let j=0;j<p.count;j++){
      const t=p.getX(j)+.5,v=.5-p.getY(j),wave=Math.sin(t*44+phase);
      const d=Math.pow(Math.sin(Math.PI*v*.8),1.65);
      p.setXYZ(j,x+wave*(.048+.040*d),railY-.095-v*(1.96+.095*wave),z0+t*length+(t-.5)*.13*d);
      const k=.90+wave*.071;
      colors.push(k,k*.987,k*.952);
   }
   shape.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
   shape.computeVertexNormals();
   mesh(ward,'Cortina lateral de linho • recolhida',shape,curtain,0,0,0);
   for(let j=0;j<5;j++)cyl(ward,'Anel do trilho',gold,x,railY-.035,z0+j*length/4,.041,.041,.033,8);
   const z=z0+length*.52;
   const tie=cyl(ward,'Laço da cortina',trim,x,railY-.97,z,.072,.072,.012,10);
   tie.rotation.x=Math.PI/2;tie.scale.z=length*3.0;
 };
 const coverFabric=teal.clone();coverFabric.side=THREE.DoubleSide;coverFabric.vertexColors=true;
 const padded=(name,mat,x,z,y,wx,wz,h)=>{
   const form=new THREE.SphereGeometry(1,18,12),p=form.attributes.position;
   const pinch=n=>Math.sign(n)*Math.pow(Math.abs(n),.44);
   for(let j=0;j<p.count;j++){
      const sy=pinch(p.getY(j)), sx=pinch(p.getX(j)),sz=pinch(p.getZ(j));
      p.setXYZ(j,wx*.5*sx,y+h*.5*sy,wz*.5*sz);
   }
   form.computeVertexNormals();
   return mesh(ward,name,form,mat,x,Y,z);
 };
 const foldedCover=(x,z,i)=>{
   const shape=new THREE.PlaneGeometry(1.15,1.50,19,24),p=shape.attributes.position,tones=[];
   for(let j=0;j<p.count;j++){
     const a=p.getX(j),b=p.getY(j),widthFade=Math.max(0,(Math.abs(a)-.394)/.18),tail=Math.max(0,(b-.63)/.12);
     const drape=Math.pow(widthFade,1.70)*.28+Math.pow(tail,1.90)*.15;
     const crease=Math.sin(26*a+2.9*Math.sin(4*b+i)+i*.83)*(.011+.013*widthFade)*Math.sin(2.1*b+1.5);
     const fold=.021*Math.exp(-Math.pow((b+.61)/.048,2))+.012*Math.sin(b*41+i)*tail;
     p.setXYZ(j,x+a+.009*Math.sin(b*10+i),Y+.715-drape+crease+fold,z+b+.027*Math.sin(a*8+i));
     const tone=.92+crease*2.8-.07*widthFade;tones.push(tone*.95,tone,tone*.98);
   }
   shape.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));shape.computeVertexNormals();
   return mesh(ward,'Manta de algodão com dobra caída',shape,coverFabric,0,0,0);
 };
 const glazedJar=(name,mat,x,z,scale=.1)=>{
   const profile=new THREE.LatheGeometry([[0,0],[.52,0],[.72,.09],[.90,.34],[.84,.63],[.50,.81],[.42,.86],[.44,.94],[.50,.94],[.50,1],[.37,1],[.34,.93]].map(([r,h])=>new THREE.Vector2(r*scale,h*scale*2.85)),12);
   return mesh(ward,name,profile,mat,x,Y+.793,z);
 };
 for(const [i,[x,z]] of [[-21.30,-22.50],[-21.30,-25.27],[-23.64,-22.50],[-23.64,-25.27]].entries()){
   const inboard=i<2, head=z-1.02, foot=z+1.02;
   box(ward,'Cama de cedro · estrado ventilado',cedar,x,Y+.35,z,1.08,.19,2.12,true);
   for(const dx of [-.43,.43])for(const dz of [-.91,.91]){
     box(ward,'Pé de cedro torneado',cedar,x+dx,Y+.18,z+dz,.11,.36,.11,true);
     cyl(ward,'Rodízio de bronze da cama',gold,x+dx,Y+.06,z+dz,.06,.06,.105,10);
   }
   for(const dx of [-.52,.52]){
     box(ward,'Longarina da cama',wood,x+dx,Y+.415,z,.075,.14,2.05);
   }
   padded('Colchão com capa lavável',linen,x,z,.57,1.03,2.04,.204);
   box(ward,'Lençol dobrado na cabeceira',cotton,x,Y+.676,z-.34,.98,.025,.26);
   foldedCover(x,z+.28,i);
   padded('Almofada de linho costurada',cotton,x+.018*(i%2?1:-1),z-.71,.707,.72,.39,.126).rotation.y=i%2?.043:-.04;
   box(ward,'Cabeceira de cedro',wood,x,Y+.67,head,1.11,.96,.106);
   box(ward,'Faixa de bronze na cabeceira',gold,x,Y+1.04,head+.068,.91,.034,.026);
   box(ward,'Barra de proteção aos pés',gold,x,Y+.69,foot,1.045,.032,.033);
   plaque(ward,'LEITO 0'+(i+1),{x,y:Y+.89,z:head+.065,width:.40});
   // A curtain sits on the unobstructed long side, collapsed toward the head.
   const split=x+(inboard?-.83:-.73),far=x+.68, railHead=head-.29;
   runner(far,railHead,split,railHead);runner(split,railHead,split,foot+.37);
   for(const dz of [railHead,foot+.37])cyl(ward,'Suspensão do trilho no forro',gold,split,Y+3.68,dz,.016,.016,2.04,7);
   pleatedPanel(split,head+.04,inboard?.94:.75,i*.86);
   // Each bedside table is outside the bed's standing pad and below rail height.
   const tx=inboard?x+.84:x-.78,tz=z-.98;
   const bedside=box(ward,'Mesa de cabeceira · cedro',cedar,tx,Y+.37,tz,.44,.74,.48,true);
   wardFurnishings.push({kind:'cabinet_small',position:[tx,Y,tz],scale:[.44,.74,.48],hide:[bedside]});
   box(ward,'Bandeja de instrumentos · aço escovado',metal,tx,Y+.769,tz,.39,.026,.35);
   for(const dx of [-.186,.186])box(ward,'Bandeja · dobra da borda',metal,tx+dx,Y+.797,tz,.017,.036,.35);
   for(const ez of [-.166,.166])box(ward,'Bandeja · dobra da borda',metal,tx,Y+.797,tz+ez,.355,.036,.017);

   const bowl=cyl(ward,'Bacia de curativo · cerâmica',ceramic,tx-.075,Y+.826,tz+.08,.092,.062,.08,12);
   glazedJar('Frasco de tintura · vidro moldado',i%2?amber:sage,tx+.10,tz-.10,.059);
   cyl(ward,'Rolha da tintura',wood,tx+.10,Y+.971,tz-.10,.025,.027,.036,9);
   for(const dx of [-.035,.036]){
     const wrap=cyl(ward,'Atadura de linho enrolada',cotton,tx+dx,Y+.823,tz-.11,.045,.045,.10,9);
     wrap.rotation.x=Math.PI/2;
   }
   box(ward,'Pano de curativo dobrado',linen,tx+.105,Y+.81,tz+.107,.13,.023,.12);
   // Warm low-cost marker; no added light sources or shadows.
   const lamp=cyl(ward,'Luz de cabeceira',lightAmber,x,Y+1.44,head-.015,.10,.08,.12,10);
   const holder=box(ward,'Suporte de luz de bronze',gold,x,Y+1.36,head-.015,.22,.06,.14);
 }
 const trayRims=ward.children.filter(obj=>obj.name==='Bandeja · dobra da borda');
 const rimParts=trayRims.map(obj=>{obj.updateMatrix();return obj.geometry.clone().applyMatrix4(obj.matrix);});
 const trayEdgeGeometry=mergeGeometries(rimParts);rimParts.forEach(g=>g.dispose());
 if(trayEdgeGeometry){
   const edges=mesh(ward,'Contornos dobrados das bandejas médicas',trayEdgeGeometry,metal,0,0,0);
   edges.userData.trays=trayRims.length/4;
   ward.remove(...trayRims);trayRims.forEach(obj=>obj.geometry.dispose());
 }
 // The cedar dispensary is part of the plan: visible across the entry,
 // with space in front to read the labels without stepping into a bed bay.
 for(const [i,label] of ['REMÉDIOS','PRIMEIROS SOCORROS','ENCANTOS','POÇÕES'].entries()){
   const z=-18.87-i*.53;
   box(ward,'Dispensário de cedro · '+label,cedar,-24.42,Y+1.05,z,.62,2.10,.52,true);
   // Recess the faces behind a continuous frame, rather than using four loose props.
   box(ward,'Painel do dispensário',wood,-24.095,Y+.86,z,.047,1.49,.41);
   box(ward,'Puxador de bronze do dispensário',gold,-24.058,Y+1.04,z+.103,.034,.11,.039);
   plaque(ward,label,{x:-24.036,y:Y+1.84,z,yaw:Math.PI/2,width:.47});
 }
 box(ward,'Cornija contínua do dispensário',wood,-24.41,Y+2.125,-19.66,.66,.075,2.15);
 // Jaz's counter is inside the east aisle, separate from the recovery bed and actor.
 const dx=-16.2,dz=-21.32;
 const counterTop=box(ward,'Mesa de Jaz · tampo de cedro',cedar,dx,Y+.92,dz,.67,.105,1.70,true);
 const counterBase=box(ward,'Mesa de Jaz · corpo',wood,dx+.020,Y+.44,dz,.62,.88,1.63,true);
 wardFurnishings.push({kind:'table_small',position:[dx,Y,dz],scale:[.67,.968,1.70],hide:[counterTop,counterBase]});
 box(ward,'Pano de preparo de Jaz',linen,dx-.06,Y+.979,dz+.26,.40,.020,.72);
 const journal=box(ward,'Registro de poções · encadernação de couro',teal,dx-.03,Y+1.005,dz+.39,.28,.032,.38);
 journal.rotation.y=-.13;
 const pages=box(ward,'Registro de poções · folhas',cotton,dx-.03,Y+1.023,dz+.39,.25,.017,.34);
 pages.rotation.y=journal.rotation.y;

 const bottleGlass=new THREE.MeshStandardMaterial({color:0x7eb3a3,roughness:.21,metalness:.03});
 for(const [dz0,r,height] of [[-.44,.10,.24],[-.13,.075,.18],[.12,.125,.29]]){
   cyl(ward,'Frasco de cura de Jaz',bottleGlass,dx,Y+1.00+height/2,dz+dz0,r*.8,r,height);
   cyl(ward,'Rolha do frasco',wood,dx,Y+1.014+height,dz+dz0,r*.64,r*.68,.045);
 }
 plaque(ward,'MESA DE JAZ',{x:dx+.3,y:Y+1.75,z:dz,yaw:-Math.PI/2,width:1.01});
 interactables.push({kind:'jaz-potion-desk',zone:'infirmary',
   position:new THREE.Vector3(dx-.83,Y,dz),radius:1.42,
   isAvailable:()=>typeof onJazPotion==='function',
   prompt:()=> 'E / INTERAGIR · Pedir uma poção de cura à Jaz',
   onInteract:()=>onJazPotion?.()});
 // Native sculpture proxy. Its sculptural design is not a claim about canon or final art.
 const fx=-17.13,fz=-25.68,sekhmetFallback=[];
 cyl(ward,'Bacia de Sekhmet',stone,fx,Y+.229,fz,1.19,1.06,.46,36);
 const rim=mesh(ward,'Borda lavrada da bacia',new THREE.TorusGeometry(1.118,.078,8,48),stone,fx,Y+.539,fz);
 rim.rotation.x=Math.PI/2;
 const fount=mountWardFountain(THREE,ward,{x:fx,y:Y+.485,z:fz});
 ward.userData.animateFountain=fount.update;
 cyl(ward,'Coluna da fonte',stone,fx,Y+.96,fz,.32,.39,.91);
 sekhmetFallback.push(round(ward,'Figura de Sekhmet',stone,fx,Y+1.83,fz,.38,.93,1.63,.68));
 sekhmetFallback.push(round(ward,'Cabeça leonina',gold,fx,Y+2.50,fz,.31,1.07,1.04,1));
 sekhmetFallback.push(round(ward,'Focinho',stone,fx,Y+2.43,fz+.24,.14,1.22,.76,1.2));
 for(const x of [fx-.24,fx+.24])sekhmetFallback.push(round(ward,'Orelha felina',gold,x,Y+2.72,fz,.10,1,.98,.55));
 const disk=cyl(ward,'Disco solar',gold,fx,Y+2.99,fz,.24,.24,.08,20);disk.rotation.x=Math.PI/2;sekhmetFallback.push(disk);
 let wardrobeRequest;
 ward.userData.dress=()=>wardrobeRequest??=import('./ward-kaykit-props.mjs?v=approved-20261227-01')
   .then(mod=>Promise.all([mod.addWardKayKitProps(ward,wardFurnishings),
      mod.addWardSekhmet(ward,{position:[fx,Y+1.415,fz],scale:1.63,hide:sekhmetFallback})]))
   .catch(()=>[false,false]);
 block(fx,Y+.45,fz,2.31,.9,2.31);
 for(const [x,z] of [[-24.3,-18.38],[-16.1,-23.93]]){
   box(ward,'Aparador de pedra',stone,x,Y+.49,z,.39,.97,.40,true);
   cyl(ward,'Vela',linen,x,Y+1.06,z,.07,.08,.18);round(ward,'Chama',flame,x,Y+1.20,z,.044,.63,1.62,.63);
 }
 // Open structural frames give the equipment wing distinct bays instead of a
 // single classroom with wall shelving. The main aisle stays through to the niches.
 const bayHead=(z,label)=>{
   for(const x of [X-1.51,X+1.51]){
     box(arsenal,'Pilastra estrutural do arsenal',shell,x,Y+1.49,z,.23,2.98,.35,true);
     box(arsenal,'Capitel do arsenal',wood,x,Y+2.93,z,.36,.13,.42);
   }
   box(arsenal,'Vão do arsenal · viga transversal',cedar,X,Y+3.18,z,9.15,.44,.34);
   plaque(arsenal,label,{x:X,y:Y+3.19,z:z-.183,yaw:Math.PI,width:1.68});
 };
 bayHead(18.02,'BANCADAS E EQUIPAMENTO');
 bayHead(22.81,'RESERVA DE CAJADOS');
 box(arsenal,'Viga mestra longitudinal',wood,X,Y+3.78,20.65,.26,.31,7.49);
 for(const [x,z] of [[-24.27,20.39],[-16.26,20.39]]){
   for(const dy of [.35,1.44,2.32])box(arsenal,'Prateleira',cedar,x,Y+dy,z,.76,.16,4.3,true);
   for(const offset of [-1.85,1.85])box(arsenal,'Montante',wood,x,Y+1.26,z+offset,.73,2.5,.13,true);
 }
 mountArsenalShield(THREE,arsenal,Y);
 mountArsenalShelfAccents(THREE,arsenal,Y,materials);
 mountArsenalTreasury(THREE,arsenal,Y,materials,colliders);
 // The home contract exposes retrieval to the character/system that enters physically.
 const rack=ARSENAL_STAFF.rack;
 box(arsenal,'Suporte do cajado',wood,rack[0],Y+.45,rack[2],1.7,.9,.47,true);
 const staff=cyl(arsenal,'Cajado pronto para retirar',gold,rack[0],Y+1.02,rack[2],.027,.043,1.28);
 staff.rotation.z=-Math.PI/2.8;
 let reservedStaff=true;
 const retrieve={kind:'arsenal-staff',zone:'arsenal',position:new THREE.Vector3(...ARSENAL_STAFF.retrieve),radius:2.1,
   isAvailable:()=>reservedStaff,
   prompt:()=> 'E / INTERAGIR · Cajado no arsenal',
   onInteract:()=> 'Cajado no suporte · reservado para Sadie.',
   takeForSadie(position){
     if(!reservedStaff||!position||position.distanceTo(this.position)>1.75)return false;
     reservedStaff=false;staff.visible=false;return true;
   }};

 interactables.push(retrieve);
 // Light dressing on known furniture surfaces, one draw per material in each scene.
 function annexFinish(group,name,material,rows){
   const batch=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material,rows.length);
   const tmp=new THREE.Object3D();
   rows.forEach(([x,h,z,w,d,l],k)=>{
     tmp.position.set(x,Y+h,z);tmp.scale.set(w,d,l);tmp.updateMatrix();batch.setMatrixAt(k,tmp.matrix);
   });
   batch.name=name;batch.receiveShadow=true;batch.computeBoundingSphere();group.add(batch);
 }
 annexFinish(ward,'Cartões de troca de curativo e rótulos minerais',cotton,[
   [-20.63,.813,-23.31,.074,.009,.106],[-20.63,.813,-26.08,.074,.009,.106],
   [-24.55,.813,-23.32,.074,.009,.106],[-24.55,.813,-26.09,.074,.009,.106],
   [-16.301,1.109,-21.76,.007,.057,.091],[-16.277,1.084,-21.45,.007,.052,.072],
   [-16.326,1.118,-21.20,.007,.060,.094]
 ]);
 annexFinish(arsenal,'Tarjas de bronze niveladas nas prateleiras',brass,
   [-23.886,-16.644].flatMap(x=>[.35,1.44,2.32].flatMap(h=>
     [19.29,20.39,21.49].map(z=>[x,h,z,.011,.030,.24]))));
 finishTrainingAnnexes(THREE,ward,arsenal);
 const roofSlate=new THREE.MeshStandardMaterial({color:0xcbd0cb,roughness:.96});
 const retreatWood=new THREE.MeshStandardMaterial({color:0xb29a80,roughness:.92});
 let deckFinishRequested=false;
 function roofFloor(name,mat,l,r,b,t){
   floor(roof,name,mat,l,r,b,t,S);
   const piece=roof.children.at(-1);
   const p=piece.geometry.attributes.position,uv=piece.geometry.attributes.uv;
   // Consistent grain through the berth, and stone joints aligned across all roof slabs.
   const n=piece.geometry.attributes.normal;
   for(let i=0;i<p.count;i++){
     const x=p.getX(i)+piece.position.x,y=p.getY(i)+piece.position.y,z=p.getZ(i)+piece.position.z;
     uv.setXY(i,(Math.abs(n.getX(i))>.6?z:x)/(mat===retreatWood?3.1:3.45),
       (Math.abs(n.getY(i))>.6?z:-y)/(mat===retreatWood?2.30:3.45));
   }
   uv.needsUpdate=true;
   piece.onBeforeRender=()=>{
     if(deckFinishRequested||typeof globalThis.document?.createElement!=='function')return;
     deckFinishRequested=true;
     const loader=new THREE.TextureLoader();
     for(const [target,src] of [[roofSlate,'tile-limestone-beige/color.webp'],[retreatWood,'dock/weathered-planks.webp']])
       loader.load(new URL('../assets/textures/'+src,import.meta.url).href,t=>{
         t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=2;target.map=t;target.needsUpdate=true;
       },undefined,()=>{});
   };
 }
 function guard(x0,x1,z0,z1){
   const mx=(x0+x1)/2,mz=(z0+z1)/2;
   for(const h of [.45,.99])box(roof,'Guarda do telhado',metal,mx,S+h,mz,Math.abs(x1-x0)+.07,.10,Math.abs(z1-z0)+.07);
   block(mx,S+.53,mz,Math.abs(x1-x0)+.09,1.06,Math.abs(z1-z0)+.09);
 }
 roofFloor('Vestíbulo aberto do telhado',roofSlate,24.69,28.20,5.62,9.01);
 roofFloor('Passagem de pedra entre as duas alas',roofSlate,24.7,33.4,8.97,10.05);
 roofFloor('Pátio sul de Freak',retreatWood,24.7,33.4,10.02,14.09);
 roofFloor('Mirante norte da Esfinge',roofSlate,28.16,33.41,5.62,9.01);
 // The ashlar floor bands are flush. Leave the middle of the terrace open,
 // with one side route to the relic and the other to Freak and the berth.
 const seamMat=new THREE.MeshStandardMaterial({color:0xa77d53,roughness:.90});
 for(const [x,z,w] of [[29,9.98,8.57],[30.72,8.88,4.40]]){
   box(roof,'Soleira embutida do pátio',seamMat,x,S+.003,z,w,.008,.12);
 }
 guard(24.7,26.72,5.64,5.64);guard(28.20,33.4,5.64,5.64);guard(24.7,24.7,7.23,14.05);
 if(roofBoat){
   const d=FREAK_ROOF_BERTH.deck;
   guard(33.36,33.36,5.64,11.78);guard(33.36,33.36,13.73,14.05);
   roofFloor('Convés aberto do ninho de Freak',retreatWood,d.minX,d.maxX,d.minZ,d.maxZ);
   guard(33.37,48.58,7.72,7.72);
   guard(24.70,48.58,14.05,14.05);
   guard(48.58,48.58,7.72,14.05);
   for(const x of [35.7,41.2,46.75]){
     for(const z of [8.22,13.55])box(roof,'Pilar do convés do ninho de Freak',stone,x,S/2-.18,z,.47,S-.16,.47,true);
     box(roof,'Travessa de cedro sob o convés',cedar,x,S-.48,10.87,.35,.40,6.27);
   }
   for(const x of [36.55,39.97]){
     box(roof,'Berço de cedro sob a canoa',cedar,x,S+.062,10.85,.53,.124,1.71);
     box(roof,'Berço de fibra junto ao casco',wood,x,S+.142,10.85,.36,.076,.92);
   }
   plaque?.(roof,'NINHO DE FREAK  ›',{x:33.40,y:S+1.38,z:13.80,width:1.74});
 }else{guard(33.36,33.36,5.64,14.05);guard(24.7,33.36,14.05,14.05);}
 const [hx,,hz]=FREAK_SHELTER.home;
 for(const x of [hx-2,hx+2]) for(const z of [hz-1.15,hz+2]){
   box(roof,'Pilar do abrigo de Freak',stone,x,S+1.36,z,.24,2.72,.24,true);
 }
 // The approved CC0 timber is local and mounted only on these shelter surfaces.
 const timber=new THREE.MeshStandardMaterial({color:0xcead91,roughness:.92});
 const planks=box(roof,'Viga de tábuas do abrigo',timber,hx,S+2.78,hz+.42,4.55,.22,3.77);
 const timberUV=planks.geometry.attributes.uv;
 for(let i=0;i<timberUV.count;i++)timberUV.setXY(i,timberUV.getX(i)*2.55,timberUV.getY(i)*2.55);
 const texturePath=new URL('../assets/textures/freak-shelter-wood-planks.webp?v=polyhaven-roof-01',import.meta.url);
 if(typeof globalThis.document?.createElementNS==='function')new THREE.TextureLoader().load(texturePath.href,map=>{
   map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;
   map.anisotropy=2;timber.map=map;timber.needsUpdate=true;
 },undefined,()=>{});
 box(roof,'Cobertura abrigada de Freak',slate,hx,S+2.99,hz+.42,4.6,.22,3.82);
 // Open courtyard for takeoff; concentrate the tall structure against the
 // south parapet, not around the creature. A recessed low nest is behind it.
 for(const sign of [-1,1]){
   const brace=box(roof,'Escora diagonal do abrigo de Freak',timber,hx+sign*1.69,S+2.38,hz+1.79,.94,.11,.14);
   brace.rotation.z=sign*Math.PI/4.3;
 }
 for(let k=0;k<3;k++){
   const batten=box(roof,'Faixa de madeira do fundo do ninho',timber,hx,S+.46+k*.46,13.40,3.80,.105,.105);
   batten.castShadow=false;
 }
 for(const x of [hx-1.77,hx+1.77]){
   box(roof,'Banco baixo de pedra do abrigo',stone,x,S+.22,12.57,.52,.44,1.33,true);
 }

 const [sx,,sz]=FREAK_SHELTER.landing;
 // Keep the original obstruction footprint and landing approach. Above it, a
 // narrower waist-high plinth presents an original small quartz reconstruction.
 box(roof,'Base de pedra da Esfinge',roofSlate,sx,S+.21,sz,1.76,.42,2.04,true);
 box(roof,'Pedestal da relíquia',stone,sx,S+.67,sz,.49,.50,.62);
 box(roof,'Tampo da relíquia',shell,sx,S+.93,sz,.55,.055,.68);
 // Freestanding, knee-high L bench frames the separate waterfront lookout;
 // the pair stays clear of the walkable approach south and west of the relic.
 box(roof,'Banco da Esfinge diante do rio',cedar,32.94,S+.26,8.16,.47,.18,1.72,true);
 for(const z of [7.51,8.80])
   box(roof,'Pé de pedra do banco da Esfinge',stone,32.94,S+.092,z,.36,.18,.25,true);

 const relic=new THREE.Group();relic.name='Esfinge · relíquia de quartzo';relic.position.set(sx,S+.958,sz);
 relic.rotation.y=-Math.PI/4;roof.add(relic);
 const quartz=new THREE.MeshStandardMaterial({color:0x917d71,roughness:.92});
 const carved=new THREE.MeshStandardMaterial({color:0x766358,roughness:.94});
 const face=new THREE.MeshStandardMaterial({color:0xaa9485,roughness:.90});
 box(relic,'Peanha do fragmento',carved,0,.012,0,.236,.024,.422);
 round(relic,'Esfinge · tronco leonino recostado',quartz,0,.088,-.043,.079,1.03,.78,1.78);
 for(const i of [-1,1]){
   round(relic,'Esfinge · patas estendidas',quartz,i*.068,.040,.113,.035,.90,.60,2.0);
   round(relic,'Esfinge · quadril',quartz,i*.056,.075,-.11,.063,.77,.83,1.2);
 }
 round(relic,'Esfinge · peito elevado',quartz,0,.124,.059,.054,1.24,1.54,.85);
 // Museo Egizio S_2673 is a head fragment, not the source of the invented lion body.
 // No scans, copies of photos, or image textures enter the sculpture.
 round(relic,'Esfinge · nemes',carved,0,.230,.064,.065,1.16,1.23,.96);
 for(const i of [-1,1]){
   const lappet=round(relic,'Esfinge · aba do nemes',carved,i*.055,.174,.078,.029,.72,1.84,1.14);
   lappet.rotation.z=-i*.13;
   // Low-relief pleats echo the preserved stone headcloth, using original geometry.
   for(let k=0;k<4;k++){
     const seam=round(relic,'Esfinge · prega do nemes',quartz,i*(.049+k*.0045),.177,.101-k*.0028,.004,.39,9.1-k*.65,.45);
     seam.rotation.z=-i*.14;
   }
   round(relic,'Esfinge · orelha',quartz,i*.041,.217,.108,.012,.67,1.53,.78);
 }
 round(relic,'Esfinge · face humana talhada',face,0,.221,.109,.056,.73,.99,.56);
 for(let k=-2;k<=2;k++){
   const crest=round(relic,'Esfinge · prega da coroa',quartz,k*.015,.279-Math.abs(k)*.004,.078,.004,.39,1.18,6.7);
   crest.rotation.z=k*.17;
 }
 round(relic,'Esfinge · queixo',face,0,.186,.129,.025,1.10,.63,.51);
 const nose=round(relic,'Esfinge · ponte do nariz',face,0,.221,.142,.011,1.06,1.82,1.03);
 nose.rotation.x=-.17;
 round(relic,'Esfinge · linha dos lábios',carved,0,.202,.140,.009,1.59,.28,.49);
 for(const i of [-1,1]){
   const eye=round(relic,'Esfinge · sulco dos olhos',carved,i*.019,.229,.138,.008,1.47,.31,.60);
   eye.rotation.z=i*.10;
 }
 plaque(roof,'ABRIGO DO FREAK  →',{x:24.93,y:S+1.61,z:6.17,yaw:-Math.PI/2,width:1.68});
 plaque(roof,'PATAMAR DA ESFINGE',{x:29.51,y:S+1.63,z:5.85,width:1.71});
 return {ward,arsenal,staff,retrieve};
}
