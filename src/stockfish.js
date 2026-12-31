import {explainMove} from './coach.js';
import {Chess} from 'chess.js';
export const SF_FULL='Stockfish 19',SF_LITE='Stockfish 19 Lite';
const files={full:'stockfish-19-single.js',lite:'stockfish-19-lite-single.js'};
const abortError=()=>new DOMException('Analysis cancelled','AbortError');
const values={p:100,n:320,b:330,r:500,q:900,k:0};
export const uciMove=m=>m.from+m.to+(m.promotion||'');
export function parseInfo(line){
 if(!/^info\s/.test(line)||/\b(?:upperbound|lowerbound)\b/.test(line))return null;
 const score=/\bscore (cp|mate) (-?\d+)/.exec(line);
 if(!score)return null;
 return {type:score[1],value:Number(score[2]),depth:Number(/\bdepth (\d+)/.exec(line)?.[1]||0),pv:(/\bpv (.+)$/.exec(line)?.[1]||'').trim().split(/\s+/).filter(Boolean)};
}
export function whiteScore(info,turn){
 return {...info,value:info.value*(turn==='w'?1:-1)};
}
export function centipawns(score){
 return score.type==='mate'?Math.sign(score.value)*(100000-Math.min(999,Math.abs(score.value))*100):score.value;
}
export function scoreText(score){
 if(!score)return '—';
 if(score.terminal==='mate')return score.value>0?'White mates':'Black mates';
 if(score.type==='mate')return (score.value<0?'−':'')+'M'+Math.abs(score.value);
 return (score.value>0?'+':score.value<0?'−':'')+(Math.abs(score.value)/100).toFixed(2);
}
export function playUci(board,uci){
 if(!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci||''))return null;
 try{return board.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]});}catch{return null;}
}
export function sanLine(fen,pv,max=6){
 const board=new Chess(fen),moves=[];
 for(const uci of pv.slice(0,max)){const m=playUci(board,uci);if(!m)break;moves.push(m.san);}
 return moves;
}
export function positionCommand(board){
 const history=board.history({verbose:true});
 const fen=history[0]?.before||board.fen();
 return 'position fen '+fen+(history.length?' moves '+history.map(uciMove).join(' '):'');
}
export class StockfishSession{
 constructor(flavor='lite',{signal,workerFactory=url=>new Worker(url)}={}){
  this.flavor=flavor;this.signal=signal;
  if(signal?.aborted)throw abortError();
  this.worker=workerFactory('/stockfish/'+files[flavor]);
  this.onAbort=()=>this.close(abortError());
  signal?.addEventListener('abort',this.onAbort,{once:true});
  this.worker.onmessage=event=>{for(const line of String(event.data).split(/\r?\n/)){this.pending?.line(line.trim());}};
  this.worker.onerror=()=>this.close(new Error('Stockfish could not load.'));
  this.worker.onmessageerror=()=>this.close(new Error('Stockfish communication failed.'));
 }
 command(send,receive,timeout=30000){
  if(this.closed)return Promise.reject(this.error||abortError());
  if(this.pending)return Promise.reject(new Error('Engine is busy.'));
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>this.close(new Error('Stockfish timed out.')),timeout);
   const finish=(value,error)=>{clearTimeout(timer);this.pending=null;error?reject(error):resolve(value);};
   this.pending={line:line=>{try{const result=receive(line);if(result!==undefined)finish(result);}catch(e){finish(null,e);}},reject:e=>finish(null,e)};
   for(const command of send)this.worker.postMessage(command);
  });
 }
 async ready(){
  await this.command(['uci'],line=>line==='uciok'?true:undefined,this.flavor==='full'?120000:30000);
  await this.command(['setoption name Hash value 16','setoption name MultiPV value 1','isready'],line=>line==='readyok'?true:undefined);
  return this;
 }
 async search(board,{nodes=25000,movetime}={}){
  if(board.isGameOver()){
   const mate=board.isCheckmate(),score={type:mate?'mate':'cp',value:mate?(board.turn()==='w'?-1:1):0,depth:0,pv:[],terminal:mate?'mate':'draw'};
   return {score,bestMove:null};
  }
  let info=null;
  return this.command([positionCommand(board),movetime?`go movetime ${movetime}`:`go nodes ${nodes}`],line=>{
   const candidate=parseInfo(line);
   if(candidate&&candidate.depth>=(info?.depth||0))info=candidate;
   const best=/^bestmove\s+(\S+)/.exec(line);
   if(!best)return;
   if(!info)throw new Error('Stockfish returned no evaluation.');
   return {score:whiteScore(info,board.turn()),bestMove:best[1]==='(none)'?null:best[1]};
  },30000);
 }
 close(error=abortError()){
  if(this.closed)return;
  this.closed=true;this.error=error;this.signal?.removeEventListener('abort',this.onAbort);
  this.worker.terminate();this.pending?.reject(error);
 }
}
export function gradeMove(before,after,move,reply){
 const sign=move.color==='w'?1:-1;
 const prior=sign*centipawns(before.score),next=sign*centipawns(after.score);
 const best=before.bestMove===uciMove(move);
 // Comparing independent searches can create small score drift. Do not penalize the engine's own choice.
 const preservesMate=before.score.type==='mate'&&after.score.type==='mate'&&Math.sign(prior)===Math.sign(next);
 const loss=best||preservesMate?0:Math.max(0,Math.round(prior-next));
 const risk=(values[move.piece]||0)-(values[move.captured]||0);
 const sacrifice=best&&risk>=200&&!move.promotion&&prior>=-250&&prior<=650&&next>=Math.max(-120,prior-35)&&reply?.to===move.to&&reply?.captured===move.piece;
 const label=sacrifice?'Brilliant candidate':loss>=250?'Blunder':loss>=120?'Mistake':loss>=55?'Inaccuracy':loss<=10?'Best':'Good';
 return {label,loss};
}
async function reviewWith(flavor,moves,{signal,onProgress}){
 const engine=new StockfishSession(flavor,{signal}),name=flavor==='full'?SF_FULL:SF_LITE;
 try{
  onProgress?.(0,name);
  await engine.ready();
  const board=new Chess(),rows=[];
  let before=await engine.search(board,{nodes:30000});
  const initial=before.score;
  for(let i=0;i<moves.length;i++){
   if(signal?.aborted)throw abortError();
   const best=before.bestMove?sanLine(board.fen(),[before.bestMove],1)[0]:null;
   const m=board.move(moves[i]);
   const after=await engine.search(board,{nodes:30000});
   const reply=after.bestMove?playUci(new Chess(board.fen()),after.bestMove):null;
   const grade=gradeMove(before,after,m,reply);
   rows.push({san:m.san,...grade,best:best||m.san,fen:board.fen(),score:after.score,bestMove:before.bestMove,coach:explainMove(m,before,after,grade)});
   before=after;onProgress?.(Math.round((i+1)/moves.length*100),name);
  }
  return {rows,initial,engine:name};
 }finally{engine.close();}
}
export async function stockfishReview(moves,options={}){
 try{return await reviewWith('full',moves,options);}
 catch(error){if(options.signal?.aborted||error.name==='AbortError')throw error;return reviewWith('lite',moves,options);}
}
