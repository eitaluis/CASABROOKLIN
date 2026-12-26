// The selected visible actor and the actor-neutral arena slot ("carter") are
// separate concepts. Do not use Carter's source as a fallback for Sadie.
const staffChoices=(choices)=>Object.freeze(choices.map(choice=>Object.freeze(choice)));
export const PLAYER_PROFILES=Object.freeze({
 carter:Object.freeze({id:'carter',name:'Carter Kane',shortName:'Carter',ready:true,source:null,portrait:'carter-game.jpg',
  attachCarterAccessories:true,sharedMotion:true,horusAvatar:true,horusFists:true,staffEquipmentReady:true,
  birdForm:'falcon',birdReady:true,staffSummon:'leopard',staffSummonReady:true,staffSummonChoices:staffChoices([{id:'leopard',label:'Leopardo',ready:true}]),waxGuardian:true}),
 sadie:Object.freeze({id:'sadie',name:'Sadie Kane',shortName:'Sadie',ready:true,source:'../assets/models/sadie/sadie-kane-compact.glb?v=sadie-native-01',sourceKind:'native-glb',portrait:'sadie-game.jpg',
  attachCarterAccessories:false,sharedMotion:true,horusAvatar:false,horusFists:false,staffEquipmentReady:true,staffModel:Object.freeze({source:'../assets/models/sadie/sadie-white-staff-preview.glb?v=sadie-white-staff-01',name:'SadieWhiteWoodenStaff',description:'Cajado branco de madeira da Sadie',grip:Object.freeze([.002167,.91,.002993]),tip:Object.freeze([0,1.972813,-.011])}),
  birdForm:'kite',birdReady:true,staffSummon:'giant-kite',staffSummonReady:true,staffSummonChoices:staffChoices([{id:'giant-kite',label:'Milhafre',ready:true}]),waxGuardian:false})
});
export function playerProfile(id){return Object.hasOwn(PLAYER_PROFILES,id)?PLAYER_PROFILES[id]:null;}
export function isPlayableProfile(profile){return Boolean(profile?.ready&&(profile.id==='carter'||typeof profile.source==='string'&&profile.source.trim()));}
export function selectedPlayer(id='carter'){
 const profile=playerProfile(id);
 if(!isPlayableProfile(profile))throw new Error('A aparência aprovada deste mago ainda não está disponível.');
 return profile;
}
export function profileCanCast(profile,id){
 if(id==='horus-avatar')return Boolean(profile?.horusAvatar);
 if(id==='khefa')return Boolean(profile?.horusFists);
 return Boolean(profile);
}
// Future grimoire selections use these IDs; a model alone does not unlock
// the choice until the independently validated summon behavior is ready.
export function profileStaffChoice(profile,id){
 return profile?.staffSummonChoices?.find(choice=>choice.id===id)??null;
}
export function profileItemAction(profile,equipped,selected=profile?.staffSummon){
 if(equipped==='staff'){
  const choice=profileStaffChoice(profile,selected);
  if(choice)return {kind:choice.id,label:choice.label,ready:Boolean(choice.ready&&profile.staffSummonReady)};
  if(profile?.id==='sadie')return {kind:'staff-form-pending',label:'Invocar',ready:false};
  return null;
 }
 if(equipped==='wax_lump'&&profile?.waxGuardian)return {kind:'guardian',label:'Guardião',ready:true};
 return null;
}
