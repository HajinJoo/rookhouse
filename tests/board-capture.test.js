import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {customMove,newCustomGame} from '../src/custom-variants.js';
import {publishBotWatch} from '../src/bot-watch.js';
import {BOTS} from '../src/bots.js';
test('custom-board en passant tracks the actual victim square for capture animations',()=>{
  const game=newCustomGame('bughouse');
  for(const [from,to] of [[52,36],[8,16],[36,28],[11,27],[28,19]])customMove(game,0,{from,to});
  assert.equal(game.boards[0].last.capture,true);
  assert.equal(game.boards[0].last.captureSquare,27);
  assert.equal(game.boards[0].cells[27],null);
  const me={name:'host'},state={botWatches:{}};
  publishBotWatch(state,me,{id:'a'.repeat(24),variant:'bughouse',position:game,clocks:[300000,300000,300000,300000],started:true},BOTS);
  assert.equal(state.botWatches.host.position.boards[0].last.captureSquare,27);
});
test('standard spectator snapshots retain validated capture squares',()=>{
  const c=new Chess();
  for(const san of ['e4','a6','e5','d5','exd6'])c.move(san);
  const me={name:'host'},state={botWatches:{}};
  const watch={id:'b'.repeat(24),variant:'standard',fen:c.fen(),last:{from:'e5',to:'d6',capture:true,captureSquare:'d5'},botId:'mythic',botSide:'b',clocks:[300000,300000],started:true};
  publishBotWatch(state,me,watch,BOTS);
  assert.equal(state.botWatches.host.last.captureSquare,'d5');
  publishBotWatch(state,me,{...watch,last:{...watch.last,captureSquare:'invalid'}},BOTS);
  assert.equal(state.botWatches.host.last.captureSquare,null);
});
