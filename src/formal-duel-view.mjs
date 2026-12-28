import {duelClassPresentation} from './duel-versus-class.mjs?v=approved-20261227-01';
// The presentation never decides whether a formal duel was accepted or won.
export function createFormalDuelView({onAccept=()=>{},onDecline=()=>{},host=document.body}={}){
  const owner=host.ownerDocument;
  const css=owner.createElement('link');
  css.rel='stylesheet';
  css.href=new URL('./formal-duel-view.css?v=direct-vs-fix-dec28c',import.meta.url).href;
  owner.head.append(css);
  const root=owner.createElement('aside');
  root.className='formal-duel-view';
  root.setAttribute('aria-label','Duelo formal');
  root.innerHTML=`
  <div class="fd-offer" hidden role="group" aria-label="Convite para duelo">
    <span class="fd-kicker">Convite para duelo</span><p class="fd-offer-copy" aria-live="polite"></p>
    <div class="fd-actions"><button type="button" class="fd-yes" aria-keyshortcuts="Y"><span aria-hidden="true">✓</span> Aceitar</button><button type="button" class="fd-no" aria-keyshortcuts="N"><span aria-hidden="true">×</span> Recusar</button></div>
  </div>
  <div class="fd-objective" hidden role="status"><span class="fd-diamond" aria-hidden="true"></span><div><span class="fd-kicker fd-accepted"></span><strong>Vá até a sala de treinamento</strong></div></div>
  <div class="fd-vitals" hidden aria-label="Vida dos duelistas">
    <div class="fd-life"><label></label><div class="fd-life-track" role="progressbar"><i></i></div></div>
    <span class="fd-vs" aria-hidden="true">vs.</span>
    <div class="fd-life"><label></label><div class="fd-life-track" role="progressbar"><i></i></div></div>
  </div>
  <section class="fd-versus" hidden role="status" aria-label="Apresentação do duelo">
    <div class="fd-match-art fd-match-art-a" aria-hidden="true"><img alt="" decoding="async" hidden><span class="fd-match-emblem"></span></div>
    <div class="fd-match-art fd-match-art-b" aria-hidden="true"><img alt="" decoding="async" hidden><span class="fd-match-emblem"></span></div>
    <div class="fd-match-seam" aria-hidden="true"></div>
    <header class="fd-match-header"><span>Casa Brooklyn</span><strong>Duelo</strong></header>
    <div class="fd-match-center" aria-hidden="true"><span class="fd-match-vs">VS</span></div>
    <div class="fd-match-names">
      <div class="fd-match-person fd-match-person-a"><span class="fd-match-tag">Desafiante</span><strong class="fd-match-name"></strong><span class="fd-match-class"></span></div>
      <div class="fd-match-person fd-match-person-b"><span class="fd-match-tag">Adversário</span><strong class="fd-match-name"></strong><span class="fd-match-class"></span></div>
    </div>
    <footer class="fd-match-foot"><i></i><span>Sala de treinamento</span><i></i></footer>
  </section>
  <div class="fd-cinematic" hidden aria-live="polite">
    <div class="fd-stage"><span class="fd-kicker fd-scene-label"></span><div class="fd-faceoff"><div class="fd-person fd-person-a" role="group"><strong class="fd-name fd-name-a"></strong><span class="fd-class fd-class-a" hidden></span></div><span class="fd-vs" aria-hidden="true">vs.</span><div class="fd-person fd-person-b" role="group"><strong class="fd-name fd-name-b"></strong><span class="fd-class fd-class-b" hidden></span></div></div><p class="fd-stage-detail"></p></div>
  </div>`;
  host.append(root);
  const q=(selector)=>root.querySelector(selector);
  const offer=q('.fd-offer'), target=q('.fd-objective'), scene=q('.fd-cinematic');
  const vitals=q('.fd-vitals'), life=[...vitals.querySelectorAll('.fd-life')];
  const copy=q('.fd-offer-copy'), accepted=q('.fd-accepted'), heading=q('.fd-scene-label');
  const nameA=q('.fd-name-a'), vs=q('.fd-faceoff > .fd-vs'), detail=q('.fd-stage-detail');
  const personB=q('.fd-person-b'),classes=[q('.fd-class-a'),q('.fd-class-b')];
  const versus=q('.fd-versus'),panels=[q('.fd-match-art-a'),q('.fd-match-art-b')];
  const people=[q('.fd-match-person-a'),q('.fd-match-person-b')];
  // Fetch only the two lightweight, static illustrations when this encounter
  // is offered/accepted, not during boot or every subsequent game frame.
  function versusPerson(i,name,classId,tag){
    const c=duelClassPresentation(name,classId),panel=panels[i],person=people[i];
    panel.dataset.classId=c.id;person.dataset.classId=c.id;
    panel.dataset.portrait=c.portrait?'true':'false';
    panel.querySelector('.fd-match-emblem').textContent=c.mark;
    const image=panel.querySelector('img');
    if(image.dataset.art!==String(c.art??'')){
      image.hidden=true;panel.dataset.art='none';image.dataset.art=c.art??'';
      if(c.art){
        image.onload=()=>{image.hidden=false;panel.dataset.art='loaded';};
        image.onerror=()=>{image.hidden=true;panel.dataset.art='none';};
        image.src=c.art;
        if(image.complete&&image.naturalWidth){image.hidden=false;panel.dataset.art='loaded';}
      }else{image.onload=null;image.onerror=null;image.removeAttribute('src');}
    }
    person.querySelector('.fd-match-tag').textContent=tag;
    person.querySelector('.fd-match-name').textContent=name;
    person.querySelector('.fd-match-class').textContent=c.label;
  }
  function releaseMatchArt(){
    for(const panel of panels){
      const image=panel.querySelector('img');
      if(!image.dataset.art)continue;
      image.onload=null;image.onerror=null;image.hidden=true;
      image.removeAttribute('src');delete image.dataset.art;panel.dataset.art='none';
    }
  }
  let rawPhase='idle',signature='';
  function act(yes){
    if(rawPhase!=='offer')return;
    return yes?onAccept():onDecline();
  }
  q('.fd-yes').addEventListener('click',()=>act(true));
  q('.fd-no').addEventListener('click',()=>act(false));
  function keys(event){
    if(rawPhase!=='offer'||event.repeat||event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||
       event.target?.closest?.('input, textarea, select, [contenteditable], [role=textbox]'))return;
    const key=event.key.toLowerCase();
    if(key!=='y'&&key!=='n')return;
    event.preventDefault();
    act(key==='y');
  }
  owner.addEventListener('keydown',keys);
  function update(s={}){
    const phase=s.phase||'idle';
    const player=s.playerName||'Carter Kane', rawName=s.opponentName||s.name||'Oponente', foe=rawName==='Walt'?'Walt Stone':rawName;
    const incoming=s.direction==='incoming'||s.direction==='npc';
    const outcome=s.outcome;
    const reason=s.resultReason||s.reason||'';
    const health=[s.health?.player,s.health?.opponent];
    if(phase==='intro'){
      const remain=Number(s.phaseRemaining);
      versus.style.opacity=Number.isFinite(remain)?String(Math.max(0,Math.min(1,remain/.24))):'1';
    }else versus.style.opacity='1';
    const key=[phase,player,foe,s.playerClass,s.opponentClass,incoming,outcome,s.winnerName,reason,...health.flatMap(v=>[v?.current,v?.max])].join('|');
    if(key===signature)return;
    signature=key;rawPhase=phase;
    offer.hidden=phase!=='offer';target.hidden=true;
    scene.hidden=phase!=='outro';versus.hidden=!['travel','intro'].includes(phase);
    root.dataset.phase=phase;
    vitals.hidden=phase!=='active'||!health.every(v=>Number.isFinite(v?.current)&&v.max>0);
    if(!vitals.hidden){
      life.forEach((node,i)=>{
        const v=health[i],label=i?foe:player,bar=node.querySelector('.fd-life-track'),shown=Math.max(0,Math.min(v.max,v.current));
        node.querySelector('label').textContent=label;
        bar.setAttribute('aria-label','Vida de '+label);
        bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',v.max);bar.setAttribute('aria-valuenow',shown);
        bar.firstElementChild.style.transform='scaleX('+(shown/v.max)+')';
      });
    }
    if(host===owner.body){
      if(!scene.hidden||!versus.hidden)host.dataset.formalDuelCinematic=phase;
      else delete host.dataset.formalDuelCinematic;
    }
    if(phase==='offer')copy.textContent=foe+' convidou você para um duelo.';
    if(phase==='travel')accepted.textContent=incoming?'Duelo aceito':foe+' aceitou o duelo';
    q('.fd-match-foot span').textContent=phase==='travel'?'Preparando a sala de treinamento…':'Sala de treinamento';
    if(['offer','reply','travel','intro'].includes(phase)){
      versusPerson(0,player,s.playerClass,incoming?'Você':'Desafiante');
      versusPerson(1,foe,s.opponentClass,incoming?'Desafiante':'Adversário');
      versus.setAttribute('aria-label',player+' contra '+foe);
    }
    if(['active','outro','idle'].includes(phase))releaseMatchArt();
    if(phase==='outro'){
      const draw=['draw','tie','empate'].includes(outcome)||(!outcome&&!s.winnerName);
      const opp=['opponent','npc','loss','defeat'].includes(outcome);
      const special=['player','carter','win','victory'].includes(outcome);
      const winner=s.winnerName||(opp?foe:special?player:outcome||player);
      heading.textContent=reason==='interrupted'?'Duelo interrompido':draw?'Empate':opp?'Derrota':'Vitória';
      nameA.textContent=draw||reason==='interrupted'?'Duelo encerrado':winner;
      personB.hidden=true;classes[0].hidden=true;vs.hidden=true;
      detail.textContent=({
        ko:'Venceu por nocaute','double-ko':'Nocaute duplo','ring-out':'Saída da arena','double-ring-out':'Os dois saíram da arena',
        time:'Tempo encerrado',timeout:'Tempo encerrado',interrupted:'A arena deixou de estar disponível'
      })[reason]||(draw?'Sem vencedor':'Venceu o duelo');
    }
  }
  return {update,destroy(){owner.removeEventListener('keydown',keys);root.remove();css.remove();if(host===owner.body)delete host.dataset.formalDuelCinematic;}};
}
