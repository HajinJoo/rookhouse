import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewSummary,reviewTrend,reviewMoveAt,gradeInfo} from '../src/review-summary.js';
import {Chess} from 'chess.js';
test('counts and estimated accuracy are independent for White and Black',()=>{
 const s=reviewSummary([{loss:0,label:'Best'},{loss:500,label:'Blunder'},{loss:50,label:'Inaccuracy'}]);
 assert.equal(s.white.moves,2);assert.equal(s.black.moves,1);
 assert.equal(s.white.counts.best,1);assert.equal(s.black.counts.blunder,1);
 assert.equal(s.white.accuracy,88.9);assert.equal(s.black.accuracy,8.2);
 assert.equal(reviewSummary([]).white.accuracy,null);
 assert.equal(reviewSummary([{label:'Good'}]).white.accuracy,null);
 assert.equal(gradeInfo('Book'),null);
});
test('trend uses the starting evaluation, White perspective, mate extremes and actual ply indices',()=>{
 const points=reviewTrend([{score:{type:'cp',value:100},label:'Best'},{score:{type:'mate',value:-2},label:'Blunder'}],{type:'cp',value:0});
 assert.deepEqual(points.map(x=>x.index),[-1,0,1]);assert.equal(points[0].y,50);assert.ok(points[1].y<50);assert.equal(points[2].y,100);
 assert.equal(points[2].grade.id,'blunder');assert.deepEqual(reviewTrend([{}],{type:'cp',value:0}),[]);
});
test('move highlights use the exact before position and preserve castling, SAN and destination',()=>{
 const b=new Chess(),initial=b.fen(),rows=['e4','e5','Nf3'].map(san=>{b.move(san);return {san,fen:b.fen()};});
 assert.equal(reviewMoveAt(rows,-1,initial),null);
 assert.equal(reviewMoveAt(rows,0,initial).from,'e2');
 assert.equal(reviewMoveAt(rows,2,initial).to,'f3');
});
