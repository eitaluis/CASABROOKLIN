import {createPlayerSave,storeCustomPlayer} from '../src/custom-player-save.mjs?v=approved-20261227-01';
import {BODY_TYPES,SKIN_TONES,HAIR_STYLES,HAIR_COLORS,BUILDS,HEIGHTS,describeOption,referenceId} from './creator-customization.mjs?v=approved-20261227-01';
import {CLASSES,ELEMENTS,APPEARANCES,createDraft,currentClass,currentElement,currentAppearance,selectClass,selectElement,selectAppearance,updateName,stageAfterClass,stageBeforeAppearance,canContinue,reviewDraft,updateAppearance} from './creator-draft.mjs?v=approved-20261227-01';

const stageNode=document.querySelector('#creatorStage'), back=document.querySelector('#creatorBack'), next=document.querySelector('#creatorNext'), status=document.querySelector('#creatorStatus');
const steps=[...document.querySelectorAll('[data-step]')];
let draft=createDraft(),stage='welcome';
let livePreview=null,livePreviewPromise=null;
let ending=false,launching=false;
const paths={
 necromancy:'<path d="M16 29C8 22 10 7 20 5 31 1 43 9 43 21c0 5-3 8-7 11v10H20V32Z"/><path d="M20 41v6h16v-6M24 41v6m4-6v6m4-6v6M24 31l4-5 4 5"/><circle cx="20.5" cy="21" r="4"/><circle cx="34.5" cy="21" r="4"/>',
 combat:'<path d="M16 46 40 12 47 8 44 16 20 50 M12 38l15 13 M8 51l7-8 M44 46 20 12 13 8 16 16 40 50 M48 38 33 51 M52 51l-7-8"/>',
 'divine-words':'<path d="M13 10h25l5 7v27H18l-5-6ZM18 10v34M24 19h11m-11 7h13m-13 7h8"/><path d="M43 17h4v30H22l-4-3"/><path d="m3 32 4 4-4 4-3-4z"/>',
 elemental:'<path d="M28 5 47 28 28 51 9 28Z M28 12v32M13 28h30"/><circle cx="28" cy="28" r="10"/>',
 fire:'<path d="M28 52c-13 0-21-8-21-20 0-9 7-14 11-22-1 10 5 12 8 14 1-9 8-16 10-21 0 11 13 21 13 32 0 10-9 17-21 17z"/><path d="M28 47c-6 0-10-4-10-9 0-5 4-9 10-15 0 6 9 9 9 15 0 5-4 9-9 9z"/>',
 water:'<path d="M28 4c5 11 18 23 18 33a18 18 0 1 1-36 0C10 27 23 15 28 4z"/><path d="M16 37c0 7 6 12 12 12"/>',
 earth:'<path d="m4 46 15-28 9 13 9-20 15 35Z"/><path d="m14 34 8 3 7-7m6-15 4 13 8 5M4 46h48"/>',
 air:'<path d="M3 19h34c13 0 12-14 2-14-3 0-5 2-6 5M6 28h42c9 0 5 12-2 12-3 0-5-2-6-5M4 37h24c9 0 8 12 0 12-3 0-5-2-6-4"/>',
 lightning:'<path d="M31 3 11 32h15l-3 21 23-31H30Z"/>'
};
const svg=id=>'<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[id]+'</svg>';
const avatar=(appearance=null)=>{
 const hair=appearance?.hair??'#293f40',skin=appearance?.skin??'#465c5a';
 // Neutral vector placeholders: no attempt to represent the final approved
 // 3D model, facial likeness or ethnicity beyond clearly labelled swatches.
 const female=appearance?.body==='female';
 return '<svg viewBox="0 0 100 118" fill="none" aria-hidden="true"><path d="M15 112V92c0-13 8-22 21-26l7-3h14l7 3c13 4 21 13 21 26v20" fill="#151d21" stroke="#d9b778" stroke-width="1.6"/>'+
 (female?'<path d="M31 45V29c0-14 11-23 19-23s19 9 19 23v29l9 15H22l9-15Z" fill="'+hair+'"/>':'')+
 '<rect x="42" y="54" width="16" height="16" rx="6" fill="'+skin+'"/><ellipse cx="50" cy="36" rx="19" ry="24" fill="'+skin+'"/>'+
 (female?'<path d="M31 31c0-14 8-25 19-25 10 0 18 7 19 20-11-1-17-6-24-9-2 8-9 10-14 14z" fill="'+hair+'"/>':'<path d="M31 29C30 15 39 7 50 7s20 7 20 20L63 19l-8 1-10-3-7 4z" fill="'+hair+'"/>')+
 '<path d="m36 66 14 9 14-9M40 69 50 81 60 69M50 81v31" stroke="#d0ae6d" stroke-width="1.5"/><path d="M16 101h68" stroke="#d0ae6d" stroke-opacity=".28"/><circle cx="50" cy="85" r="2.5" fill="#d4ac63"/></svg>';
};
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
function intro(k,title,desc,note=''){return '<header class="stage-intro"><div class="stage-kicker">'+k+'</div><h1 class="stage-title" id="stageTitle">'+title+'</h1><p class="stage-sub">'+desc+'</p>'+(note?'<p class="info-note">'+note+'</p>':'')+'</header>';}
function cardCheck(){return '<span class="choice-check" aria-hidden="true">✓</span>';}
function classHTML(){return intro('02 · Caminho','Escolha sua classe','Todo mago começa com seu próprio caminho.','O pulso mágico é comum às quatro classes. Cada caminho desbloqueia habilidades próprias no jogo.')+
 '<div class="choice-grid class-grid" role="group" aria-label="Classes">'+CLASSES.map(c=>'<button type="button" class="class-card" data-class="'+c.id+'" aria-pressed="'+(draft.classId===c.id)+'">'+cardCheck()+'<div class="class-icon">'+svg(c.id)+'</div><div><strong>'+c.name+'</strong><p>'+c.description+'</p><div class="class-tags">'+c.tags.map(t=>'<span>'+t+'</span>').join('')+'</div></div></button>').join('')+'</div>';}
