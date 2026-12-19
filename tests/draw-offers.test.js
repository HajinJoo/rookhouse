import test from 'node:test';
import assert from 'node:assert/strict';
import { applyDrawAction, clearDrawOfferOnMove } from '../src/draw-offers.js';

const match = () => ({ white: 'alice', black: 'bob', result: null });
const draw = (g,p,a,offer='id1') => applyDrawAction(g,p,a,offer,()=>offer);
test('draw requires both players and the exact pending offer',()=>{
  const g=match();
  assert.throws(()=>draw(g,'spectator','draw_offer'),/Not your game/);
  assert.equal(draw(g,'alice','draw_offer'),false);
  assert.deepEqual(g.drawOffer,{id:'id1',from:'alice'});
  assert.throws(()=>draw(g,'alice','draw_accept'),/appropriate player/);
  assert.throws(()=>draw(g,'bob','draw_offer'),/existing draw offer/);
  assert.throws(()=>draw(g,'bob','draw_accept','stale'),/no longer available/);
  assert.equal(draw(g,'bob','draw_accept'),true);
  assert.equal(g.drawOffer,undefined);
  g.result='draw';
  assert.throws(()=>draw(g,'alice','draw_offer'),/finished/);
});
test('offers may be declined by the recipient or canceled by their sender',()=>{
  const g=match();
  draw(g,'alice','draw_offer');
  assert.throws(()=>draw(g,'bob','draw_cancel'),/appropriate player/);
  assert.throws(()=>draw(g,'alice','draw_decline'),/appropriate player/);
  assert.equal(draw(g,'bob','draw_decline'),false);
  draw(g,'bob','draw_offer','id2');
  assert.equal(draw(g,'bob','draw_offer','id3'),false);
  assert.equal(g.drawOffer.id,'id2');
  assert.equal(draw(g,'bob','draw_cancel','id2'),false);
  assert.equal(g.drawOffer,undefined);
});
test('a recipient move declines the pending offer while the offerer may play',()=>{
  const g=match();
  draw(g,'alice','draw_offer');
  clearDrawOfferOnMove(g,'alice');
  assert.equal(g.drawOffer.from,'alice');
  clearDrawOfferOnMove(g,'bob');
  assert.equal(g.drawOffer,undefined);
});
