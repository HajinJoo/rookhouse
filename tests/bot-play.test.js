import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {BOTS,getBot,createBotSession} from '../src/bots.js';
import {openingMove,openingProfile,openingLines} from '../src/bot-openings.js';
import {analyzeBot} from '../src/bot-search.js';
import {profileFor,selectCandidate} from '../src/bot-profiles.js';
import {newCustomGame,botMove,legalMoves,customModes} from '../src/custom-variants.js';

const analyze=(id,c,extra={})=>analyzeBot({bot:getBot(id),fen:c.fen(),ms:Infinity,...extra});
const san=(c,m)=>new Chess(c.fen()).move(m).san;

test('all personalities have playable repertoires and legal off-book moves',()=>{
  const c=new Chess();
  c.move('a3');
  const names=new Set(openingLines.map(l=>l.name));
  for(const bot of BOTS){
    assert.ok(openingProfile(bot).preferred.every(name=>names.has(name)),bot.id);
    const r=analyze(bot.id,c,{ms:0});
    assert.equal(r.completed,1);
    const move=selectCandidate(r.choices,bot,r.profile,()=>.4,1,createBotSession());
    assert.ok(san(c,move),bot.id);
  }
});

test('novices favor different pieces without rolling for a blunder',()=>{
  const c=new Chess();
  assert.equal(c.get(analyze('sprout',c).choices[0].from).type,'p');
  assert.equal(c.get(analyze('milo',c).choices[0].from).type,'n');
});

test('a greedy queen capture stops looking good once recaptures are considered',()=>{
  const c=new Chess('4k3/8/2p5/3p4/8/8/8/3QK3 w - - 0 1');
  assert.equal(san(c,analyze('sprout',c).choices[0]),'Qxd5');
  assert.notEqual(san(c,analyze('cora',c).choices[0]),'Qxd5');
  assert.notEqual(san(c,analyze('iris',c).choices[0]),'Qxd5');
});

test('Mythic sees a quiet mate in two and every reply loses',()=>{
  const c=new Chess('7k/8/5K2/8/8/1R6/8/8 w - - 0 1');
  const r=analyze('mythic',c);
  assert.equal(r.choices[0].score,99997);
  assert.equal(c.move(r.choices[0]).san,'Kf7');
  assert.ok(c.moves().length);
  for(const reply of c.moves()){
    c.move(reply);
    assert.ok(c.moves().some(m=>m.endsWith('#')));
    c.undo();
  }
});

test('checkmate, stalemate, promotion and variant wins use the actual rules',()=>{
  const c=new Chess();
  for(const m of ['f3','e5','g4'])c.move(m);
  assert.equal(san(c,analyze('iris',c).choices[0]),'Qh4#');
  c.move('Qh4#');
  assert.deepEqual(analyze('iris',c).choices,[]);
  assert.deepEqual(analyze('iris',new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')).choices,[]);
  const promo=new Chess('7k/P7/8/8/8/8/8/4K3 w - - 0 1');
  assert.equal(analyze('iris',promo).choices[0].promotion,'q');
  const hill=new Chess('7k/8/8/8/8/4K3/8/8 w - - 0 1');
  const win=analyze('iris',hill,{variant:'hill'}).choices[0];
  assert.ok(['d4','e4'].includes(win.to));
  assert.equal(win.score,99999);
  const three=new Chess('7k/8/8/8/8/8/R7/4K3 w - - 0 1');
  const check=analyze('iris',three,{variant:'threecheck',checks:{w:2,b:0}}).choices[0];
  assert.equal(check.score,99999);
  assert.match(san(three,check),/\+$/);
});

test('adaptive players vary search effort, special personas keep their rules',()=>{
  for(const id of ['echo','orbit']){
    const bot=getBot(id);
    assert.ok(profileFor(bot,-300).depth>profileFor(bot).depth);
    assert.ok(profileFor(bot,300).nodes<profileFor(bot).nodes);
  }
  const c=new Chess(),session=createBotSession(()=>0);
  for(const [i,s] of 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 h6 Nxf7'.split(' ').entries()){
    if(i%2===0)assert.equal(openingMove(getBot('mythic'),c,session).san,s);
    c.move(s);
  }
  const options=[{score:45},{score:-310}];
  const pick=(id,ply)=>selectCandidate(options,getBot(id),profileFor(getBot(id)),()=>0,ply,session);
  assert.equal(pick('ziathegoat',3),options[0]);
  assert.equal(pick('ziathegoat',8),options[1]);
  session.turns=4;
  assert.equal(pick('gxldennnn',12),options[1]);
  assert.equal(session.blunders,1);
});

test('custom variant moves remain legal and do not mutate the board',()=>{
  for(const id of customModes){
    const game=newCustomGame(id,()=>.4),before=JSON.stringify(game);
    const move=botMove(game,0,()=>0,getBot('iris'),createBotSession());
    assert.ok(legalMoves(game.boards[0]).some(m=>JSON.stringify(m)===JSON.stringify(move)),id);
    assert.equal(JSON.stringify(game),before);
  }
});
