// Approved mobile exploration HUD, presentation only. Shared gameplay and
// established button handlers remain the only sources of actions/state.
const iconPaths={
 pin:'<path d="M28 51S9 32 9 20a19 19 0 1 1 38 0c0 12-19 31-19 31z"/><circle cx="28" cy="20" r="6"/>',
 heart:'<path d="M28 49 5 27C-5 11 14 2 28 16 42 2 61 11 51 27z" fill="currentColor"/>',
 energy:'<path d="m32 3-19 29h13l-3 21 21-29H30z" fill="currentColor"/>',
 wax:'<circle cx="28" cy="10" r="6"/><path d="M25 17h6l7 10-4 4-3-5v22l-3 4-3-4V26l-3 5-4-4zM18 20l-6 13m26-13 6 13"/>',
 staff:'<path d="m13 51 26-38M37 14l5-6m-7 3 9 8m-5-6c3 0 6-3 7-6 1-3-1-6-4-6-4 1-7 4-7 7zM20 8v12m-6-6h12"/>',
 khopesh:'<path d="m10 50 15-16m-20 11 9 9m11-20 17-15Q53 6 43 3 30 1 29 14q0 8 6 5l-10 8z"/>'
};
function icon(id){return '<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+iconPaths[id]+'</svg>';}
export function showExplorationHud({touch=false,ready=false,mode,flight=false,cinematic=false,duel=false}={}){
 return Boolean(touch&&ready&&mode==='exploration'&&!flight&&!cinematic&&!duel);
}
export function vitalPercent(value,max){
 return Number.isFinite(value)&&Number.isFinite(max)&&max>0?Math.max(0,Math.min(100,100*value/max)):null;
}
const EQUIPPED=Object.freeze({
 wax_lump:Object.freeze({kind:'wax',label:'Cera equipada'}),
 staff:Object.freeze({kind:'staff',label:'Cajado equipado'}),
 khopesh:Object.freeze({kind:'khopesh',label:'Khopesh equipada'})
});
export function equippedPresentation(item){return EQUIPPED[item]??null;}
export function availableJumps(status){return Number.isInteger(status?.remaining)?Math.max(0,Math.min(2,status.remaining)):null;}
export function createExplorationHud({host=document.body}={}){
 const doc=host.ownerDocument,root=doc.createElement('aside');
 root.id='explorationHudV1';root.hidden=true;root.setAttribute('aria-label','Exploração');
 root.innerHTML='<section class="explore-vitals"><h2>'+icon('pin')+'<span></span></h2>'+
 '<div class="explore-vital life">'+icon('heart')+'<span>Vida</span><div role="progressbar" aria-label="Vida" aria-valuemin="0" aria-valuemax="100" class="explore-track"><i></i></div><b></b></div>'+
 '<div class="explore-vital mana">'+icon('energy')+'<span>Magia</span><div role="progressbar" aria-label="Energia mágica" aria-valuemin="0" aria-valuemax="100" class="explore-track"><i></i></div><b></b></div></section>'+
 '<div class="explore-equipped" hidden><span class="explore-equipped-icon"></span><span class="explore-equipped-label"></span></div>';
 host.append(root);
 const q=s=>root.querySelector(s),place=q('h2 span'),gear=q('.explore-equipped'),gearIcon=q('.explore-equipped-icon'),gearLabel=q('.explore-equipped-label');
 const jump=doc.querySelector('#mobile [data-action=jump]'),context=doc.getElementById('interactButton');
 const rows=[q('.life'),q('.mana')],tracks=rows.map(r=>r.querySelector('.explore-track')),values=rows.map(r=>r.querySelector('b'));
 let active=false,lastPlace='',lastItem=null,lastVital=[undefined,undefined];
 function setText(node,text){if(node.textContent!==text)node.textContent=text;}
 function setAttr(node,key,value){if(node&&node.getAttribute(key)!==value){if(value==null)node.removeAttribute(key);else node.setAttribute(key,value);}}
 function bar(i,value,max){
  const pct=vitalPercent(value,max);if(lastVital[i]===pct)return;
  lastVital[i]=pct;const row=rows[i],track=tracks[i];
  row.hidden=pct===null;if(pct===null)return;
  track.style.setProperty('--vital',pct+'%');setAttr(track,'aria-valuenow',String(Math.round(pct)));
  setText(values[i],String(Math.round(pct)));
 }
 function update({touch,ready,mode,flight,cinematic,duel,zoneLabel='',health,maxHealth,energy,maxEnergy,equipped,jumpStatus,interactionText='',showInteraction=false}={}){
  const visible=showExplorationHud({touch,ready,mode,flight,cinematic,duel});
  const changed=visible!==active;
  if(changed){active=visible;root.hidden=!visible;host.toggleAttribute('data-explore-hud',visible);}
  if(!visible){
   if(changed){setAttr(host,'data-explore-gear',null);setAttr(jump,'data-explore-jumps',null);setAttr(context,'data-explore-context',null);}return;
  }
  if(lastPlace!==zoneLabel){lastPlace=zoneLabel;setText(place,zoneLabel);}
  bar(0,health,maxHealth);bar(1,energy,maxEnergy);
  const item=equippedPresentation(equipped),kind=item?.kind??null;
  if(kind!==lastItem){lastItem=kind;gear.hidden=!item;gearIcon.innerHTML=item?icon(item.kind):'';setText(gearLabel,item?.label??'');}
  setAttr(host,'data-explore-gear',kind);
  const jumps=availableJumps(jumpStatus);setAttr(jump,'data-explore-jumps',jumps===null?null:String(jumps));
  setAttr(context,'data-explore-context',showInteraction&&/^interagir$/i.test(interactionText)?'Objeto próximo':null);
 }
 return {update,get active(){return active;}};
}
