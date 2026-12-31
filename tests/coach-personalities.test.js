import test from 'node:test';
import assert from 'node:assert/strict';
import {coachProfiles,coachProfile,coachVoice,coachChoiceKey} from '../src/coach-personalities.js';
import {BOTS} from '../src/bots.js';
test('all selectable coaches have unique identities and existing artwork identities',()=>{
 assert.equal(new Set(coachProfiles.map(p=>p.id)).size,coachProfiles.length);
 for(const p of coachProfiles)assert.ok(BOTS.some(b=>b.id===p.id));
 assert.equal(coachProfile('unknown').id,'iris');
});
test('each personality preserves the same engine explanation and has distinct delivery',()=>{
 const fact='After Nf3, the engine suggests d5.';
 for(const context of ['why','summary','better','reply','lesson','retry']){
  const messages=coachProfiles.map(p=>coachVoice(p.id,fact,{context,grade:'Blunder'}));
  assert.ok(messages.every(m=>m.endsWith(fact)));
  assert.equal(new Set(messages).size,coachProfiles.length);
 }
 assert.match(coachVoice('mythic',fact,{grade:'Best'}),/^Brilliant!/);
 assert.notEqual(coachVoice('iris',fact,{grade:'Best'}),coachVoice('iris',fact,{grade:'Blunder'}));
});
test('coach preferences are browser-local and account scoped',()=>{
 assert.notEqual(coachChoiceKey('one'),coachChoiceKey('two'));
 assert.notEqual(coachChoiceKey('one'),coachChoiceKey());
});
