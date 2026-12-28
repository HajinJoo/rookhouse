export const historyOrders = Object.freeze({
  newest: 'Newest first',
  oldest: 'Oldest first',
  wins: 'Wins first',
  losses: 'Losses first',
  draws: 'Draws first'
});

export function normalizeHistoryOrder(value) {
  return Object.hasOwn(historyOrders, value) ? value : 'newest';
}

// Prefer the actual game creation time, with a legacy fallback for older records.
export function gameDate(game) {
  for (const value of [game.createdAt, game.updated]) {
    if (value == null || value === '') continue;
    const time = typeof value === 'number' ? value : Date.parse(value);
    if (Number.isFinite(time) && time > 0 && time <= 8640000000000000) return time;
  }
  return null;
}

function resultGroup(game, name) {
  if (game.result === 'draw') return 'draws';
  if (game.result !== 'white' && game.result !== 'black') return null;
  if (game.white !== name && game.black !== name) return null;
  return game[game.result] === name ? 'wins' : 'losses';
}

export function sortHistory(games, order = 'newest', name) {
  order = normalizeHistoryOrder(order);
  return games.map((game, index) => ({
    game, index, time: gameDate(game), group: resultGroup(game, name)
  })).sort((a, b) => {
    if (order !== 'newest' && order !== 'oldest') {
      const groupOrder = Number(b.group === order) - Number(a.group === order);
      if (groupOrder) return groupOrder;
    }
    // Undated legacy records stay at the end in either chronological order.
    if (a.time == null && b.time != null) return 1;
    if (b.time == null && a.time != null) return -1;
    const direction = order === 'oldest' ? 1 : -1;
    return direction * ((a.time ?? 0) - (b.time ?? 0) || a.index - b.index);
  }).map(entry => entry.game);
}
