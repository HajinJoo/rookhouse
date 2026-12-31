// Local, engine-grounded coaching. All claims come from legal positions and the
// recorded principal variations. No network requests or language-model inference.
import {Chess} from 'chess.js';
const names={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const value={p:1,n:3,b:3,r:5,q:9,k:100};
const other=c=>c==='w'?'b':'w';
const side=c=>c==='w'?'White':'Black';
const lossLabels=new Set(['Inaccuracy','Mistake','Blunder']);
export const coachTopics={fork:'Forks',pin:'Pins & skewers',mate:'Mating patterns',material:'Material & hanging pieces',king:'King safety',development:'Development',center:'Central control',promotion:'Promotion',trade:'Exchanges',pawns:'Pawn structure',files:'Open files',discovery:'Discovered attacks',tactics:'Calculation & move choice'};
export function legalLine(fen,uci,max=8){
 const board=new Chess(fen),moves=[];
 for(const code of Array.isArray(uci)?uci.slice(0,max):[]){
  if(!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(code))break;
  try{moves.push(board.move({from:code.slice(0,2),to:code.slice(2,4),promotion:code[4]}));}catch{break;}
 }
 return moves;
}
function lineText(line){return line.map(m=>m.san).join(' ');}
function materialAtEnd(line,color){
 return line.reduce((sum,m)=>sum+(m.color===color?1:-1)*((value[m.captured]||0)+(m.promotion?value[m.promotion]-1:0)),0);
}
function rayTargets(board,m){
 if(!['b','r','q'].includes(m.promotion||m.piece))return null;
 const directions=m.piece==='b'?[[1,1],[1,-1],[-1,1],[-1,-1]]:m.piece==='r'?[[1,0],[-1,0],[0,1],[0,-1]]:[[1,1],[1,-1],[-1,1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]];
 for(const [dx,dy] of directions){
  const targets=[];
  for(let x=m.to.charCodeAt(0)-97+dx,y=Number(m.to[1])-1+dy;x>=0&&x<8&&y>=0&&y<8;x+=dx,y+=dy){
   const sq='abcdefgh'[x]+(y+1),p=board.get(sq);
   if(!p)continue;
   if(p.color===m.color)break;
   targets.push({...p,square:sq});if(targets.length===2)break;
  }
  if(targets.length===2&&targets[0].type!=='k'&&targets[1].type==='k')return {kind:'pin',text:'The '+names[m.piece]+' on '+m.to+' lines up the '+names[targets[0].type]+' on '+targets[0].square+' with its king. The front piece cannot legally expose that line to its king.'};
  if(targets.length===2&&targets[0].type==='k'&&value[targets[1].type]>=3&&m.san.includes('+'))return {kind:'pin',text:'The check lines up the king with the '+names[targets[1].type]+' on '+targets[1].square+'. This is a skewer opportunity; check the continuation.'};
 }
 return null;
}
export function moveIdea(move,line=[]){
 if(!move)return {kind:'tactics',text:'Compare the legal continuations.'};
 const board=new Chess(move.after),piece=move.promotion||move.piece;
 if(board.isCheckmate())return {kind:'mate',text:move.san+' delivers checkmate.'};
 if(move.promotion)return {kind:'promotion',text:'The pawn promotes to a '+names[move.promotion]+' on '+move.to+'.'};
 if(move.flags.includes('k')||move.flags.includes('q'))return {kind:'king',text:'Castling moves the king away from the center and brings a rook into play.'};
 // Geometric attacks are not called profitable unless the legal engine line supports it.
 const attacked=board.board().flat().filter(p=>p&&p.color!==move.color&&value[p.type]>=3&&board.attackers(p.square,move.color).includes(move.to));
 if(attacked.length>=2){
  const targets=attacked.map(p=>names[p.type]+' on '+p.square);
  const continuation=line.slice(1).find(m=>m.color===move.color&&m.from===move.to&&m.captured&&attacked.some(p=>p.square===m.to));
  return {kind:'fork',text:'The '+names[piece]+' on '+move.to+' attacks '+targets.slice(0,3).join(' and ')+'.'+(continuation?' In the engine line, '+continuation.san+' captures one of those targets.':' Check whether the opponent can neutralize both threats.')};
 }
 const ray=rayTargets(board,move);if(ray)return ray;
 if(move.captured){
  const reply=line[1],recapture=reply?.captured&&reply.to===move.to;
  return {kind:recapture?'trade':'material',text:move.san+' captures the '+names[move.captured]+' on '+(move.flags.includes('e')?move.to[0]+move.from[1]:move.to)+'.'+(recapture?' The engine continues with a recapture, '+reply.san+'.':'')};
 }
 if(move.san.includes('+')){
  const king=board.board().flat().find(p=>p?.color!==move.color&&p?.type==='k');
  const attackers=king?board.attackers(king.square,move.color):[];
  if(attackers.some(s=>s!==move.to))return {kind:'discovery',text:move.san+' reveals a check from another piece'+(attackers.length>1?' alongside a second check':'')+'. The king must respond.'};
  return {kind:'king',text:move.san+' gives check, so the opponent must respond to the king threat.'};
 }
 if(piece==='p'){
  const file=move.to.charCodeAt(0),rank=Number(move.to[1]);
  const pawns=board.board().flat().filter(p=>p?.type==='p');
  const blocked=pawns.some(p=>p.color!==move.color&&Math.abs(p.square.charCodeAt(0)-file)<=1&&(move.color==='w'?Number(p.square[1])>rank:Number(p.square[1])<rank));
  if(!blocked&&((move.color==='w'&&rank>=5)||(move.color==='b'&&rank<=4)))return {kind:'pawns',text:'The pawn on '+move.to+' is passed: no enemy pawn ahead on its file or neighboring files is positioned to contest its advance.'};
 }
 if(piece==='r'&&!board.board().flat().some(p=>p?.type==='p'&&p.square[0]===move.to[0]))return {kind:'files',text:'The rook moves onto the open '+move.to[0]+'-file, which has no pawns. Look for squares it can penetrate.'};
 if(['n','b'].includes(piece)&&move.from[1]===(move.color==='w'?'1':'8')&&move.to[1]!==move.from[1])return {kind:'development',text:'This develops the '+names[piece]+' from its back rank into play.'};
 if(['d4','e4','d5','e5'].includes(move.to))return {kind:'center',text:'The '+names[piece]+' occupies a central square, '+move.to+'.'};
 return {kind:'tactics',text:'Compare the engine line after '+move.san+' with the position after the move played.'};
}
export function explainMove(move,before,after,grade){
 const verifiedPV=result=>result.bestMove?(result.score.pv?.[0]===result.bestMove?result.score.pv:[result.bestMove]):[];
 const best=legalLine(move.before,verifiedPV(before));
 const reply=legalLine(move.after,verifiedPV(after));
 const played=moveIdea(move,[move,...reply]),better=best.length?moveIdea(best[0],best):null;
 const mistake=lossLabels.has(grade.label),sign=move.color==='w'?1:-1,prior=before.score,next=after.score;
 const mateLost=prior.type==='mate'&&prior.value*sign>0&&!(next.type==='mate'&&next.value*sign>0),mateAllowed=next.type==='mate'&&next.value*sign<0&&!(prior.type==='mate'&&prior.value*sign<0);
 const swing=materialAtEnd(reply,move.color);
 let topic=played.kind,why=played.text;
 if(mistake){
  topic=better?.kind||'tactics';
  if(mateLost){topic='mate';why='The engine found a mating line before '+move.san+', but no longer finds it after the move.';}
  else if(mateAllowed){topic='mate';why='After '+move.san+', the engine finds a mating line for '+side(other(move.color))+'.';}
  else if(reply[0]?.captured&&swing<=-2){topic='material';why='After '+move.san+', '+reply[0].san+' captures your '+names[reply[0].captured]+'. The engine continuation loses material overall.';}
  else if(reply[0]){
   const threat=moveIdea(reply[0],reply);
   if(['fork','pin','discovery','mate','promotion'].includes(threat.kind)){topic=threat.kind;why='After '+move.san+', the engine suggests '+reply[0].san+' for '+side(other(move.color))+'. '+threat.text;}
   else why='After '+move.san+', the engine prefers '+reply[0].san+' for '+side(other(move.color))+'. It evaluates that resulting position less favorably than the suggested move.';
  }
  else why='The engine rates this move below its preferred continuation.';
 }
 if(grade.label==='Brilliant candidate')why='The engine favors this material offer in its searched line. '+played.text;
 return {topic,why,idea:better?.text||'No further move is needed.',opponent:reply.length?moveIdea(reply[0],reply).text:'The game ends at this position.',bestLine:best.map(m=>m.lan),bestSAN:lineText(best),replySAN:lineText(reply),fen:move.before,played:move.san,bestMove:best[0]?.lan||null,best:best[0]?.san||null,color:move.color,label:grade.label,loss:grade.loss};
}
export const emptyCoach=()=>({games:[],items:[],counts:{}});
export function normalizeCoach(data){
 if(!data||!Array.isArray(data.items)||!Array.isArray(data.games))return emptyCoach();
 return {games:data.games.filter(x=>typeof x==='string').slice(-150),items:data.items.filter(x=>x&&typeof x.id==='string'&&Object.hasOwn(coachTopics,x.topic)&&typeof x.fen==='string'&&typeof x.bestMove==='string').slice(0,80),counts:Object.fromEntries(Object.entries(data.counts||{}).filter(([k,v])=>Object.hasOwn(coachTopics,k)&&Number.isFinite(v)&&v>=0))};
}
export function reviewFingerprint(moves,side){return side+':'+moves.join(' ');}
export function collectCoach(data,rows,gameKey,color,now=Date.now()){
 const out=normalizeCoach(data);
 if(out.games.includes(gameKey))return out;
 out.games=[...out.games,gameKey].slice(-150);
 let items=[...out.items],counts={...out.counts};
 for(const [index,row] of rows.entries()){
  const q=row.coach;if(!q||!lossLabels.has(row.label)||!q.bestMove||q.best===q.played||(color&&q.color!==color))continue;
  const id=q.fen.split(' ').slice(0,4).join(' ')+'|'+q.bestMove;
  counts[q.topic]=(counts[q.topic]||0)+1;
  if(items.some(x=>x.id===id))continue;
  items.push({...q,id,number:Math.floor(index/2)+1,createdAt:now,solved:false,tries:0});
 }
 items.sort((a,b)=>Number(a.solved)-Number(b.solved)||b.loss-a.loss||b.createdAt-a.createdAt);
 return {...out,counts,items:items.slice(0,80)};
}
export function coachPracticeMove(item,move){return move.lan===item.bestMove;}
export function recordCoachAttempt(data,id,solved){
 const out=normalizeCoach(data);return {...out,items:out.items.map(i=>i.id===id?{...i,tries:(i.tries||0)+1,solved:i.solved||solved}:i)};
}
