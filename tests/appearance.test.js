import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { pieceSets, boardThemes, appearancePresets, pieceAsset, boardAsset, normalizePieces, normalizeBoard, DEFAULT_BOARD, DEFAULT_PIECES } from '../src/appearance.js';
const exists = url => existsSync(new URL('../public'+url, import.meta.url));
test('each supplied 2D style has all twelve pieces and each board texture exists', () => {
  assert.equal(pieceSets.length, 46);
  assert.equal(boardThemes.length, 28);
  assert.equal(new Set(pieceSets).size, pieceSets.length);
  assert.equal(new Set(boardThemes).size, boardThemes.length);
  for (const set of pieceSets) {
    for (const color of ['w','b']) for (const type of ['k','q','r','b','n','p']) {
      const url=pieceAsset({color,type},set);
      assert.ok(exists(url), url);
    }
    assert.equal(normalizePieces(set), set);
  }
  for(const board of boardThemes){
    assert.ok(exists(boardAsset(board)), board);
    assert.equal(normalizeBoard(board),board);
  }
});
test('all presets refer to the new artwork and all migrated paths have a safe fallback', () => {
  assert.equal(appearancePresets.length, pieceSets.length);
  assert.equal(new Set(appearancePresets.map(([,,pieces])=>pieces)).size, pieceSets.length);
  for(const [id,board,pieces] of appearancePresets){
    assert.ok(boardThemes.includes(board), id);
    assert.ok(pieceSets.includes(pieces), id);
  }
  assert.equal(normalizePieces('classic'), 'rook_classic');
  assert.equal(normalizePieces('3d_wood'), 'rook_wood');
  assert.equal(normalizePieces('8_bit'), 'rook_pixel');
  assert.equal(normalizeBoard('8_bit'), 'nightfern');
  assert.equal(normalizeBoard('dark_wood'), 'rosewood');
  assert.equal(normalizeBoard('rose'), 'rose');
  assert.equal(normalizePieces('invalid'),DEFAULT_PIECES);
  assert.equal(normalizeBoard('__proto__'),DEFAULT_BOARD);
  assert.ok(exists(pieceAsset({color:'w',type:'n'},'classic')));
  assert.ok(exists(boardAsset('8_bit')));
  assert.ok(exists('/pieces/laser-pawn.svg'));
});
