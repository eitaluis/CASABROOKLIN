import test from "node:test";
import assert from "node:assert/strict";
import {createResidentStudy,scrollPoint} from "../src/resident-expression.mjs";

test("Mina reads, briefly notices, responds and continues the same line",()=>{
 const study=createResidentStudy();
 const step=(t,distance=4,active=true)=>study.update(t,{active,distance,look:.55});
 let t=0;let cue;
 const run=(seconds,distance)=>{for(let i=0;i<seconds*30;i++)cue=step(t+=1/30,distance);return cue;};
 assert.equal(run(1,4).mode,"read");
 assert.equal(run(.35,1.2).mode,"notice");
 assert.equal(run(1.2,1.2).mode,"read","without a conversation, she goes back to the text even when Carter remains");
 const at=cue.studyTime;
 assert.match(study.speak(),/sinais com o dedo, Carter/);
 assert.equal(run(.25,1.1).mode,"notice");
 const answer=run(.75,1.1);
 assert.equal(answer.mode,"reply");
 assert(answer.gesture>.6&&answer.look>.25);
 assert.equal(answer.studyTime,at,"tracing place does not advance under the conversation");
 assert.equal(run(2.25,1.1).mode,"return");
 assert.equal(run(.85,1.1).mode,"read");
 assert(cue.studyTime>at);
 assert.equal(step(t+200,999,false),null);
 assert.equal(step(t+210,7,true).mode,"read","room exit does not leave a stuck talking pose");
});
test("finger targets use the tilted visible parchment plane",()=>{
 const a=scrollPoint(.65,.81,0,0),b=scrollPoint(.65,.81,0,.08);
 assert(Math.abs((b[2]-a[2])/(b[1]-a[1])-Math.tan(-.65))<1e-12);
});
