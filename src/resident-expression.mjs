// Local behavior layered over the existing room/routine. No story or asset state.
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const ease=v=>{const x=clamp(v);return x*x*(3-2*x);};
export const blendExpression=(a,b,t)=>a+(b-a)*t;
const LINES=[
  'Estou seguindo os sinais com o dedo, Carter. Olha este olho: ele aparece de novo na linha de baixo. Eu quase passei direto.',
  'Estou seguindo os sinais com o dedo, Carter. Voltei um pouco nessa linha: o sinal parece igual, mas está virado para o outro lado.',
  'Estou seguindo os sinais com o dedo, Carter. Vou marcar esta linha com o dedo para não perder onde parei.'
];
export function scrollPoint(hip,scale,u,v,front=.009) {
  // The same transform used by the existing paper whose surface lies in local XY.
  const angle=-.65,c=Math.cos(angle),s=Math.sin(angle);
  return [u*scale,(hip+.312+v*c-front*s)*scale,(.365+v*s+front*c)*scale];
}
export function createResidentStudy() {
  let elapsed=0, lastStudy=0, last=null, near=false, glanceUntil=0, session=null, previousBlend=0;
  const readingMark=()=>Math.floor(lastStudy/2.45)%3;
  function update(time,{active=false,distance=Infinity,look=0}={}) {
    const dt=last===null?0:clamp(time-last,0,.12);
    last=Number.isFinite(time)?time:null;
    if(!active){session=null;near=false;glanceUntil=0;previousBlend=0;return null;}
    elapsed+=dt;
    if(distance>2.65)near=false;
    if(!near&&distance<1.9){near=true;glanceUntil=elapsed+1.12;}
    const noticed=near&&elapsed<glanceUntil;
    if(session&&(elapsed>=session.started+3.1||distance>3.1)){
      if(!session.returning){session.returning=true;session.returnedAt=elapsed;}
      if(elapsed>=session.returnedAt+.75)session=null;
    }
    let mode='read', target=noticed?.36:0, gesture=0;
    if(session){
      const t=elapsed-session.started;
      if(session.returning){mode='return';target=1-ease((elapsed-session.returnedAt)/.75);}
      else if(t<.46){mode='notice';target=ease(t/.46);}
      else {
        mode='reply';target=1;
        const u=t-.46;
        gesture=ease(u/.30)*(1-ease((u-1.08)/.36));
      }
    }else if(noticed){mode='notice';}
    if(mode==='read'||mode==='notice'&&!session)lastStudy+=dt;
    previousBlend=blendExpression(previousBlend,target,1-Math.exp(-7*dt));
    const row=readingMark();
    const inRow=lastStudy%2.45;
    const scan=inRow<1.9?-0.087+0.174*ease(inRow/1.9):.087-.174*ease((inRow-1.9)/.55);
    return {mode,row,scan,gesture,gaze:previousBlend,look:clamp(look,-.68,.68)*previousBlend,studyTime:lastStudy};
  }
  function speak(){
    if(!session||session.returning)session={started:elapsed,returning:false,row:readingMark()};
    return LINES[session.row];
  }
  return {update,speak};
}
