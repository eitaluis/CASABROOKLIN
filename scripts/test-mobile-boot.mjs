import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const source=html.match(/<script id="brooklynBootstrap">([\s\S]*?)<\/script>/)[1];
assert.ok(Number(html.match(/#loading\{[^}]*z-index:(\d+)/)[1]) >
    Number(readFileSync(new URL('../menu/menu.css',import.meta.url),'utf8').match(/#startscreen\.bk-approval:not\(\.hidden\)\{[^}]*z-index:(\d+)/)[1]));
assert.match(main,/if\(appleTouch\)\{startIOSDock\(\);\}/);
assert.match(main,/if\(next\.done\)\{[\s\S]*?finishEntry\(\);/);
assert.ok(main.lastIndexOf('magicSystem.prepare(renderer)') > main.lastIndexOf("dataset.appReady = 'true'"));
for (const code of ['BROOKLYN_WEBGL_UNAVAILABLE','MODULE_LOAD',null]) {
  const createNode=()=>({listener:null, addEventListener(_,fn){this.listener=fn;}});
  const enter=createNode(),retry=createNode(),message=createNode();
  const classes=new Set(['done']),panel={classList:{remove(name){classes.delete(name);}}};
  const nodes={enter,loading:panel,loadingMessage:message,bootRetry:retry};
  retry.hidden=true;
  let reloads=0, imports=0, watchdog;
  const context={
    document:{documentElement:{dataset:{}},getElementById:id=>nodes[id]},
    navigator:{userAgent:'Desktop'}, window:{}, console:{error(){}},location:{reload(){reloads++;}},
    requestAnimationFrame(fn){queueMicrotask(fn);},
    setTimeout(fn){watchdog=fn;return 1;},clearTimeout(){},
    importGame:async ()=>{
      imports++;
      if(code) throw Object.assign(new Error('test error'),{code});
      // Simulate pending load, exercise the 25s recovery handler.
      watchdog();
    }
  };
  runInNewContext(source.replace(/import\('\.\/src\/main\.js\?v=[\w.-]+'\)/,'importGame()'),context);
  const event={preventDefault(){},isTrusted:false};
  await enter.listener(event);assert.equal(imports,0,'No selected actor must not load 3D');
  context.window.__brooklynSelectedActor='carter';
  const entry=enter.listener(event);
  assert.equal(enter.disabled,true);
  assert.ok(!classes.has('done'));
  await enter.listener(event);
  await entry;
  assert.equal(imports,1);
  assert.equal(retry.hidden,false);
  assert.match(message.textContent,code==='BROOKLYN_WEBGL_UNAVAILABLE'?/cena 3D/:code?/Não foi possível/:/demorando/);
  retry.listener();
  assert.equal(reloads,1);
}
console.log('Mobile entry: overlay, duplicate taps, timeout and recovery tested.');
