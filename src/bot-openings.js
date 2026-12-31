// Small hand-authored repertoire. Every book move must match a current legal move.
// Ratings select familiarity and book depth, not an asserted measured Elo.
const lines=[
 ['Italian Game',0,'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O'],
 ['Italian Game',0,'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Bc5 O-O d6 c3 O-O'],
 ['Four Knights',0,'e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 O-O O-O'],
 ['Queen’s Gambit',1,'d4 d5 c4 e6 Nc3 Nf6 Nf3 Be7 Bg5 O-O e3'],
 ['London System',0,'d4 d5 Nf3 Nf6 Bf4 e6 e3 Bd6 Bg3 O-O Bd3'],
 ['London System',0,'d4 Nf6 Nf3 d5 Bf4 e6 e3 c5 c3 Nc6'],
 ['Scotch Game',1,'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nc3 Bb4'],
 ['Vienna Game',1,'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3'],
 ['King’s Gambit',1,'e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5'],
 ['Ruy Lopez',2,'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O'],
 ['Sicilian Defense',2,'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6'],
 ['Sicilian Defense',2,'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 Nc3 Bg7 Be3 Nf6'],
 ['French Defense',1,'e4 e6 d4 d5 Nc3 Nf6 e5 Nfd7 f4 c5 Nf3 Nc6'],
 ['Caro-Kann Defense',1,'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 Nf3 Nd7'],
 ['Scandinavian Defense',0,'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6'],
 ['Slav Defense',1,'d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5'],
 ['King’s Indian Defense',2,'d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5'],
 ['Nimzo-Indian Defense',2,'d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5'],
 ['English Opening',2,'c4 e5 Nc3 Nf6 g3 d5 cxd5 Nxd5 Bg2 Nb6'],
 ['Réti Opening',2,'Nf3 d5 c4 e6 g3 Nf6 Bg2 Be7 O-O O-O'],
 ['Alapin Sicilian',1,'e4 c5 c3 d5 exd5 Qxd5 d4 Nf6 Nf3 e6'],
 ['Queen’s Gambit Accepted',1,'d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5'],
 ['Pirc Defense',2,'e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O'],
 ['Bongcloud',0,'e4 e5 Ke2 Nf6 Nf3 Nc6'],
 ['Wayward Queen Attack',0,'e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6'],
 ['Alien Gambit',2,'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 h6 Nxf7 Kxf7 Nf3']
].map(([name,tier,san])=>({name,tier,moves:san.split(' ')}));
// First choice and backup suit each bot's middlegame plan.
const repertoire={
 sprout:['Italian Game','London System'],
 milo:['Four Knights','Scandinavian Defense'],
 pip:['London System','Italian Game'],
 duckymon:['Four Knights','Italian Game'],
 cora:['Scandinavian Defense','Italian Game'],
 benny:['London System','Four Knights'],
 canvas:['English Opening','Réti Opening'],
 dash:['Scotch Game','Vienna Game'],
 jazz:['King’s Gambit','Vienna Game'],
 tempo:['Vienna Game','Scotch Game'],
 echo:['Italian Game','French Defense'],
 pixel:['Four Knights','Vienna Game'],
 iris:['Caro-Kann Defense','Slav Defense'],
 ace:['Queen’s Gambit Accepted','Scandinavian Defense'],
 prism:['Italian Game','Nimzo-Indian Defense'],
 orbit:['Queen’s Gambit','French Defense'],
 atlas:['Queen’s Gambit','Slav Defense'],
 sonata:['Ruy Lopez','London System'],
 gxldennnn:['King’s Gambit','Scotch Game'],
 ember:['King’s Gambit','Sicilian Defense'],
 vector:['Sicilian Defense','King’s Indian Defense'],
 sage:['English Opening','Caro-Kann Defense'],
 regent:['Ruy Lopez','Nimzo-Indian Defense'],
 nova:['Sicilian Defense','Queen’s Gambit'],
 'rook-engine':['Ruy Lopez','Sicilian Defense']
};
const silly=new Set(['Bongcloud','Wayward Queen Attack']);
export function openingProfile(bot){
 if(bot.id==='ziathegoat')return {tier:0,limit:6,rate:1,preferred:['Italian Game','Four Knights']};
 if(bot.id==='mythic')return {tier:2,limit:16,rate:1,preferred:['Alien Gambit','Caro-Kann Defense']};
 if(bot.id==='sonneti-larper')return {tier:0,limit:6,rate:.85,preferred:['King’s Gambit','Wayward Queen Attack','Alien Gambit']};
 if(bot.id==='mf-bot')return {tier:0,limit:4,rate:.7,preferred:['Bongcloud','Italian Game']};
 const elo=bot.elo,tier=elo<800?0:elo<1500?1:2;
 return {tier,limit:elo<400?4:elo<800?6:elo<1500?10:16,rate:elo<400?.72:elo<800?.88:elo<1500?.96:1,preferred:repertoire[bot.id]??['Italian Game','Four Knights']};
}
export function openingMove(bot,game,session,random=Math.random,variant='standard',ply=game.history().length){
 const p=openingProfile(bot),history=game.history();
 const special=variant==='threecheck'||variant==='hill';
 const limit=special?Math.min(4,p.limit):bot.id==='sonneti-larper'&&session?.opening==='Alien Gambit'?13:p.limit;
 if(!['standard','laser','threecheck','hill'].includes(variant)||ply!==history.length||ply>=limit||session?.bookClosed||special&&history.some(s=>/[+#]/.test(s)))return null;
 // Laser history is reset after a special move; never replay a book from there.
 const start='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
 if(history.length===0&&game.fen()!==start)return null;
 const legal=game.moves({verbose:true});
 const candidates=lines.filter(l=>l.moves.length>ply&&history.every((s,i)=>s===l.moves[i])&&(p.preferred.includes(l.name)||(l.tier<=p.tier&&!silly.has(l.name)&&l.name!=='Alien Gambit')))
 .map(l=>({line:l,move:legal.find(m=>m.san===l.moves[ply])})).filter(x=>x.move);
 if(!candidates.length||random()>(bot.id==='sonneti-larper'&&session?.opening==='Alien Gambit'?1:p.rate)){if(session)session.bookClosed=true;return null;}
 const preferred=candidates.filter(x=>p.preferred.includes(x.line.name));
 const continuation=candidates.filter(x=>x.line.name===session?.opening);
 const pool=continuation.length?continuation:preferred.length?preferred:candidates;
 const alien=bot.id==='mythic'&&candidates.find(x=>x.line.name==='Alien Gambit');
 const chosen=alien||(bot.id==='rook-engine'?pool[0]:pool[Math.min(pool.length-1,Math.floor(random()*pool.length))]);
 if(session)session.opening=chosen.line.name;
 return chosen.move;
}
export const openingLines=lines;
