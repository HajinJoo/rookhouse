// Personality-based time management. Milliseconds are actual clock time.
// A turn gets one timing decision; rendering never rolls it again.
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));

export function thinkTime({bot,remaining,increment=0,ply=0,advantage=0,book=false,checked=false,captures=0,legalCount=20,unexpected=false},random=Math.random){
 const jitter=.72+.63*random();
 const available=Math.max(0,remaining);
 const pressure=available<15000;
 const pace=clamp((Math.max(1000,available)+increment*12000)/60000,.15,6)**.38;
 const base=bot.delay||750;
 let time=base*jitter*(1+Math.min(0.6,Math.max(0,bot.elo)/5000))*pace;
 if(book)time*=.58;
 else if(legalCount<=1)time*=.37;
 else {
  const hard=checked||captures>=3||unexpected;
  time*=1+(checked?.18:0)+Math.min(.4,captures*.065)+(unexpected?.36:0);
  if(advantage< -200)time*=1.16+Math.min(.8,-advantage/1400);
  if(advantage>450&&!hard)time*=.81;
  // Longer pauses are occasional and tied to complicated or losing positions.
  if(available>22000&&legalCount>1&&random()<(advantage< -200?.24:hard?.13:.055))
   time*=1.65+random()*1.25;
 }
 if(pressure){
  // Fast but imperfect clock management. A rushed bot can genuinely flag.
  time=Math.min(time,Math.max(130,available*.16+increment*180));
  if(available<4500&&advantage< -150&&random()<.16)time*=2.5+random()*4;
 }
 const waitMs=Math.round(clamp(time,130,book?1600:available>22000?7300:2700));
 const effort=pressure?clamp(available/13000,.18,.9):unexpected?.82:1;
 return {waitMs,searchMs:Math.max(25,Math.round(waitMs*.78)),effort};
}

export function ponderDecision({bot,remaining,advantage},random=Math.random){
 if(bot.elo<700||bot.style==='worst'||bot.style==='tactical-blunders')return null;
 const rushed=remaining<12000;
 if(advantage<250&&!rushed)return null;
 if(random()>(rushed?.78:.52))return null;
 // A committed premove plays if still legal even after an unexpected reply.
 // Most predictions are conditional; only a minority take this risk.
 return {committed:random()<(rushed?.29:.09)};
}

export function usePlan(plan,fen,legal){
 if(!plan)return null;
 const candidate=plan.choices?.[0];
 if(!candidate)return null;
 const match=plan.expected===fen;
 if(!match&&!plan.committed)return null;
 const move=legal.find(m=>m.from===candidate.from&&m.to===candidate.to&&m.promotion===candidate.promotion);
 return move?{move,match}:null;
}
