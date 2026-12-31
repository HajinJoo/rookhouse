import test from 'node:test';
import assert from 'node:assert/strict';
import {archiveRoute,privatePath,readPractice,writePractice,practiceRecords,replayChess,variantReplay} from '../src/match-archive.js';
import {newVariantRoom,startVariantRoom,roomMove,roomResign} from '../src/variant-rooms.js';
import {legalMoves} from '../src/custom-variants.js';
const id='a'.repeat(24),id2='b'.repeat(24);
function storage(){const m=new Map();return {get length(){return m.size},key:i=>Array.from(m.keys())[i],getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};}
test('private match records require the same account and storage device',()=>{
 const store=storage(),other=storage();
 const r={id,owner:'alpha',kind:'chess',result:null,moves:['e4']};
 assert.equal(writePractice(store,r),true);
 assert.deepEqual(readPractice(store,id,'alpha').moves,['e4']);
 assert.equal(readPractice(store,id,'beta'),null);
 assert.equal(readPractice(store,id,null),null);
 assert.equal(readPractice(other,id,'alpha'),null);
 assert.equal(writePractice(store,{...r,owner:'beta'}),false);
 assert.equal(practiceRecords(store,'beta').length,0);
 assert.equal(writePractice(store,{...r,result:'white'}),true);
 assert.equal(writePractice(store,r),false);
 assert.equal(readPractice(store,id,'alpha').result,'white');
});
test('distinct private URLs and finished review routes',()=>{
 assert.deepEqual(archiveRoute(privatePath(id)),{kind:'practice',id,review:false});
 assert.deepEqual(archiveRoute(privatePath(id,true)),{kind:'practice',id,review:true});
 assert.deepEqual(archiveRoute('/review/game/'+id2),{kind:'game',id:id2,review:true});
 assert.equal(archiveRoute('/practice/invalid'),null);
});
test('normal chess retains move history and laser moves retain every position',()=>{
 const {board,rows}=replayChess(['e4','e5','Nf3','Nc6']);
 assert.equal(board.history().length,4);
 assert.equal(rows.length,4);
 const laser=replayChess(['e4','e5','⚡e4xe5','Nc6']);
 assert.equal(laser.board.get('e5'),undefined);
 assert.equal(laser.rows.length,4);
 assert.equal(laser.rows[0].san,'e4');
});
for(const variant of ['960','crazyhouse','atomic','horde','racing','antichess','fourplayer','bughouse']){
 test(variant+' archive restores randomized or fixed initial position and legal moves',()=>{
  const room=newVariantRoom(variant,Array.from({length:['fourplayer','bughouse'].includes(variant)?4:2},(_,i)=>'p'+i),10,0,id,1000);
  room.accepted=[...room.players];startVariantRoom(room,1000);
  for(let i=0;i<3&&room.status==='running';i++){
   const b=room.position.boards[0],move=legalMoves(b)[0];
   if(!move)break;
   roomMove(room,0,move,b.turn,1001+i);
  }
  if(room.status==='running')roomResign(room,0,1100);
  const saved=JSON.parse(JSON.stringify(room)),frames=variantReplay(saved);
  assert.ok(frames);
  assert.equal(frames.length,room.position.log.length+1);
  assert.deepEqual(frames[0].boards,room.initialPosition.boards);
  assert.deepEqual(frames.at(-1).boards,room.position.boards);
 });
}
test('a second tab cannot overwrite a newer match revision',()=>{
 const store=storage(),r={id,owner:null,kind:'chess',result:null,moves:[]};
 assert.ok(writePractice(store,r));
 const stale=readPractice(store,id,null);
 r.moves.push('e4');assert.ok(writePractice(store,r));
 stale.moves.push('d4');assert.equal(writePractice(store,stale),false);
 assert.deepEqual(readPractice(store,id,null).moves,['e4']);
});
test('review cache binds to exact moves, owner, match and browser',async()=>{
 const {readReviewCache,writeReviewCache}=await import('../src/match-archive.js');
 const store=storage(),moves=['e4'],result={initial:{type:'cp',value:0},engine:'Stockfish 19',rows:[{san:'e4'}]};
 assert.ok(writeReviewCache(store,'alpha','practice',id,moves,result));
 assert.deepEqual(readReviewCache(store,'alpha','practice',id,moves),result);
 assert.equal(readReviewCache(store,'beta','practice',id,moves),null);
 assert.equal(readReviewCache(store,'alpha','practice',id,['d4']),null);
 assert.equal(readReviewCache(storage(),'alpha','practice',id,moves),null);
});
