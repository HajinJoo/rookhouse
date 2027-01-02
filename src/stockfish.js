import {explainMove} from './coach.js';
import {Chess} from 'chess.js';
export const SF_FULL='Stockfish 19',SF_LITE='Stockfish 19 Lite';
const files={full:'stockfish-19-single.js',lite:'stockfish-19-lite-single.js',compat:'lite-compat.js#'+encodeURIComponent('/stockfish/stockfish-19-lite-single.wasm')};
export function preferredReviewFlavor({mobile=false,memory,connection}={}){
 return mobile||Number.isFinite(memory)&&memory<=2||connection?.saveData||/^(slow-2g|2g|3g)$/.test(connection?.effectiveType||'')?'lite':'full';
}
const engineName=flavor=>flavor==='full'?SF_FULL:SF_LITE;
const cancelled=(error,signal)=>signal?.aborted||error?.name==='AbortError';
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
 constructor(flavor='lite',{signal,onDownload,workerFactory=url=>new Worker(url)}={}){
  this.flavor=flavor;this.signal=signal;
  if(signal?.aborted)throw abortError();
  this.worker=workerFactory('/stockfish/'+files[flavor]);
  this.onAbort=()=>this.close(abortError());
  signal?.addEventListener('abort',this.onAbort,{once:true});
  this.worker.onmessage=event=>{for(const line of String(event.data).split(/\r?\n/)){this.pending?.line(line.trim());}};
  this.worker.onerror=event=>{event.preventDefault?.();this.close(new Error('Stockfish could not load.'));};
  if(onDownload&&typeof MessageChannel!=='undefined'){
   const channel=new MessageChannel();this.progressPort=channel.port1;
   this.progressPort.onmessage=({data})=>{
    if(this.closed||!Number.isFinite(data?.loaded)||!Number.isFinite(data?.total)||data.total<=0)return;
    this.bumpStartup?.();
    onDownload({percent:Math.max(0,Math.min(100,Math.round(data.loaded/data.total*100))),loaded:data.loaded,total:data.total});
   };
   try{this.worker.postMessage({progressPort:channel.port2},[channel.port2]);}catch{this.progressPort.close();this.progressPort=null;}
  }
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
  // A download that is moving can take longer, but do not hang for two minutes
  // if the engine fails silently. The hard command deadline still caps startup.
  let idleTimer;const stall=()=>this.close(new Error('Stockfish startup stalled.'));
  this.bumpStartup=()=>{clearTimeout(idleTimer);idleTimer=setTimeout(stall,this.flavor==='full'?18000:12000);};
  this.bumpStartup();
  try{
   await this.command(['uci'],line=>line==='uciok'?true:undefined,this.flavor==='full'?75000:25000);
   this.bumpStartup();
   await this.command(['setoption name Hash value 16','setoption name MultiPV value 1','isready'],line=>line==='readyok'?true:undefined,12000);
   return this;
  }finally{clearTimeout(idleTimer);this.bumpStartup=null;this.progressPort?.close();}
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
  this.progressPort?.close();this.worker.terminate();this.pending?.reject(error);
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
async function reviewWith(flavor,moves,{signal,onProgress,workerFactory}){
 const name=engineName(flavor);
 onProgress?.(0,name,{phase:'loading'});
 const engine=new StockfishSession(flavor,{signal,workerFactory,onDownload:data=>onProgress?.(0,name,{phase:'download',...data})});
 try{
  await engine.ready();
  onProgress?.(0,name,{phase:'review'});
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
   before=after;onProgress?.(Math.round((i+1)/moves.length*100),name,{phase:'review'});
  }
  return {rows,initial,engine:name};
 }finally{engine.close();}
}
// Use the genuine Lite build on constrained devices, and retry it without
// streaming compilation if a browser cannot initialize the normal WebAssembly worker.
async function tryEngines(flavors,run,{signal,onFallback}={}){
 let error;
 for(let index=0;index<flavors.length;index++){
  if(signal?.aborted)throw abortError();
  const flavor=flavors[index];
  if(index)onFallback?.(engineName(flavor));
  try{return await run(flavor);}
  catch(e){if(cancelled(e,signal))throw e;error=e;}
 }
 throw error||new Error('Stockfish unavailable.');
}
export async function stockfishReview(moves,options={}){
 const flavors=options.preferLite?['lite','compat']:['full','lite','compat'];
 return tryEngines(flavors,flavor=>reviewWith(flavor,moves,options),options);
}
export async function stockfishPosition(board,{signal,onDownload,onFallback,workerFactory,movetime=450}={}){
 return tryEngines(['lite','compat'],async flavor=>{
  const session=new StockfishSession(flavor,{signal,onDownload,workerFactory});
  try{await session.ready();return await session.search(board,{movetime});}
  finally{session.close();}
 },{signal,onFallback});
}
