import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewMovePairs,reviewMoveIndex} from '../src/review-moves.js';

test('full turns preserve chronological ply indices and algebraic notation',()=>{
 const pairs=reviewMovePairs(['e4','e5','O-O','Nxf2+','e8=Q#'].map(san=>({san,loss:95})));
 assert.deepEqual(pairs.map(p=>[p.number,p.white.index,p.white.san,p.black?.index,p.black?.san]),[
  [1,0,'e4',1,'e5'],[2,2,'O-O',3,'Nxf2+'],[3,4,'e8=Q#',undefined,undefined]
 ]);
 assert.equal(pairs[2].black,null);
 assert.equal(pairs[0].white.color,'White');
 assert.equal(pairs[0].black.color,'Black');
 assert.equal('loss' in pairs[0].white,false);
});
test('empty and complete game histories have the correct row count',()=>{
 assert.deepEqual(reviewMovePairs([]),[]);
 assert.equal(reviewMovePairs([{san:'e4'},{san:'e5'}]).length,1);
});
test('review navigation includes the starting position and stops at the last move',()=>{
 assert.equal(reviewMoveIndex(-2,5),-1);
 assert.equal(reviewMoveIndex(2,5),2);
 assert.equal(reviewMoveIndex(5,5),4);
 assert.equal(reviewMoveIndex(0,0),-1);
});

test('figurine notation preserves pawn moves, capture, castling and promotion',async()=>{
 const {reviewNotation,reviewPiecePaths}=await import('../src/review-moves.js');
 for(const san of ['e4','exd5','e8=Q+','O-O','O-O-O'])assert.deepEqual(reviewNotation(san),{piece:null,text:san});
 for(const [san,piece,text] of [['Nf6','N','f6'],['Nbd2','N','bd2'],['R1xe7+','R','1xe7+'],['Bxc4','B','xc4'],['Qh7#','Q','h7#'],['Kf2','K','f2']]){
  assert.deepEqual(reviewNotation(san),{piece,text});
  assert.ok(reviewPiecePaths[piece]);
 }
});
