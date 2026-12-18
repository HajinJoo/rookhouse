import { Chess } from 'chess.js';

// Original, hand-written teaching lines. Each explanation is tied to the exact
// position and the legal SAN move; the teaching bot's playing strength is irrelevant.
const m=(san,why,prompt='')=>({san,why,prompt});
const line=(name,...steps)=>({name,steps});
const lesson=(id,title,level,kind,side,description,...variations)=>({id,title,level,kind,side,description,variations});
const e4=m('e4','White claims central space and opens lines for the bishop and queen.');
const d4=m('d4','White controls e5 and opens a path for the dark-squared bishop.');
const e5=m('e5','Black contests the center immediately and opens the bishop.', 'Match White’s central pawn with your own.');
const d5=m('d5','Black challenges White’s central control with a pawn.', 'Challenge White’s central pawn directly.');
const nf3=m('Nf3','The knight develops with tempo by attacking e5.','Develop the kingside knight to attack e5.');
const nc6=m('Nc6','Black develops the queenside knight and defends e5.');
const qg=[d4,d5,m('c4','White offers a pawn to challenge d5 and gain central influence.','Offer the c-pawn to put pressure on d5.')];
const italian=[e4,e5,nf3,nc6,m('Bc4','The bishop targets f7, a square initially defended only by the king.','Develop the bishop so it looks toward f7.')];
const caro=[e4,m('c6','Black prepares d5 and keeps the light-squared bishop free.','Prepare the central break with the c-pawn.'),m('d4','White builds a broad pawn center.'),m('d5','Black challenges the center without blocking the light-squared bishop.','Advance the d-pawn to challenge e4.')];
const alien=[...caro.slice(0,3),m('d5','Black challenges the center.'),m('Nc3','White develops a knight and protects e4.','Defend e4 by developing the queenside knight.'),m('dxe4','Black captures the central pawn.'),m('Nxe4','White recaptures with the knight, activating it in the center.','Recapture on e4 with the knight.'),m('Nf6','Black develops and attacks the knight on e4.'),m('Ng5','White prepares pressure against f7. This is a risky attacking idea, not a proven advantage.','Move the knight toward f7.')];
export const LESSONS=[
 lesson('italian','Italian Game','Beginner','Opening','w','Develop quickly and put pressure on f7.',
  line('Giuoco Piano',...italian,m('Bc5','Black develops actively and aims at f2.'),m('c3','The pawn supports a future d4 break and keeps the center flexible.','Prepare a strong d4 push with a pawn.'),m('Nf6','Black develops and attacks e4.'),m('d3','White stabilizes e4 and opens the queenside bishop.','Defend the e4 pawn with a central pawn.')),
  line('Two Knights Defense',...italian,m('Nf6','Black develops the second knight and attacks e4.'),m('d3','White protects e4 and keeps a solid center.','Protect e4 with your d-pawn.'),m('Bc5','Black develops the bishop toward f2.'),m('O-O','White castles, protecting the king and activating the rook.','Castle kingside to make the king safer.'))),
 lesson('london','London System','Beginner','Opening','w','Build a dependable center and develop the bishop outside the pawn chain.',
  line('Classical setup',d4,d5,m('Nf3','The knight controls e5 and supports d4.','Develop the kingside knight.'),m('Nf6','Black develops the knight to f6, controlling e4 and preparing kingside castling.'),m('Bf4','White develops the bishop before playing e3.','Bring the dark-squared bishop outside your pawn chain.'),m('e6','Black reinforces d5 and opens the bishop.'),m('e3','White supports d4 while keeping the bishop active.','Support d4 with the e-pawn.'),m('Bd6','Black challenges the active bishop.'),m('Bg3','White retreats while keeping the bishop on an active diagonal.','Retreat the bishop to preserve it.')),
  line('Early ...c5',d4,m('Nf6','Black develops without committing a center pawn.'),m('Nf3','White develops and supports the center.','Develop your kingside knight.'),m('d5','Black places the d-pawn on d5, challenging White’s center.'),m('Bf4','White activates the bishop before locking the pawn chain.','Develop the dark-squared bishop outside the chain.'),m('c5','Black immediately challenges d4.'),m('e3','White reinforces d4 before it is exchanged.','Support your central d-pawn.'))),
 lesson('queens-gambit','Queen’s Gambit','Beginner','Gambit','w','Offer the c-pawn to gain central influence.',
  line('Declined',...qg,m('e6','Black declines the pawn and reinforces d5.'),m('Nc3','White adds pressure on d5 and develops another piece.','Develop a knight that attacks d5.'),m('Nf6','Black strengthens central control.'),m('Nf3','White develops and controls e5.','Develop your other knight.'),m('Be7','Black develops the bishop to e7, clearing f8 for kingside castling.'),m('Bg5','White develops the bishop to attack the knight on f6 and increases central pressure.','Develop the bishop to attack the f6 knight.')),
  line('Accepted',...qg,m('dxc4','Black accepts the offered pawn. White can aim to recover it.'),m('Nf3','White develops and controls e5 before recovering the pawn.','Develop the kingside knight first.'),m('Nf6','Black develops the kingside knight to f6, controlling e4 and d5.'),m('e3','White opens the bishop’s route toward c4.','Open a diagonal to recover the c4 pawn.'),m('e6','Black advances e6 to open the f8 bishop’s diagonal and prepare kingside development.'),m('Bxc4','White recovers the pawn and develops actively.','Recover the c4 pawn with a developing piece.')),
  line('Slav Defense',...qg,m('c6','Black maintains the d5 pawn with c6, keeping the c8 bishop free.'),m('Nf3','White develops and supports d4.','Develop your kingside knight.'),m('Nf6','Black develops to an active square.'),m('Nc3','White increases pressure on d5.','Develop your queenside knight.'))),
 lesson('scotch','Scotch Game','Beginner','Opening','w','Open the center while both sides develop.',
  line('Open center',e4,e5,nf3,nc6,m('d4','White challenges e5 and opens the center.','Challenge Black’s e5 pawn with the d-pawn.'),m('exd4','Black accepts the central exchange.'),m('Nxd4','White recaptures with the knight and gains a central post.','Recapture the pawn with the knight.'),m('Nf6','Black develops the f6 knight to attack e4 and pressure White’s center.'),m('Nc3','White protects e4 and develops another knight.','Defend e4 by developing a knight.'))),
 lesson('vienna','Vienna Gambit','Intermediate','Gambit','w','Prepare an f-pawn attack with the queenside knight developed.',
  line('Central counterattack',e4,e5,m('Nc3','White develops the queenside knight and supports e4.','Develop the queenside knight to protect e4.'),m('Nf6','Black attacks the e4 pawn.'),m('f4','White offers a pawn and challenges e5. The exposed king requires care.','Challenge Black’s e5 pawn with the f-pawn.'),m('d5','Black counters in the center instead of taking the pawn.'),m('fxe5','White captures e5 with the f-pawn and attacks the knight.','Take the e5 pawn with your attacking pawn.'),m('Nxe4','Black uses the center to regain material.'),m('Nf3','White develops and prepares to challenge the central knight.','Develop the kingside knight.')),
  line('Pawn accepted',e4,e5,m('Nc3','White supports e4 and develops.'),m('Nf6','Black develops the f6 knight and attacks the e4 pawn.'),m('f4','White challenges e5 and offers the f-pawn.','Push the f-pawn to challenge e5.'),m('exf4','Black accepts, giving up the e5 pawn’s central position.'),m('e5','White advances with tempo against the f6 knight.','Advance the e-pawn to attack the knight.'),m('Ng8','Black retreats the knight, losing development time.'))),
 lesson('caro-kann','Caro-Kann Defense','Intermediate','Defense','b','Build a resilient center without trapping the light-squared bishop.',
  line('Classical',...caro,m('Nc3','White protects e4 and develops.'),m('dxe4','Black exchanges in the center.','Capture the e4 pawn with your d-pawn.'),m('Nxe4','White recaptures with the knight.'),m('Bf5','Black develops the light-squared bishop before playing e6.','Develop the light-squared bishop to attack the knight.'),m('Ng3','White attacks the bishop and it must find a safe square.'),m('Bg6','Black keeps the bishop while maintaining a solid structure.','Retreat your bishop safely.')),
  line('Advance variation',...caro,m('e5','White advances and gains space.'),m('Bf5','Black develops outside the pawn chain before playing e6.','Bring the bishop out before closing the pawn chain.'),m('Nf3','White develops and reinforces the center.'),m('e6','Black supports d5 and opens the other bishop.','Reinforce your central pawn.'))),
 lesson('sicilian','Sicilian Defense','Intermediate','Defense','b','Fight for the center asymmetrically and create counterplay.',
  line('Najdorf setup',e4,m('c5','Black fights for d4 with the c-pawn rather than copying e4.','Play the c-pawn to challenge d4.'),m('Nf3','White develops and prepares to open the center.'),m('d6','Black controls e5 and prepares development.','Use the d-pawn to control e5.'),m('d4','White offers a central pawn exchange.'),m('cxd4','Black exchanges the c-pawn for a central pawn.','Capture d4 with your c-pawn.'),m('Nxd4','White recaptures with the knight.'),m('Nf6','Black attacks e4 and develops.','Develop your kingside knight with a threat.'),m('Nc3','White develops the c3 knight, defending e4 against the knight on f6.'),m('a6','Black prevents easy knight or bishop jumps to b5 and prepares queenside expansion.','Prevent a jump to b5 with your a-pawn.')),
  line('Alapin',e4,m('c5','Black advances the c-pawn to control d4 without mirroring White’s e-pawn.','Challenge d4 with your c-pawn.'),m('c3','White prepares a broad pawn center.'),m('d5','Black challenges the center before White completes the setup.','Counter in the center immediately.'),m('exd5','White exchanges the central pawn.'),m('Qxd5','Black recaptures, but must be alert to attacks on the queen.','Recapture the d5 pawn.'))),
 lesson('ruy-lopez','Ruy Lopez','Intermediate','Opening','w','Develop with pressure on the knight defending e5.',
  line('Morphy Defense',e4,e5,nf3,nc6,m('Bb5','White attacks the knight that defends e5.','Develop your bishop to pressure the c6 knight.'),m('a6','Black asks the bishop to decide.'),m('Ba4','White keeps pressure on c6 and preserves the bishop.','Retreat while keeping pressure on c6.'),m('Nf6','Black develops the f6 knight to attack e4 and pressure White’s center.'),m('O-O','White castles rather than defending e4 directly; the central tension remains.','Castle kingside.')),
  line('Berlin Defense',e4,e5,nf3,nc6,m('Bb5','White develops the bishop to b5, attacking the c6 knight which defends the e5 pawn.','Pressure the c6 knight with your bishop.'),m('Nf6','Black attacks e4 immediately.'),m('O-O','White makes the king safe and prepares to address the central tension.','Castle kingside.'),m('Nxe4','Black temporarily wins the e4 pawn.'),m('Re1','White uses the rook to pressure the exposed knight.','Attack the knight on e4 with your rook.'))),
 lesson('french','French Defense','Intermediate','Defense','b','Challenge the center and plan pawn breaks against White’s space.',
  line('Advance variation',e4,m('e6','Black prepares d5, though the c8 bishop can be restricted.','Prepare to challenge e4 with the e-pawn.'),m('d4','White builds a two-pawn center.'),m('d5','Black advances d5 to attack e4 and force White to decide how to handle the central tension.','Challenge White’s e-pawn.'),m('e5','White gains space and closes the center.'),m('c5','Black attacks the base of the pawn chain on d4.','Attack the base of the pawn chain with the c-pawn.'),m('c3','White supports the d4 pawn with c3 so Black cannot easily undermine the pawn chain.'),m('Nc6','Black adds pressure to d4 and develops.','Develop a knight to attack d4.')),
  line('Exchange variation',e4,m('e6','Black prepares a central challenge.','Prepare d5.'),m('d4','White adds a pawn on d4, creating a broad center with e4.'),m('d5','Black advances the d-pawn to d5, attacking the e4 pawn and contesting space.','Advance the d-pawn.'),m('exd5','White exchanges, creating a symmetrical structure.'),m('exd5','Black recaptures and frees the c8 bishop.','Recapture the central pawn.'))),
 lesson('evans-gambit','Evans Gambit','Advanced','Gambit','w','Sacrifice a wing pawn for development and central initiative.',
  line('Accepted',...italian,m('Bc5','Black develops the bishop to c5, aiming toward f2 and preparing to castle.'),m('b4','White offers the b-pawn to divert the bishop and gain time.','Offer a wing pawn to attack the bishop.'),m('Bxb4','Black accepts the offered pawn, gaining material but giving White a chance to develop with tempo.'),m('c3','White attacks the bishop with tempo and prepares d4.','Attack the bishop with the c-pawn.'),m('Ba5','Black retreats but maintains the diagonal.'),m('d4','White opens the center, aiming to use the development lead before Black consolidates.','Open the center with your d-pawn.')),
  line('Declined',...italian,m('Bc5','Black develops the bishop to c5, making White’s f2 pawn a potential target.'),m('b4','White offers the b-pawn for time.','Attack the bishop with your b-pawn.'),m('Bb6','Black declines and preserves the bishop.'),m('a4','White gains queenside space and threatens to chase the bishop.','Advance the a-pawn to gain queenside space.'))),
 lesson('kings-gambit','King’s Gambit','Advanced','Gambit','w','Offer the f-pawn for activity, while managing king safety.',
  line('Accepted',e4,e5,m('f4','White attacks e5 and offers the f-pawn. The open kingside makes this risky.','Challenge e5 with the f-pawn.'),m('exf4','Black accepts the offered pawn, gaining material but giving White a chance to develop with tempo.'),m('Nf3','White develops the knight and controls h4, reducing queen-check threats.','Develop a knight that controls h4.'),m('g5','Black supports the advanced f4 pawn.'),m('h4','White undermines the pawn chain and seeks open lines.','Attack the g5 pawn with your h-pawn.')),
  line('Falkbeer Countergambit',e4,e5,m('f4','White offers the f-pawn to challenge e5.','Push the f-pawn.'),m('d5','Black counterattacks the center instead of accepting.'),m('exd5','White captures d5, opening lines but leaving tension on e5.','Take the d5 pawn with your e-pawn.'),m('e4','Black advances with space and attacks the f3 square.'))),
 lesson('danish-gambit','Danish Gambit','Advanced','Gambit','w','Trade pawns for rapid bishop development; attack before the lead fades.',
  line('Double pawn sacrifice',e4,e5,m('d4','White opens the center immediately.','Challenge e5 with the d-pawn.'),m('exd4','Black captures on d4, opening the center and giving White an opportunity to offer another pawn.'),m('c3','White offers a second pawn to open diagonals.','Offer the c-pawn to open lines.'),m('dxc3','Black accepts the offered pawn on c3, trading time in development for material.'),m('Bc4','White develops instead of recapturing, pointing at f7.','Develop the bishop toward f7.'),m('cxb2','Black takes the pawn on b2, allowing White to develop the c1 bishop with a capture.'),m('Bxb2','White develops the second bishop with a capture. Black has extra material, but White has active diagonals.','Develop the remaining bishop by recapturing on b2.')),
  line('Recover one pawn',e4,e5,m('d4','White challenges the center.'),m('exd4','Black captures on d4, removing White’s central pawn and inviting the next gambit move.'),m('c3','White offers the c-pawn to open diagonals for rapid development.','Offer the c-pawn.'),m('dxc3','Black accepts the offered pawn on c3, trading time in development for material.'),m('Nxc3','White recaptures and develops, choosing a less speculative approach.','Recapture the pawn with a developing knight.'))),
 lesson('alien-gambit','Alien Gambit','Advanced','Gambit','w','Explore a speculative knight sacrifice against the Caro-Kann, not a guaranteed winning line.',
  line('Knight sacrifice',...alien,m('h6','Black attacks the knight on g5 with the h-pawn, forcing White to decide whether to retreat or sacrifice.'),m('Nxf7','White sacrifices the knight to pull the king out. This sacrifices real material and can be refuted with accurate defense.','Capture f7 with the knight to force a king decision.'),m('Kxf7','Black accepts the sacrifice. The king loses castling rights, but Black has extra material.'),m('Nf3','White develops and prepares to bring more pieces into the attack. Do not assume this compensates for the knight.','Develop your remaining knight to continue the attack.')),
  line('Alternative defense',...alien,m('e6','Black supports central development and frees the bishop; the knight sacrifice is not forced.'),m('N1f3','White develops the other knight instead of automatically sacrificing.','Develop the knight on g1.'))),
 lesson('kings-indian','King’s Indian Defense','Advanced','Defense','b','Allow a broad white center, then challenge it with pawn breaks.',
  line('Classical',d4,m('Nf6','Black develops and controls e4.','Develop your kingside knight.'),m('c4','White advances c4, placing pressure on d5 and preparing a broad center.'),m('g6','Black prepares to fianchetto the bishop.','Prepare the bishop’s long diagonal.'),m('Nc3','White develops the c3 knight to support d4 and prepare e4.'),m('Bg7','Black places the bishop on the long diagonal.','Fianchetto the kingside bishop.'),m('e4','White builds a broad pawn center.'),m('d6','Black controls e5 and prepares a central break.','Control e5 with your d-pawn.'),m('Nf3','White develops and supports the center.'),m('O-O','Black castles before challenging the center.','Castle kingside.'),m('Be2','White develops the bishop to e2, clearing f1 for kingside castling.'),m('e5','Black challenges the center and creates strategic tension.','Challenge the center with your e-pawn.')))
];
export function getLesson(id){return LESSONS.find(l=>l.id===id);}
export function lessonPosition(lesson,variation,cursor){
 const chess=new Chess();
 const steps=lesson.variations[variation].steps;
 for(let i=0;i<Math.min(cursor,steps.length);i++)chess.move(steps[i].san);
 return chess;
}
export function nextLessonMove(lesson,variation,cursor,chess){
 const step=lesson.variations[variation].steps[cursor];
 if(!step)return null;
 const move=chess.moves({verbose:true}).find(m=>m.san===step.san);
 if(!move)throw new Error('Invalid lesson move: '+step.san);
 return {...step,move,exercise:move.color===lesson.side&&!!step.prompt};
}
export function commonLessonPrefix(lesson,first,second){
 const a=lesson.variations[first].steps,b=lesson.variations[second].steps;
 let i=0;while(i<a.length&&i<b.length&&a[i].san===b[i].san)i++;
 return i;
}
export function predictionPoints(move,flip=false){
 const point=s=>{const f=s.charCodeAt(0)-97,r=8-Number(s[1]);return [(flip?7-f:f)*100+50,(flip?7-r:r)*100+50];};
 const a=point(move.from),b=point(move.to);
 if(move.piece==='n'){
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const middle=Math.abs(dx)>Math.abs(dy)?[b[0],a[1]]:[a[0],b[1]];
  return [a,middle,b];
 }
 return [a,b];
}
export function describeExplorationMove(move,after=null){
 const name={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'}[move.piece];
 const victim={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'}[move.captured];
 if(move.san.endsWith('#'))return move.san+' delivers checkmate.';
 if(move.flags.includes('k')||move.flags.includes('q'))return 'Castling moves the king and rook together, often improving king safety.';
 const detail=move.captured?' captures the '+victim+' on '+move.to:' moves the '+name+' to '+move.to;
 const base=move.san+detail+(move.san.includes('+')?' and gives check.':'.');
 if(!after)return base+' Consider the resulting threats, central control and piece activity.';
 const opponent=move.color==='w'?'b':'w';
 const values={k:100,q:9,r:5,b:3,n:3,p:1};
 const names={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
 const targets=after.board().flat().filter(p=>p?.color===opponent&&p.type!=='k'&&after.attackers(p.square,move.color).includes(move.to)).sort((a,b)=>values[b.type]-values[a.type]);
 if(targets.length&&values[targets[0].type]>=3){
   const target=targets[0];
   return base+' The moved piece now puts pressure on the '+names[target.type]+' on '+target.square+'. Check whether that piece is defended.';
 }
 const center=['d4','e4','d5','e5'].filter(square=>after.attackers(square,move.color).includes(move.to));
 if(center.length)return base+' The moved piece now influences '+center.join(' and ')+', helping contest the center.';
 if((move.piece==='n'||move.piece==='b')&&move.from[1]===(move.color==='w'?'1':'8'))return base+' That develops a piece from its starting rank. Look for a way to coordinate it with the rest of your army.';
 return base+' Check which squares the move leaves defended or undefended before choosing your next move.';

}
