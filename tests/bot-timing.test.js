import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {getBot} from '../src/bots.js';
import {thinkTime,ponderDecision,usePlan} from '../src/bot-timing.js';
import {ponderReply} from '../src/bot-ponder.js';
import {analyzeBot} from '../src/bot-search.js';

const bot=getBot('mythic');
const time=(extra={},random=()=>.5)=>thinkTime({bot,remaining:180000,...extra},random);

test('time allocation reacts to a book, forced reply, loss, surprise and clock pressure',()=>{
 const normal=time();
 assert.ok(time({book:true}).waitMs<normal.waitMs);
 assert.ok(time({legalCount:1}).waitMs<normal.waitMs);
 assert.ok(time({advantage:-650}).waitMs>normal.waitMs);
 assert.ok(time({unexpected:true}).waitMs>normal.waitMs);
 assert.ok(time({remaining:3000}).waitMs<normal.waitMs);
 assert.ok(time({remaining:3000}).effort<normal.effort);
 assert.ok(time({increment:4}).waitMs>=normal.waitMs);
 // In a severe scramble the chosen delay can exceed remaining time.
 assert.ok(time({remaining:180,advantage:-600},()=>0).waitMs>180);
});

test('normal play is varied and long pauses are situational, not universal',()=>{
 let seed=8;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const moves=Array.from({length:500},()=>time({remaining:600000,captures:1},random).waitMs);
 assert.ok(new Set(moves).size>100);
 assert.ok(moves.filter(n=>n>=5000).length<50);
 assert.ok(moves.every(n=>n>=130&&n<=7300));
});

test('pondering is situational and only occasionally commits to a risky premove',()=>{
 assert.equal(ponderDecision({bot,remaining:60000,advantage:0},()=>0),null);
 assert.equal(ponderDecision({bot:getBot('sprout'),remaining:60000,advantage:800},()=>0),null);
 assert.deepEqual(ponderDecision({bot,remaining:60000,advantage:800},()=>0),{committed:true});
 assert.deepEqual(ponderDecision({bot,remaining:60000,advantage:800},()=>.2),{committed:false});
 assert.ok(ponderDecision({bot,remaining:2500,advantage:0},()=>.2));
});

test('a predicted reply is calculated from the anticipated position and remains legal',()=>{
 const c=new Chess('4k3/8/8/8/2q5/8/8/4K3 w - - 0 1');
 const plan=ponderReply({fen:c.fen(),bot,ms:650});
 assert.ok(plan);
 const expected=new Chess(plan.expected);
 assert.equal(expected.turn(),'b');
 const match=usePlan(plan,expected.fen(),expected.moves({verbose:true}));
 assert.equal(match.match,true);
 expected.move(match.move);
 const others=c.moves({verbose:true}).map(m=>{const game=new Chess(c.fen());game.move(m);return game;}).filter(game=>game.fen()!==plan.expected);
 for(const game of others){
  const legal=game.moves({verbose:true});
  assert.equal(usePlan(plan,game.fen(),legal),null);
  const risky=usePlan({...plan,committed:true},game.fen(),legal);
  if(risky){assert.equal(risky.match,false);assert.doesNotThrow(()=>game.move(risky.move));}
 }
 assert.equal(usePlan({...plan,committed:true},'different',[]),null);
 assert.equal(c.turn(),'w');
});

test('reduced thinking budget reduces the search ceiling in time trouble',()=>{
 const c=new Chess();
 const normal=analyzeBot({fen:c.fen(),bot,ms:0});
 const rushed=analyzeBot({fen:c.fen(),bot,ms:0,effort:.2});
 assert.ok(rushed.profile.nodes<normal.profile.nodes);
 assert.ok(rushed.profile.depth<normal.profile.depth);
});
