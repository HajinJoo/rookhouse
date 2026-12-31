import {Chess} from 'chess.js';
import {newCustomGame,customMove,clone} from './custom-variants.js';

const prefix='rook-match-v1:';
export const validMatchId=id=>typeof id==='string'&&/^[a-f0-9]{24}$/.test(id);
export const privatePath=(id,finished=false)=>finished?'/review/practice/'+id:'/practice/'+id;
export const matchReviewPath=(kind,id)=>'/review/'+kind+'/'+id;
export function archiveRoute(path){
 let m=path.match(/^\/practice\/([a-f0-9]{24})\/?$/);
 if(m)return {kind:'practice',id:m[1],review:false};
 m=path.match(/^\/review\/(practice|game|variant)\/([a-f0-9]{24})\/?$/);
 return m?{kind:m[1],id:m[2],review:true}:null;
}
export function readPractice(storage,id,owner){
 if(!validMatchId(id))return null;
 try{
  const record=JSON.parse(storage.getItem(prefix+id)||'null');
  return record?.version===1&&record.id===id&&record.owner===owner&&['chess','variant'].includes(record.kind)?record:null;
 }catch{return null;}
}
export function writePractice(storage,record){
 if(!validMatchId(record.id))return false;
 try{
  const key=prefix+record.id,old=storage.getItem(key);
  if(old){
   const before=JSON.parse(old);
   if(before.owner!==record.owner||before.kind!==record.kind||before.result&&!record.result||
      (before.revision||0)!==(record.revision||0))return false;
  }
  const snapshot={...record,version:1,revision:record.revision||0};
  // Don't burn a revision on UI-only redraws with identical match data.
  if(old===JSON.stringify(snapshot))return true;
  snapshot.revision++;
  storage.setItem(key,JSON.stringify(snapshot));
  record.revision=snapshot.revision;
  return true;
 }catch{return false;}
}
export function practiceRecords(storage,owner){
 const items=[];
 try{for(let i=0;i<storage.length;i++){const key=storage.key(i);if(!key?.startsWith(prefix))continue;const item=readPractice(storage,key.slice(prefix.length),owner);if(item)items.push(item);}}catch{}
 return items;
}
// Normal SAN and the site's laser-capture notation may coexist in one match.
export function replayChess(moves){
 let board=new Chess();
 const rows=[];
 for(const san of moves){
  if(typeof san!=='string')throw Error('Invalid move record');
  const laser=/^⚡([a-h][1-8])x([a-h][1-8])$/.exec(san);
  if(laser){
   const turn=board.turn(),pawn=board.get(laser[1]),victim=board.get(laser[2]);
   if(pawn?.type!=='p'||pawn.color!==turn||!victim||victim.color===turn||['k','r'].includes(victim.type))throw Error('Invalid laser record');
   board.remove(laser[2]);
   const parts=board.fen().split(' ');parts[1]=turn==='w'?'b':'w';parts[3]='-';parts[4]='0';
   if(turn==='b')parts[5]=String(Number(parts[5])+1);
   board=new Chess(parts.join(' '));
  }else board.move(san);
  rows.push({san,fen:board.fen()});
 }
 return {board,rows};
}
// The initial snapshot is required for randomized Chess960. All other variant
// starting boards are deterministic, so older completed rooms can be replayed.
export function variantReplay(room){
 const log=room.position.log||[];
 if(!room.initialPosition&&room.variant==='960')return null;
 try{
  const position=clone(room.initialPosition||newCustomGame(room.variant));
  position.result=null;position.log=[];
  const frames=[clone(position)];
  for(const m of log){
   const input={to:m.to,...(m.drop?{drop:m.drop}:{from:m.from}),...(m.promotion?{promotion:m.promotion}:{})};
   customMove(position,m.board,input);
   frames.push(clone(position));
  }
  const last=frames.at(-1);
  if(JSON.stringify(last.boards)!==JSON.stringify(room.position.boards))return null;
  return frames;
 }catch{return null;}
}

// Analysis is a disposable cache; never delete or overwrite game records to
// make room for it. Move logs remain the source of truth for rebuilding reviews.
const cachePrefix='rook-review-v1:';
const cacheKey=(owner,kind,id)=>cachePrefix+JSON.stringify([owner,kind,id]);
export function readReviewCache(storage,owner,kind,id,moves){
 if(!validMatchId(id))return null;
 try{
  const value=JSON.parse(storage.getItem(cacheKey(owner,kind,id))||'null');
  if(value?.moves?.length!==moves.length||value.moves.some((m,i)=>m!==moves[i])||
     value.result?.rows?.length!==moves.length||!value.result.initial||!value.result.engine)return null;
  return value.result;
 }catch{return null;}
}
export function writeReviewCache(storage,owner,kind,id,moves,result){
 if(!validMatchId(id)||result?.rows?.length!==moves.length)return false;
 try{
  const value=JSON.stringify({at:Date.now(),moves,result});
  if(value.length>400000)return false;
  const key=cacheKey(owner,kind,id),other=[];
  for(let i=0;i<storage.length;i++){
   const k=storage.key(i);
   if(k?.startsWith(cachePrefix)&&k!==key){
    const raw=storage.getItem(k);
    let at=0;try{at=JSON.parse(raw)?.at||0;}catch{}
    other.push({k,at,size:raw?.length||0});
   }
  }
  other.sort((a,b)=>a.at-b.at);
  let size=other.reduce((n,x)=>n+x.size,0)+value.length;
  while(size>650000&&other.length){const old=other.shift();storage.removeItem(old.k);size-=old.size;}
  storage.setItem(key,value);return true;
 }catch{return false;}
}
