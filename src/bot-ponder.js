import {Chess} from 'chess.js';
import {analyzeBot} from './bot-search.js';
import {getBot} from './bots.js';

// Predict a plausible opponent move, then analyze the resulting board.
// The prediction knows only the position available on the opponent's turn.
export function ponderReply({fen,bot,counts,lastTo,ms=450}){
 const board=new Chess(fen);
 const prediction=analyzeBot({fen,bot:getBot('atlas'),counts,lastTo,ms:Math.min(140,ms*.35),effort:.65});
 const reply=prediction.choices[0];
 if(!reply)return null;
 const played=board.move(reply);
 if(board.isGameOver())return null;
 const expected=board.fen();
 const historyCounts=new Map(counts||[]);
 historyCounts.set(board._hash,(historyCounts.get(board._hash)||0)+1);
 const result=analyzeBot({fen:expected,bot,counts:historyCounts,lastTo:played.to,ms:Math.max(25,ms*.65),effort:.8});
 return result.choices.length?{expected,choices:result.choices,profile:result.profile}:null;
}
