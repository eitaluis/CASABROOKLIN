// The presentation never decides whether a formal duel was accepted or won.
export function createFormalDuelView({onAccept=()=>{},onDecline=()=>{},host=document.body}={}){
  const owner=host.ownerDocument;
  const css=owner.createElement('link');
  css.rel='stylesheet';
  css.href=new URL('./formal-duel-view.css?v=brooklyn-formal-roster-preview-20261217',import.meta.url).href;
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
  <div class="fd-cinematic" hidden aria-live="polite">
    <div class="fd-stage"><span class="fd-kicker fd-scene-label"></span><div class="fd-faceoff"><div class="fd-person fd-person-a" role="group"><strong class="fd-name fd-name-a"></strong><span class="fd-class fd-class-a" hidden></span></div><span class="fd-vs" aria-hidden="true">vs.</span><div class="fd-person fd-person-b" role="group"><strong class="fd-name fd-name-b"></strong><span class="fd-class fd-class-b" hidden></span></div></div><p class="fd-stage-detail"></p></div>
  </div>`;
  host.append(root);
  const q=(selector)=>root.querySelector(selector);
  const offer=q('.fd-offer'), target=q('.fd-objective'), scene=q('.fd-cinematic');
  const vitals=q('.fd-vitals'), life=[...vitals.querySelectorAll('.fd-life')];
  const copy=q('.fd-offer-copy'), accepted=q('.fd-accepted'), heading=q('.fd-scene-label');
  const nameA=q('.fd-name-a'), nameB=q('.fd-name-b'), vs=q('.fd-vs'), detail=q('.fd-stage-detail');
  const personB=q('.fd-person-b'),classes=[q('.fd-class-a'),q('.fd-class-b')];
  const classFor=name=>({'carter kane':'Mago de combate','walt':'Mago de amuletos','walt stone':'Mago de amuletos'})[String(name).trim().toLowerCase()];
  function sub(i,name){
    const label=classFor(name);classes[i].hidden=!label;classes[i].textContent=label??'';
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
    const key=[phase,player,foe,incoming,outcome,s.winnerName,reason,...health.flatMap(v=>[v?.current,v?.max])].join('|');
    if(key===signature)return;
    signature=key;rawPhase=phase;
    offer.hidden=phase!=='offer';target.hidden=phase!=='travel';
    scene.hidden=phase!=='intro'&&phase!=='outro';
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
      if(!scene.hidden)host.dataset.formalDuelCinematic=phase;
      else delete host.dataset.formalDuelCinematic;
    }
    if(phase==='offer')copy.textContent=foe+' convidou você para um duelo.';
    if(phase==='travel')accepted.textContent=incoming?'Duelo aceito':foe+' aceitou o duelo';
    if(phase==='intro'){
      heading.textContent='Duelo formal';nameA.textContent=player;nameB.textContent=foe;
      personB.hidden=false;sub(0,player);sub(1,foe);vs.hidden=false;detail.textContent='Sala de treinamento';
    }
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
