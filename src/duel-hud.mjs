import {PLAYER_PROFILES,profileItemAction,profileCanCast} from './player-profiles.mjs?v=solo-recovery-dec28';
// Approved V2 duel-only HUD. The arena remains the source of energy/circles/health.
const paths={
 'elemental-water-wave':'<path d="M5 40c9-6 9-26 25-28 13-2 19 7 15 16-4-8-11-8-17-1-6 8-12 14-23 13z" fill="currentColor" fill-opacity=".15"/><path d="M6 46c14-3 24-6 29-13 5 3 11 3 16-1"/>',
 'elemental-ice-trail':'<path d="m8 46 7-23 8 23 7-37 10 37 7-19 4 19M8 46h43"/><path d="m30 9-1 37m-14-23 1 23m31-19-2 19"/>',
 'hi-nehm':'<path d="M8 34l11-11m-4-7L7 8m14 10 8-8m3 17 13-13m-4-5 8 8M20 37l-9 9m-5-5 8 8m15-15 12 12m-5 5 10-10"/><circle cx="28" cy="28" r="5" fill="currentColor"/>',
 'a-max':'<path d="M25 5c7 12 0 14 4 22 3-2 5-7 5-12 10 9 14 16 10 26C41 51 22 55 14 45 5 35 12 22 20 16c-1 5 0 9 3 12 4-6-2-13 2-23z" fill="currentColor"/><path d="M27 36c7 6 7 12 0 16-7-3-9-9 0-16z" fill="#ffd78d"/>',
 'ha-di':'<path d="M5 26h12m22 0h12M26 5v12m0 22v12M12 12l9 9m10 10 9 9m0-28-9 9m-10 10-9 9"/><path d="m28 18 7 10-7 10-9-10z" fill="currentColor"/><circle cx="28" cy="28" r="25" stroke-dasharray="4 5"/>',
 ndah:'<path d="M28 4 46 12v14c0 15-12 22-18 25-6-3-18-10-18-25V12z"/><path d="m28 12 10 4v11c0 8-5 13-10 16-5-3-10-8-10-16V16z" fill="currentColor" fill-opacity=".22"/><path d="m28 18 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="currentColor"/>',
 'l-mun':'<path d="M3 28c13-18 37-18 50 0-13 18-37 18-50 0z"/><circle cx="28" cy="28" r="8"/><path d="M8 9 47 47" stroke-width="5"/>',
 'carter-leopard':'<path d="M10 15 5 5l16 7m25 3 5-10-16 7M10 15 7 30l10 15 11 6 11-6 10-15-3-15-18-7zM13 25l9 4m12 0 9-4m-21 13 6 5 6-5"/>',
 'wax-guardian':'<circle cx="28" cy="10" r="6"/><path d="M25 17h6l7 10-4 4-3-5v22l-3 4-3-4V26l-3 5-4-4zM18 20l-6 13m26-13 6 13"/>',
 pulse:'<path d="M7 28h39m-9-10 12 10-12 10M14 16h13M14 40h13"/><circle cx="24" cy="28" r="17" stroke-opacity=".50"/>',
 fist:'<path d="M15 46v-9l-5-6V18c0-4 5-6 8-2v-4c0-4 6-5 8-1V9c0-4 7-5 8 0v4c3-3 8-1 8 3v14c0 6-3 9-6 13v3ZM18 16v9m8-14v14m8-12v12m-22 5 13-3 9 4m-19 12h21"/>',
 sword:'<path d="M11 33 34 8l8-2-2 9L17 38 M8 27l13 13 M6 42l8-8 M12 37l-5 5"/>',
 staff:'<path d="m13 51 26-38M37 14l5-6m-7 3 9 8m-5-6c3 0 6-3 7-6 1-3-1-6-4-6-4 1-7 4-7 7zM20 8v12m-6-6h12"/>',
 book:'<path d="M28 13c-8-6-14-7-23-7v39c9 0 15 1 23 7 8-6 14-7 23-7V6c-9 0-15 1-23 7zm0 0v39M10 17l10 3m-10 8 10 3m26-11-10 3m10 8-10 3"/>'
};
const icon=id=>'<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[id]??paths.book)+'</svg>';
export const DUEL_LOADOUT=Object.freeze([
 {id:'a-max',name:'A’MAX',desc:'Bola de fogo',staff:true,theme:'fire'},
 {id:'ha-di',name:'HA-DI',desc:'Repelir',staff:true,theme:'gold'},
 {id:'ndah',name:'N’DAH',desc:'Proteção',theme:'ward'},
 {id:'l-mun',name:'L’MUN',desc:'Ocultar',theme:'veil'},
 {id:'hi-nehm',name:'HI-NEHM',desc:'Recompor esqueleto derrotado',theme:'gold'}
].map(Object.freeze));
const defaults=DUEL_LOADOUT.slice(0,4).map(s=>s.id);
const data=new Map(DUEL_LOADOUT.map(s=>[s.id,s]));
export function duelSpellCatalog(profile=PLAYER_PROFILES.carter,registered=[]){
 const base=DUEL_LOADOUT.filter(s=>profileCanCast(profile,s.id));
 const additions=registered.filter(s=>(profile.specialtySpells?.includes(s.id)||profile.custom&&s.id==='basic-heal')&&profileCanCast(profile,s.id)&&!base.some(b=>b.id===s.id)).map(s=>({id:s.id,name:s.name,desc:s.desc??s.short,staff:Boolean(s.staff),theme:s.theme??'gold'}));
 return profile.custom?[...additions.filter(s=>s.id!=='basic-heal'),...base,...additions.filter(s=>s.id==='basic-heal')]:[...base,...additions];
}
export function validDuelLoadout(raw,catalog=DUEL_LOADOUT){
 const data=new Map(catalog.map(s=>[s.id,s])),defaults=catalog.slice(0,4).map(s=>s.id);
 // Previous builds allowed item-use shortcuts on the wheel. Preserve every
 // valid unique spell in its slot, then fill holes with unused defaults.
 const next=Array(4).fill(null),seen=new Set();
 if(Array.isArray(raw)){for(let i=0;i<4;i++){const id=raw[i];if(data.has(id)&&!seen.has(id)){next[i]=id;seen.add(id);}}}
 for(let i=0;i<4;i++){if(next[i]===null){const id=defaults[i]&&!seen.has(defaults[i])?defaults[i]:catalog.find(v=>!seen.has(v.id))?.id??null;next[i]=id;if(id)seen.add(id);}}
 return next;
}
export function duelItemAction(equipped,profile=PLAYER_PROFILES.carter,selected=profile.staffSummon){
 const action=profileItemAction(profile,equipped,selected);
 if(!action)return null;
 return {kind:action.kind,caption:action.label,ready:action.ready,aria:action.kind==='leopard'?'Transmutar cajado em leopardo':
  action.kind==='giant-kite'?(action.ready?'Transmutar cajado em milhafre gigante':'Milhafre do cajado · em preparação'):action.kind==='staff-form-pending'?'Milhafre do cajado · em preparação':'Invocar ou recolher o guardião de cera'};
}
export function duelPrimaryAction(equipped){
 return equipped==='staff'?{kind:'pulse',caption:'Atacar',aria:'Pulso mágico de ataque com cajado'}:
 equipped==='khopesh'?{kind:'sword',caption:'Atacar',aria:'Atacar com khopesh equipada'}:
 {kind:'fist',caption:'Atacar',aria:'Ataque corpo a corpo'};
}
export function assignDuelSlot(slots,index,id,catalog=DUEL_LOADOUT){
 const next=validDuelLoadout(slots,catalog),data=new Map(catalog.map(s=>[s.id,s]));
 if(!Number.isInteger(index)||index<0||index>3||!data.has(id))return next;
 const occupied=next.indexOf(id);if(occupied>=0)next[occupied]=next[index];
 next[index]=id;return next;
}
function number(v){return Number.isFinite(v)?Math.max(0,Math.round(v)):null;}
export function createDuelHud({host=document.body,playerProfile=PLAYER_PROFILES.carter,onCast,onLock,onMainAttack=()=>false,onObjectUse=()=>false,onEndTraining=()=>{},onOpen=()=>{},storage=globalThis.localStorage,registeredSpecialties=[]}){
 const doc=host.ownerDocument;
 const fullCatalog=duelSpellCatalog(playerProfile,registeredSpecialties);let catalog=fullCatalog,data=new Map(catalog.map(s=>[s.id,s])),defaults=catalog.slice(0,4).map(s=>s.id);
 const duelStorageKey=playerProfile.id==='carter'?'brooklyn.duel.loadout.v2':'brooklyn.duel.loadout.v2.'+playerProfile.id;
 let storageKey=duelStorageKey,mode='duel';
 let ids=validDuelLoadout(defaults,catalog);try{
  const raw=storage?.getItem(storageKey);
  if(raw!=null){ids=validDuelLoadout(JSON.parse(raw),catalog);if(raw!==JSON.stringify(ids))storage?.setItem(storageKey,JSON.stringify(ids));}
 }catch{}
 const root=doc.createElement('aside');
 root.id='duelHudV2';root.hidden=true;root.setAttribute('aria-label','Interface de duelo');
 const fighter=side=>'<section class="duel-stat '+side+'"><strong class="duel-name"></strong><small class="duel-frozen" hidden>❄ CONGELADO</small><div class="duel-health" hidden><span>Vida</span><div class="duel-track" role="progressbar"><i></i></div><b></b></div><div class="duel-energy"><span>Magia</span><div class="duel-track" role="progressbar"><i></i></div><b></b></div><div class="duel-circle"><span>Círculo</span><div class="duel-charges"><i></i><i></i><i></i><i></i></div><b></b></div></section>';
 root.innerHTML=fighter('carter')+fighter('rival')+'<div class="duel-center"><button class="duel-book" type="button" aria-haspopup="dialog" aria-controls="duelLoadout">'+icon('book')+'<span>GRIMÓRIO<small>4 magias · B</small></span></button><div class="duel-clock"></div></div><button class="duel-focus" type="button" aria-pressed="true">◎ Mira travada</button><div class="duel-item">'+icon('staff')+'<span></span></div><div class="duel-wheel" role="group" aria-label="Quatro magias ativas"></div><button id="duelPrimaryAttack" type="button" aria-keyshortcuts="F" aria-label="Atacar">'+icon('fist')+'<strong>ATACAR</strong></button><button id="duelObjectAction" type="button" aria-keyshortcuts="R" hidden></button>';
 const dialog=doc.createElement('dialog');dialog.id='duelLoadout';dialog.setAttribute('aria-labelledby','duelLoadoutTitle');
 dialog.innerHTML='<header><div>'+icon('book')+'<h2 id="duelLoadoutTitle">Grimório de duelo</h2></div><button class="duel-close" type="button" aria-label="Cancelar alterações">✕</button></header><p>Escolha um dos quatro espaços e depois uma magia para atribuir. As teclas 1–4 usam essa seleção no duelo.</p><div class="duel-loadout-slots"></div><p class="duel-legend">'+icon('staff')+' Cajado necessário · escolha apenas magias de combate disponíveis.</p><div class="duel-options"></div><footer><span>O grimório de exploração permanece igual.</span><button class="duel-confirm" type="button">Confirmar seleção</button></footer>';
 host.append(root,dialog);
 const q=s=>root.querySelector(s),dq=s=>dialog.querySelector(s);
 const wheel=q('.duel-wheel'),book=q('.duel-book'),focus=q('.duel-focus'),item=q('.duel-item span');
 const jump=doc.querySelector('#mobile [data-action=jump]'),primary=q('#duelPrimaryAttack'),object=q('#duelObjectAction');
 const statNodes=[...root.querySelectorAll('.duel-stat')];
 const panelAction=doc.querySelector('#inventoryUseLabel'),panelKey=doc.querySelector('#inventoryUse kbd');
 let active=false,selected=0,draft=ids.slice(),trigger=book,last={},gear=null,objectReady=false;
 function text(node,v){if(node.textContent!==v)node.textContent=v;}
 function showSlots(){
  wheel.innerHTML=ids.map((id,i)=> {const s=data.get(id);if(!s)return '<button type="button" class="duel-round gold" disabled aria-label="Espaço reservado"><span class="duel-ring">'+icon('book')+'<kbd>'+(i+1)+'</kbd></span><strong>RESERVADO</strong></button>';return '<button type="button" class="duel-round '+s.theme+'" data-duel-slot="'+i+'" aria-keyshortcuts="'+(i+1)+'" aria-label="'+s.name+' · '+s.desc+' · tecla '+(i+1)+'"><span class="duel-ring">'+icon(s.id)+'<kbd>'+(i+1)+'</kbd>'+(s.staff?'<span class="duel-staff-mark" title="Requer cajado">'+icon('staff')+'</span>':'')+'</span><strong>'+s.name+'</strong></button>';}).join('');
 }
 function renderDialog(){
  dq('.duel-loadout-slots').innerHTML=draft.map((id,i)=>{const s=data.get(id);if(!s)return '<button type="button" data-edit-slot="'+i+'" class="gold" aria-pressed="'+(selected===i)+'"><small>ESPAÇO '+(i+1)+'</small>'+icon('book')+'<strong>RESERVADO</strong></button>';return '<button type="button" data-edit-slot="'+i+'" class="'+s.theme+'" aria-pressed="'+(selected===i)+'"><small>ESPAÇO '+(i+1)+'</small>'+icon(id)+'<strong>'+s.name+'</strong></button>';}).join('');
  dq('.duel-options').innerHTML=catalog.map(s=>'<button type="button" data-pick-id="'+s.id+'" class="'+s.theme+'">'+icon(s.id)+'<span><strong>'+s.name+'</strong><small>'+s.desc+(s.staff?' · cajado':' · sem cajado')+'</small></span></button>').join('');
 }
 function open(from=book){
  if(!active)return false;if(dialog.open){dialog.close();return true;}
  if(doc.pointerLockElement)doc.exitPointerLock?.();trigger=from;draft=ids.slice();selected=0;onOpen();renderDialog();dialog.showModal();return true;
 }
 function cast(i){
  if(!active||dialog.open||!Number.isInteger(i)||i<0||i>3)return false;
  const spell=data.get(ids[i]);if(!spell||!profileCanCast(playerProfile,spell.id))return false;onCast(spell);return true;
 }
 wheel.addEventListener('click',event=>{const button=event.target.closest('button[data-duel-slot]');if(button)cast(Number(button.dataset.duelSlot))});
 function attack(){if(!active||dialog.open)return false;return onMainAttack(gear);}
 function useObject(){if(!active||dialog.open||!objectReady||!duelItemAction(gear,playerProfile)?.ready)return false;return onObjectUse(gear);}
 primary.addEventListener('click',attack);object.addEventListener('click',useObject);
 book.addEventListener('click',()=>open(book));focus.addEventListener('click',()=>mode==='duel'?onLock():onEndTraining());
 dialog.addEventListener('click',event=>{
  const slot=event.target.closest('[data-edit-slot]'),option=event.target.closest('[data-pick-id]');
  if(slot){selected=Number(slot.dataset.editSlot);renderDialog();}
  else if(option){draft=assignDuelSlot(draft,selected,option.dataset.pickId,catalog);renderDialog();}
 });
 dq('.duel-close').addEventListener('click',()=>dialog.close());
 dq('.duel-confirm').addEventListener('click',()=>{ids=validDuelLoadout(draft,catalog);try{storage?.setItem(storageKey,JSON.stringify(ids))}catch{}showSlots();dialog.close();});
 dialog.addEventListener('close',()=>{if(active&&trigger?.isConnected)trigger.focus({preventScroll:true});});
 // Capture before the shared game’s document/window handlers. Preserve native
 // dialog focus, scrolling and button activation; never conjure or move behind it.
 doc.defaultView.addEventListener('keydown',event=>{
  if(!dialog.open)return;
  event.stopImmediatePropagation();
  if(event.code==='Space')event.preventDefault();
  if(event.code==='Escape'||event.code==='KeyB'){event.preventDefault();dialog.close();}
 },true);
 showSlots();
 function track(node, current,max,label){
  const value=number(current),limit=number(max),valid=value!==null&&limit>0;
  node.hidden=!valid;if(!valid)return;const bar=node.querySelector('.duel-track');
  text(node.querySelector('b'),String(value));bar.style.setProperty('--amount',Math.min(100,100*value/limit)+'%');
  bar.setAttribute('aria-label',label);bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',String(limit));bar.setAttribute('aria-valuenow',String(value));
 }
 function stat(node,v,name){
  text(node.querySelector('.duel-name'),name);node.querySelector('.duel-frozen').hidden=!v.frozen;
  track(node.querySelector('.duel-health'),v.health,v.maxHealth,'Vida de '+name);
  track(node.querySelector('.duel-energy'),v.energy,v.maxEnergy,'Energia de '+name);
  const circle=node.querySelector('.duel-circle'),hits=number(v.circle?.hits),max=number(v.circle?.maxHits),seconds=number(v.circle?.seconds);
  circle.hidden=hits===null||max===null;if(circle.hidden)return;
  const charges=circle.querySelector('.duel-charges');charges.style.setProperty('--charges',String(max));
  for(const [i,mark] of [...charges.children].entries())mark.classList.toggle('on',i<hits);
  text(circle.querySelector('b'),hits>0?hits+'/'+max+' · '+seconds+'s':'Quebrado');
 }
 function update({duel,opponent,training=null,playerStatus=null,enabled=false,lock=true,visible=true,equipped=null,staffReady=()=>false,objectAvailable=true,jumpStatus}={}){
  const nextMode=training?.kind??'duel';
  if(nextMode!==mode){
   mode=nextMode;if(dialog.open)dialog.close();
   const legal=s=>mode==='duel'||mode==='shabti'&&(s.id.startsWith('alyssa-')||s.id.startsWith('amos-')||s.id.startsWith('elemental-')||['a-max','ha-di','ndah','l-mun','hi-nehm','basic-heal','fire-prison'].includes(s.id))||mode==='target'&&['ndah','basic-heal'].includes(s.id);
   catalog=fullCatalog.filter(legal);data=new Map(catalog.map(s=>[s.id,s]));defaults=catalog.slice(0,4).map(s=>s.id);
   storageKey=duelStorageKey+(mode==='duel'?'':'.training.'+mode);
   let raw=null;try{raw=JSON.parse(storage?.getItem(storageKey)??'null');}catch{}
   ids=validDuelLoadout(raw??defaults,catalog);showSlots();last={};
   text(dq('#duelLoadoutTitle'),mode==='duel'?'Grimório de duelo':'Grimório de treinamento');
   root.setAttribute('aria-label',mode==='duel'?'Interface de duelo':'Interface de treinamento');
  }
  const now=Boolean(enabled&&(training&&playerStatus||duel?.actors?.carter&&duel?.actors?.npc));if(now!==active){active=now;root.hidden=!now;host.toggleAttribute('data-duel-hud',now);if(!now&&dialog.open)dialog.close();}
  if(!active){
   if(jump?.hasAttribute('data-jumps')){jump.removeAttribute('data-jumps');jump.setAttribute('aria-label','Saltar');}
   if(gear&&panelAction){text(panelAction,equipped==='wax_lump'?'Criar guardião':'Atacar');if(panelKey)text(panelKey,' · F');}
   gear=null;objectReady=false;return;
  }
  gear=equipped;
  const action=duelPrimaryAction(equipped),objectAction=duelItemAction(equipped,playerProfile);
  if(panelAction)text(panelAction,objectAction?objectAction.caption:'Atacar');
  if(panelKey)text(panelKey,objectAction?' · R':' · F');
  if(primary.dataset.kind!==action.kind){primary.dataset.kind=action.kind;primary.innerHTML=icon(action.kind)+'<strong>ATACAR</strong>';primary.setAttribute('aria-label',action.aria);primary.title=action.aria+' · F';}
  if(object.hidden!==!objectAction)object.hidden=!objectAction;
  objectReady=Boolean(objectAction?.ready&&objectAvailable);
  if(object.disabled===objectReady)object.disabled=!objectReady;
  if(objectAction&&object.dataset.kind!==objectAction.kind){
   object.dataset.kind=objectAction.kind;object.innerHTML=(objectAction.kind==='leopard'?icon('carter-leopard'):objectAction.kind==='guardian'?icon('wax-guardian'):'')+'<strong>'+objectAction.caption+'</strong>';
   object.setAttribute('aria-label',objectAction.aria);object.title=objectAction.aria+' · R';
  }
  const remaining=Number.isInteger(jumpStatus?.remaining)?jumpStatus.remaining:playerProfile.maxJumps??2;
  if(jump&&jump.dataset.jumps!==String(remaining)){jump.dataset.jumps=String(remaining);jump.setAttribute('aria-label','Saltar · '+remaining+' saltos disponíveis');}
  const a=training?{carter:playerStatus,npc:{}}:duel.actors;
  if(training){stat(statNodes[0],playerStatus,playerProfile.name);stat(statNodes[1],{},training.kind==='shabti'?'SHABTIS · '+training.shabtiRemaining+'/'+training.totalShabti:'ALVOS · '+training.targetHits);text(q('.duel-clock'),training.kind==='shabti'?'AULA DE SHABTIS':'PRÁTICA DE MIRA');text(focus,'SAIR DO TREINO');focus.title='Encerrar treino';focus.removeAttribute('aria-pressed');last={};}
  else {
  const signature=JSON.stringify([opponent,number(duel.seconds),...Object.values(a).map(v=>[number(v.energy),v.maxEnergy,number(v.health),v.maxHealth,v.circle?.hits,number(v.circle?.seconds),Boolean(v.frozen)]),lock,visible,equipped]);
  if(signature!==last.signature){
   last.signature=signature;
   stat(statNodes[0],a.carter,playerProfile.name);stat(statNodes[1],a.npc,opponent==='walt'?'Walt Stone':opponent||'Oponente');
   const secs=number(duel.seconds);text(q('.duel-clock'),secs===null?'DUELO':Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0')+' · DUELO');
   text(focus,lock?(visible?'◎ Mira travada':'Rival oculto'):'◎ Câmera livre');focus.setAttribute('aria-pressed',String(lock));focus.title='Alternar foco (L)';
   text(item,equipped==='staff'?'CAJADO EQUIPADO':equipped==='wax_lump'?'CERA EQUIPADA':equipped==='khopesh'?'KHOPESH EQUIPADA':equipped?'OUTRO ITEM EQUIPADO':'MÃOS LIVRES');
  }
  }
  if(training)text(item,equipped==='staff'?'CAJADO EQUIPADO':equipped==='wax_lump'?'CERA EQUIPADA':equipped==='khopesh'?'KHOPESH EQUIPADA':'MÃOS LIVRES');
  for(const [i,button] of [...wheel.children].entries()){
   const s=data.get(ids[i]);if(!s)continue;const missing=Boolean(s.staff&&!staffReady(s.id));
   if(button.hasAttribute('data-needs-item')!==missing){button.toggleAttribute('data-needs-item',missing);button.title=missing?'Equipe o cajado no inventário':s.desc;}
  }
 }
 return {update,open,cast,attack,useObject,get active(){return active;},get openNow(){return dialog.open;},get ids(){return ids.slice();}};
}
