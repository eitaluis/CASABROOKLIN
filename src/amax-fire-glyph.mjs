// Gardiner Q7 / U+132AE: a brazier with a flame, a historical fire sign
// (not an attested spelling of the fictional A’MAX): https://thotsignlist.org/mysign?id=5228.
// Outline from Noto Sans Egyptian Hieroglyphs; see licenses/NOTO-EGYPTIAN-Q7-OFL.txt.
const OUTLINE='M350 -219 405 -90Q397 -85 390.0 -77.5Q383 -70 377 -62L251 -117V101L381 44Q383 47 385.5 50.0Q388 53 390 55Q379 78 369.0 111.5Q359 145 359 191Q359 209 362.5 250.5Q366 292 372.0 348.5Q378 405 385.5 467.0Q393 529 400.5 588.5Q408 648 415.0 696.0Q422 744 426 771Q425 807 412.5 836.5Q400 866 372.5 884.0Q345 902 297 902Q239 902 202.5 875.5Q166 849 146.5 808.5Q127 768 120.0 724.5Q113 681 113 646Q113 620 117.5 572.5Q122 525 127 471Q137 378 146.5 261.0Q156 144 156 28Q156 -27 142.5 -69.0Q129 -111 108.0 -142.5Q87 -174 63 -201L49 -188Q71 -163 91.0 -133.0Q111 -103 124.0 -64.0Q137 -25 137 28Q137 144 127.5 260.0Q118 376 108 469Q102 526 98.0 572.0Q94 618 94 646Q94 676 98.5 712.5Q103 749 115.5 786.0Q128 823 150.5 854.0Q173 885 209.0 903.5Q245 922 297 922Q353 922 385.0 901.0Q417 880 431.0 845.5Q445 811 446 769Q461 717 476.5 648.5Q492 580 506.0 507.0Q520 434 531.5 368.0Q543 302 549.5 254.0Q556 206 556 189Q556 153 549.0 122.5Q542 92 524 58Q527 55 530.0 51.5Q533 48 536 44L667 101V-117L539 -62Q529 -78 512 -90L567 -219ZM406 68Q430 84 458 84Q487 84 509 69Q525 99 530.5 127.5Q536 156 536 189Q536 205 530.5 247.0Q525 289 515.0 348.0Q505 407 492.5 473.0Q480 539 466.0 604.0Q452 669 438 723Q432 680 424.0 619.0Q416 558 408.0 491.5Q400 425 393.0 363.5Q386 302 382.0 256.0Q378 210 378 191Q378 150 387.0 119.5Q396 89 406 68ZM271 -87 369 -45Q363 -28 363 -11Q363 11 372 27L271 71ZM647 -87V71L545 27Q554 11 554 -11Q554 -29 548 -44ZM458 -87Q490 -87 512.0 -64.5Q534 -42 534 -11Q534 21 512.0 42.5Q490 64 458 64Q427 64 405.0 42.5Q383 21 383 -11Q383 -42 405.0 -64.5Q427 -87 458 -87ZM380 -200H538L495 -99Q478 -106 458 -106Q438 -106 423 -99Z';
export function createAmaxContactGlyphTexture(T){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');if(!ctx||typeof Path2D!=='function')return null;
  const path=new Path2D(OUTLINE),s=.079;
  ctx.setTransform(s,0,0,-s,64-358*s,64+351.5*s);ctx.fillStyle='#fff';
  ctx.shadowColor='#ff5d38';ctx.shadowBlur=8;ctx.fill(path);ctx.shadowBlur=0;ctx.fill(path);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
}
export function createAmaxFireGlyph({THREE:T,scene}){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
  const ctx=canvas.getContext('2d');
  if(!ctx||typeof Path2D!=='function')return {present(){},hide(){}};
  const path=new Path2D(OUTLINE),s=.158;
  ctx.setTransform(s,0,0,-s,128-358*s,128+351.5*s);
  ctx.fillStyle='#fff5bf';ctx.shadowColor='#f88e21';ctx.shadowBlur=19;
  ctx.fill(path);ctx.shadowBlur=5;ctx.fill(path);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const material=new T.SpriteMaterial({map:tex,transparent:true,depthTest:true,depthWrite:false,
    blending:T.AdditiveBlending,opacity:0,toneMapped:false});
  const glyph=new T.Sprite(material);glyph.name='A’MAX · hieróglifo de fogo Q7';glyph.renderOrder=13;
  glyph.visible=false;scene.add(glyph);
  const smooth=T.MathUtils.smoothstep;
  return {
    present(pose,palm,forward){
      const {elapsed:t,release}=pose;
      const progress=smooth(t,.085,.26);
      if(!progress||t>=release){this.hide();return;}
      material.opacity=.95*progress;
      glyph.position.copy(palm).addScaledVector(forward,.255).addScaledVector(glyph.up,.13);
      glyph.scale.setScalar(.40+.13*progress);
      glyph.visible=true;
    },
    hide(){glyph.visible=false;material.opacity=0;}
  };
}
