import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findFriendMatches } from '../src/friend-search.js';
const me={name:'alice',friends:['ally']};
const players=['alice','ally','alice123','malice','alice4','bob','charlie','ALICEz'].map(name=>({name}));
test('no directory entries are shown without a meaningful username search',()=>{
 for(const query of ['','   ','a'])assert.deepEqual(findFriendMatches(players,query,me),[]);
});
test('search is case insensitive and excludes your own account and current friends',()=>{
 assert.deepEqual(findFriendMatches(players,' ALI ',me).map(p=>p.name),['alice123','alice4','ALICEz','malice']);
 assert.deepEqual(findFriendMatches(players,'ally',me),[]);
 assert.deepEqual(findFriendMatches(players,'notfound',me),[]);
});
test('exact username appears before partial matches and results are capped',()=>{
 const names=['bob','bob1','xBob',...Array.from({length:20},(_,i)=>'bob'+(i+2))].map(name=>({name}));
 const result=findFriendMatches(names,'BOB',me);
 assert.equal(result.length,10);
 assert.equal(result[0].name,'bob');
});
