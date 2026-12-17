// Independent variant rules engine. No theme or standard-game state dependencies.
export const customModes=['960','crazyhouse','atomic','horde','racing','antichess','fourplayer','bughouse'];
const roles=['q','r','b','n'],back='rnbqkbnr',dirs=[[0,1],[1,0],[0,-1],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]],knights=[[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
export const seatNames=['Red','Blue','Yellow','Green'];
export const clone=x=>JSON.parse(JSON.stringify(x));
const pos=(b,x,y)=>x>=0&&x<b.n&&y>=0&&y<b.n&&!(b.n===14&&(x<3||x>10)&&(y<3||y>10))?y*b.n+x:-1;
const xy=(b,i)=>[i%b.n,Math.floor(i/b.n)];
const team=(b,s)=>b.n===14?s%2:s;
const enemy=(b,a,c)=>team(b,a)!==team(b,c);
const forward=(b,s)=>b.n===14?[[0,-1],[1,0],[0,1],[-1,0]][s]:[0,s===0?-1:1];
const location=(b,s,file,rank)=>b.n===14?[ [3+file,13-rank],[rank,10-file],[10-file,rank],[13-rank,3+file] ][s]:[file,s===0?7-rank:rank];
const rankOf=(b,s,i)=>{const [x,y]=xy(b,i);return b.n===14?[13-y,x,y,13-x][s]:s===0?7-y:y};
const king=(b,s)=>b.cells.findIndex(p=>p&&p.s===s&&p.r==='k');
const set=(b,x,y,s,r)=>b.cells[pos(b,x,y)]={s,r};
const pocket=()=>({p:0,n:0,b:0,r:0,q:0});
export function back960(rand=Math.random){
 const row=Array(8).fill(''),take=slots=>slots[Math.min(slots.length-1,Math.floor(rand()*slots.length))],empty=()=>row.map((r,i)=>r?-1:i).filter(i=>i>=0);
 row[take([0,2,4,6])]='b';row[take([1,3,5,7])]='b';row[take(empty())]='q';row[take(empty())]='n';row[take(empty())]='n';const [a,b,c]=empty();row[a]='r';row[b]='k';row[c]='r';return row.join('');
}
function board(id,rand){
 const n=id==='fourplayer'?14:8,count=n===14?4:2,b={id,n,count,cells:Array(n*n).fill(null),turn:0,castle:[],ep:null,pockets:Array.from({length:count},pocket),last:null,half:0,seen:{}};
 const row=id==='960'?back960(rand):back;
 for(let s=0;s<count;s++){
  if(id==='horde'&&s===0)continue;
  for(let f=0;f<8;f++){set(b,...location(b,s,f,0),s,row[f]);set(b,...location(b,s,f,1),s,'p');}
  if(!['antichess','racing'].includes(id)){
   const k=pos(b,...location(b,s,row.indexOf('k'),0));for(let f=0;f<8;f++)if(row[f]==='r')b.castle.push({s,k,r:pos(b,...location(b,s,f,0)),kt:pos(b,...location(b,s,f<row.indexOf('k')?2:6,0)),rt:pos(b,...location(b,s,f<row.indexOf('k')?3:5,0))});
  }
 }
 if(id==='horde'){for(let y=4;y<8;y++)for(let x=0;x<8;x++)set(b,x,y,0,'p');for(const x of [1,2,5,6])set(b,x,3,0,'p');}
 if(id==='racing'){b.cells.fill(null);const rows=['krbnNBRK','qrbnNBRQ'];for(let y=0;y<2;y++)for(let x=0;x<8;x++){const p=rows[y][x];set(b,x,y+6,p===p.toUpperCase()?0:1,p.toLowerCase());}}
 b.seen[key(b)]=1;return b;
}
export function newCustomGame(id,rand=Math.random){
 if(!customModes.includes(id))throw Error('Unknown variant');
 return {id,boards:id==='bughouse'?[board('bughouse',rand),board('bughouse',rand)]:[board(id,rand)],result:null,log:[]};
}
function key(b){return JSON.stringify([b.cells.map(p=>p?String(p.s)+p.r+(p.promoted?'~':''):'').join(','),b.turn,b.castle,b.ep,b.pockets]);}
function pseudo(b,s,attacks=false){
 const out=[];
 for(let from=0;from<b.cells.length;from++){
  const p=b.cells[from];if(!p||p.s!==s)continue;
  const [x,y]=xy(b,from),[dx,dy]=forward(b,s);
  function add(to,more={}){if(to<0)return;const victim=b.cells[to];if(victim&&!enemy(b,s,victim.s))return;
   const capture=!!victim||more.ep!==undefined;
   if(p.r==='p'&&rankOf(b,s,to)===(b.n===14?10:7)&&!attacks){for(const promotion of b.id==='antichess'?[...roles,'k']:roles)out.push({from,to,capture,promotion,...more});}
   else out.push({from,to,capture,...more});
  }
  if(p.r==='p'){
   for(const sign of [-1,1]){const to=pos(b,x+dx+sign*dy,y+dy+sign*dx);if(to<0)continue;const victim=b.cells[to];if(attacks){out.push({from,to,capture:!!victim});continue;}if(victim&&enemy(b,s,victim.s))add(to);else if(!victim&&b.ep?.to===to&&b.ep.s!==s&&enemy(b,s,b.ep.s))add(to,{ep:b.ep.pawn});}
   if(attacks)continue;
   const to=pos(b,x+dx,y+dy),two=pos(b,x+2*dx,y+2*dy),rank=rankOf(b,s,from);
   if(to>=0&&!b.cells[to]){add(to);if(two>=0&&!b.cells[two]&&(rank===1||b.id==='horde'&&s===0&&rank===0))add(two,{double:true});}
  }else if(p.r==='n'||p.r==='k'){for(const [a,c] of p.r==='n'?knights:dirs)add(pos(b,x+a,y+c));}
  else {const ds=p.r==='r'?dirs.slice(0,4):p.r==='b'?dirs.slice(4):dirs;for(const [a,c] of ds)for(let d=1;d<b.n;d++){const to=pos(b,x+d*a,y+d*c);if(to<0)break;add(to);if(b.cells[to])break;}}
 }
 return out;
}
function simulation(b){return {...b,cells:b.cells.slice(),castle:b.castle.slice(),pockets:b.pockets.map(p=>({...p}))};}
function adjacent(b,a,c){const [x,y]=xy(b,a),[u,v]=xy(b,c);return Math.max(Math.abs(x-u),Math.abs(y-v))<=1;}
export function checked(b,s){
 if(b.id==='antichess')return false;const k=king(b,s);if(k<0)return false;
 for(let e=0;e<b.count;e++){if(!enemy(b,s,e))continue;
  if(b.id==='atomic'){const ek=king(b,e);if(ek>=0&&adjacent(b,k,ek))continue;}
  if(pseudo(b,e,true).some(m=>m.to===k))return true;
 }
 return false;
}
function applyBoard(b,m){
 const s=b.turn,pc=m.drop?{s,r:m.drop}:b.cells[m.from],victim=m.ep!==undefined?b.cells[m.ep]:b.cells[m.to];
 if(m.castle){const rook=b.cells[m.to];b.cells[m.from]=null;b.cells[m.to]=null;b.cells[m.castle.kt]=pc;b.cells[m.castle.rt]=rook;}
 else if(m.drop){b.pockets[s][m.drop]--;b.cells[m.to]=pc;}
 else {b.cells[m.from]=null;if(m.ep!==undefined)b.cells[m.ep]=null;b.cells[m.to]=m.promotion?{s,r:m.promotion,promoted:true}:pc;}
 if(b.id==='atomic'&&victim&&!m.castle){const [x,y]=xy(b,m.to);b.cells[m.to]=null;for(const [a,c] of dirs){const i=pos(b,x+a,y+c);if(i>=0&&b.cells[i]?.r!=='p')b.cells[i]=null;}}
 b.castle=b.castle.filter(c=>!(c.s===s&&pc.r==='k')&&c.r!==m.from&&(!victim||c.r!==m.to)&&b.cells[c.r]?.s===c.s&&b.cells[c.r]?.r==='r');
 b.ep=null;
 if(m.double&&rankOf(b,s,m.from)===1){const [x,y]=xy(b,m.from),[dx,dy]=forward(b,s);b.ep={to:pos(b,x+dx,y+dy),pawn:m.to,s};}
 if(b.id==='crazyhouse'&&victim&&!m.castle)b.pockets[s][victim.promoted?'p':victim.r]++;
 b.half=pc.r==='p'||victim&&!m.castle||m.drop?0:b.half+1;b.last={from:m.from??null,to:m.castle?.kt??m.to,capture:!!victim&&!m.castle};b.turn=(s+1)%b.count;
 return m.castle?null:victim;
}
function castleMoves(b,s){
 if(checked(b,s))return [];const out=[];
 for(const c of b.castle){if(c.s!==s||b.cells[c.k]?.r!=='k'||b.cells[c.r]?.r!=='r')continue;
  const line=(a,z)=>{const [x,y]=xy(b,a),[u,v]=xy(b,z),dx=Math.sign(u-x),dy=Math.sign(v-y),l=[a];let i=a;while(i!==z){i+=dy*b.n+dx;l.push(i);}return l;};
  const path=[...line(c.k,c.kt),...line(c.r,c.rt)];if(path.some(i=>i!==c.k&&i!==c.r&&b.cells[i]))continue;
  let safe=true;for(const i of line(c.k,c.kt)){const t=simulation(b);t.cells[c.k]=null;if(i===c.r)t.cells[c.r]=null;t.cells[i]={s,r:'k'};if(checked(t,s)){safe=false;break;}}
  if(safe)out.push({from:c.k,to:c.r,castle:{kt:c.kt,rt:c.rt},capture:false});
 }
 return out;
}
export function legalMoves(b){
 const s=b.turn;let moves=pseudo(b,s);
 if(b.id==='antichess'){const caps=moves.filter(m=>m.capture);return caps.length?caps:moves;}
 moves=moves.filter(m=>b.id==='atomic'||b.id==='fourplayer'||b.cells[m.to]?.r!=='k');
 if(['crazyhouse','bughouse'].includes(b.id))for(const r of ['p','n','b','r','q'])if(b.pockets[s][r]>0)for(let i=0;i<b.cells.length;i++){if(b.cells[i])continue;const rank=rankOf(b,s,i);if(r==='p'&&(rank===0||rank===7))continue;moves.push({drop:r,to:i,capture:false});}
 moves.push(...castleMoves(b,s));
 return moves.filter(m=>{
  const t=simulation(b);applyBoard(t,m);
  if(b.id==='atomic'){if(king(t,s)<0)return false;if(king(t,1-s)<0)return true;}
  if(checked(t,s))return false;
  if(b.id==='racing'&&checked(t,1-s))return false;
  return true;
 });
}
function outcome(b,mover){
 if(b.id==='atomic'&&king(b,1-mover)<0)return {winner:mover};
 if(b.id==='fourplayer'&&Array.from({length:4},(_,seat)=>seat).some(seat=>enemy(b,mover,seat)&&king(b,seat)<0))return {winner:mover%2};
 if(b.id==='horde'&&!b.cells.some(p=>p?.s===0))return {winner:1};
 if(b.id==='racing'){const w=king(b,0),k=king(b,1),wr=w>=0&&w<8,br=k>=0&&k<8;if(br)return wr?{draw:true}:{winner:1};if(wr&&mover===1)return {winner:0};if(wr&&!legalMoves(b).some(m=>m.from===k&&m.to<8))return {winner:0};}
 const next=b.turn,legal=legalMoves(b);
 if(b.id==='antichess'&&(!b.cells.some(p=>p?.s===next)||!legal.length))return {winner:next};
 if(!legal.length)return checked(b,next)?{winner:b.n===14?(next+1)%2:1-next}:{draw:true};
 if(b.id==='960'){const pieces=b.cells.filter(Boolean).filter(p=>p.r!=='k');if(!pieces.length||pieces.length===1&&['n','b'].includes(pieces[0].r)||pieces.every(p=>p.r==='b')&&new Set(b.cells.map((p,i)=>p?.r==='b'?(i%8+Math.floor(i/8))%2:null).filter(v=>v!==null)).size===1)return {draw:true};}
 if(b.id==='atomic'&&b.cells.filter(Boolean).every(p=>p.r==='k'))return {draw:true};
 if(!['bughouse','crazyhouse'].includes(b.id)&&(b.half>=100||b.seen[key(b)]>=3))return {draw:true};
 if(b.id==='crazyhouse'&&b.seen[key(b)]>=3)return {draw:true};
 return null;
}
export function customMove(game,index,input){
 if(game.result)throw Error('Game finished');
 const b=game.boards[index];if(!b)throw Error('Unknown board');
 if(!input||typeof input!=='object')throw Error('Invalid move');
 const m=legalMoves(b).find(m=>m.from===input.from&&m.to===input.to&&m.drop===input.drop&&m.promotion===input.promotion);
 if(!m)throw Error('Illegal move');
 const s=b.turn,pc=m.drop||b.cells[m.from].r,victim=applyBoard(b,m);
 if(game.id==='bughouse'&&victim){const reserve=game.boards[1-index].pockets[1-s];reserve[victim.promoted?'p':victim.r]++;}
 const k=key(b);b.seen[k]=(b.seen[k]||0)+1;
 game.log.push({board:index,seat:s,from:m.from??null,to:m.to,role:pc,drop:m.drop||null,promotion:m.promotion||null,capture:!!victim,castle:!!m.castle});
 const result=outcome(b,s);if(result)game.result=result.draw?{draw:true}: {winner:game.id==='bughouse'?(index===0?result.winner:1-result.winner):game.id==='fourplayer'?result.winner%2:result.winner};
 return m;
}
// Variant search uses the same move generator and transition functions as gameplay.
// A limited, ordered minimax search keeps large drop positions responsive.
const botValues={p:100,n:320,b:330,r:500,q:900,k:0};
function globalTeam(game,index,side){return game.id==='bughouse'?(index===0?side:1-side):game.id==='fourplayer'?side%2:side;}
function botApply(game,index,m){
 const boards=game.boards.map((b,i)=>i===index||game.id==='bughouse'?simulation(b):b),b=boards[index],side=b.turn;
 const victim=applyBoard(b,m);
 if(game.id==='bughouse'&&victim&&victim.r!=='k')boards[1-index].pockets[1-side][victim.promoted?'p':victim.r]++;
 const k=key(b);b.seen={...b.seen,[k]:(b.seen[k]||0)+1};
 return {id:game.id,boards,result:null};
}
function botStatic(game,teamId){
 let score=0;
 for(let i=0;i<game.boards.length;i++){
  const b=game.boards[i];
  const sign=s=>globalTeam(game,i,s)===teamId?1:-1;
  for(let j=0;j<b.cells.length;j++){
   const p=b.cells[j];if(!p)continue;
   const [x,y]=xy(b,j),center=b.n-1-Math.abs(x-(b.n-1)/2)-Math.abs(y-(b.n-1)/2);
   const advance=rankOf(b,p.s,j),v=botValues[p.r];
   let value=v+(p.r==='k'?0:center*5)+(p.r==='p'?advance*9:0);
   if(p.r==='n'||p.r==='b')value+=advance*8;
   if(game.id==='antichess')value=-100-(p.r==='k'?35:v*.14)-center*2;
   if(game.id==='racing'&&p.r==='k')value=advance*230+center*8;
   if(game.id==='atomic'&&p.r==='k'){
    value=0;
    for(const [a,c] of dirs){const at=pos(b,x+a,y+c),q=b.cells[at];if(q&&q.s===p.s&&q.r!=='k')value-=q.r==='p'?22:36;}
   }
   if(game.id==='horde'&&p.s===0&&p.r==='p')value+=advance*12;
   score+=sign(p.s)*value;
  }
  for(let side=0;side<b.count;side++){
   for(const [role,count] of Object.entries(b.pockets[side]||{}))score+=sign(side)*count*(botValues[role]||0)*(game.id==='bughouse'?1.05:.82);
   if(game.id!=='antichess'&&checked(b,side))score-=sign(side)*42;
  }
 }
 return score;
}
function botTerminal(game,index,teamId,mover,legal){
 const b=game.boards[index],s=b.turn,win=winner=>globalTeam(game,index,winner)===teamId?100000:-100000;
 if(game.id==='atomic'&&king(b,1-mover)<0)return win(mover);
 if(game.id==='fourplayer'&&Array.from({length:b.count},(_,side)=>side).some(side=>enemy(b,mover,side)&&king(b,side)<0))return win(mover);
 if(game.id==='horde'&&!b.cells.some(p=>p?.s===0))return win(1);
 if(game.id==='racing'){
  const w=king(b,0),k=king(b,1),wr=w>=0&&w<8,br=k>=0&&k<8;
  if(br)return wr?0:win(1);
  if(wr&&(mover===1||!legal.some(m=>m.from===k&&m.to<8)))return win(0);
 }
 if(!legal.length)return game.id==='antichess'?win(s):checked(b,s)?win((s+1)%b.count):0;
 if((!['bughouse','crazyhouse'].includes(game.id)&&b.half>=100)||(game.id!=='bughouse'&&(b.seen[key(b)]||0)>=3))return 0;
 return null;
}
function orderedBotMoves(game,index,teamId,moves){
 return moves.map(m=>{const next=botApply(game,index,m);return {m,next,score:botStatic(next,teamId)};});
}
function botSearch(game,index,teamId,depth,budget,alpha,beta,mover){
 const b=game.boards[index],moves=legalMoves(b),end=botTerminal(game,index,teamId,mover,moves);
 if(end!==null)return end;
 if(depth<=0||budget.left<=0)return botStatic(game,teamId);
 budget.left--;
 const max=globalTeam(game,index,b.turn)===teamId;
 const options=orderedBotMoves(game,index,teamId,moves).sort((a,c)=>max?c.score-a.score:a.score-c.score).slice(0,budget.width);
 let best=max?-Infinity:Infinity;
 for(const x of options){
  const value=botSearch(x.next,index,teamId,depth-1,budget,alpha,beta,b.turn);
  if(max){best=Math.max(best,value);alpha=Math.max(alpha,best);}else{best=Math.min(best,value);beta=Math.min(beta,best);}
  if(beta<=alpha||budget.left<=0)break;
 }
 return best;
}
function openingBias(game,index,m,bot){
 const b=game.boards[index],side=b.turn,role=m.drop||b.cells[m.from]?.r;
 const ply=game.log.filter(x=>x.board===index).length,limit=bot.elo<500?4:bot.elo<1400?8:12;
 if(ply>=limit||m.drop||m.capture)return 0;
 const [x,y]=xy(b,m.to),center=b.n-1-Math.abs(x-(b.n-1)/2)-Math.abs(y-(b.n-1)/2);
 if(game.id==='racing')return role==='k'?75*(rankOf(b,side,m.to)-rankOf(b,side,m.from)):0;
 if(game.id==='antichess')return role==='p'&&m.double?20:0;
 if(game.id==='horde'&&side===0)return role==='p'?center*6:0;
 const advance=rankOf(b,side,m.to)-rankOf(b,side,m.from);
 let bonus=role==='p'&&m.double?center*8:role==='n'||role==='b'?center*7+advance*6:0;
 if(role==='k'&&!m.castle)bonus-=35;
 if(m.castle)bonus+=65;
 if(game.id==='atomic'&&role==='n')bonus+=35;
 if(['crazyhouse','bughouse'].includes(game.id)&&role==='n')bonus+=20;
 return bonus;
}
export function variantBotScore(game,index,seat){
 return botStatic(game,globalTeam(game,index,seat));
}
export function botMove(game,index,rand=Math.random,bot={elo:900,depth:2,error:.25,style:'center'},session=null){
 if(game.result)return null;
 const b=game.boards[index],moves=legalMoves(b);if(!moves.length)return null;
 const teamId=globalTeam(game,index,b.turn),ply=game.log.filter(x=>x.board===index).length;
 const depth=bot.elo>=1500||bot.style==='tactical-blunders'?2:bot.elo>=650?1:0;
 const opts=orderedBotMoves(game,index,teamId,moves);
 // Inspect every root for immediate wins/losses, even when the search is capped.
 for(const x of opts){const replies=legalMoves(x.next.boards[index]),end=botTerminal(x.next,index,teamId,b.turn,replies);x.terminal=end!==null;x.score=end??(x.score+openingBias(game,index,x.m,bot));}
 opts.sort((a,c)=>c.score-a.score);
 const budget={left:depth===2?36:depth===1?18:0,width:depth===2?7:12};
 for(const x of opts.slice(0,depth===2?12:depth===1?9:0)){
  if(x.terminal||budget.left<=0)continue;
  x.score=botSearch(x.next,index,teamId,depth-1,budget,-Infinity,Infinity,b.turn)+openingBias(game,index,x.m,bot);
 }
 opts.sort((a,c)=>c.score-a.score);
 const best=opts[0];const pick=items=>items[Math.min(items.length-1,Math.floor(rand()*items.length))].m;
 if(bot.style==='worst')return ply<6?best.m:opts.at(-1).m;
 if(bot.style==='tactical-blunders'){
  const turn=session?++session.turns:Math.floor(ply/2)+1;
  if(best.score>=99000)return best.m;
  if(session&&session.blunders<session.targets.length&&turn>=session.targets[session.blunders]){
   const bad=opts.filter(x=>best.score-x.score>=250&&x.score> -99000);
   if(bad.length){session.blunders++;return pick(bad);}
  }
  return pick(opts.filter(x=>best.score-x.score<=100));
 }
 if(best.score>=99000&&bot.elo>=700)return best.m;
 const error=bot.style==='adaptive'&&best.score>350?Math.max(.5,bot.error):bot.error;
 if(rand()<error)return pick(bot.elo<500?opts:opts.slice(0,Math.max(2,Math.ceil(opts.length/3))));
 return best.m;
}
