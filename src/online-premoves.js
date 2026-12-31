import {chargeClockMove} from './move-times.js';
import {previewQueue,isLegalReply,PREMOVE_MS} from './premoves.js';
import {clearDrawOfferOnMove} from './draw-offers.js';
import {normalizeVariant,modeOutcome} from './variants.js';

// Private state lives outside the shared game records. All writes run inside
// the same versioned transaction as ordinary moves, including cancellations.
export function saveQueue(state,game,name,position,ply,steps){
  if(!game||game.result||game.variant==='laser'||![game.white,game.black].includes(name))
    throw Error('Premoves unavailable.');
  const side=name===game.white?'w':'b';
  if(!Array.isArray(steps))throw Error('Invalid queue.');
  if(!steps.length){
    if(state.premoves?.[game.id]?.owner===name)delete state.premoves[game.id];
    return;
  }
  if(ply!==game.moves.length||side===position.turn())throw Error('Position changed. Check the board.');
  const preview=previewQueue(position,side,steps);
  if(!preview)throw Error('Invalid premove.');
  state.premoves||={};
  state.premoves[game.id]={owner:name,ply,steps:preview.moves};
}

export function ownQueues(state,name){
  return Object.fromEntries(Object.entries(state.premoves||{})
    .filter(([,entry])=>entry.owner===name).map(([id,{ply,steps}])=>[id,{ply,steps}]));
}

export function playQueuedReply(state,game,position,finish){
  const entry=state.premoves?.[game.id];
  if(!entry)return;
  delete state.premoves[game.id];
  const side=position.turn()==='w'?'white':'black';
  const [step,...rest]=entry.steps;
  if(game.result||entry.owner!==game[side]||entry.ply+1!==game.moves.length||!step||!isLegalReply(position,step))return;
  const time=side+'Ms';
  if(game[time]<=PREMOVE_MS){
    game[time]=0;
    finish(state,game,side==='white'?'black':'white');
    return;
  }
  const played=position.move(step);
  chargeClockMove(game,side,PREMOVE_MS);
  game.moves.push(played.san);
  clearDrawOfferOnMove(game,entry.owner);
  const result=modeOutcome(normalizeVariant(game.variant),position);
  if(result)finish(state,game,result);
  else if(rest.length)state.premoves[game.id]={...entry,ply:game.moves.length,steps:rest};
}
