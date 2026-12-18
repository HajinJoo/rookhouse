import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, getLesson, lessonPosition, nextLessonMove, commonLessonPrefix, predictionPoints, describeExplorationMove } from '../src/lessons.js';

test('every lesson variation is legal and every move has position-specific teaching text',()=>{
 assert.equal(LESSONS.length,14);
 assert.equal(LESSONS.reduce((n,l)=>n+l.variations.length,0),27);
 for(const lesson of LESSONS){
  for(const [index,variation] of lesson.variations.entries()){
   let exercises=0;
   for(let cursor=0;cursor<variation.steps.length;cursor++){
    const position=lessonPosition(lesson,index,cursor);
    const step=nextLessonMove(lesson,index,cursor,position);
    assert.equal(step.move.san,variation.steps[cursor].san);
    assert.ok(step.why.length>15);
    if(step.exercise){assert.equal(step.move.color,lesson.side);assert.ok(step.prompt);exercises++;}
    assert.doesNotThrow(()=>position.move(step.move));
   }
   const end=lessonPosition(lesson,index,variation.steps.length);
   assert.equal(nextLessonMove(lesson,index,variation.steps.length,end),null);
   assert.ok(exercises>0,lesson.id+' '+variation.name+' needs an exercise');
  }
 }
});
test('branching rewinds to the common position, then legally explores either response',()=>{
 const lesson=getLesson('queens-gambit');
 assert.equal(commonLessonPrefix(lesson,0,1),3);
 for(let a=0;a<lesson.variations.length;a++)for(let b=0;b<lesson.variations.length;b++){
  const shared=commonLessonPrefix(lesson,a,b);
  assert.equal(lessonPosition(lesson,a,shared).fen(),lessonPosition(lesson,b,shared).fen());
 }
 assert.equal(nextLessonMove(lesson,0,3,lessonPosition(lesson,0,3)).san,'e6');
 assert.equal(nextLessonMove(lesson,1,3,lessonPosition(lesson,1,3)).san,'dxc4');
});
test('orange prediction geometry follows knight L shapes and flipped board orientation',()=>{
 assert.deepEqual(predictionPoints({from:'g1',to:'f3',piece:'n'}),[[650,750],[650,550],[550,550]]);
 assert.deepEqual(predictionPoints({from:'g1',to:'f3',piece:'n'},true),[[150,50],[150,250],[250,250]]);
 assert.deepEqual(predictionPoints({from:'e2',to:'e4',piece:'p'}),[[450,650],[450,450]]);
});
test('free exploration descriptions are based on the actual move, including capture and check',()=>{
 assert.match(describeExplorationMove({san:'Nxf7+',piece:'n',captured:'p',to:'f7',flags:'c'}),/captures the pawn on f7 and gives check/);
 assert.match(describeExplorationMove({san:'O-O',flags:'k'}),/king and rook/);
 assert.match(describeExplorationMove({san:'Qh7#',flags:'n'}),/checkmate/);
});
