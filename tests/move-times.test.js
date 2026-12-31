import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {clockElapsed,chargeClockMove,recordMoveTime,humanMoveTimes,formatMoveTime,moveTimeWidth} from '../src/move-times.js';
import {saveQueue,playQueuedReply} from '../src/online-premoves.js';
import {PREMOVE_MS} from '../src/premoves.js';
import {newVariantRoom,startVariantRoom,roomMove} from '../src/variant-rooms.js';

test('clock use is in milliseconds, excludes increment, and clamps the initial grace period',()=>{
 const g={moves:[],whiteMs:60000,blackMs:60000,increment:3};
 assert.equal(clockElapsed(1700,1200),0);
 assert.equal(chargeClockMove(g,'white',2800),true);
 g.moves.push('e4');
 assert.equal(chargeClockMove(g,'black',6400),true);
 g.moves.push('e5');
 assert.deepEqual(g.moveTimes,[2800,6400]);
 assert.equal(g.whiteMs,60200);assert.equal(g.blackMs,56600);
 assert.equal(chargeClockMove(g,'white',60200),false);
 assert.equal(g.moveTimes.length,2);
});
test('legacy missing plies remain unknown, JSON archives roundtrip, bot matches hidden',()=>{
 const g={moves:['e4','e5']};
 recordMoveTime(g,2,2500);
 recordMoveTime(g,3,0);
 assert.deepEqual(g.moveTimes,[null,null,2500,0]);
 assert.deepEqual(humanMoveTimes(JSON.parse(JSON.stringify(g)),4,true),{times:[null,null,2500,0],max:2500});
 assert.equal(humanMoveTimes(g,4,false),null);
 assert.equal(humanMoveTimes({},4,true),null);
 assert.equal(humanMoveTimes({moveTimes:[null]},1,true),null);
 assert.equal(formatMoveTime(null),'—');
 assert.equal(formatMoveTime(0),'0.0s');
 assert.equal(formatMoveTime(30),'<0.1s');
 assert.equal(formatMoveTime(2800),'2.8s');
 assert.equal(moveTimeWidth(2500,5000),50);
});
test('executed premoves record their real clock charge; canceled or flagged replies do not',()=>{
 const state={},position=new Chess(),g={id:'game',moves:[],white:'alice',black:'bob',increment:2,whiteMs:10000,blackMs:10000,variant:'standard'};
 saveQueue(state,g,'bob',position,0,[{from:'e7',to:'e5'}]);
 chargeClockMove(g,'white',1250);g.moves.push(position.move('e4').san);
 playQueuedReply(state,g,position,()=>{});
 assert.deepEqual(g.moveTimes,[1250,PREMOVE_MS]);
 assert.equal(g.blackMs,12000-PREMOVE_MS);
 // New match with a flagged premove
 const short={...g,moves:[],moveTimes:[],blackMs:PREMOVE_MS},fresh=new Chess();
 saveQueue(state,short,'bob',fresh,0,[{from:'e7',to:'e5'}]);
 chargeClockMove(short,'white',10);short.moves.push(fresh.move('e4').san);
 playQueuedReply(state,short,fresh,(_,game,result)=>game.result=result);
 assert.deepEqual(short.moveTimes,[10]);assert.equal(short.result,'white');
});
test('variant clocks track separate boards and hide bot timing',()=>{
 const room=newVariantRoom('bughouse',['a','b','c','d'],1,2,'room',1000);room.accepted=[...room.players];startVariantRoom(room,1000);
 roomMove(room,0,{from:52,to:36},0,2500);
 roomMove(room,1,{from:51,to:35},2,4000);
 roomMove(room,0,{from:12,to:28},1,4500);
 assert.deepEqual(room.moveTimes,[1500,3000,2000]);
 const bot=newVariantRoom('bughouse',['a','b','c','d'],1,0,'bot',1000);bot.accepted=[...bot.players];bot.botMode=true;startVariantRoom(bot,1000);
 roomMove(bot,0,{from:52,to:36},0,2000);
 assert.deepEqual(bot.moveTimes,[]);
});
