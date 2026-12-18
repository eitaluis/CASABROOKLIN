import assert from 'node:assert/strict';
import {createConversationAudio} from '../src/combat-audio.mjs';
import {canSocialGesture,readSocialGesture,sampleSocialGesture} from '../src/social-personal-motion.mjs';
const maya={name:'Maya',age:'adult',activity:'sit',seatPartner:'Samir',x:0,y:.46,z:0,seatFloorY:0};
const samir={name:'Samir',age:'teen',activity:'sit',seatPartner:'Maya',x:.7,y:.46,z:0,seatFloorY:0};
const sounds=[],turns=[],audio=createConversationAudio((...x)=>sounds.push(x),x=>turns.push(x));
assert(!audio('hall',[maya,samir],{x:0,y:0,z:0},1));
assert(audio('hall',[maya,samir],{x:0,y:0,z:0},2));assert.deepEqual(turns[0],{room:'hall',speaker:'Maya',listener:'Samir',start:2,duration:2.4});
assert.equal(sounds[0][0],'murmur');
for(const [n,mode,asset] of [[maya,'seat','sitting_talking_loop'],[samir,'listen','yes'],[{...maya,activity:'talk'},'stand','idle_talking_loop']]){
 const get=t=>readSocialGesture(n,turns[0],t,'hall');
 assert.equal(get(2.81).mode,mode);
 const a=[],b=[];assert.equal(sampleSocialGesture(get(2.81),a),asset);sampleSocialGesture(get(3.41),b);assert(a.some((v,i)=>Math.abs(v-b[i])>.010),mode);
 assert.equal(get(4.40),null);
}
for(const activity of ['read','walk','run','spar','cast-practice'])assert(!canSocialGesture({...maya,activity}));
assert(!canSocialGesture({...maya,exhibition:true}));
assert(!canSocialGesture({...maya,age:'shabti'}));
assert.equal(readSocialGesture(maya,turns[0],3,'library'),null);
console.log('Actual nearby speaker/listener turn plus native seated/standing/listener samples passed; active duties are protected.');
