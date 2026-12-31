// Search limits are ceilings in half-moves, capture extensions and positions.
// These are game difficulty settings, not a conversion from tournament Elo.
// Each player's evaluation and choice model also changes with experience.
const profiles = {
  //                depth, exchanges, nodes, temperature, plan
  'mf-bot':           [1, 0,   100, 135, 'rooks'],
  sprout:             [1, 0,   110, 100, 'pawns'],
  'sonneti-larper':   [1, 0,   120,  95, 'gambit'],
  milo:               [1, 0,   140,  76, 'knights'],
  pip:                [1, 0,   160,  52, 'center'],
  duckymon:           [1, 0,   220,  50, 'knights'],
  cora:               [1, 1,   400,  47, 'greedy'],
  canvas:             [1, 1,   550,  42, 'flank'],
  benny:              [2, 0,  1300,  38, 'shelter'],
  dash:               [2, 0,  1700,  34, 'tempo'],
  jazz:               [2, 1,  2100,  52, 'gambit'],
  tempo:              [2, 1,  2400,  28, 'attack'],
  echo:               [2, 1,  2800,  26, 'develop'],
  pixel:              [2, 2,  3400,  27, 'knights'],
  iris:               [2, 3,  4000,  19, 'shelter'],
  ace:                [3, 1,  4700,  22, 'counter'],
  prism:              [3, 2,  5400,  18, 'bishops'],
  orbit:              [3, 2,  6300,  17, 'center'],
  atlas:              [3, 3,  7600,  14, 'center'],
  sonata:             [3, 3,  9200,  12, 'develop'],
  gxldennnn:          [3, 3, 10000,   9, 'attack'],
  ember:              [4, 3, 14500,  10, 'attack'],
  vector:             [4, 5, 18500,   7, 'counter'],
  sage:               [4, 5, 25500,   6, 'structure'],
  regent:             [5, 5, 33500,   4, 'shelter'],
  nova:               [5, 6, 46000,   2, 'develop'],
  'rook-engine':      [6, 6, 65000,   0, 'balanced'],
  mythic:             [7, 8,105000,   0, 'initiative'],
  ziathegoat:         [2, 0,  1800,   0, 'chaos']
};

export function profileFor(bot, advantage=0) {
  let [depth, exchanges, nodes, temperature, plan] = profiles[bot.id] ?? profiles.tempo;
  let skill = bot.style==='tactical-blunders' ? 1550 : bot.elo;
  if(bot.style==='adaptive'){
    // Ease off when ahead, look for more resources when behind.
    const shift = advantage >= 230 ? -1 : advantage <= -230 ? 1 : 0;
    depth += shift;
    exchanges += shift;
    nodes = Math.round(nodes * (shift>0 ? 2.5 : shift<0 ? .45 : 1));
    temperature *= shift>0 ? .55 : shift<0 ? 1.6 : 1;
    skill += shift*350;
  }
  return {depth, exchanges, nodes, temperature, plan, skill};
}

// Only sample plausible candidates. A single extra pawn matters more to a
// seasoned player. A novice's blind spots arise mainly in the evaluation.
export function selectCandidate(options, bot, profile, random, ply, session) {
  if(!options.length)return null;
  const sorted=options.slice().sort((a,b)=>b.score-a.score);
  const best=sorted[0];
  if(bot.style==='worst')return ply<6 ? best : sorted.at(-1);
  if(bot.style==='tactical-blunders'){
    const turn=session ? ++session.turns : Math.floor(ply/2)+1;
    if(best.score<99000 && session && turn>=session.targets[session.blunders]){
      const slips=sorted.filter(x=>best.score-x.score>=250 && best.score-x.score<=1200 && x.score> -99000);
      if(slips.length){
        session.blunders++;
        return slips[Math.floor(random()*slips.length)];
      }
    }
  }
  const t=profile.temperature;
  if(!t || Math.abs(best.score)>=99000)return best;
  const candidates=sorted.filter(x=>best.score-x.score<=3*t && x.score> -99000);
  const weights=candidates.map(x=>Math.exp((x.score-best.score)/t));
  let pick=random()*weights.reduce((a,b)=>a+b,0);
  for(let i=0;i<candidates.length;i++)if((pick-=weights[i])<=0)return candidates[i];
  return best;
}
