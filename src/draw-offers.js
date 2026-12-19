// Online draw offers require consent from both players. An offer ID prevents
// delayed requests from accepting a different offer after a decline or cancel.
export const drawActions = ['draw_offer', 'draw_accept', 'draw_decline', 'draw_cancel'];

export function applyDrawAction(game, player, action, offerId, makeId) {
  if (!game || ![game.white, game.black].includes(player)) throw new Error('Not your game');
  if (game.result) throw new Error('Game already finished');
  const offer = game.drawOffer;
  if (action === 'draw_offer') {
    if (offer?.from === player) return false;
    if (offer) throw new Error('Accept or decline the existing draw offer first.');
    game.drawOffer = { id: makeId(), from: player };
    return false;
  }
  if (!drawActions.includes(action) || !offer || offer.id !== offerId) throw new Error('This draw offer is no longer available.');
  if (action === 'draw_cancel' ? offer.from !== player : offer.from === player) {
    throw new Error('Only the appropriate player can respond to this draw offer.');
  }
  delete game.drawOffer;
  return action === 'draw_accept';
}
export function clearDrawOfferOnMove(game, player) {
  if (game.drawOffer && game.drawOffer.from !== player) delete game.drawOffer;
}
