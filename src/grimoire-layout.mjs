import {PLAYER_PROFILES,profileCanCast} from './player-profiles.mjs?v=approved-20261227-01';
export const GRIMOIRE_SHORTCUTS=Object.freeze(['a-max','ha-di','hi-nehm','l-mun',null,'hah-ri','ha-tep',null,'khefa','horus-avatar']);
export const GRIMOIRE_SPECIAL=Object.freeze({
 'ha-di':{id:'ha-di',name:'HA-DI (Rádi)',short:'Repelir',cost:30,color:0xffd36a,blurb:'Marca um ponto próximo para repelir o alvo. Atalho alternativo G.'},
 ndah:{id:'ndah',name:'N’DAH',short:'Proteger',cost:18,color:0xf5ca70,blurb:'Escudo frontal curto. Atalho alternativo Q.'},
 khefa:{id:'khefa',name:'KHEFA',short:'Punhos de Hórus',cost:25,color:0xffbd6b,blurb:'Envolve as duas mãos em punhos dourados por 12 segundos. Ataque forte com F; mãos livres.'},
 'horus-avatar':{id:'horus-avatar',name:'AVATAR DE HÓRUS',short:'Manifestar',cost:40,color:0xffd071,blurb:'O avatar de combate envolve Carter. Atalho alternativo H.'}
});
export function grimoireEntries(words,profile=PLAYER_PROFILES.carter,registeredSpecialties=[]){
 const map=new Map([...words.concat(registeredSpecialties).map(w=>[w.id,profile.id!=='carter'&&w.id==='l-mun'?{...w,blurb:'Oculta '+profile.shortName+' por até 10 segundos; atacar desfaz o véu.'}:w]),...Object.entries(GRIMOIRE_SPECIAL)]);
 const numberedIds=GRIMOIRE_SHORTCUTS.slice();
 const specialties=(profile.specialtySpells??[]).filter(id=>map.has(id)&&profileCanCast(profile,id));
 for(const i of [4,7,8,9])if(specialties.length&&(!numberedIds[i]||!profileCanCast(profile,numberedIds[i])))numberedIds[i]=specialties.shift();
 const numbered=numberedIds.map((id,i)=>{
  const shortcut=String((i+1)%10),section=i<5?'Base compartilhada':'Especialidades de '+profile.shortName;
  return id&&map.has(id)&&profileCanCast(profile,id) ? {...map.get(id),shortcut,section} : {
   id:null,shortcut,section,reserved:true,name:'Reservado',blurb:'Nenhum feitiço atribuído.',color:0x918874
  };
 });
 const others=[...map.values()].filter(w=>!numberedIds.includes(w.id)&&w.id!=='ha-wi'&&profileCanCast(profile,w.id));
 return [...numbered,...others.map(w=>({...w,section:'Outras palavras'}))];
}
