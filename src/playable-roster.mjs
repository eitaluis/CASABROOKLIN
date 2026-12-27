import {PLAYER_PROFILES,hasResidentAppearance} from './player-profiles.mjs?v=approved-20261227-01';
// One world identity per named playable. This map is world scheduling, not
// an alternate appearance/catalog. Only profiles with an approved appearance
// may emit a resident, and the current player ID is excluded at the source.
export const PLAYABLE_RESIDENT_DUTIES=Object.freeze({
 carter:Object.freeze({age:'teen',homeZone:'hall',firstActivity:'listen',routine:Object.freeze([0,44,145,65]),home:Object.freeze([-6.8,13.175,8.9]),yaw:-.65}),
 sadie:Object.freeze({age:'teen',homeZone:'library',firstActivity:'read',routine:Object.freeze([0,150,55,48]),home:Object.freeze([6.8,-17.4,4.8]),yaw:Math.PI}),
 alyssa:Object.freeze({age:'teen',homeZone:'training',firstActivity:'observe',routine:Object.freeze([0,45,40,135]),home:Object.freeze([-19.15,16.875,5.6]),yaw:-Math.PI/2}),
 amos:Object.freeze({age:'adult',homeZone:'hall',firstActivity:'listen',routine:Object.freeze([0,62,150,52]),home:Object.freeze([-7.9,13.175,9.55]),yaw:-.65})
});
export function playableResidents(activeId,profiles=PLAYER_PROFILES,{includePending=false}={}){
 const residents=[];
 for(const [id,duty] of Object.entries(PLAYABLE_RESIDENT_DUTIES)){
  if(id===activeId)continue;
  const profile=profiles[id];if(!profile)continue;
  const ready=hasResidentAppearance(profile);
  if(!ready&&!includePending)continue;
  residents.push({id,profile,duty,ready,name:profile.name});
 }
 return residents;
}
export function playableResidentImportSpec(entry){
 const {profile,ready}=entry;if(!ready)return null;
 return {profileId:profile.id,absoluteSource:profile.source,createSource:profile.residentSourceKind==='carter-runtime',height:profile.id==='carter'?1.512:profile.id==='sadie'?1.632:profile.height||1.7,
   roaming:true,castWardrobe:true,exactIdentity:true,nativeClips:profile.id==='sadie',profile};
}
