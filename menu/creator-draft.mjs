import {DEFAULT_CONFIG,validConfig,setAppearanceOption} from './creator-customization.mjs?v=approved-20261227-01';
// Draft configuration is saved only when the player confirms their magician.
export const CLASSES=Object.freeze([
 {id:'combat',name:'Mago de Combate',short:'Combate',description:'Única classe com salto acrobático duplo, avatar e khopesh.',tags:['Salto duplo','Avatar','Khopesh']},
 {id:'elemental',name:'Mago Elemental',short:'Elemental',description:'Especialista em uma das quatro forças da natureza.',tags:['Fogo','Terra','Ar','Água']},
 {id:'divine-words',name:'Mago de Palavras Divinas',short:'Palavras divinas',description:'Domina palavras de poder para silenciar, reconstruir e proteger.',tags:['Silêncio','Reconstrução','Shabti','Proteção avançada']},
 {id:'necromancy',name:'Mago de Necromancia',short:'Necromancia',description:'Invoca esqueletos para lutar ao seu lado.',tags:['Invocação de esqueletos']}
].map(Object.freeze));
export const ELEMENTS=Object.freeze([
 {id:'fire',name:'Fogo',color:'#eea46b',description:'Bola de fogo e prisão de fogo'},
 {id:'water',name:'Água',color:'#79c9df',description:'Onda e trilha de gelo'},
 {id:'earth',name:'Terra',color:'#c9ac78',description:'Onda de terra e terremoto'},
 {id:'air',name:'Ar',color:'#bedacb',description:'Relâmpago e tempestade'}
].map(Object.freeze));
const palettes=Object.freeze([
 {id:'black',male:'Negro',female:'Negra',skin:'#6b432d',hair:'#201a19'},
 {id:'light-brown',male:'Moreno claro',female:'Morena clara',skin:'#a87451',hair:'#422c24'},
 {id:'blond',male:'Loiro',female:'Loira',skin:'#d8af89',hair:'#c29a59'},
 {id:'redhead',male:'Ruivo',female:'Ruiva',skin:'#dcb493',hair:'#9b482e'}
]);
export const APPEARANCES=Object.freeze(['male','female'].flatMap(body=>palettes.map(p=>Object.freeze({
 id:body+'-'+p.id,body,name:p[body],group:body==='male'?'Rapaz':'Moça',skin:p.skin,hair:p.hair,modelReady:false
}))));
export const createDraft=()=>({classId:null,elementId:null,appearanceId:null,appearance:{...DEFAULT_CONFIG},name:''});
export function currentClass(draft){return CLASSES.find(c=>c.id===draft.classId)??null;}
export function currentElement(draft){return ELEMENTS.find(c=>c.id===draft.elementId)??null;}
export function currentAppearance(draft){return APPEARANCES.find(c=>c.id===draft.appearanceId)??null;}
export function selectClass(draft,id){return CLASSES.some(c=>c.id===id)?{...draft,classId:id,elementId:id==='elemental'?draft.elementId:null}:draft;}
export function selectElement(draft,id){return draft.classId==='elemental'&&ELEMENTS.some(e=>e.id===id)?{...draft,elementId:id}:draft;}
export function selectAppearance(draft,id){return APPEARANCES.some(a=>a.id===id)?{...draft,appearanceId:id}:draft;}
export function updateName(draft,name){return {...draft,name:Array.from(String(name??'').replace(/[\u0000-\u001f\u007f]/g,'')).slice(0,24).join('')};}
export const updateAppearance=(draft,key,value)=>({...draft,appearance:setAppearanceOption(draft.appearance,key,value)});
export const stageAfterClass=draft=>draft.classId==='elemental'?'element':'identity';
export const stageBeforeAppearance=draft=>draft.classId==='elemental'?'element':'class';
export function canContinue(draft,stage){
 if(stage==='welcome')return true;
 if(stage==='appearance')return validConfig(draft.appearance);
 if(stage==='class')return Boolean(currentClass(draft));
 if(stage==='element')return draft.classId==='elemental'&&Boolean(currentElement(draft));
 if(stage==='identity')return Boolean(currentClass(draft)&&
   (draft.classId!=='elemental'||currentElement(draft))&&validConfig(draft.appearance)&&draft.name.trim().length>=2);
 return false;
}
// This is for review only; not a serialization format or game save.
export function reviewDraft(draft){
 if(!canContinue(draft,'identity'))return null;
 return {...draft,name:draft.name.trim(),preview:true};
}
