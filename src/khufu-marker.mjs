import {HALL_HQ as plan,firstHallStairAnchors} from './hall-hq-plan.mjs?v=approved-20261227-01';
import {createKhufuMotion} from './khufu-movement.mjs?v=approved-20261227-01';
// Private route preview; approved Mint baboon mesh or approved diagnostic marker.
import {WALT_ROUTE} from './walt-escort.mjs?v=approved-20261227-01';
import {BEDROOM_WING} from './bedroom-wing.mjs?v=approved-20261227-01';
const base=13.175,court=16.875,bed=BEDROOM_WING.y;
const P=(x,y,z)=>({x,y,z}),from=p=>Array.isArray(p)?P(...p):P(p.x,p.y,p.z);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const mix=(a,b,t)=>P(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t);
const stop={
  hall:{p:P(-6.45,base,9.65),title:'Salão · petisco terminado em “o”',beats:[[0,'Fareja um petisco'],[1.4,'Prova o petisco'],[3,'Aprovado: termina em “o”']],t:5},
  training:{p:P(-25.35,court,9.15),f:P(-25.35,court,14.59),title:'Treino · basquete',beats:[[0,'Pega a bola'],[1.13,'Primeiro quique'],[1.8,'Segundo quique'],[2.36,'Prepara o arremesso'],[3.05,'Arremessa para a cesta de Rá'],[4.39,'A bola atravessa o disco'],[5.1,'Recupera a bola']],t:7.8},
  terrace:{p:P(10.45,base,21.6),f:P(14,base,24),title:'Varanda · chama Filipe',beats:[[0,'Olha para a piscina'],[1.05,'Chama o Filipe'],[2.4,'Espia se ele responde']],t:4.8},
  library:{p:P(7,-17.4,1.35),f:P(3,-17.4,-.5),title:'Biblioteca · leitura invertida',beats:[[0,'Pega um pergaminho'],[1.18,'Vira de cabeça para baixo'],[3.55,'Coça a cabeça'],[4.75,'Devolve o pergaminho']],t:6.8},
  bedroom:{p:P(17.55,bed,3.3),f:P(19.1,bed,1.15),title:'Ala dos quartos · escuta',beats:[[0,'Senta na ala dos quartos'],[1.65,'Inclina a cabeça para escutar'],[3.65,'Levanta e volta ao salão']],t:4.8},
};
const tour=Object.keys(stop),at=id=>stop[id].p,W=WALT_ROUTE.slice(0,12).map(from);
const nodes=(pts,z)=>pts.map(p=>({p,zone:typeof z==='function'?z(p):z}));
export function khufuLeg(id,{archive=[],library=[]}={}){
 let r;
 if(id==='training')r=nodes([at('hall'),...W.slice(1),P(-21.55,court,.8),P(-22.65,court,7.15),P(-25.35,court,8.35),at(id)],p=>p.x<-15.45?'training':'hall');
 if(id==='terrace')r=nodes([at('hall'),P(-8.325,base,9.23),P(-8.325,base,13.30),P(1.70,base,13.30),P(1.70,base,14.05),P(8.50,base,14.05),P(10.45,base,15.35),at(id)],'hall');
 if(id==='library'&&archive.length>2&&library.length>18)r=[...nodes([at('hall'),P(1.44,base,4.48),P(3.68,base,2.08),P(2.10,base,-3.4),P(plan.library.x,base,plan.library.mouthZ)],'hall'),
 ...nodes(archive.map(from),p=>p.z<plan.library.enterZ||p.y<12?'archive':'hall'),...nodes([...library.map(from),P(10.35,-17.4,1.1),P(8.7,-17.4,1.45),at(id)],'library')];
 if(id==='bedroom'&&BEDROOM_WING.entry<17)r=[...nodes([at('hall'),P(-5.45,base,8.95),P(4.15,base,8.95),P(...firstHallStairAnchors(1).foot),P(...firstHallStairAnchors(1).start),
 P(...firstHallStairAnchors(1).top),P(...firstHallStairAnchors(1).landing),P(8.30,court,plan.crossZ),P(8.30,court,1.13),P(9.72,court,1.13),P(10.02,court,1.47),P(10.02,bed,7.59),
 P(10.02,bed,8),P(12.55,bed,8),P(12.55,bed,0),P(BEDROOM_WING.hallExit,bed,0)],'hall'),
 ...nodes([P(BEDROOM_WING.entry,bed,0),P(17.55,bed,0),at(id)],'bedroom')];
 return r?.filter((row,i)=>!i||dist(row.p,r[i-1].p)>.0001)??null;
}
export function createKhufuRoute({paths,safeStep,courtFree,onCue=()=>{},pace=()=>1.65,available=()=>true,obstaclePatience=Infinity}){
 let station='hall', next=null, moving=null, i=1,p=at('hall'),zone='hall', timer=0, cue=0, wait='', serial=0, rest=0, pending=null, heading=0,blocked=0,reversing=false;
 const cooldown=new Map();
 const get=()=>({station,next,point:from(p),zone,heading,label:stop[station].title,waiting:wait,step:serial,moving:!!moving&&!wait,timer});
 const emit=(event)=>onCue({event,station,zone,point:from(p),timer});
 function begin(to){
  if(to===station||!tour.includes(to)||!available(to)||(cooldown.get(to)??0)>0||(to==='training'&&!courtFree()))return false;
  const src=station==='hall'?[]:khufuLeg(station,paths());
  const dst=to==='hall'?[]:khufuLeg(to,paths());
  if(!src||!dst)return false;
  const list=src.length?[...src.slice().reverse(),...dst.slice(1)]:dst;
  if(!list.length||dist(list[0].p,p)>.015)return false;
  moving=list;next=to;i=1;wait='';blocked=0;reversing=false;emit('A caminho');return true;
 }
 function update(dt){
  dt=Number.isFinite(dt)?Math.min(.10,Math.max(0,dt)):0;
  if(dt<=0)return get();
  for(const [id,remaining] of cooldown){if(remaining<=dt)cooldown.delete(id);else cooldown.set(id,remaining-dt);}
  if(moving){
   if(next==='training'&&!courtFree()){
    if(zone!=='training'){wait='Aguardando a quadra';return get();}
    const walked=moving.slice(0,i).reverse();
    const hall=walked.findIndex(k=>dist(k.p,at('hall'))<.02);
    if(hall<0){wait='Aguardando a quadra';return get();}
    moving=[{p,zone},...walked.slice(0,hall+1)]; next='hall';i=1;emit('Libera a quadra');
   }
   let left=dt*pace();wait='';
   while(left>1e-6&&i<moving.length){
    const goal=moving[i], d=dist(p,goal.p);
    if(d<1e-6){zone=goal.zone;i++;continue;}
    const s=Math.min(left,d,.095), to=mix(p,goal.p,s/d);
    const why=safeStep(p,to,{zone,to:goal.zone,next});
    if(why){wait=why;break;}
    heading=Math.atan2(to.x-p.x,to.z-p.z);p=to;left-=s;serial++;
    if(s+1e-6>=d){zone=goal.zone;i++;}
   }
   blocked=wait&&wait!=='Dá passagem ao jogador'?blocked+dt:0;
   if(blocked>obstaclePatience&&!reversing&&i<moving.length){
    const retry=next;
    moving=[{p,zone},...moving.slice(0,i).reverse()];
    next=station;i=1;reversing=true;blocked=0;cooldown.set(retry,35);
    emit('Procura outra passagem');
   }
   if(i>=moving.length){
    station=next;next=null;moving=null;cue=0;timer=0;rest=1.6;wait='';
    if(stop[station].f){const q=stop[station].f;heading=Math.atan2(q.x-p.x,q.z-p.z);}
    emit('Chegou');
   }
   return get();
  }
  const st=stop[station];wait='';
  if(station==='training'&&!courtFree()&&timer<st.t){emit('Guarda a bola');timer=st.t;rest=0;begin('hall');return get();}
  if(timer<st.t){
   timer=Math.min(st.t,timer+dt);
   while(cue<st.beats.length&&st.beats[cue][0]<=timer)emit(st.beats[cue++][1]);
   return get();
  }
  if(rest>0&&!pending){rest-=dt;return get();}
  if(pending&&begin(pending)){pending=null;return get();}
  for(let r=1;r<tour.length;r++)if(begin(tour[(tour.indexOf(station)+r)%tour.length]))break;
  return get();
 }
 return {get,update,request(to){if(!tour.includes(to)||to===station)return false;pending=to;return true;}};
}
export function khufuBallShot(a,b,t,flight=1.34){
 const s=Math.min(flight,Math.max(0,t)), f=s/flight;
 return P(a.x+(b.x-a.x)*f,a.y+((b.y-a.y)/flight+.5*9.81*flight)*s-.5*9.81*s*s,a.z+(b.z-a.z)*f);
}

