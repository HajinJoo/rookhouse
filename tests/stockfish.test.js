import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {parseInfo,whiteScore,centipawns,scoreText,positionCommand,sanLine,gradeMove,StockfishSession} from '../src/stockfish.js';
test('UCI evaluations are interpreted from White’s perspective, including mate scores',()=>{
 const parsed=parseInfo('info depth 14 score cp -180 nodes 200 pv e7e5 g1f3');
 assert.deepEqual(parsed,{type:'cp',value:-180,depth:14,pv:['e7e5','g1f3']});
 assert.equal(whiteScore(parsed,'b').value,180);
 assert.equal(parseInfo('info depth 12 score cp 20 lowerbound pv e2e4'),null);
 assert.equal(scoreText({type:'cp',value:-125}),'−1.25');
 assert.ok(centipawns({type:'mate',value:3})>900);
 assert.equal(scoreText({type:'mate',value:-1,terminal:'mate'}),'Black mates');
});
test('position commands preserve the actual played line and SAN conversion',()=>{
 const c=new Chess();c.move('e4');c.move('e5');
 assert.ok(positionCommand(c).endsWith('moves e2e4 e7e5'));
 assert.deepEqual(sanLine(c.fen(),['g1f3','b8c6']),['Nf3','Nc6']);
});
test('engine choices do not get marked as errors due to evaluation drift',()=>{
 const c=new Chess(),move=c.move('e4'),score=value=>({type:'cp',value});
 assert.deepEqual(gradeMove({bestMove:'e2e4',score:score(22)},{score:score(-100)},move,null),{label:'Best',loss:0});
 assert.deepEqual(gradeMove({bestMove:'d2d4',score:score(40)},{score:score(-240)},move,null),{label:'Blunder',loss:280});
});
test('worker sends UCI handshake and search; abort cancels the worker',async()=>{
 const controller=new AbortController(),commands=[];
 let worker={postMessage(command){commands.push(command);queueMicrotask(()=>{
  const send=text=>worker.onmessage({data:text});
  if(command==='uci')send('uciok');if(command==='isready')send('readyok');
  if(command.startsWith('go '))send('info depth 12 score cp 31 pv e2e4 e7e5\nbestmove e2e4');
 })},terminate(){worker.terminated=true;}};
 const engine=new StockfishSession('lite',{signal:controller.signal,workerFactory:()=>worker});
 await engine.ready();
 const out=await engine.search(new Chess());
 assert.equal(out.bestMove,'e2e4');assert.equal(out.score.value,31);
 assert.ok(commands.some(c=>c.startsWith('position fen ')));
 controller.abort();assert.equal(worker.terminated,true);
 await assert.rejects(engine.search(new Chess()),{name:'AbortError'});
});
