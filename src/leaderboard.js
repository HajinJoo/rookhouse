// The global ranking is determined before any display limit is applied.
export function leaderboardEntries(players, me) {
  const byName = new Map();
  for (const player of players || []) {
    if (typeof player?.name !== 'string' || !Number.isFinite(player.rating)) continue;
    byName.set(player.name, player);
  }
  // The signed-in profile also provides the player's authoritative current Elo.
  if (typeof me?.name === 'string' && Number.isFinite(me.rating)) {
    byName.set(me.name, {...byName.get(me.name), name:me.name, rating:me.rating});
  }
  const ranked = [...byName.values()]
    .sort((a,b) => b.rating-a.rating || a.name.localeCompare(b.name, 'en'))
    .map((player,index) => ({...player, rank:index+1}));
  return {
    leaders: ranked.slice(0,5),
    personal: ranked.find(player => player.name === me?.name && player.rank > 5) || null,
    total: ranked.length
  };
}
