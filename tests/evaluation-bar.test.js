import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluationBar} from '../src/evaluation-bar.js';
const score=value=>({type:'cp',value});
test('centipawn evaluators are signed, balanced, monotonic and bounded',()=>{
 const equal=evaluationBar(score(0)),positive=evaluationBar(score(50)),negative=evaluationBar(score(-82));
 assert.equal(equal.bottom,50);assert.equal(equal.text,'0.00');
 assert.ok(positive.bottom>50);assert.equal(positive.text,'+0.50');
 assert.ok(negative.bottom<50);assert.equal(negative.text,'−0.82');
 assert.ok(evaluationBar(score(100000)).bottom<=100);assert.ok(evaluationBar(score(-100000)).bottom>=0);
});
test('board flip swaps the fill but retains White perspective signs',()=>{
 const w=evaluationBar(score(50)),b=evaluationBar(score(50),true);
 assert.equal(w.bottom+b.bottom,100);assert.equal(w.text,b.text);assert.notEqual(w.labelBottom,b.labelBottom);
});
test('forced mate saturates the winning side, terminal mate is M0, unknown is not a score',()=>{
 assert.equal(evaluationBar({type:'mate',value:1}).text,'+M1');
 assert.equal(evaluationBar({type:'mate',value:-3}).bottom,0);
 assert.equal(evaluationBar({type:'mate',value:-3},true).bottom,100);
 assert.equal(evaluationBar({type:'mate',value:-1,terminal:'mate'}).text,'−M0');
 assert.equal(evaluationBar(null).text,'…');assert.equal(evaluationBar(null).valid,false);
});
