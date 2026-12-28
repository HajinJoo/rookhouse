import {test} from 'node:test';
import assert from 'node:assert/strict';
import {matchStyle} from '../src/match-style.js';
import {DEFAULT_BOARD,DEFAULT_PIECES} from '../src/appearance.js';
test('match visuals only share supported public style choices',()=>{
 const style={board:'walnut',pieces:'rook_classic',intro:'orbit',capture:'shatter'};
 assert.deepEqual(matchStyle({...style,glow0:'#444444',dock:'right',sound:true}),style);
});
test('missing and unknown styles use safe artwork and classic captures',()=>{
 const fallback={board:DEFAULT_BOARD,pieces:DEFAULT_PIECES,intro:'slide',capture:'classic'};
 for(const bad of [undefined,null,{board:'../other',pieces:'https://example.invalid',intro:'<script>',capture:'__proto__'}])
  assert.deepEqual(matchStyle(bad),fallback);
});
