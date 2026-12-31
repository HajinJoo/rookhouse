import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {legalLine,moveIdea,explainMove,collectCoach,emptyCoach,coachPracticeMove,recordCoachAttempt} from '../src/coach.js';
const cp=(value,pv)=>({type:'cp',value,pv,depth:16});
test('legal lines stop before an illegal move',()=>{
 assert.deepEqual(legalLine(new Chess().fen(),['e2e4','e7e5','e1e8','g1f3']).map(m=>m.san),['e4','e5']);
});
test('coach identifies a fork and only mentions captures in a legal continuation',()=>{
 const b=new Chess('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1');
 const line=legalLine(b.fen(),['b5c7','e8d7','c7a8']);
 assert.equal(line.length,3);
 const idea=moveIdea(line[0],line);
 assert.equal(idea.kind,'fork');assert.match(idea.text,/king on e8/);assert.match(idea.text,/rook on a8/);assert.match(idea.text,/Nxa8/);
});
test('coach detects checkmate, castling, and material loss with engine evidence',()=>{
 const b=new Chess();for(const m of ['f3','e5','g4'])b.move(m);
 assert.equal(moveIdea(b.move('Qh4#')).kind,'mate');
 const castle=new Chess('4k3/8/8/8/8/8/8/4K2R w K - 0 1');
 assert.equal(moveIdea(castle.move('O-O')).kind,'king');
 const pos=new Chess('4k3/8/8/3q4/8/3Q4/8/4K3 w - - 0 1');
 const m=pos.move('Qe3+');
 const good={bestMove:'d3d5',score:cp(900,['d3d5'])};
 const bad={bestMove:'d5e6',score:cp(-400,['d5e6'])};
 const out=explainMove(m,good,bad,{label:'Blunder',loss:1300});
 assert.equal(out.best,'Qxd5');assert.equal(out.bestSAN,'Qxd5');assert.equal(out.fen,m.before);assert.equal(out.played,m.san);
});
test('mistaken move with loss of material is explained from the legal reply',()=>{
 const b=new Chess('4k3/8/8/3q4/8/3Q4/8/4K3 w - - 0 1');
 const m=b.move('Qd2');
 const out=explainMove(m,{bestMove:'d3d5',score:cp(900,['d3d5'])},{bestMove:'d5d2',score:cp(-900,['d5d2','e1d2'])},{label:'Blunder',loss:1800});
 // The queen can recapture, so don't claim a net material loss from this line.
 assert.doesNotMatch(out.why,/loses material overall/);
 assert.match(out.why,/Qxd2/);
});
test('training records only the requested side, deduplicates reviews, and persists solve status',()=>{
 const q={topic:'fork',fen:new Chess().fen(),bestMove:'e2e4',best:'e4',played:'d4',color:'w',loss:300};
 const rows=[{label:'Blunder',coach:q},{label:'Mistake',coach:{...q,color:'b',topic:'mate'}},{label:'Best',coach:q}];
 const profile=collectCoach(emptyCoach(),rows,'game1','w',10);
 assert.equal(profile.items.length,1);assert.deepEqual(profile.counts,{fork:1});
 assert.deepEqual(collectCoach(profile,rows,'game1','w',20),profile);
 const item=profile.items[0],board=new Chess(item.fen);
 assert.equal(coachPracticeMove(item,board.move('d4')),false);board.undo();
 assert.equal(coachPracticeMove(item,board.move('e4')),true);
 const updated=recordCoachAttempt(profile,item.id,true);assert.equal(updated.items[0].solved,true);
 assert.equal(recordCoachAttempt(updated,item.id,false).items[0].solved,true);
});
