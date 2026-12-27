// Independent draft choices. This is a proposed visual configuration, not a
// game ability profile, anthropometric simulation or save format.
export const BODY_TYPES=[{id:'male',name:'Rapaz'},{id:'female',name:'Moça'}];
export const SKIN_TONES=[
 {id:'fair',name:'Clara',swatch:'#e5bf9f'},{id:'olive',name:'Oliva',swatch:'#c89570'},
 {id:'brown',name:'Morena',swatch:'#aa7651'},{id:'deep',name:'Escura',swatch:'#5d3b27'}
];
export const HAIR_STYLES=[
 {id:'short',name:'Curto'},{id:'textured-short',name:'Curto texturizado'},{id:'buzz',name:'Raspado'},
 {id:'afro',name:'Crespo'},{id:'bob',name:'Chanel'},{id:'side-bob',name:'Chanel lateral'},
 {id:'long',name:'Longo'},{id:'ponytail',name:'Rabo de cavalo'},{id:'braid',name:'Trança'},
 {id:'cornrows',name:'Tranças rentes'},{id:'box-braids',name:'Box braids'}
];
export const HAIR_COLORS=[
 {id:'black',name:'Preto',swatch:'#251e1c'},{id:'brown',name:'Castanho',swatch:'#6b452d'},
 {id:'blond',name:'Loiro',swatch:'#caa45e'},{id:'redhead',name:'Ruivo',swatch:'#ab603c'}
];
export const BUILDS=[{id:'slender',name:'Magro'},{id:'average',name:'Médio'},{id:'full',name:'Robusto'}];
export const HEIGHTS=[{id:'short',name:'Baixo'},{id:'average',name:'Médio'},{id:'tall',name:'Alto'}];
export const OPTIONS=Object.freeze({bodyType:BODY_TYPES,skinToneId:SKIN_TONES,hairStyleId:HAIR_STYLES,hairColorId:HAIR_COLORS,buildId:BUILDS,heightId:HEIGHTS});
export const DEFAULT_CONFIG=Object.freeze({bodyType:'male',skinToneId:'olive',hairStyleId:'short',hairColorId:'brown',buildId:'average',heightId:'average',glasses:false});
export function setAppearanceOption(config,key,value){
 if(key==='glasses')return typeof value==='boolean'?{...config,glasses:value}:config;
 if(!OPTIONS[key]?.some(a=>a.id===value))return config;
 return {...config,[key]:value};
}
export function validConfig(config){return Boolean(config&&typeof config.glasses==='boolean'&&Object.entries(OPTIONS).every(([key,list])=>list.some(item=>item.id===config[key])));}
export function describeOption(key,value){return key==='glasses'?(value?'Com óculos':'Sem óculos'):OPTIONS[key]?.find(item=>item.id===value)?.name??'';}
// These point only at the pre-existing visual reference render closest to
// the chosen skin/hair colour. They do NOT display arbitrary combinations.
export function referenceId(config){
 const family=config.skinToneId==='deep'?'black':config.hairColorId==='redhead'?'redhead':config.hairColorId==='blond'?'blond':'light_brown';
 return config.bodyType+'_'+family;
}
