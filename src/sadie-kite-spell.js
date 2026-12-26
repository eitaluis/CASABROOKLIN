import {createCarterFalconSpell} from './carter-falcon-spell.js?v=sadie-generic-flight-label-20261226';
import {KITE_ASSET} from './staff-giant-kite.js?v=sadie-kite-companion-20261226';
// Same licensed authored flight curves and approved controls, natural-scale
// raptor shell. Distinct from the independent 4.6m staff companion.
export const SADIE_KITE_NATURAL_SCALE=.76;
export function createSadieKiteSpell(options){
 return createCarterFalconSpell({...options,assetUrl:options.assetUrl??KITE_ASSET.href,actorLabel:'Sadie',birdLabel:'milhafre',
  birdScale:SADIE_KITE_NATURAL_SCALE,dudeconPreview:options.dudeconPreview??true,dudeconFullBody:false});
}
