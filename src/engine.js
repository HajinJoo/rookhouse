import {Chess} from 'chess.js';
const values={p:100,n:320,b:330,r:500,q:900,k:0};
export function evaluate(c){if(c.isCheckmate())return c.turn()==='w'?-100000:100000;if(c.isDraw())return 0;let n=0;for(const row of c.board())for(const p of row)if(p){const f=p.square.charCodeAt(0)-97,r=Number(p.square[1])-1;const center=7-Math.abs(f-3.5)-Math.abs(r-3.5);n+=(p.color==='w'?1:-1)*(values[p.type]+(p.type==='k'?0:center*4)+(p.type==='p'?(p.color==='w'?r:7-r)*5:0));}return n;}
function search(c,d,a,b){if(!d||c.isGameOver())return evaluate(c);const w=c.turn()==='w';let best=w?-Infinity:Infinity;const moves=c.moves({verbose:true}).sort((x,y)=>(values[y.captured]||0)-(values[x.captured]||0));for(const m of moves){c.move(m);const v=search(c,d-1,a,b);c.undo();if(w){best=Math.max(best,v);a=Math.max(a,v);}else{best=Math.min(best,v);b=Math.min(b,v);}if(b<=a)break;}return best;}
export function ranked(c,depth=2){const sign=c.turn()==='w'?1:-1;return c.moves({verbose:true}).map(m=>{c.move(m);const score=sign*search(c,depth-1,-Infinity,Infinity);c.undo();return {san:m.san,score,from:m.from,to:m.to,promotion:m.promotion};}).sort((a,b)=>b.score-a.score);}

/* Only grant a Brilliant candidate when a real, difficult sacrifice has
   concrete tactical compensation. This is a heuristic, not Stockfish. */
function isBrilliantCandidate(c,m,choices,loss){
  if(loss>5||choices.length<3||choices[0].san!==m.san)return false;
  if(choices[0].score-choices[1].score<120)return false;
  if(c.history().length<8||m.piece==='p'||m.piece==='k'||m.promotion)return false;
  const materialRisk=(values[m.piece]||0)-(values[m.captured]||0);
  if(materialRisk<200)return false;
  const sign=c.turn()==='w'?1:-1;
  const before=sign*evaluate(c);
  if(before>700||before< -500)return false;
  c.move(m);
  try{
    const captures=c.moves({verbose:true}).filter(reply=>reply.to===m.to&&reply.captured===m.piece);
    if(!captures.length)return false;
    const defended=sign*search(c,3,-Infinity,Infinity);
    if(defended<before-40||defended< -150)return false;
    return captures.some(reply=>{
      c.move(reply);
      try{return sign*search(c,3,-Infinity,Infinity)>=Math.max(before-40,-150);}
      finally{c.undo();}
    });
  }finally{c.undo();}
}

export function reviewMove(c,san){
  const list=ranked(c);
  const played=list.find(x=>x.san===san);
  const loss=Math.max(0,list[0].score-(played?.score??list[0].score));
  const candidate=c.moves({verbose:true}).find(m=>m.san===san);
  const brilliant=!!candidate&&isBrilliantCandidate(c,candidate,list,loss);
  const m=c.move(san);
  const label=loss>=250?'Blunder':loss>=120?'Mistake':loss>=55?'Inaccuracy':brilliant?'Brilliant candidate':loss<=10?'Best':'Good';
  return {san,label,loss,best:list[0].san,fen:c.fen()};
}
export function review(moves){const c=new Chess();return moves.map(san=>reviewMove(c,san));}
