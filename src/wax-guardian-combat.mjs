// The short grounded training prototype has its own bounded combat behavior.
const LIFETIME=32, SEEK=6.2, TETHER=7.2, RELEASE=.233, LIMIT=3;
export const GUARDIAN_CLIMB_RATE=2, GUARDIAN_PERCH_SECONDS=.12;
const planar=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(x,y,z)=>({x,y,z});
const easing=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
export function createGuardianCombat({floor,clear,targets,hit,clips}){
 let phase='follow',age=0,time=0,lock=null,base=null,offset=null,spent=false,success=0,lift=0,body=null,releaseFrom=null,over=null,perchTop=null,lastImpact=null,expiration=false,trail=[],lastTrail=null;
 const retry=new Map();
 function go(next){if(next!==phase){phase=next;time=0;}}
 function release(delay=.85){
  if(lock)retry.set(lock.id,age+delay);
  lock=null;offset=null;releaseFrom=body;perchTop=null;go(lift>.025?'release':'follow');
 }
 function valid(target,p){return target&&target.health>0&&target.crown&&Math.abs(target.position.y-p.y)<.32&&planar(target.position,p)<TETHER;}
 function standoff(t,from){
  const dx=from.x-t.position.x,dz=from.z-t.position.z,d=Math.hypot(dx,dz);
  return d>.04?{x:dx/d*t.grip,z:dz/d*t.grip}:{x:0,z:-t.grip};
 }
 function anchor(t,rel,from){
  const x=t.position.x+rel.x,z=t.position.z+rel.z;
  const y=floor(x,z,from.y);
  return Number.isFinite(y)&&Math.abs(y-from.y)<.18?point(x,y,z):null;
 }
 function line(a,t,raise=0){
  const from=point(a.x,a.y+raise,a.z);
  const to=point(t.position.x,t.position.y+raise,t.position.z);
  return clear(from,to,t.obstacle);
 }
 function headLane(aside,target){
  const highest=target.crown.y+.14;
  return highest>aside.y+.85&&highest<aside.y+2.35&&
   clear(aside,point(aside.x,highest,aside.z),target.obstacle)&&
   clear(point(aside.x,highest,aside.z),point(target.crown.x,highest,target.crown.z),target.obstacle);
 }
 function walk(a,b,speed,dt,except=null,availableStep=.19){
  const d=planar(a,b);if(d<.018)return null;
  const f=Math.min(d,speed*dt)/d,x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f,y=floor(x,z,a.y);
  if(!Number.isFinite(y)||Math.abs(y-a.y)>availableStep)return null;
  const p=point(x,y,z);return clear(a,p,except)?p:null;
 }
 function step(dt,ctx,p){
  if(!base){base=point(p.x,p.y,p.z);body=base;}
  dt=Math.min(.05,dt); age+=dt;time+=dt;
  if(!ctx.available||age>=LIFETIME||planar(ctx.position,base)>24)expiration=true;
  if(expiration){
   if(lift>.025&&phase!=='release')release();
   else if(phase!=='release')return {expire:true,position:base};
  }else if(ctx.grounded!==false&&(!lastTrail||planar(ctx.position,lastTrail)>.27||Math.abs(ctx.position.y-lastTrail.y)>.23)){
   const mark=point(ctx.position.x,ctx.position.y,ctx.position.z);
   if(lastTrail&&planar(mark,lastTrail)>10)trail=[];
   trail.push(mark);lastTrail=mark;
   if(trail.length>270)trail.shift();
  }
  const list=ctx.zone==='training'?targets(base):[];
  let t=lock&&list.find(row=>row.id===lock.id);
  if(lock&&!valid(t,ctx.position))release();
  let facing=null,moving=false,position=base;
  if(phase==='release'){
   // Detach to the last established floor, never hover or follow a dead actor.
   const aside=easing(time/.23),down=easing((time-.23)/.39);
   position=point(releaseFrom.x+(base.x-releaseFrom.x)*aside,releaseFrom.y+(base.y-releaseFrom.y)*down+Math.sin(Math.PI*aside)*.06,releaseFrom.z+(base.z-releaseFrom.z)*aside);
   lift=position.y-base.y;
   if(time>=.62){lift=0;position=base;go('follow');}
  }else if(phase==='follow'){
   if(!expiration&&success<LIMIT&&ctx.zone==='training'){
    const eligible=list.filter(row=>valid(row,ctx.position)&&!row.recoiling&&(retry.get(row.id)||0)<=age&&planar(row.position,base)<SEEK)
      .sort((a,b)=>planar(a.position,base)-planar(b.position,base));
    for(const row of eligible){
     const delta=standoff(row,base),next=anchor(row,delta,base);
     if(!next||!clear(base,next,row.obstacle)||!line(next,row)||!headLane(next,row))continue;
     lock=row;offset=delta;t=row;go('approach');break;
    }
   }
   if(phase==='follow'&&!expiration){
    while(trail.length&&planar(trail[0],base)<.30&&Math.abs(trail[0].y-base.y)<.27)trail.shift();
    if(planar(ctx.position,base)>1.15||Math.abs(ctx.position.y-base.y)>.32){
     const speed=planar(ctx.position,base)>3.4?3.45:2.2;
     const directAllowed=Math.abs(ctx.position.y-base.y)<.26&&clear(base,ctx.position);
     let dest=directAllowed?ctx.position:trail[0];
     if(!directAllowed){
      // A turn may reveal several safe marks at once. Never skip a wall or floor.
      for(const p of trail.slice(0,8)){if(Math.abs(p.y-base.y)<.28&&clear(base,p))dest=p;else break;}
     }
     const next=dest&&walk(base,dest,speed,dt,null,.30);
     if(next){facing=dest;base=next;moving=true;}
    }
   }
  }
  if(t&&lock&&phase==='approach'){
   const next=anchor(t,offset,base);
   if(!next||!line(next,t)||time>3.2||!clear(base,next,t.obstacle)){release(1.4);}
   else if(planar(base,next)>.065){
    const at=walk(base,next,2.6,dt,t.obstacle);
    if(at){base=at;facing=t.position;moving=true;}else release(1.2);
   }else{base=next;facing=t.position;spent=false;go('enter');}
  }else if(t&&lock&&['enter','climb','perch','strike'].includes(phase)){
   const next=anchor(t,offset,base);
   if(!next||planar(next,base)>.14||!clear(base,next,t.obstacle)||!headLane(next,t)){release(1.4);position=releaseFrom??base;}
   else{
    base=next;
    const crown=t.crown;
    // Until the soles clear the crown, X/Z stays outside the opposing body.
    // Only then can the short last step settle vertically onto the crown.
    over=point(crown.x+offset.x*.035,crown.y+.010,crown.z+offset.z*.035);
    facing=point(crown.x-offset.x,crown.y,crown.z-offset.z);
    const enter=clips.enter/GUARDIAN_CLIMB_RATE,climb=clips.climb/GUARDIAN_CLIMB_RATE,strike=clips.strike;
    if(phase==='enter'){
     lift=.24*easing(time/enter);
     position=point(base.x,base.y+lift,base.z);
     if(time>=enter)go('climb');
    }else if(phase==='climb'){
     const high=crown.y+.16;
     const up=easing(time/(climb*.72)),step=easing((time-climb*.72)/(climb*.28));
     const y=base.y+.24+(high-base.y-.24)*up;
     position=point(base.x+(over.x-base.x)*step,y,base.z+(over.z-base.z)*step);
     lift=y-base.y;
     if(time>=climb)go('perch');
    }else if(phase==='perch'){
     position=point(over.x,over.y+.139*(1-easing(time/GUARDIAN_PERCH_SECONDS)),over.z);lift=position.y-base.y;
     perchTop=crown.y;
     if(time>=GUARDIAN_PERCH_SECONDS)go('strike');
    }else{
     position=over;lift=position.y-base.y;perchTop=crown.y;
     if(!spent&&time>=RELEASE){
      spent=true;
      const result=!t.recoiling&&headLane(base,t)&&hit(t,position,{phase,time,over});
      if(result){success++;lastImpact={age,target:t.id,remaining:result.remaining,top:crown.y,foot:position.y};}
      if(result?.remaining<=0){body=position;release(2.2);}
     }
     if(time>=strike){body=position;release(2.15);}
    }
   }
  }
  if(phase==='follow'||phase==='approach')position=base;
  body=position;

  return {position,facing,moving,phase,lift,time,perchTop,over};
 }
 return {step,status:()=>({phase,age,time,lift,perchTop,target:lock?.id??null,hits:success,lastImpact})};
}
