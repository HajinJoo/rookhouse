import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {previewQueue,knightElbow} from '../src/premoves.js';
import {saveQueue,ownQueues,playQueuedReply} from '../src/online-premoves.js';

const moves=(...paths)=>paths.map(path=>({from:path.slice(0,2),to:path.slice(2)}));
function match(){
  const state={},position=new Chess();
  const game={id:'game',moves:[],variant:'standard',white:'alice',black:'bob',increment:0,blackMs:5000,whiteMs:5000};
  const queue=(...paths)=>saveQueue(state,game,'bob',position,game.moves.length,moves(...paths));
  const white=move=>{
    game.moves.push(position.move(move).san);
    playQueuedReply(state,game,position,(_,g,result)=>g.result=result);
  };
  return {state,game,position,queue,white};
}

test('five chained previews leave the real game untouched and a sixth is rejected',()=>{
  const {position,queue,state}=match();
  const path=['g8f6','f6e4','e4c5','c5a4','a4b6'];
  queue(...path);
  const view=previewQueue(position,'b',state.premoves.game.steps);
  assert.equal(view.get('b6').type,'n');
  assert.equal(view.get('g8'),null);
  assert.equal(view.tiles.size,6);
  assert.equal(position.get('g8').type,'n');
  assert.throws(()=>queue(...path,'b6d5'));
  assert.throws(()=>queue('g8g7'));
  assert.throws(()=>queue('a2a3'));
  assert.throws(()=>queue('z9h6'));
});
test('only the owner sees a queue, one reply per turn, 100 ms then increment',()=>{
  const {game,queue,state,white}=match();
  game.increment=1;
  queue('e7e5','g8f6','f8c5','d7d6','e8g8');
  assert.deepEqual(ownQueues(state,'alice'),{});
  assert.deepEqual(ownQueues(state,'watcher'),{});
  assert.equal(ownQueues(state,'bob').game.steps.length,5);
  for(const [i,m] of ['e4','Nf3','Bc4','d3','O-O'].entries()){
    white(m);
    assert.equal(game.moves.length,2*(i+1));
    assert.equal(game.blackMs,5000+900*(i+1));
  }
  assert.equal(game.moves.at(-1),'O-O');
  assert.deepEqual(ownQueues(state,'bob'),{});
});
test('a check invalidating the first reply cancels the entire queue for free',()=>{
  const {game,queue,white,state}=match();
  queue('d7d5','g8f6');white('e4');white('Bb5+');
  assert.equal(game.moves.length,3);assert.equal(game.blackMs,4900);
  assert.deepEqual(ownQueues(state,'bob'),{});
});
test('a captured knight cannot play and cancellation and stale edits are safe',()=>{
  const {game,queue,white,state,position}=match();
  queue('g8f6');queue();assert.deepEqual(ownQueues(state,'bob'),{});
  queue('g8f6','f6g4','g4h6');white('e4');white('Qf3');white('Qxg4');
  assert.equal(game.moves.length,5);
  assert.throws(()=>saveQueue(state,game,'bob',position,0,moves('a7a5')));
  assert.throws(()=>saveQueue(state,game,'other',position,3,moves('a7a5')));
});
test('a premove cannot earn an increment after the clock expires',()=>{
  const {game,queue,white}=match();game.blackMs=100;game.increment=10;
  queue('e7e5');white('e4');
  assert.equal(game.result,'white');assert.equal(game.blackMs,0);assert.equal(game.moves.length,1);
});
test('an anticipated pawn capture executes only if legal',()=>{
  const {queue,white,game}=match();
  queue('e7e5','e5d4');white('e4');white('d4');
  assert.equal(game.moves.at(-1),'exd4');
});
test('all eight knight predictions bend after the longer leg',()=>{
  for(const to of ['c6','e6','c2','e2','b3','b5','f3','f5']){
    const pivot=knightElbow('d4',to);
    assert.equal(pivot,'ce'.includes(to[0])?'d'+to[1]:to[0]+'4');
  }
  for(const to of ['d8','a1','d5','g3'])assert.equal(knightElbow('d4',to),null);
});
