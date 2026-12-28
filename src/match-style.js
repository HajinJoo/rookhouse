import {pieceSets,boardThemes,DEFAULT_BOARD,DEFAULT_PIECES} from './appearance.js';
export function matchStyle(s){
 return {
  board:boardThemes.includes(s?.board)?s.board:DEFAULT_BOARD,
  pieces:pieceSets.includes(s?.pieces)?s.pieces:DEFAULT_PIECES,
  capture:['shatter','burst','ascend'].includes(s?.capture)?s.capture:'classic',
  intro:['swords','orbit','off'].includes(s?.intro)?s.intro:'slide'
 };
}
