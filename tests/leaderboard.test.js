import {test} from 'node:test';
import assert from 'node:assert/strict';
import {leaderboardEntries} from '../src/leaderboard.js';

const players=Array.from({length:12},(_,i)=>({name:'player'+(i+1),rating:2000-i*25})).reverse();

test('shows only top five and actual personal rank after ranking the entire roster',()=>{
  const me=players.find(p=>p.name==='player10');
  const source=players.map(p=>p.name);
  const {leaders,personal,total}=leaderboardEntries(players,me);
  assert.deepEqual(leaders.map(p=>p.name),['player1','player2','player3','player4','player5']);
  assert.equal(personal.name,me.name);
  assert.equal(personal.rank,10);
  assert.equal(total,12);
  assert.deepEqual(players.map(p=>p.name),source);
});

test('top-five members appear just once',()=>{
  for(const player of players.filter(p=>p.rating>=1900)){
    const {leaders,personal}=leaderboardEntries(players,player);
    assert.equal(leaders.filter(p=>p.name===player.name).length,1);
    assert.equal(personal,null);
  }
});

test('handles sixth place, small rosters, and missing player list',()=>{
  assert.equal(leaderboardEntries(players,players.find(p=>p.name==='player6')).personal.rank,6);
  assert.equal(leaderboardEntries(players.slice(0,3),players[0]).leaders.length,3);
  assert.equal(leaderboardEntries([],null).total,0);
});

test('equal ratings have a predictable alphabetical tie break',()=>{
  const result=leaderboardEntries([{name:'z',rating:1200},{name:'a',rating:1200}],{name:'m',rating:1200});
  assert.deepEqual(result.leaders.map(p=>p.name),['a','m','z']);
  assert.deepEqual(result.leaders.map(p=>p.rank),[1,2,3]);
});

test('includes a current profile temporarily missing from the roster and updates stale ratings',()=>{
  const missing=leaderboardEntries(players,{name:'new',rating:1000});
  assert.equal(missing.personal.rank,13);
  const changed=leaderboardEntries(players,{name:'player12',rating:3000});
  assert.equal(changed.leaders[0].name,'player12');
  assert.equal(changed.total,12);
  assert.equal(changed.personal,null);
});
