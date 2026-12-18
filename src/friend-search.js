export function findFriendMatches(players, query, me) {
  const needle=String(query||'').trim().toLowerCase();
  if(!me||needle.length<2)return [];
  const excluded=new Set([me.name,...(me.friends||[])].map(name=>name.toLowerCase()));
  const matchRank=name=>name===needle?0:name.startsWith(needle)?1:2;
  return players.filter(player=>{
    const name=player.name.toLowerCase();
    return !excluded.has(name)&&name.includes(needle);
  }).sort((a,b)=>{
    const x=a.name.toLowerCase(),y=b.name.toLowerCase();
    return matchRank(x)-matchRank(y)||x.localeCompare(y);
  }).slice(0,10);
}
