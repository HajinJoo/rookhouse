import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortHistory, gameDate, normalizeHistoryOrder } from '../src/game-history.js';

const fixtures = [
  {id:'loss',white:'opponent',black:'me',result:'white',createdAt:2000},
  {id:'latest',white:'opponent',black:'me',result:'black',createdAt:5000,updated:6000},
  {id:'oldest',white:'me',black:'opponent',result:'white',createdAt:1000,updated:7000},
  {id:'draw',white:'me',black:'opponent',result:'draw',createdAt:3000},
  {id:'live',white:'me',black:'opponent',result:null,createdAt:4000},
  {id:'legacy'}
];
const ids = (order) => sortHistory(fixtures,order,'me').map(game=>game.id);

test('default date ordering is newest first even if backend order is shuffled',()=>{
  const original=fixtures.map(game=>game.id);
  assert.deepEqual(ids(),['latest','live','draw','loss','oldest','legacy']);
  assert.deepEqual(fixtures.map(game=>game.id),original);
});

test('oldest first uses creation time, not most recent move time',()=>{
  assert.deepEqual(ids('oldest'),['oldest','loss','draw','live','latest','legacy']);
});

test('result sorting works from both colors and preserves chronological order within groups',()=>{
  assert.deepEqual(ids('wins'),['latest','oldest','live','draw','loss','legacy']);
  assert.equal(ids('losses')[0],'loss');
  assert.equal(ids('draws')[0],'draw');
});

test('legacy timestamps and invalid stored sort preferences have safe defaults',()=>{
  assert.equal(gameDate({createdAt:0,updated:2000}),2000);
  assert.equal(gameDate({createdAt:'bad',updated:'2026-12-27T12:00:00Z'}),Date.parse('2026-12-27T12:00:00Z'));
  assert.equal(gameDate({}),null);
  assert.equal(normalizeHistoryOrder('constructor'),'newest');
  assert.equal(normalizeHistoryOrder('oldest'),'oldest');
  assert.deepEqual(sortHistory([]),[]);
});

test('sort before reducing to recent games',()=>{
  const games=Array.from({length:120},(_,i)=>({id:i,createdAt:i+1})).reverse();
  assert.deepEqual(sortHistory(games).slice(0,5).map(g=>g.id),[119,118,117,116,115]);
});
