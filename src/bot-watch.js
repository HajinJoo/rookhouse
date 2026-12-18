import { Chess } from 'chess.js';
import { customModes } from './custom-variants.js';
export const WATCH_TTL=45000, WATCH_FINAL_TTL=180000;
const square=s=>typeof s==='string'&&/^[a-h][1-8]$/.test(s);
const validId=s=>typeof s==='string'&&/^[a-f0-9]{24}$/.test(s);
const requireValue=(ok,msg)=>{if(!ok)throw Error(msg);};
const safeClock=n=>{requireValue(Number.isFinite(n)&&n>=0&&n<=86400000,'Invalid watch clock');return Math.floor(n);};
const safeText=(s,n)=>typeof s==='string'?s.slice(0,n):'';
const safeRoles=['p','n','b','r','q','k'];
const safeCounter=value=>Number.isSafeInteger(value)&&value>=0?value:null;
const safeMoveFlags=move=>({capture:move.capture===true,check:move.check===true,castle:move.castle===true,drop:move.drop===true,promotion:move.promotion===true});
function safeLaser(effect){
 if(!effect||!validId(effect.id)||!square(effect.from)||!['w','b'].includes(effect.color))return null;
 const base={id:effect.id,from:effect.from,color:effect.color,ply:safeCounter(effect.ply)};
 if(effect.kind==='transform')return {...base,kind:'transform'};
 if(effect.kind!=='fire'||!square(effect.to)||!['p','n','b','q'].includes(effect.victim)||!['w','b'].includes(effect.victimColor))return null;
 return {...base,kind:'fire',to:effect.to,victim:effect.victim,victimColor:effect.victimColor};
}
function safeCustom(input,variant){
 const n=variant==='fourplayer'?14:8,count=n===14?4:2;
 requireValue(input&&Array.isArray(input.boards)&&input.boards.length===(variant==='bughouse'?2:1),'Invalid watch boards');
 return {id:variant,boards:input.boards.map(b=>{
  requireValue(b&&b.n===n&&b.count===count&&Number.isInteger(b.turn)&&b.turn>=0&&b.turn<count&&Array.isArray(b.cells)&&b.cells.length===n*n,'Invalid board');
  const cells=b.cells.map(p=>{if(p===null)return null;requireValue(p&&Number.isInteger(p.s)&&p.s>=0&&p.s<count&&safeRoles.includes(p.r),'Invalid piece');return {s:p.s,r:p.r};});
  const pockets=Array.from({length:count},(_,i)=>Object.fromEntries(safeRoles.slice(0,5).map(r=>{const value=b.pockets?.[i]?.[r]??0;requireValue(Number.isInteger(value)&&value>=0&&value<=128,'Invalid reserve');return [r,value];})));
  const idx=i=>Number.isInteger(i)&&i>=0&&i<n*n;
  const m=b.last;
  const last=m&&idx(m.to)?{from:idx(m.from)?m.from:null,to:m.to,...safeMoveFlags(m),captureSquare:idx(m.captureSquare)?m.captureSquare:null,ply:safeCounter(m.ply),
   rook:idx(m.rook?.from)&&idx(m.rook?.to)?{from:m.rook.from,to:m.rook.to}:null}:null;
  return {id:variant,n,count,turn:b.turn,cells,pockets,last};
 })};
}
export function publishBotWatch(state,me,input,bots,now=Date.now()){
 requireValue(input&&validId(input.id),'Invalid watch ID');
 const old=state.botWatches[me.name];
 if(input.close===true){if(old?.id===input.id)delete state.botWatches[me.name];return;}
 requireValue(JSON.stringify(input).length<=60000,'Watch update too large');
 if(old?.id===input.id&&old.result)return; // idempotent retry of a completed snapshot
 const variant=input.variant,custom=customModes.includes(variant);
 requireValue(custom||['standard','laser','hill','threecheck'].includes(variant),'Invalid variant');
 const bot=bots.find(b=>b.id===input.botId);
 requireValue(custom||bot,'Unknown bot');
 const clockCount=custom&&['fourplayer','bughouse'].includes(variant)?4:2;
 requireValue(Array.isArray(input.clocks)&&input.clocks.length===clockCount,'Invalid clocks');
 const clocks=input.clocks.map(safeClock);
 const roster=custom?Array.from({length:clockCount},(_,seat)=>seat===0?me.name:(bots.find(b=>b.id===input.botIds?.[seat])?.name||'Rook bot '+seat)):null;
 const result=input.result??null;
 requireValue(result===null||result==='win'||result==='loss'||result==='draw','Invalid result');
 let position,turn,botSide;
 if(custom){position=safeCustom(input.position,variant);turn=position.boards.map(b=>b.turn);}
 else {requireValue(typeof input.fen==='string'&&input.fen.length<=120,'Invalid FEN');const c=new Chess(input.fen);position=c.fen();turn=c.turn();botSide=input.botSide;requireValue(['w','b'].includes(botSide),'Invalid bot side');}
 const captures=Array.isArray(input.captures)?input.captures.slice(0,128).filter(m=>['w','b'].includes(m?.color)&&safeRoles.slice(0,5).includes(m.captured)).map(m=>({color:m.color,captured:m.captured})):[];
 const m=input.last;
 const last=m&&square(m.from)&&square(m.to)?{from:m.from,to:m.to,...safeMoveFlags(m),captureSquare:square(m.captureSquare)?m.captureSquare:null,
  rook:square(m.rook?.from)&&square(m.rook?.to)?{from:m.rook.from,to:m.rook.to}:null}:null;
 const laser=variant==='laser'?['w','b'].map(color=>({color,square:square(input.laser?.[color]?.first)&&input.laser[color].active?input.laser[color].first:null})):null;
 state.botWatches[me.name]={id:input.id,owner:me.name,variant,custom,botId:bot?.id??null,botName:custom?roster.slice(1).join(' · '):bot?.name??'Rook bots',players:roster,botElo:bot?.elo??null,botSide,position,turn,clocks,started:input.started===true,result,captures,last,ply:safeCounter(input.ply),laser,laserEffect:variant==='laser'?safeLaser(input.laserEffect):null,dialogue:safeText(input.dialogue,180),updatedAt:now};
}
export function visibleBotWatches(state,me,now=Date.now()){
 return Object.values(state.botWatches||{}).filter(w=>{
  const owner=state.users[w.owner];return owner&&w.owner!==me.name&&me.friends?.includes(w.owner)&&owner.friends?.includes(me.name)&&now-w.updatedAt<(w.result?WATCH_FINAL_TTL:WATCH_TTL);
 });
}
export function pruneBotWatches(state,now=Date.now()){
 let changed=false;for(const [owner,w] of Object.entries(state.botWatches||{})){if(now-w.updatedAt>=(w.result?WATCH_FINAL_TTL:WATCH_TTL)){delete state.botWatches[owner];changed=true;}}return changed;
}
