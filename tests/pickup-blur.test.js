import test from 'node:test';
import assert from 'node:assert/strict';
import {pickupGlow,flairSettings} from '../src/flair.js';

test('pickup effects save independent transparency and radius values',()=>{
 const prefs={focusGlowTransparency:64,focusGlowRadius:8,pulseGlowTransparency:25,pulseGlowRadius:4};
 assert.deepEqual(pickupGlow({...prefs,lift:'focus'}),{transparency:64,radius:8});
 assert.deepEqual(pickupGlow({...prefs,lift:'pulse'}),{transparency:25,radius:4});
 const settings=flairSettings({...prefs,lift:'focus',glow:'rainbow',board:'nightfern',pieces:'rook_classic'},true);
 assert.match(settings,/data-fx-range="focusGlowRadius"/);
 assert.doesNotMatch(settings,/data-fx-range="pulseGlowRadius"/);
});
test('pickup glow values stay in range and default for invalid preferences',()=>{
 assert.deepEqual(pickupGlow({lift:'focus',focusGlowTransparency:999,focusGlowRadius:-5}),{transparency:100,radius:0});
 assert.deepEqual(pickupGlow({lift:'pulse',pulseGlowTransparency:'bad',pulseGlowRadius:null}),{transparency:0,radius:7});
});
