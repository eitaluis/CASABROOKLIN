import {listCustomPlayers,activeCustomPlayer,selectCustomPlayer} from '../src/custom-player-save.mjs?v=approved-20261227-01';
import {PLAYER_PROFILES,isPlayableProfile} from '../src/player-profiles.mjs?v=approved-20261227-01';
(() => {
  const screen=document.getElementById('startscreen');
  const nativeEnter=document.getElementById('enter');
  const symbol=screen?.querySelector('.start-symbol');
  const title=screen?.querySelector('h2');
  const build=document.getElementById('buildEntry');
  if(!screen||!nativeEnter||!symbol||!title||!build)return;
  const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt)n.textContent=txt;return n};
  // UI availability is data; game actor routing is an independent gate.
  // A future card can be unlocked cosmetically before its engine route exists.
  const query=new URLSearchParams(location.search);
  if(query.get('legacyProfiles')!=='1'){
    const params=new URLSearchParams(location.search);params.delete('customPlayer');params.delete('legacyProfiles');
    const create=el('button','bk-action','Criar personagem  ›');create.type='button';create.id='bkCreate';
    create.addEventListener('click',()=>{const url=new URL('./menu/creator.html',location.href);url.search=location.search;location.href=url.href;});
    const panel=el('div','bk-landing');panel.append(symbol,el('div','bk-eyebrow','As Crônicas dos Kane'),title,el('p','','Sua própria história começa na Casa Brooklyn.'),create);
    const saved=listCustomPlayers(),active=activeCustomPlayer();let selected=active??saved.at(-1)??null;
    if(saved.length){
      const chooser=el('select','bk-action');chooser.id='bkSavedMage';chooser.setAttribute('aria-label','Mago salvo');
      for(const p of saved){const opt=el('option','',p.name);opt.value=p.id;chooser.append(opt);}
      chooser.value=selected.id;chooser.addEventListener('change',()=>{selected=saved.find(p=>p.id===chooser.value);nativeEnter.disabled=!selected;});
      panel.append(chooser);
      nativeEnter.className='bk-action';nativeEnter.textContent='Continuar  ›';nativeEnter.disabled=!selected;panel.append(nativeEnter);
      nativeEnter.addEventListener('click',event=>{if(!selected||!selectCustomPlayer(selected.id)){event.preventDefault();event.stopImmediatePropagation();return;}window.__brooklynSelectedActor=selected.id;},{capture:true});
    }else nativeEnter.disabled=true;
    panel.append(build);screen.replaceChildren(panel);screen.classList.add('bk-approval');
    new MutationObserver(()=>{screen.inert=screen.classList.contains('hidden');}).observe(screen,{attributes:true,attributeFilter:['class']});
    // The creator page can select the newly created mage on return, but the
    // explicit Enter action still owns WebGL startup and browser audio gesture.
    const chosen=query.get('customPlayer');if(chosen&&saved.some(p=>p.id===chosen)){selected=saved.find(p=>p.id===chosen);if(document.querySelector('#bkSavedMage'))document.querySelector('#bkSavedMage').value=chosen;}
    return;
  }
  const rows=[
    ['carter','Carter Kane','Mago de combate','',isPlayableProfile(PLAYER_PROFILES.carter),PLAYER_PROFILES.carter.portrait],
    ['sadie','Sadie Kane','Palavras Divinas','Caminho de Ísis',isPlayableProfile(PLAYER_PROFILES.sadie),PLAYER_PROFILES.sadie.portrait],
    ['zia','Zia Rashid','Elementalista · Fogo'],
    ['jaz','Jaz','Curandeira'],
    ['walt','Walt Stone','Mago de amuletos','',false,'walt-game.jpg'],
    ['cleo','Cleo','Maga de pergaminhos','Caminho de Thoth'],
    ['felix','Félix','Encantador de animais'],
    ['julian','Julian','Mago de combate'],
    ['alyssa','Alyssa','Elementalista · Terra','',isPlayableProfile(PLAYER_PROFILES.alyssa),PLAYER_PROFILES.alyssa?.portrait],
    ['amos','Amos Kane','Mago elemental','',isPlayableProfile(PLAYER_PROFILES.amos),PLAYER_PROFILES.amos?.portrait]
  ];
  const gameActors=new Set(Object.values(PLAYER_PROFILES).filter(isPlayableProfile).map(p=>p.id));
  const etching='<svg class="bk-figure" viewBox="0 0 120 100" aria-hidden="true"><defs><linearGradient id="c"><stop stop-color="#406062"/><stop offset="1" stop-color="#0c252a"/></linearGradient></defs><path d="M25 87c3-19 12-25 24-29l3-10C35 34 44 11 60 10c16 0 24 16 17 35l-5 5 2 8c13 5 24 15 27 29v12H24Z" fill="#092328" stroke="#b69a69" stroke-width="1"/><path d="M13 88a46 46 0 1 1 94 0M18 78a42 42 0 1 1 84 0" fill="none" stroke="#b69a69" stroke-opacity=".39" stroke-width="1" stroke-dasharray="2 4"/></svg>';
  const seal=el('div','bk-seal');seal.setAttribute('aria-hidden','true');
  seal.innerHTML='<svg viewBox="0 0 240 240"><g fill="none" stroke="currentColor"><circle cx="120" cy="120" r="113" stroke-dasharray="1.25 5"/><circle cx="120" cy="120" r="101"/><circle cx="120" cy="120" r="83" opacity=".6"/><path d="M120 9l111 111-111 111L9 120Z M120 19l74 175L19 120l175-74-74 175-74-175 175 74-175 74z" opacity=".43"/><path d="M119 8h2m-1-4v9m112 106v2m-4-1h9M8 119v2m-4-1h9m106 112h2m-1-4v9" stroke-width="2"/></g></svg>';
  const landing=el('div','bk-landing');landing.append(seal,symbol,el('div','bk-eyebrow','As Crônicas dos Kane'),title,el('span','bk-divider'),el('p','','À margem do East River, a magia antiga ainda guarda uma porta. Você consegue encontrá-la?'));
  const open=el('button','bk-action','Começar  ›');open.type='button';open.id='bkOpen';landing.append(open,build);
  const selection=el('section','bk-selection');selection.hidden=true;selection.setAttribute('aria-labelledby','bkChooseTitle');
  const selectTitle=el('h3','','Escolha seu mago');selectTitle.id='bkChooseTitle';selectTitle.tabIndex=-1;
  const grid=el('div','bk-roster'),cards=new Map();
  let selectionId=null;
  let featuredId=rows.find(row=>row[4])?.[0]??null;
  const selectCard=(id)=>{
    const item=cards.get(id);
    if(!item?.unlocked)return;
    const isNew=id!==selectionId;
    selectionId=id; featuredId=id;
    for(const entry of cards.values()){
      entry.card.classList.toggle('bk-featured',entry.id===featuredId);
      if(entry.unlocked)entry.card.setAttribute('aria-pressed',String(entry.id===selectionId));
    }
    const canEnter=gameActors.has(id);
    if(canEnter)window.__brooklynSelectedActor=id;
    nativeEnter.disabled=!canEnter;
    status.textContent=canEnter?item.name+' selecionado.':item.name+' em destaque. Entrada ainda indisponível.';
    if(isNew&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      // Optional UI animation must never prevent activating the entry button.
      item.card.getAnimations?.().forEach(animation=>animation.cancel());
      item.card.animate?.([{opacity:.64,transform:'scale(.94)'},{opacity:1,transform:'scale(1)'}],
        {duration:260,easing:'cubic-bezier(.17,.78,.34,1)'});
    }
  };
  for(const [index,[id,name,klass,aptitude,unlocked,image]] of rows.entries()){
    const card=el('button','bk-card'+(id===featuredId?' bk-featured':''));card.type='button';card.dataset.character=id;
    if(unlocked){card.setAttribute('aria-pressed','false');card.addEventListener('click',()=>selectCard(id));}
    else{card.disabled=true;card.setAttribute('aria-label',name+', '+klass+', bloqueado');}
    if(image){const im=el('img','bk-portrait');im.src='./menu/'+image;im.alt='';card.append(im);}
    else card.insertAdjacentHTML('beforeend',etching);
    card.append(el('span','bk-ordinal',unlocked?(gameActors.has(id)?'DISPONÍVEL':'EM PREPARAÇÃO'):String(index+1).padStart(2,'0')));
    if(!unlocked){const lock=el('img','bk-lock');lock.src='./assets/decor/game-icons/padlock.svg';lock.alt='';card.append(lock);}
    if(unlocked){const tag=el('span','',gameActors.has(id)?'Mago jogável':'Prévia do personagem');tag.dataset.tag='on';card.append(tag);}
    card.append(el('strong','',name),el('small','',klass),...(aptitude?[el('small','',aptitude)]:[]));
    grid.append(card);
    cards.set(id,{id,name,card,unlocked});
  }
  const back=el('button','','‹ Voltar');back.type='button';back.id='bkBack';nativeEnter.className='bk-action';nativeEnter.textContent='Entrar na casa  ›';nativeEnter.disabled=true;
  const actions=el('div','bk-actions');actions.append(back,nativeEnter);
  const status=el('div','bk-status','Selecione seu mago para continuar.');status.setAttribute('role','status');
  selection.append(el('div','bk-eyebrow','Casa do Vigésimo Primeiro Nomo'),selectTitle,el('p','','Os magos da Brooklyn House. Escolha um personagem disponível.'),grid,actions,status);
  screen.replaceChildren(landing,selection);screen.classList.add('bk-approval');
  new MutationObserver(()=>{screen.inert=screen.classList.contains('hidden');}).observe(screen,{attributes:true,attributeFilter:['class']});
  const toggle=(select)=>{
    landing.hidden=select;selection.hidden=!select;screen.scrollTop=0;
    if(select){selectTitle.focus({preventScroll:true});}
    else{open.focus({preventScroll:true});}
  };
  open.addEventListener('click',()=>{toggle(true);if(!selectionId&&featuredId)selectCard(featuredId);});
  back.addEventListener('click',()=>toggle(false));
  nativeEnter.addEventListener('click',(event)=>{
    if(!cards.get(selectionId)?.unlocked||!gameActors.has(selectionId)){
      event.preventDefault();event.stopImmediatePropagation();
    }else window.__brooklynSelectedActor=selectionId;
  },{capture:true});
  selection.addEventListener('keydown',(e)=>{if(e.key==='Escape'){e.preventDefault();toggle(false);}});
})();
