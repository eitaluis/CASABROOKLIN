// Bounded, one-shot network prefetch for original local GLBs/animation JSON.
// It never decodes a model or uploads a GPU texture in the background.
export function createFlightAssetBuffer(url,{fetcher=globalThis.fetch?.bind(globalThis),timeoutMs=90000,now=()=>globalThis.performance?.now?.()??Date.now()}={}){
 let bytes=null,pending=null,disposed=false,controller=null;
 let metrics={requests:0,bytes:0,fetchMs:null,reused:false,prefetched:false,state:'idle'};
 function fetchBytes(){
  if(disposed)return Promise.reject(new Error('Flight asset disposed'));
  if(bytes)return Promise.resolve(bytes);
  if(pending)return pending;
  if(!fetcher)return Promise.reject(new Error('Flight asset fetch unavailable'));
  const start=now();controller=new AbortController();const signal=controller.signal;
  const timer=setTimeout(()=>controller?.abort(),timeoutMs);
  metrics={...metrics,requests:metrics.requests+1,state:'fetching',reused:false,prefetched:false};
  pending=Promise.resolve().then(async()=>{
   const response=await fetcher(url,{signal,cache:'default'});
   if(!response.ok)throw Error('Flight asset HTTP '+response.status);
   const data=await response.arrayBuffer();
   if(disposed||signal.aborted)throw Error('Flight asset cancelled');
   bytes=data;metrics={...metrics,bytes:data.byteLength,fetchMs:now()-start,state:'buffered'};
   return bytes;
  }).catch(error=>{if(!disposed)metrics={...metrics,state:'error',fetchMs:now()-start};throw error;})
    .finally(()=>{clearTimeout(timer);pending=null;controller=null;});
  return pending;
 }
 async function prefetch(){
  if(disposed)return false;
  try{await fetchBytes();if(bytes)metrics.prefetched=true;return true;}catch{return false;}
 }
 async function take(){
  if(disposed)throw Error('Flight asset disposed');
  const buffered=Boolean(bytes),inFlight=Boolean(pending);
  const data=await fetchBytes();if(disposed)throw Error('Flight asset disposed');
  bytes=null;metrics={...metrics,state:'consumed',reused:buffered||inFlight};
  return data;
 }
 function dispose(){disposed=true;controller?.abort();bytes=null;metrics.state='disposed';}
 return {prefetch,take,dispose,status:()=>({...metrics,bufferedBytes:bytes?.byteLength??0})};
}
// Parsing is serialized across these two optional flight models; network
// transfers and existing game loading stay independent. GPU textures are
// still initialized normally when the actual creature is first rendered.
let parseTail=Promise.resolve();
export function parseFlightAsset(task){
 const result=parseTail.then(task);parseTail=result.catch(()=>{});return result;
}