function elementHTML(){return intro('03 · Afinidade','Escolha seu elemento','Qual força da natureza define seu mago?','Sua afinidade define os feitiços elementais disponíveis nos duelos.')+
 '<div class="choice-grid element-grid" role="group" aria-label="Elementos">'+ELEMENTS.map(e=>'<button type="button" class="element-card" style="--element:'+e.color+'" data-element="'+e.id+'" aria-pressed="'+(draft.elementId===e.id)+'">'+cardCheck()+'<span class="element-icon">'+svg(e.id)+'</span><strong>'+e.name+'</strong><small>'+e.description+'</small></button>').join('')+'</div>';}
function welcomeHTML(){return '<div class="welcome-panel"><div class="welcome-seal">'+svg('divine-words')+'</div><div class="stage-kicker">Seu novo capítulo</div><h1 class="stage-title" id="stageTitle">Bem-vindo à Casa Brooklyn.</h1><p class="welcome-lead">Crie seu personagem</p><p class="stage-sub">Defina sua aparência, escolha um caminho de magia e dê um nome ao seu mago.</p><div class="welcome-flow"><span>01 · Aparência</span><span>02 · Classe</span><span>03 · Nome</span></div></div>';}
const panels=[{id:'body',name:'Corpo'},{id:'hair',name:'Cabelo'},{id:'accessories',name:'Acessórios'}];
let activePanel='body',activeMobileField='bodyType';
const mobileFields=[
 {id:'bodyType',label:'Tipo',options:BODY_TYPES},
 {id:'skinToneId',label:'Pele',options:SKIN_TONES},
 {id:'buildId',label:'Porte',options:BUILDS},
 {id:'heightId',label:'Altura',options:HEIGHTS},
 {id:'hairStyleId',label:'Cabelo',options:HAIR_STYLES},
 {id:'hairColorId',label:'Cor do cabelo',options:HAIR_COLORS},
 {id:'glasses',label:'Óculos'}
];
// Original UI pictograms, not model previews. Live 3D shows the actual
// selected hair/shape; approved rendered thumbnails can override pictograms.
const uiIcon=(content,cls='')=>'<svg class="tile-icon '+cls+'" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+content+'</svg>';
const personShape=(width=11,height=33)=>{const top=44-height,cx=24;return '<circle cx="24" cy="'+(top-3)+'" r="4.7"/><path d="M'+(cx-width)+' '+(top+8)+'Q24 '+top+' '+(cx+width)+' '+(top+8)+'L'+(cx+width-3)+' '+(top+21)+'H'+(cx+5)+'L'+(cx+5)+' 44H24H'+(cx-5)+'L'+(cx-5)+' '+(top+21)+'H'+(cx-width+3)+'Z"/>';};
const glassesIcon=(enabled=true)=>uiIcon('<rect x="5" y="16" width="16" height="13" rx="4"/><rect x="27" y="16" width="16" height="13" rx="4"/><path d="M21 21q3-4 6 0M5 18l-3-4M43 18l3-4"/>'+(enabled?'':'<path d="M5 39 42 5" stroke-width="3"/>'));
const hairSilhouette={
 short:'M12 23C7 6 18 4 24 4c11 0 19 7 13 19l-4-8-9 3-8-2z',
 'textured-short':'M12 23Q4 18 10 11L8 7l6 1 2-6 5 3 6-3 5 5 7 1-1 5 4 5-7 6-4-9-11 1z',
 buzz:'M12 22Q10 7 24 6T36 22l-4-9-16 0z',
 afro:'M11 24C0 21 4 7 12 8 14-1 27 0 31 4 43 2 48 14 39 24l-5-10-20 0z',
 bob:'M12 24Q6 1 24 2T37 27L34 38l-6-1 2-14-6-13-9 10 4 17-8 2z',
 'side-bob':'M9 27Q4 4 23 3T39 30l-3 8-8-1 2-17Q21 20 14 14l3 24-7 1z',
 long:'M12 26Q6 2 24 2T38 26L43 45H31l-1-31-7-6-7 10 2 27H5z',
 ponytail:'M12 24Q5 4 24 3T38 24l-6-9-8-3-10 5zM36 15Q48 25 40 45h-7l3-24z',
 braid:'M12 25Q8 3 24 3T37 25l-5-10-8-3-9 6zM33 26q10 4 2 20l-5-2 3-7-3-5z',
 cornrows:'M12 24Q7 5 24 5T37 24l-4-11-5-6-4 9-5-9-4 10z',
 'box-braids':'M12 25Q5 3 24 3T39 25l2 17h-6l-3-22-3-12-5 9-6-9-3 15-1 20H8z'
};
function hairIcon(id){return uiIcon('<path d="M16 21q-1 14 8 17 10-3 9-17" fill="#56716e" fill-opacity=".35"/><path d="'+hairSilhouette[id]+'" fill="currentColor" stroke-width="1.1"/>','hair-pictogram');}
const fieldIcon={
 bodyType:()=>uiIcon(personShape(9,29)),skinToneId:()=>uiIcon('<circle cx="24" cy="24" r="15"/><path d="M24 9a15 15 0 0 1 0 30Z" fill="currentColor" opacity=".65"/>'),
 buildId:()=>uiIcon(personShape(12,29)),heightId:()=>uiIcon('<path d="M12 8v32M8 13l4-5 4 5M8 35l4 5 4-5M32 9v30M27 15h5M27 24h5M27 33h5"/>'),
 hairStyleId:()=>hairIcon('textured-short'),hairColorId:()=>uiIcon('<path d="M24 4c6 12 13 18 13 27a13 13 0 1 1-26 0c0-9 7-15 13-27Z"/><path d="M18 32q0 5 7 6"/>'),glasses:()=>glassesIcon()
};
function optionGraphic(key,op){
 if(op.swatch)return '<i class="color-sample" style="--swatch:'+op.swatch+'"></i>';
 if(key==='bodyType')return uiIcon(op.id==='male'?'<circle cx="20" cy="29" r="10"/><path d="M28 21 39 10m-1 11V10H27"/>':'<circle cx="24" cy="18" r="10"/><path d="M24 28v13M16 35h16"/>');
 if(key==='buildId')return uiIcon(personShape({slender:8,average:11,full:14}[op.id],29));
 if(key==='heightId')return uiIcon(personShape(8,{short:22,average:28,tall:35}[op.id])+'<path d="M39 6v38m-3-32h3m-3 8h3m-3 8h3m-3 8h3" opacity=".58"/>');
 if(key==='hairStyleId')return hairIcon(op.id);
 if(key==='glasses')return glassesIcon(op.id==='true');
 return '';
}
function glassesChoices(){return optionGroup('glasses','Óculos',[{id:'false',name:'Sem óculos'},{id:'true',name:'Com óculos'}]);}
function mobileCustomize(){
 const f=mobileFields.find(x=>x.id===activeMobileField)??mobileFields[0];
 return '<section class="mobile-customize" aria-label="Personalização em tela cheia"><nav class="mobile-categories" aria-label="Categorias de aparência">'+mobileFields.map(x=>'<button type="button" data-mobile-field="'+x.id+'" aria-pressed="'+(x.id===activeMobileField)+'">'+fieldIcon[x.id]()+ '<span>'+x.label+'</span></button>').join('')+'</nav><div class="mobile-option-tray">'+(f.id==='glasses'?glassesChoices():optionGroup(f.id,f.label,f.options))+'</div></section>';
}
function optionGroup(key,label,options){
 const val=key==='glasses'?String(draft.appearance.glasses):draft.appearance[key];
 return '<fieldset class="option-group group-'+key+'"><legend>'+label+'</legend><div class="custom-choices'+(options[0]?.swatch?' swatches':'')+'">'+options.map(op=>'<button type="button" data-option="'+key+'" data-value="'+esc(op.id)+'" aria-pressed="'+(val===op.id)+'" aria-label="'+esc(op.name)+'" class="custom-option">'+optionGraphic(key,op)+'<span>'+esc(op.name)+'</span><b class="tile-selected" aria-hidden="true">✓</b></button>').join('')+'</div></fieldset>';
}
function configSummary(){return '<div class="config-summary">'+['bodyType','skinToneId','hairStyleId','hairColorId','buildId','heightId','glasses'].map(k=>'<span>'+esc(describeOption(k,draft.appearance[k]))+'</span>').join('')+'</div>';}
function referenceModel(){
 const src='creator-reference/uniforme-'+draft.appearance.bodyType+'.jpg';
 return '<div class="custom-model"><div class="preview-orbit"></div><img src="'+src+'" alt="Render de referência do uniforme; não representa todas as suas escolhas" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><div class="model-fallback" hidden>'+avatar()+'</div><div class="reference-label"><b data-live-title>Referência de uniforme</b><span data-live-detail>Preparando a visualização 3D…</span><button type="button" data-preview-retry hidden>Tentar novamente</button></div></div>';
}
function appearanceHTML(){
 const a=draft.appearance;
 return '<div class="custom-workspace"><aside class="model-column">'+referenceModel()+'</aside><div class="custom-panel"><header><div class="stage-kicker">01 · Aparência</div><h1 class="stage-title" id="stageTitle">Crie seu personagem</h1></header><div class="appearance-tabs" aria-label="Personalização">'+panels.map(p=>'<button type="button" data-panel="'+p.id+'" aria-pressed="'+(activePanel===p.id)+'">'+fieldIcon[p.id==='body'?'bodyType':p.id==='hair'?'hairStyleId':'glasses']()+'<span>'+p.name+'</span></button>').join('')+'</div><section class="option-panel">'+(activePanel==='body'?
 '<div class="body-first-row">'+optionGroup('bodyType','Tipo de corpo',BODY_TYPES)+optionGroup('skinToneId','Tom de pele',SKIN_TONES)+'</div>'+
 '<div class="trait-row">'+optionGroup('buildId','Porte físico',BUILDS)+optionGroup('heightId','Altura',HEIGHTS)+'</div>':
 activePanel==='hair'?optionGroup('hairStyleId','Estilo',HAIR_STYLES)+optionGroup('hairColorId','Cor',HAIR_COLORS):
 glassesChoices()+'<p class="uniform-note">O uniforme da Casa Brooklyn é compartilhado entre os magos.</p>')+'</section><p class="custom-note">Arraste o personagem para girar. O uniforme está em refinamento.</p></div>'+mobileCustomize()+'</div>';
}
function identityHTML(){
 const c=currentClass(draft),e=currentElement(draft);
 return '<div class="identity-panel"><aside>'+referenceModel()+'</aside><section><div class="stage-kicker">'+(e?'04':'03')+' · Identidade</div><h1 class="stage-title" id="stageTitle">Dê um nome ao seu mago</h1><div class="character-summary"><span>'+esc(c?.name)+'</span>'+(e?'<span>'+e.name+'</span>':'')+'</div>'+configSummary()+'<div class="name-row"><label for="mageName">Nome do personagem<input id="mageName" maxlength="24" autocomplete="off" placeholder="Ex.: Lucas" value="'+esc(draft.name)+'"></label><span class="name-count" id="nameCount">'+Array.from(draft.name).length+'/24</span></div><p class="info-note">Seu nome será a identidade do personagem. A ficha só será salva ao entrar na Casa.</p></section></div>';
}
function reviewHTML(){const c=currentClass(draft),e=currentElement(draft);return '<div class="identity-panel"><aside>'+referenceModel()+'</aside><section><div class="stage-kicker">Ficha pronta</div><h1 class="stage-title" id="stageTitle">'+esc(draft.name.trim())+'</h1><div class="character-summary"><span>'+esc(c?.name)+'</span>'+(e?'<span>'+e.name+'</span>':'')+'</div>'+configSummary()+'<p>Uniforme compartilhado de linho preto com detalhes dourados.</p><p class="info-note">Tudo pronto. Ao entrar, seu mago será salvo sem substituir seus personagens anteriores.</p></section></div>';}
function go(nextStage){stage=nextStage;render();stageNode.querySelector('#stageTitle')?.setAttribute('tabindex','-1');stageNode.querySelector('#stageTitle')?.focus({preventScroll:true});}
function render(){
 const oldNav=stageNode.querySelector('.mobile-categories'),oldChoices=stageNode.querySelector('.mobile-option-tray .custom-choices');
 const oldField=oldNav?.querySelector('[aria-pressed=true]')?.dataset.mobileField;
 const scrollNav=oldNav?.scrollLeft??0,scrollChoices=oldChoices?.scrollLeft??0;
 stageNode.className='creator-stage stage-'+stage;
 stageNode.innerHTML=stage==='welcome'?welcomeHTML():stage==='class'?classHTML():stage==='element'?elementHTML():stage==='appearance'?appearanceHTML():stage==='identity'?identityHTML():reviewHTML();
 const newNav=stageNode.querySelector('.mobile-categories'),newChoices=stageNode.querySelector('.mobile-option-tray .custom-choices');
 if(newNav)newNav.scrollLeft=scrollNav;
 if(newChoices){
  if(oldField===activeMobileField)newChoices.scrollLeft=scrollChoices;
  else {
   const selected=newChoices.querySelector('[aria-pressed=true]');
   if(selected&&newChoices.clientWidth){const nr=newChoices.getBoundingClientRect(),sr=selected.getBoundingClientRect();if(sr.right>nr.right)newChoices.scrollLeft+=sr.right-nr.right;if(sr.left<nr.left)newChoices.scrollLeft-=nr.left-sr.left;}
  }
 }
 updateControls();
 syncLivePreview();
}
function syncLivePreview(){
 const host=stageNode.querySelector('.custom-model');
 if(livePreview){livePreview.mount(host,host?draft.appearance:null);return;}
 if(!host||livePreviewPromise||ending)return;
 livePreviewPromise=import('./creator-live-preview.js?v=approved-20261227-01').then(({createLiveAppearancePreview})=>{
  if(ending)return;
  livePreview=createLiveAppearancePreview();
  const current=stageNode.querySelector('.custom-model');livePreview.mount(current,current?draft.appearance:null);
 }).catch(error=>{
  const current=stageNode.querySelector('.custom-model');
  if(current){current.dataset.previewState='error';current.querySelector('[data-live-detail]').textContent='Não foi possível iniciar o 3D; referência estática.';}
  console.warn('[Criador] Preview 3D indisponível',error);
 });
}
window.addEventListener('pagehide',()=>{ending=true;livePreview?.close();},{once:true});
function updateControls(){
 const classValid=Boolean(currentClass(draft)),needsElement=draft.classId==='elemental',elementValid=!needsElement||Boolean(currentElement(draft));
 const order=['welcome','appearance','class',...(needsElement?['element']:[]),'identity','review'];
 const nav=document.querySelector('.creator-steps');
 nav.classList.toggle('is-welcome',stage==='welcome');
 for(const button of steps){
  const id=button.dataset.step;
  button.disabled=stage==='welcome'||(id==='class'&&order.indexOf(stage)<2)||(id==='element'&&(!classValid||!needsElement))||(id==='identity'&&(!classValid||!elementValid));
  button.classList.toggle('is-complete',order.indexOf(id)>=0&&order.indexOf(stage)>order.indexOf(id));
  if(id===stage||(id==='identity'&&stage==='review'))button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');
 }
 const elementStep=steps.find(b=>b.dataset.step==='element'),elementSeparator=elementStep.previousElementSibling;
 elementStep.hidden=classValid&&!needsElement;elementSeparator.hidden=classValid&&!needsElement;
 steps.find(b=>b.dataset.step==='identity').querySelector('b').textContent=classValid&&!needsElement?'03':'04';
 back.disabled=stage==='welcome';next.disabled=launching||(stage==='review'?!reviewDraft(draft):!canContinue(draft,stage));
 next.innerHTML=(stage==='welcome'?'Criar personagem':stage==='identity'?'Revisar ficha':stage==='review'?'Entrar na Casa Brooklyn':'Continuar')+(stage==='review'?'':' <span aria-hidden="true">›</span>');
 const c=currentClass(draft),e=currentElement(draft);
 status.textContent=stage==='welcome'?'Seu mago, sua história.':stage==='appearance'?'Personalize o seu mago.':stage==='class'?(c?c.name+' selecionado.':'Escolha seu caminho.'):stage==='element'?(e?e.name+' selecionado.':'Toque no seu elemento.'):stage==='identity'?(draft.name.trim().length<2?'Digite o nome do mago.':'Ficha pronta para revisar.'):'Seu mago está pronto para entrar.';
}
stageNode.addEventListener('click',event=>{
 const c=event.target.closest('[data-class]'),e=event.target.closest('[data-element]'),op=event.target.closest('[data-option]'),panel=event.target.closest('[data-panel]');
 if(c){draft=selectClass(draft,c.dataset.class);render();stageNode.querySelector('[data-class="'+draft.classId+'"]')?.focus({preventScroll:true});}
 if(e){draft=selectElement(draft,e.dataset.element);render();stageNode.querySelector('[data-element="'+draft.elementId+'"]')?.focus({preventScroll:true});}
 if(op){const {option,value}=op.dataset;draft=updateAppearance(draft,option,option==='glasses'?value==='true':value);render();if(event.detail===0)[...stageNode.querySelectorAll('[data-option="'+option+'"][data-value="'+value+'"]')].find(b=>b.offsetParent!==null)?.focus({preventScroll:true});}
 const mf=event.target.closest('[data-mobile-field]');
 if(mf){activeMobileField=mf.dataset.mobileField;render();const selected=stageNode.querySelector('[data-mobile-field="'+activeMobileField+'"]');if(selected){
  const nav=selected.parentElement, nr=nav.getBoundingClientRect(),sr=selected.getBoundingClientRect();
  if(sr.right>nr.right)nav.scrollLeft+=sr.right-nr.right;
  if(sr.left<nr.left)nav.scrollLeft-=nr.left-sr.left;
  if(event.detail===0)selected.focus({preventScroll:true});
 }}
 if(event.target.closest('[data-preview-retry]'))livePreview?.retry();
 if(panel){activePanel=panel.dataset.panel;render();stageNode.querySelector('[data-panel="'+activePanel+'"]')?.focus({preventScroll:true});}
});
stageNode.addEventListener('input',event=>{
 if(event.target.id==='mageName'){draft=updateName(draft,event.target.value);document.querySelector('#nameCount').textContent=Array.from(draft.name).length+'/24';updateControls();}
});
stageNode.addEventListener('keydown',event=>{if(event.key==='Enter'&&event.target.id==='mageName'&&!next.disabled){event.preventDefault();next.click();}});
next.addEventListener('click',()=>{
 if(stage==='review'){
  if(launching||!reviewDraft(draft))return;
  const saved=createPlayerSave(draft);if(!saved||!storeCustomPlayer(saved)){status.textContent='Não foi possível salvar seu mago neste navegador. Tente de novo.';return;}
  launching=true;next.disabled=true;ending=true;livePreview?.close();
  const url=new URL('../index.html',location.href);url.search=location.search;url.searchParams.set('customPlayer',saved.id);url.searchParams.delete('legacyProfiles');location.href=url.href;return;
 }
 if(!canContinue(draft,stage))return;
 if(stage==='welcome')go('appearance');
 else if(stage==='appearance')go('class');
 else if(stage==='class')go(stageAfterClass(draft));
 else if(stage==='element')go('identity');
 else if(stage==='identity'&&reviewDraft(draft))go('review');
});
back.addEventListener('click',()=>{if(stage==='appearance')go('welcome');else if(stage==='class')go('appearance');else if(stage==='element')go('class');else if(stage==='identity')go(draft.classId==='elemental'?'element':'class');else if(stage==='review')go('identity');});
for(const b of steps)b.addEventListener('click',()=>{if(!b.disabled)go(b.dataset.step);});
render();
