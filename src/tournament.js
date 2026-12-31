// Server-authoritative single-elimination tournaments; no separate database table.
export const tournamentSizes=[2,4,6,8,10,12];
export const tournamentBracketSize=size=>2**Math.ceil(Math.log2(size));
const need=(ok,message)=>{if(!ok)throw Error(message);};
export function createTournament(state,host,input,makeId,now=Date.now()){
 const size=Number(input?.size),minutes=Number(input?.minutes),increment=Number(input?.increment);
 need(tournamentSizes.includes(size),'Choose an even number of players from 2 to 12.');
 need(Number.isInteger(minutes)&&minutes>=1&&minutes<=60&&Number.isInteger(increment)&&increment>=0&&increment<=30,'Invalid time control.');
 const friends=input?.friends;
 need(Array.isArray(friends)&&friends.length===size-1&&new Set(friends).size===friends.length,'Select exactly '+(size-1)+' different friends.');
 need(friends.every(n=>typeof n==='string'&&n!==host.name&&host.friends.includes(n)&&Object.hasOwn(state.users,n)),'Only your friends can be invited.');
 need(!Object.values(state.tournaments).some(t=>t.host===host.name&&['lobby','running'].includes(t.status)),'Finish or cancel your existing tournament first.');
 const t={id:makeId(),host:host.name,size,minutes,increment,players:[host.name,...friends],accepted:[host.name],status:'lobby',rounds:[],champion:null,createdAt:now};
 state.tournaments[t.id]=t;return t;
}
function startMatch(state,t,pair,makeId,now,swap=false){
 const [a,b]=pair.players,white=swap?b:a,black=swap?a:b,id=makeId();
 state.games[id]={id,tournamentId:t.id,createdAt:now,white,black,moves:[],moveTimes:[],whiteMs:t.minutes*60000,blackMs:t.minutes*60000,increment:t.increment,rated:false,variant:'standard',updated:now,result:null};
 pair.games.push(id);pair.game=id;
}
function addRound(state,t,players,makeId,now){
 const round=[];
 for(let i=0;i<players.length;i+=2){
  const entrants=players.slice(i,i+2).filter(Boolean);
  const pair={players:entrants,games:[],game:null,winner:null};
  if(entrants.length===1)pair.winner=entrants[0];
  else startMatch(state,t,pair,makeId,now);
  round.push(pair);
 }
 t.rounds.push(round);
}
export function tournamentAction(state,me,action,input,makeId,now=Date.now()){
 if(action==='tournament_create')return createTournament(state,me,input,makeId,now);
 const t=state.tournaments[input?.id];
 need(t&&t.players.includes(me.name),'Tournament unavailable.');
 if(action==='tournament_accept'){need(t.status==='lobby','Invitations are closed.');if(!t.accepted.includes(me.name))t.accepted.push(me.name);}
 else if(action==='tournament_decline'){need(t.status==='lobby'&&me.name!==t.host,'Invitation unavailable.');t.status='cancelled';}
 else if(action==='tournament_cancel'){need(t.host===me.name&&t.status==='lobby','Only the host can cancel a waiting tournament.');t.status='cancelled';}
 else if(action==='tournament_start'){
  need(t.host===me.name&&t.status==='lobby'&&t.accepted.length===t.size,'Every invited player must accept before starting.');
  t.status='running';const players=[...t.players].sort((a,b)=>state.users[b].rating-state.users[a].rating);
  const bracketSize=tournamentBracketSize(players.length);
  let seeded=[];
  if(bracketSize===players.length){
   for(let i=0;i<players.length/2;i++)seeded.push(players[i],players[players.length-1-i]);
  }else{
   // Spread the top seeds across the bracket and give them the empty slots.
   let slots=[1,2];
   while(slots.length<bracketSize){
    const complement=slots.length*2+1;
    slots=slots.flatMap(seed=>[seed,complement-seed]);
   }
   seeded=slots.map(seed=>players[seed-1]??null);
  }
  addRound(state,t,seeded,makeId,now);
 }else need(false,'Unknown tournament action.');
 return t;
}
export function advanceTournaments(state,makeId,now=Date.now()){
 let changed=false;
 for(const t of Object.values(state.tournaments)){
  if(t.status!=='running')continue;
  const round=t.rounds.at(-1);
  for(const pair of round){
   if(pair.winner)continue;
   const game=state.games[pair.game];
   if(!game?.result)continue;
   if(game.result==='draw'){
    const prevWhite=game.white;
    startMatch(state,t,pair,makeId,now,prevWhite===pair.players[0]);
   }else pair.winner=game[game.result];
   changed=true;
  }
  if(round.every(p=>p.winner)){
   const winners=round.map(p=>p.winner);
   if(winners.length===1){t.status='finished';t.champion=winners[0];}
   else addRound(state,t,winners,makeId,now);
   changed=true;
  }
 }
 return changed;
}
export function tournamentStandings(t,games){
 const rows=t.players.map(name=>({name,wins:0,losses:0,draws:0}));
 const byName=Object.fromEntries(rows.map(r=>[r.name,r]));
 for(const round of t.rounds)for(const pair of round)for(const id of pair.games){
  const g=games[id];if(!g?.result)continue;
  if(g.result==='draw'){byName[g.white].draws++;byName[g.black].draws++;}
  else {byName[g[g.result]].wins++;byName[g[g.result==='white'?'black':'white']].losses++;}
 }
 return rows.sort((a,b)=>Number(b.name===t.champion)-Number(a.name===t.champion)||b.wins-a.wins||a.losses-b.losses||a.name.localeCompare(b.name));
}
