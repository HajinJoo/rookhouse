// Original Rookhouse mode catalog. Rules links are for reference only.
export const VARIANTS=[
{id:'laser',name:'Laser Chess',color:'#9d654c',icon:'<path d="M4 20 11 5l2 9 7-3-8 10-1-6Z" fill="#ffc38a"/><circle cx="18" cy="6" r="2" fill="#f5e4b9"/>',summary:'Transform your first pawn and use its special ability.',rules:'Rookhouse casual variant. A transformed pawn can use its laser instead of moving. Kings are protected, and the laser pawn loves rooks too much to blast them. The pawn can still be captured normally.',ready:true},
{id:'threecheck',name:'Three-Check',color:'#63774a',icon:'<path d="m3 6 3 3 5-6M3 13l3 3 5-6M13 17l3 3 5-6" fill="none" stroke="#d6e5a5" stroke-width="2.4"/>',summary:'Deliver three checks to win.',rules:'Standard moves and checkmate apply. Delivering a third check wins immediately. A double check counts as one check.',ready:true,source:'https://lichess.org/variant/threeCheck'},
{id:'hill',name:'King of the Hill',color:'#8c754c',icon:'<path d="m2 21 10-13 10 13Z" fill="#c7b17b"/><path d="M12 2v9M8 5h8" stroke="#fff1cf" stroke-width="2.5"/>',summary:'Race your king to the four central squares.',rules:'Win by checkmate or by legally moving your king onto d4, e4, d5 or e5. You may not move into check.',ready:true,source:'https://lichess.org/variant/kingOfTheHill'},
{id:'fourplayer',name:'4 Player Chess',color:'#586984',icon:'<path d="M2 8h6V2h8v6h6v8h-6v6H8v-6H2Z" fill="#aebfd5"/><path d="M9 2h6v6H9Z" fill="#d86e66"/><path d="M16 9h6v6h-6Z" fill="#6e9cce"/><path d="M9 16h6v6H9Z" fill="#e8c36d"/><path d="M2 9h6v6H2Z" fill="#8eb878"/>',summary:'Four armies share a cross-shaped board.',rules:'Four players take turns clockwise on a 14×14 cross-shaped board. In teams, opposite players cooperate and the first team to mate an enemy wins. Free-for-all uses capture and check bonuses, elimination and final points.',source:'https://support.chess.com/en/articles/8614233-4-player-chess-4pc'},
{id:'960',name:'Chess960',color:'#817052',icon:'<path d="M3 5h18M17 2l4 3-4 3M21 19H3m4-3-4 3 4 3" fill="none" stroke="#e8d4a4" stroke-width="2"/><path d="M9 8h6v8H9Z" fill="#e8d4a4"/>',summary:'Shuffle the back rank into one of 960 positions.',rules:'Both sides share the same randomized back rank. Bishops occupy opposite colors; the king starts between the rooks. Special castling rules place the king and rook on their normal final squares.',source:'https://lichess.org/variant/chess960'},
{id:'crazyhouse',name:'Crazyhouse',color:'#6e7b67',icon:'<path d="m2 10 10-8 10 8v12H2Z" fill="#c9d6b9"/><path d="M12 6v12M7 12h10" stroke="#485d42" stroke-width="2.4"/>',summary:'Captured pieces become reserves to drop back.',rules:'Capture a piece to add it to your reserve in your color. A turn may be used to drop a reserve piece on an empty square. Pawns cannot be dropped on the first or eighth rank; captured promoted pieces revert to pawns.',source:'https://lichess.org/variant/crazyhouse'},
{id:'atomic',name:'Atomic',color:'#917344',icon:'<circle cx="12" cy="12" r="3" fill="#f5d78c"/><ellipse cx="12" cy="12" rx="10" ry="4" fill="none" stroke="#e5c47b" stroke-width="2"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)" fill="none" stroke="#e5c47b" stroke-width="2"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)" fill="none" stroke="#e5c47b" stroke-width="2"/>',summary:'Captures remove nearby pieces.',rules:'A capture removes both involved pieces and adjacent non-pawns. Kings cannot make captures that remove themselves. A king lost to the capture effect ends the game; special check rules apply.',source:'https://lichess.org/variant/atomic'},
{id:'horde',name:'Horde',color:'#746b58',icon:'<g fill="#e4d3ae"><circle cx="6" cy="7" r="3"/><path d="M3 11h6l2 5H1Z"/><circle cx="18" cy="7" r="3"/><path d="M15 11h6l2 5H13Z"/><circle cx="12" cy="15" r="3"/><path d="M9 19h6l2 4H7Z"/></g>',summary:'An army of pawns against a normal chess army.',rules:'White begins with a horde of pawns and no king. White tries to checkmate Black; Black must remove every white piece. Special starting positions and pawn movement rules apply.',source:'https://lichess.org/variant/horde'},
{id:'racing',name:'Racing Kings',color:'#537f80',icon:'<path d="M3 3v19M4 4h16v11H4Z" fill="#b7d9d1"/><path d="M4 4h4v4H4Zm8 0h4v4h-4Zm-4 4h4v4H8Zm8 0h4v4h-4ZM4 12h4v3H4Zm8 0h4v3h-4Z" fill="#4b676a"/>',summary:'Race kings to the eighth rank without checking.',rules:'Both armies start near the bottom. A move may neither give check nor leave your king in check. Reach rank eight to win; Black gets an equalizing reply if White arrives first.',source:'https://lichess.org/variant/racingKings'},
{id:'antichess',name:'Giveaway / Antichess',color:'#67638b',icon:'<path d="M3 10h18v12H3Zm-1-5h20v5H2Z" fill="#d1c9e8"/><path d="M12 5v17M12 5C4-5 1 8 12 5Zm0 0c8-10 11 3 0 0Z" fill="none" stroke="#62577e" stroke-width="2"/>',summary:'Lose all your pieces or get stalemated.',rules:'Captures are compulsory. The king is not royal, and check and castling do not apply. Win by losing all your pieces or having no legal move.',source:'https://lichess.org/variant/antichess'},
{id:'bughouse',name:'Bughouse',color:'#657e53',icon:'<rect x="2" y="4" width="9" height="12" rx="1" fill="#d9e5b8"/><rect x="13" y="8" width="9" height="12" rx="1" fill="#b1c88b"/><path d="M4 7h5m-5 4h5m6 0h5m-5 4h5M10 20h-5m9-16h5" stroke="#516841" stroke-width="1.5"/>',summary:'Two teammates play on two linked boards.',rules:'Four players form two teams. Captures go to your partner’s reserve, and your partner may drop them on their board. A decisive result on either board ends the match.',source:'https://support.chess.com/en/articles/8615092-what-is-bughouse'}
];
export function laserTargetError(piece,color){
 if(!piece||piece.color===color)return 'Select an opposing piece.';
 if(piece.type==='k')return 'Kings cannot be targeted with the laser.';
 if(piece.type==='r')return 'The laser pawn loves rooks too much to blast them.';
 return null;
}
export const variantById=id=>VARIANTS.find(v=>v.id===id);
export const extraRule=id=>id==='threecheck'||id==='hill';
export const normalizeVariant=id=>['laser','threecheck','hill'].includes(id)?id:'standard';
export function variantOutcome(id,position){
 if(id==='hill'){
   for(const sq of ['d4','e4','d5','e5']){const p=position.get(sq);if(p?.type==='k')return p.color==='w'?'white':'black';}
 }
 if(id==='threecheck'){
   const checks={w:0,b:0};
   for(const move of position.history({verbose:true}))if(/[+#]/.test(move.san))checks[move.color]++;
   if(checks.w>=3)return 'white';if(checks.b>=3)return 'black';
 }
 return null;
}
export function checkCount(position){const checks={w:0,b:0};for(const move of position.history({verbose:true}))if(/[+#]/.test(move.san))checks[move.color]++;return checks;}

export function modeOutcome(id,position){
 const special=variantOutcome(id,position);if(special)return special;
 if(position.isCheckmate())return position.turn()==='w'?'black':'white';
 if(extraRule(id)){
   if(position.isStalemate()||position.isThreefoldRepetition()||Number(position.fen().split(' ')[4])>=100)return 'draw';
   if(id==='threecheck'&&position.board().flat().filter(Boolean).every(p=>p.type==='k'))return 'draw';
   return null;
 }
 return position.isDraw()?'draw':null;
}