export function mountKhufuMarker({THREE,scene,readRoom,readPlayer,readCurves,readSolids,courtFree,roomVisible,loadModel,diagnostic=false,available,playerHidden=()=>false,onSound=()=>{}}){
 const root=new THREE.Group();root.name='Khufu · marcador temporário, sem modelo';scene.add(root);
 const geom=new THREE.SphereGeometry(.105,12,8);
 const material=new THREE.MeshBasicMaterial({color:0xead8ff,transparent:true,opacity:.62,depthWrite:false});
 const dot=new THREE.Mesh(geom,material);dot.visible=diagnostic;root.add(dot);
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=116;
 const c=canvas.getContext('2d');const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 const label=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:true,depthWrite:false,alphaTest:.08}));
 label.visible=diagnostic;label.scale.set(1.55,.35,1);label.position.y=1.12;root.add(label);
 const ball=new THREE.Mesh(new THREE.SphereGeometry(.077,10,8),new THREE.MeshBasicMaterial({color:0xdc8b45,transparent:true,opacity:.80}));
 ball.name='Khufu · marcador da trajetória de ensaio, não pontua';ball.visible=false;scene.add(ball);
 let fired=-1, current='Preparando a rotina', previous='', lastVertex=null;
 function repaint(line){
  if(previous===line)return;previous=line;
  c.clearRect(0,0,512,116);
  c.fillStyle='rgba(26,20,30,.85)';c.beginPath();c.roundRect(2,3,508,110,21);c.fill();
  c.textAlign='center';c.font='700 37px system-ui';c.fillStyle='#f9efff';c.fillText('Khufu · prévia',256,46);
  c.font='28px system-ui';c.fillStyle='#e4d5eb';c.fillText(line,256,87,486);tex.needsUpdate=true;
 }
 const motion=createKhufuMotion({onSound});
 let reaction=null,smokeNotice=null;
 let view=null,loadStatus=loadModel?'not-requested':'marker';
 const beginModel=()=>{
  if(!loadModel || loadStatus!=='not-requested')return;
  loadStatus='loading';
  Promise.resolve().then(()=>loadModel(THREE,root)).then(model=>{
    view=model;dot.visible=false;
    root.name='Khufu · modelo Mint aprovado';
    loadStatus='ready';
  }).catch(error=>{loadStatus='unavailable';console.warn('Khufu private preview:',error);});
 };
 const route=createKhufuRoute({
  paths:()=>{const flow=readCurves();return {archive:flow.find(x=>x.followCenterline)?.points??[],library:flow.find(x=>x.points?.length>60)?.points??[]};},
  courtFree,available,obstaclePatience:4,
  pace:()=>view?(reaction?.pace??view.pace):1.65,
  safeStep:(_a,p,edge)=>{
   const player=readPlayer();
   if(player&&Math.abs(player.y-p.y)<.95&&Math.hypot(player.x-p.x,player.z-p.z)<.48)return 'Dá passagem ao jogador';
   for(const x of readSolids()){
    if(p.x+.16>x.minX&&p.x-.16<x.maxX&&p.z+.16>x.minZ&&p.z-.16<x.maxZ&&p.y+.51>x.minY&&p.y+.10<x.maxY)
      return Math.abs(p.x+8.325)<.8&&Math.abs(p.z-10.54)<.5?'Aguardando a porta':'Passagem ocupada';
   }
   return '';
  },
  onCue:({event,station,timer,point})=>{
   current=event;
   if(event==='Chama o Filipe'&&view&&root.visible){
    const p=readPlayer();
    if(p&&dist(p,point)<10)onSound('khufu-call',point,.52);
   }
   if(station==='training'&&event==='Arremessa para a cesta de Rá')fired=timer;
   if(station==='training'&&event==='Guarda a bola')fired=-1;
  }
 });
 function update(dt){
  const zone=readRoom();if(zone==='dock'&&!lastVertex)return;
  const before=lastVertex;const s=route.update(dt);lastVertex=s;
  root.position.set(s.point.x,s.point.y,s.point.z);
  root.visible=roomVisible(s.zone,s.point);
  if(root.visible)beginModel();
  if(view){
   const p=s.point;
   if(smokeNotice&&(smokeNotice.left-=dt)<=0)smokeNotice=null;
   const clear=root.visible&&!s.moving&&!readSolids().some(x=>p.x+.36>x.minX&&p.x-.36<x.maxX&&p.z+.36>x.minZ&&p.z-.36<x.maxZ&&p.y+.96>x.minY&&p.y+.14<x.maxY);
   reaction=motion.update(dt,s,{player:playerHidden()?null:readPlayer(),visible:root.visible,clear,quiet:s.zone==='training'&&!courtFree()});
   if(smokeNotice&&root.visible&&!s.moving){
    const yaw=Math.atan2(smokeNotice.p.x-p.x,smokeNotice.p.z-p.z)-s.heading;
    reaction={...reaction,look:.80,lookYaw:Math.max(-.74,Math.min(.74,Math.atan2(Math.sin(yaw),Math.cos(yaw)))),mode:'notice'};
   }
   if(root.visible)view.update(dt,s,before?dist(before.point,s.point):0,reaction);
  }
  dot.position.y=.63+Math.sin(s.step*.20)*(s.moving?.035:.015);
  const line=s.waiting || (s.moving?'Circulando pela Casa':current);
  repaint(line);
  ball.visible=diagnostic&&root.visible&&s.station==='training'&&s.zone==='training'&&courtFree()&&fired>=0&&s.timer-fired<1.30&&!s.moving;
  if(ball.visible){
   const q=khufuBallShot(P(s.point.x,s.point.y+.91,s.point.z+.35),P(-25.35,22.8734,14.586),s.timer-fired);
   ball.position.set(q.x,q.y,q.z);
  }else if(s.station!=='training'||s.moving||s.timer-fired>1.30)fired=-1;
 }
 repaint(current);root.visible=false;
 return {update,noticeVeil(p){if(root.visible&&lastVertex&&dist(p,lastVertex.point)<4.1)smokeNotice={p:p.clone(),left:1.18};},request:route.request,snapshot:()=>({...route.get(),visible:root.visible,marker:root.name,asset:loadStatus,action:current,locomotion:reaction?.mode??null,pace:reaction?.pace??null,ball:ball.visible})};
}
