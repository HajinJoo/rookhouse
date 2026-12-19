import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { LESSONS } from '../src/lessons.js';
import { challenges } from '../src/challenges.js';
import { LEARNING_UNITS, learningPath, checkpointIndices, variationCount } from '../src/learning-path.js';

test('the curriculum includes every existing lesson exactly once and four unique checkpoints',()=>{
 const lessonIds=LEARNING_UNITS.flatMap(u=>u.lessons);
 assert.deepEqual([...lessonIds].sort(),LESSONS.map(l=>l.id).sort());
 assert.equal(new Set(lessonIds).size,LESSONS.length);
 assert.equal(new Set(LEARNING_UNITS.map(u=>u.id)).size,4);
 assert.equal(learningPath().total,18);
});
test('a first completed variation unlocks the next course and a passed checkpoint unlocks the next unit',()=>{
 const empty=learningPath();
 assert.equal(empty.next.id,'italian');
 assert.equal(empty.units[0].nodes[1].state,'locked');
 const partial=learningPath({italian:[0]});
 assert.equal(partial.next.id,'london');
 assert.equal(partial.units[0].nodes[0].state,'complete');
 const lessons={italian:[0],london:[1],scotch:[0]};
 assert.equal(learningPath(lessons).next.type,'checkpoint');
 assert.equal(learningPath(lessons).units[1].nodes[0].state,'locked');
 const passed=learningPath(lessons,['foundations']);
 assert.equal(passed.completed,4);
 assert.equal(passed.next.id,'queens-gambit');
 assert.equal(passed.units[0].completed,4);
});
test('previously completed library variations count without accidentally unlocking skipped steps',()=>{
 const later=learningPath({'alien-gambit':[0],italian:[-1,99,'0']});
 assert.equal(later.completed,1);
 assert.equal(later.next.id,'italian');
 assert.equal(later.units.at(-1).nodes.at(-2).state,'complete');
 assert.equal(later.units.at(-1).nodes.at(-1).state,'locked');
 assert.equal(variationCount({italian:[0,0,1,99],'alien-gambit':[0]}),3);
});
test('all twelve checkpoint puzzles have legal solutions and mate objectives actually checkmate',()=>{
 const ids=[];
 for(const u of LEARNING_UNITS){
  const indexes=checkpointIndices(u.id);
  assert.equal(indexes.length,u.puzzles.length);
  for(const index of indexes){
   const q=challenges[index],c=new Chess(q.fen);
   assert.ok(c.move({from:q.solution.slice(0,2),to:q.solution.slice(2,4),promotion:q.solution[4]}));
   if(q.category==='mate')assert.ok(c.isCheckmate(),q.id);
   ids.push(q.id);
  }
 }
 assert.equal(new Set(ids).size,12);
});
