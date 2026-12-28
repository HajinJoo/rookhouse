import test from 'node:test';
import assert from 'node:assert/strict';
import {pickupBlur,flairSettings} from '../src/flair.js';

test('pickup effects save independent darkness and radius values',()=>{
 const prefs={focusDarkness:64,focusRadius:8,pulseDarkness:25,pulseRadius:4};
 assert.deepEqual(pickupBlur({...prefs,lift:'focus'}),{darkness:64,radius:8});
 assert.deepEqual(pickupBlur({...prefs,lift:'pulse'}),{darkness:25,radius:4});
 const settings=flairSettings({...prefs,lift:'focus',glow:'rainbow',board:'nightfern',pieces:'rook_classic'},true);
 assert.match(settings,/data-fx-range="focusRadius"/);
 assert.doesNotMatch(settings,/data-fx-range="pulseRadius"/);
});
test('pickup blur values stay in range and default for invalid preferences',()=>{
 assert.deepEqual(pickupBlur({lift:'focus',focusDarkness:999,focusRadius:-5}),{darkness:85,radius:0});
 assert.deepEqual(pickupBlur({lift:'pulse',pulseDarkness:'bad',pulseRadius:null}),{darkness:37,radius:2});
});
