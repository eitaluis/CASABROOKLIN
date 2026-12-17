// See assets/audio/CREDITS.md for source, attribution and modifications.
export const AUDIO_ASSETS=Object.freeze(Object.fromEntries([
 'music-house','music-training','music-flight','bed-dock','bed-house','bed-flight','bed-library','bed-training',
 'step-wood','step-wood-alt','step-stone','step-metal','door-wood','door-close','door-slide','latch','page','amax-conjure','amax-release','amax-impact',
 'spell-conjure','spell-release','spell-impact','clay-contact','shabti-break','melee-punch-contact','melee-kick-contact','nearby-murmur','lmun-whoosh','khufu-greet','khufu-call','khufu-land'
].map(id=>[id,id+'.m4a'+((id==='khufu-greet'||id==='khufu-call')?'?v=papio-ursinus-20261217':id==='amax-conjure'?'?v=ember-breath-01':id.startsWith('music-')?'?v=cinematic-20261217d':'')])));
