import {Chess} from 'chess.js';
import {profileFor} from './bot-profiles.js';

const value={p:100,n:320,b:335,r:510,q:940,k:0};
const opposite=color=>color==='w'?'b':'w';
const distance=(a,b)=>Math.max(Math.abs((a&7)-(b&7)),Math.abs((a>>4)-(b>>4)));
const center=s=>7-Math.abs((s&7)-3.5)-Math.abs((s>>4)-3.5);
const square=s=>'abcdefgh'[s&7]+(8-(s>>4));
const MATE=100000, STOP=Symbol('limit');
const priority=m=>(m.promotion?value[m.promotion]*12:0)+(m.captured?value[m.captured]*10-value[m.piece]:0);
const moveKey=m=>m.from*128+m.to+(value[m.promotion]||0)*16384;

// chess.js 1.4's internal 0x88 board avoids generating SAN and two FENs at
// every node. Only use this fast path on a disposable search copy. The UI
// validates the returned coordinates against its own public legal move list.
function material(c){
  let total=0;
  for(const p of c._board)if(p)total+=(p.color==='w'?1:-1)*value[p.type];
  return total*(c.turn()==='w'?1:-1);
}

function positional(c,profile,variant,checks){
  const {skill,plan}=profile,board=c._board;
  const files=new Int8Array(16);
  let score=0,phase=0,bw=0,bb=0;
  const attack=plan==='attack'||plan==='initiative'||plan==='gambit';
  for(let s=0;s<120;s++){
    if(s&8){s+=7;continue;}
    const p=board[s];if(!p||p.type==='k')continue;
    const white=p.color==='w',rank=white?7-(s>>4):s>>4;
    const mid=center(s),t=p.type;
    let v=value[t];
    if(t==='p'){
      files[(white?0:8)+(s&7)]++;
      v+=rank*5+mid*(plan==='center'?8:3);
      if(skill>=900)v+=Math.max(0,rank-3)**2*9;
    }else{
      phase+=t==='q'?4:t==='r'?2:1;
      if(t==='b')white?bw++:bb++;
      if(t==='n'||t==='b'){
        v+=mid*(t==='n'?9:5);
        if(rank===0 && skill>=400)v-=plan==='develop'?32:15;
      }
      if(t==='r'&&rank===6)v+=24;
      if(attack||skill>=1200)v+=Math.max(0,5-distance(s,c._kings[opposite(p.color)]))*(attack?8:3);
    }
    score+=white?v:-v;
  }
  const ending=phase<=7;
  if(skill>=900){
    const penalty=plan==='structure'?26:13;
    for(let i=0;i<16;i++)if(files[i]){
      const isolated=(!(i&7)||!files[i-1])&&((i&7)===7||!files[i+1]);
      score-=(i<8?1:-1)*penalty*(files[i]-1+Number(isolated));
    }
    score+=((bw>=2)-(bb>=2))*(plan==='bishops'?55:28);
  }
  for(const side of ['w','b']){
    const sign=side==='w'?1:-1,k=c._kings[side],file=k&7;
    if(variant==='hill')score+=sign*center(k)*110;
    else if(ending&&skill>=600){
      score+=sign*center(k)*13;
    }else if(skill>=450){
      let safety=(file<=2||file>=6)?24:0;
      for(const dx of [-1,0,1]){
        const p=board[k+dx+(side==='w'?-16:16)];
        if(p?.type==='p'&&p.color===side)safety+=13;
      }
      score+=sign*safety*(plan==='shelter'?1.7:1);
    }
    if(variant==='threecheck')score+=sign*([0,190,655][checks[side]]??MATE);
  }
  if(ending&&skill>=1100&&Math.abs(score)>350&&variant!=='hill')score-=Math.sign(score)*distance(c._kings.w,c._kings.b)*6;
  return score*(c.turn()==='w'?1:-1);
}

function preference(m,profile,check,recapture){
  const {plan,skill}=profile;
  // A promotion found at the horizon can look just as good as promoting
  // immediately. Prefer securing the new piece now when tactics allow.
  if(m.promotion)return 70;
  const castle=m.piece==='k'&&Math.abs(m.from-m.to)===2;
  const develops='bn'.includes(m.piece)&&(m.from>>4)===(m.color==='w'?7:0);
  let bonus=0;
  if(skill>=700&&skill<1800)bonus+=develops?9:castle?15:0;
  switch(plan){
    case 'pawns': return m.piece==='p'?65:0;
    case 'rooks': return m.piece==='r'?135:0;
    case 'knights': return m.piece==='n'?(skill<500?85:23):0;
    case 'bishops': return m.piece==='b'?15:0;
    case 'greedy': return m.captured?86:0;
    case 'attack': return (check?35:0)+(m.captured?14:0);
    case 'initiative': return check?6:0;
    case 'counter': return (recapture?24:0)+(check?13:0);
    case 'tempo': return check?45:develops?32:0;
    case 'shelter': return castle?42:bonus;
    case 'gambit': return check?62:m.piece==='p'&&center(m.to)>=4?29:0;
    case 'flank': return m.piece==='p'&&[1,6].includes(m.to&7)?33:develops?18:0;
    case 'center': return (center(m.to)-center(m.from))*(skill<800?10:4);
    case 'develop': return develops?20:castle?22:0;
    default: return bonus;
  }
}

