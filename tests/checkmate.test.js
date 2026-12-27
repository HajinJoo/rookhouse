import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {mateMarkers,mateMarkup} from '../src/checkmate.js';

function mate(moves){
  const game=new Chess();
  for(const san of moves)game.move(san);
  assert.ok(game.isCheckmate());
  return game;
}

test('the winning king gets the crown, including after a flip',()=>{
  const game=mate(['f3','e5','g4','Qh4#']);
  for(const flip of [false,true]){
    const marks=mateMarkers(game,flip,null);
    const winner=marks.find(m=>m.winner);
    assert.equal(winner.square,'e8');
    assert.equal(winner.x,flip?43.75:56.25);
    assert.equal(winner.y,flip?93.75:6.25);
    assert.equal(winner.below,!flip);
    assert.equal(marks.find(m=>!m.winner).square,'e1');
  }
});

test('a white mating capture uses the same badges for live and settled positions',()=>{
  const game=mate(['e4','e5','Bc4','Nc6','Qh5','Nf6','Qxf7#']);
  const live=mateMarkup(game,false,null,true);
  const settled=mateMarkup(new Chess(game.fen()),false,null,false);
  assert.match(live,/Checkmate. White wins/);
  assert.match(live,/defeated [^"]*" data-king="e8"/);
  assert.match(live,/mate-stage playing/);
  assert.doesNotMatch(settled,/playing/);
  assert.match(settled,/victor [^"]*" data-king="e1"/);
});

test('angled board badges follow the kings when the board flips',()=>{
  const game=mate(['f3','e5','g4','Qh4#']);
  const winner=flip=>mateMarkers(game,flip,'wood-wood').find(m=>m.winner);
  assert.equal(winner(false).x,75);
  assert.equal(winner(true).x,25);
  assert.ok(winner(false).y<winner(true).y);
});
