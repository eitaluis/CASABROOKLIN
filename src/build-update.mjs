// Read the same main.js pin used by the boot import. No separate version
// string to drift and never run executable code from the fetched HTML.
export const readBuild = source =>
  String(source ?? '').match(/\bimport\s*\(\s*['"](?:\.\/)?src\/main\.js\?v=([\w.-]+)['"]\s*\)/i)?.[1] ?? '';

export function shortBuildId(pin) {
  let hash=0x811c9dc5;
  for(const ch of pin)hash=Math.imul(hash ^ ch.charCodeAt(0),0x01000193);
  return (hash>>>0).toString(36).toUpperCase().padStart(6,'0').slice(-6);
}

export function formatBuild(pin) {
  if(!pin)return 'Versão indisponível';
  const parts=pin.match(/^(.*?)-(\d{4})(\d{2})(\d{2})([a-z0-9.-]*)$/i);
  if(!parts)return 'Versão · '+shortBuildId(pin);
  const [,name,year,month,day]=parts;
  const label=name==='brooklyn-east-river-sky-b' ? 'Céu B' :
    name.includes('williamsburg') ? 'Williamsburg' :
      name.replace(/^brooklyn-/, '').replaceAll('-', ' ');
  return `Versão ${day}/${month}/${year} · ${label} · ${shortBuildId(pin)}`;
}

export function freshURL(href, stamp, forCheck=false) {
  const url=new URL(forCheck?'./':href,href);
  if(forCheck)url.search='';
  url.searchParams.set('atualizar',String(stamp));
  return url;
}

function install() {
  const start=document.getElementById('startscreen');
  const label=document.getElementById('buildLabel'), button=document.getElementById('buildCheck');
  const message=document.getElementById('buildMessage'), resume=document.getElementById('buildResume');
  if(!start||!label||!button||!message||!resume)return;
  const installed=readBuild(document.getElementById('brooklynBootstrap')?.textContent);
  label.textContent=formatBuild(installed);
  label.title=installed;
  if(!installed){button.disabled=true;return;}
  const inGame=()=>start.classList.contains('hidden');
  const standalone=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
  let available='', busy=false, hiddenSince=0, last=0;
  function render() {
    resume.hidden=!inGame()||!available;
    button.textContent=available?'Reabrir com atualização':'Buscar atualização';
    button.disabled=busy;
  }
  function reopen() {
    if(!available)return;
    // Explicit confirmation is required even on the entry screen. Never
    // auto-reload a resumed game or remove local data.
    if(confirm('Reabrir com a atualização? Isso volta à tela inicial e encerra a sessão em andamento. Os dados locais não serão apagados.')){
      location.replace(freshURL(location.href,Date.now()).href);
    }
  }
  async function check(manual=false) {
    if(busy||(!manual&&Date.now()-last<90000))return;
    last=Date.now();
    busy=true;render();
    if(manual)message.textContent='Verificando a versão publicada…';
    const aborter=new AbortController();
    const timeout=setTimeout(()=>aborter.abort(),6500);
    try{
      const response=await fetch(freshURL(location.href,last,true),{cache:'no-store',signal:aborter.signal});
      if(!response.ok)throw new Error('Version check unavailable');
      const published=readBuild(await response.text());
      if(!published)throw new Error('Version pin unavailable');
      available=published!==installed?published:'';
      message.textContent=available ? formatBuild(available)+' disponível.' :
        manual ? 'Você já está na versão publicada.' : '';
    }catch{
      if(manual)message.textContent='Não foi possível verificar agora. Tente novamente quando a conexão voltar.';
    }finally{clearTimeout(timeout);busy=false;render();}
  }
  button.addEventListener('click',()=>available?reopen():void check(true));
  resume.addEventListener('click',reopen);
  new MutationObserver(render).observe(start,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){hiddenSince=Date.now();return;}
    if(hiddenSince&&Date.now()-hiddenSince>=4000&&standalone())void check();
    hiddenSince=0;
  });
  window.addEventListener('pageshow',event=>{if(event.persisted&&standalone())void check();});
  render();
}
if(typeof document!=='undefined')install();