// Iterative negamax. Only a complete pass replaces the last result, so a
// timeout never makes a move better just because it was examined first.
export function analyzeBot({fen,bot,variant='standard',checks={w:0,b:0},counts,lastTo,ms=600,effort=1}){
  const c=new Chess(fen),profile=profileFor(bot,material(c));
  profile.nodes=Math.max(80,Math.round(profile.nodes*Math.max(.15,Math.min(1,effort))));
  if(effort<.48)profile.depth=Math.max(1,profile.depth-1);
  const deadline=performance.now()+ms,seen=new Map(counts||c._positionCount);
  const killers=[],hints=new Map(),hill=variant==='hill',three=variant==='threecheck';
  const tally={...checks};
  let nodes=0,completed=0,choices=[];
  function visit(m,depth,alpha,beta,ply,ext){
    c._makeMove(m);
    if(c._isKingAttacked(m.color)){c._undoMove();return null;}
    const key=c._hash,prior=seen.get(key)||0,check=c.isCheck();
    const bonus=ply===1?preference(m,profile,check,m.captured&&square(m.to)===lastTo):0;
    // Shift the root window by exactly the style bonus. Forced results
    // always outrank preferences, regardless of the player's style.
    const threshold=Math.abs(alpha)>=99000?alpha:alpha-bonus;
    if(three&&check)tally[m.color]++;
    seen.set(key,prior+1);
    let score;
    if((three&&tally[m.color]>=3)||(hill&&m.piece==='k'&&center(m.to)===6))score=MATE-ply;
    else if(prior>=2||c._halfMoves>=100)score=check&&!c._moves().length?MATE-ply:0;
    else score=-search(depth,-beta,-threshold,ply,ext,check);
    if(prior)seen.set(key,prior);else seen.delete(key);
    if(three&&check)tally[m.color]--;
    c._undoMove();
    if(ply===1&&score<=threshold)return alpha;
    if(ply===1&&Math.abs(score)<99000&&score!==0)score+=bonus;
    return score;
  }
  function search(depth,alpha,beta,ply,ext,check){
    nodes++;
    if(completed&&(nodes>profile.nodes||(!(nodes%64)&&performance.now()>=deadline)))throw STOP;
    if(!hill&&!three&&c.isInsufficientMaterial())return 0;
    if(three&&c._board.every(p=>!p||p.type==='k'))return 0;
    const leaf=depth<=0;
    let best=-Infinity,reply=null;
    const moves=c._moves({legal:false});
    if(leaf){
      // In check even a quiet evasion matters. Resolve capture chains up to
      // the player's exchange limit, with an extra evasion at the boundary.
      if(!check||ext<0||(ext===0&&(profile.skill<550||!completed))){
        const legal=moves.some(m=>{
          c._makeMove(m);
          const ok=!c._isKingAttacked(m.color);
          c._undoMove();
          return ok;
        });
        if(!legal)return check?ply-MATE:0;
        best=positional(c,profile,variant,tally);
        if(ext<=0||best>=beta)return best;
        alpha=Math.max(alpha,best);
      }
    }
    const hint=hints.get(c._hash);
    const killer=killers[ply];
    const candidates=leaf&&!check?moves.filter(m=>m.captured||m.promotion):moves;
    candidates.sort((a,b)=>(moveKey(b)===hint)-(moveKey(a)===hint)||priority(b)-priority(a)||(moveKey(b)===killer)-(moveKey(a)===killer));
    for(const m of candidates){
      const v=visit(m,depth-1,alpha,beta,ply+1,leaf?ext-1:ext);
      if(v===null)continue;
      if(v>best){best=v;reply=m;}
      alpha=Math.max(alpha,best);
      if(alpha>=beta){if(!leaf&&!m.captured)killers[ply]=moveKey(m);break;}
    }
    if(best===-Infinity)return check?ply-MATE:0;
    if(!leaf&&reply)hints.set(c._hash,moveKey(reply));
    return best;
  }
  const roots=c._moves().sort((a,b)=>priority(b)-priority(a));
  if(!roots.length||(!hill&&!three&&c.isDraw()))return {choices,profile,nodes,completed};
  try{
    for(let d=1;d<=profile.depth;d++){
      let best=-Infinity;
      const pass=[];
      for(const m of roots){
        // A fail-low bound is not a real score. Exclude such moves. Keep
        // full scores for personas that deliberately pick poor continuations.
        const full=bot.style==='worst'||bot.style==='tactical-blunders';
        const floor=full?-Infinity:best-3*profile.temperature-1;
        const score=visit(m,d-1,floor,Infinity,1,d===1&&profile.depth>1?0:profile.exchanges);
        m.order=score;
        if(score<=floor)continue;
        pass.push({from:square(m.from),to:square(m.to),promotion:m.promotion,score});
        best=Math.max(best,score);
      }
      choices=pass.sort((a,b)=>b.score-a.score);
      completed=d;
      if(best>=MATE-d||nodes>=profile.nodes||performance.now()>=deadline)break;
      roots.sort((a,b)=>b.order-a.order);
    }
  }catch(e){if(e!==STOP)throw e;}
  return {choices,profile,nodes,completed};
}
