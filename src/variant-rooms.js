import {recordMoveTime} from './move-times.js';
import {customModes,newCustomGame,customMove,clone} from './custom-variants.js';
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
export const seatCount=mode=>['fourplayer','bughouse'].includes(mode)?4:2;
export const boardSeat=(room,index,turn)=>room.variant==='bughouse'?index*2+turn:turn;
export const roomTeam=(room,seat)=>room.variant==='bughouse'?(seat<2?seat:3-seat):room.variant==='fourplayer'?seat%2:seat;
export function newVariantRoom(variant,players,minutes=10,increment=0,id='local',now=Date.now()){
 need(customModes.includes(variant),'Unknown variant.');
 need(players.length===seatCount(variant),'Wrong player count.');
 need(Number.isInteger(minutes)&&minutes>=1&&minutes<=60&&Number.isInteger(increment)&&increment>=0&&increment<=30,'Invalid time control.');
 const position=newCustomGame(variant);
 return {id,variant,players,accepted:[players[0]],host:players[0],status:'lobby',position,initialPosition:clone(position),moveTimes:[],clocks:players.map(()=>minutes*60000),increment,minutes,updated:[],createdAt:now};
}
export function startVariantRoom(room,now=Date.now()){
 need(room.status==='lobby'&&room.accepted.length===room.players.length,'Everyone must accept first.');
 room.status='running';room.updated=room.position.boards.map(()=>now);return room;
}
export function remaining(room,seat,now=Date.now()){
 if(room.status!=='running')return room.clocks[seat];
 const bi=room.variant==='bughouse'?Math.floor(seat/2):0,board=room.position.boards[bi];
 return Math.max(0,room.clocks[seat]-(boardSeat(room,bi,board.turn)===seat?Math.max(0,now-room.updated[bi]):0));
}
function finishRoom(room,result,now){room.clocks=room.clocks.map((_,s)=>remaining(room,s,now));room.position.result=result;room.status='finished';}
export function tickVariantRoom(room,now=Date.now()){
 if(room.status!=='running')return false;
 const timedOut=room.clocks.map((_,s)=>s).filter(s=>remaining(room,s,now)<=0);
 if(!timedOut.length)return false;
 const teams=new Set(timedOut.map(s=>roomTeam(room,s)));
 finishRoom(room,teams.size>1?{draw:true,reason:'timeout'}:{winner:1-roomTeam(room,timedOut[0]),reason:'timeout'},now);return true;
}
export function roomMove(room,index,input,seat,now=Date.now()){
 need(room.status==='running','Game is not running.');
 if(tickVariantRoom(room,now))return;
 const board=room.position.boards[index];need(board&&boardSeat(room,index,board.turn)===seat,'Not your turn.');
 const left=remaining(room,seat,now),elapsed=room.clocks[seat]-left,ply=room.position.log.length;
 customMove(room.position,index,input);
 if(!room.botMode)recordMoveTime(room,ply,elapsed);
 room.clocks[seat]=left+room.increment*1000;room.updated[index]=now;
 if(room.position.result)finishRoom(room,room.position.result,now);
}
export function roomResign(room,seat,now=Date.now()){
 need(room.status==='running'&&seat>=0&&seat<room.players.length,'Game unavailable.');
 finishRoom(room,{winner:1-roomTeam(room,seat),reason:'resign'},now);
}
export function variantRoomAction(state,me,action,input,makeId,now=Date.now()){
 if(action==='variant_create'){
  const variant=input?.variant,players=input?.players;
  need(customModes.includes(variant)&&Array.isArray(players)&&players.length===seatCount(variant)-1,'Select the correct number of friends.');
  need(new Set(players).size===players.length&&players.every(n=>typeof n==='string'&&n!==me.name&&me.friends.includes(n)&&Object.hasOwn(state.users,n)),'Invite distinct friends only.');
  const room=newVariantRoom(variant,[me.name,...players],Number(input.minutes),Number(input.increment),makeId(),now);
  state.variantRooms[room.id]=room;return room;
 }
 const room=state.variantRooms[input?.id],seat=room?.players.indexOf(me.name)??-1;
 need(room&&seat>=0,'Variant room unavailable.');
 if(action==='variant_accept'){need(room.status==='lobby','Invitation closed.');if(!room.accepted.includes(me.name))room.accepted.push(me.name);if(room.accepted.length===room.players.length)startVariantRoom(room,now);}
 else if(action==='variant_decline'){need(room.status==='lobby','Invitation closed.');room.status='cancelled';}
 else if(action==='variant_move'){roomMove(room,Number(input.board),input.move,seat,now);}
 else if(action==='variant_resign'){roomResign(room,seat,now);}
 else need(false,'Unknown variant action.');
 return room;
}
