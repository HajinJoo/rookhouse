// Match clocks are authoritative; store charged milliseconds by ply, never
// infer individual timings from the final clock or include earned increments.
export const validMoveTime=ms=>Number.isFinite(ms)&&ms>=0;
export function clockElapsed(updated,now){
 return Math.max(0,now-updated);
}
export function recordMoveTime(record,ply,ms){
 if(!Number.isInteger(ply)||ply<0)return;
 if(!Array.isArray(record.moveTimes))record.moveTimes=[];
 // Matches already underway when timing is introduced retain unknown earlier moves.
 while(record.moveTimes.length<ply)record.moveTimes.push(null);
 record.moveTimes[ply]=validMoveTime(ms)?Math.round(ms):null;
}
// Charge a completed legal ply, before pushing its SAN into the move log.
export function chargeClockMove(game,side,elapsed){
 const key=side+'Ms';
 if(!validMoveTime(elapsed)||game[key]<=elapsed)return false;
 game[key]=game[key]-elapsed+game.increment*1000;
 recordMoveTime(game,game.moves.length,elapsed);
 return true;
}
export function humanMoveTimes(record,count,human){
 if(!human||!Array.isArray(record?.moveTimes))return null;
 const times=Array.from({length:count},(_,i)=>validMoveTime(record.moveTimes[i])?record.moveTimes[i]:null);
 if(!times.some(validMoveTime))return null;
 return {times,max:Math.max(1,...times.filter(validMoveTime))};
}
export function formatMoveTime(ms){
 if(!validMoveTime(ms))return '—';
 return ms>0&&ms<100?'<0.1s':(ms/1000).toFixed(1)+'s';
}
export function moveTimeWidth(ms,max){
 return validMoveTime(ms)&&validMoveTime(max)&&max>0?Math.max(0,Math.min(100,ms/max*100)):0;
}
