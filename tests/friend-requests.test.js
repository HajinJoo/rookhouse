import test from 'node:test';
import assert from 'node:assert/strict';
import {migrateFriendRequests,friendRequestAction,visibleFriendRequests} from '../src/friend-requests.js';

const fixture=()=>{
  const state={users:Object.fromEntries(['alice','bobby','carol','david'].map(name=>[name,{name,friends:[]}]))};
  let seq=0;
  const id=()=>String(++seq).padStart(24,'0');
  const act=(name,action,data)=>friendRequestAction(state,state.users[name],action,data,id);
  const visible=name=>visibleFriendRequests(state,state.users[name]);
  return {state,id,act,visible};
};
test('migration preserves mutual friends and converts one-way additions to pending requests only once',()=>{
  const {state,id,visible}=fixture();
  state.users.alice.friends=['bobby','carol','alice','missing','bobby'];
  state.users.bobby.friends=['alice'];
  assert.equal(migrateFriendRequests(state,id,100),true);
  assert.deepEqual(state.users.alice.friends,['bobby']);
  assert.deepEqual(state.users.bobby.friends,['alice']);
  assert.deepEqual(state.users.carol.friends,[]);
  const requests=visible('carol');
  assert.equal(requests.length,1);
  assert.equal(requests[0].from,'alice');
  assert.equal(requests[0].to,'carol');
  assert.equal(migrateFriendRequests(state,id,200),false);
  assert.deepEqual(visible('carol'),requests);
});

test('request does not create a friendship until accepted by its recipient',()=>{
  const {state,id,act,visible}=fixture();
  migrateFriendRequests(state,id);
  const request=act('alice','friend_request',{target:' BOBBY '});
  assert.deepEqual(state.users.alice.friends,[]);
  assert.deepEqual(state.users.bobby.friends,[]);
  assert.deepEqual(visible('alice'),[request]);
  assert.deepEqual(visible('bobby'),[request]);
  assert.deepEqual(visible('carol'),[]);
  assert.equal(act('alice','friend',{target:'bobby'}).id,request.id);
  assert.throws(()=>act('bobby','friend_request',{target:'alice'}),/already sent/);
  const data={friendRequest:request.id};
  for(const action of ['friend_accept','friend_decline','friend_cancel'])assert.throws(()=>act('carol',action,data),/not found/);
  assert.throws(()=>act('alice','friend_accept',data),/not found/);
  assert.throws(()=>act('bobby','friend_cancel',data),/not found/);
  act('bobby','friend_accept',data);
  assert.deepEqual(state.users.alice.friends,['bobby']);
  assert.deepEqual(state.users.bobby.friends,['alice']);
  assert.deepEqual(visible('alice'),[]);
  assert.deepEqual(visible('bobby'),[]);
  assert.throws(()=>act('bobby','friend_accept',data),/not found/);
  assert.throws(()=>act('alice','friend_request',{target:'bobby'}),/already friends/);
});

test('decline and cancel leave no friendship; self and invalid usernames are rejected',()=>{
  const {state,id,act,visible}=fixture();
  migrateFriendRequests(state,id);
  for(const target of ['alice','missing','__proto__'])assert.throws(()=>act('alice','friend_request',{target}),/Unknown player/);
  let request=act('alice','friend_request',{target:'bobby'});
  act('bobby','friend_decline',{friendRequest:request.id});
  assert.deepEqual(visible('alice'),[]);
  request=act('alice','friend_request',{target:'bobby'});
  act('alice','friend_cancel',{friendRequest:request.id});
  assert.deepEqual(visible('bobby'),[]);
  assert.deepEqual(state.users.alice.friends,[]);
  assert.deepEqual(state.users.bobby.friends,[]);
});
