import test from 'node:test';
import assert from 'node:assert/strict';
import {scryptSync} from 'node:crypto';
import {seal,unseal,completeGoogle,passwordMatches,digest} from '../server/google-identity.js';
const now=1000,grant=(extra={})=>({id:'unique',sub:'google-sub',intent:'login',expires:now+5000,...extra});
const account=()=>({name:'alice',rating:1642,friends:['bob'],salt:'salt',pass:scryptSync('test-password','salt',32).toString('hex'),token:'original'});
test('state cookies are encrypted, purpose-bound and expire',()=>{
 const data=grant(),value=seal(data,'secret','flow');
 assert.deepEqual(unseal(value,'secret','flow',now),data);
 assert.equal(unseal(value,'secret','grant',now),null);
 assert.equal(unseal(value,'other','flow',now),null);
 assert.equal(unseal(value,'secret','flow',6000),null);
 assert.equal(unseal(value.slice(0,10)+(value[10]==='a'?'b':'a')+value.slice(11),'secret','flow',now),null);
});
test('unknown identity requires explicit choice; never auto-links',()=>{
 const state={users:{alice:account()}};
 assert.deepEqual(completeGoogle(state,grant(),{},now),{needsChoice:true});
 assert.equal(state.users.alice.googleSub,undefined);
 assert.throws(()=>completeGoogle(state,grant(),{choice:'new',name:'alice'},now),/Username taken/);
 assert.throws(()=>completeGoogle(state,grant(),{choice:'existing',name:'alice',password:'wrong-password'},now),/Invalid credentials/);
});
test('linking existing profile preserves data and password; grant is single use',()=>{
 const user=account(),state={users:{alice:user}};
 const result=completeGoogle(state,grant(),{choice:'existing',name:'alice',password:'test-password'},now);
 assert.equal(user.rating,1642);assert.deepEqual(user.friends,['bob']);assert.equal(user.googleSub,'google-sub');
 assert.equal(user.token,result.token);assert.ok(passwordMatches(user,'test-password'));
 assert.throws(()=>completeGoogle(state,grant(),{},now),/already used/);
 const login=completeGoogle(state,grant({id:'second'}),{},now);
 assert.notEqual(login.token,result.token);assert.equal(user.token,login.token);
});
test('settings link is bound to authenticated account and token',()=>{
 const user=account(),state={users:{alice:user}},g=grant({intent:'link',owner:'alice',tokenDigest:digest('original')});
 assert.throws(()=>completeGoogle(state,g,{token:'wrong'},now),/original account/);
 assert.ok(completeGoogle(state,g,{token:'original'},now).linked);
 assert.throws(()=>completeGoogle(state,grant({id:'other',sub:'different',intent:'link',owner:'alice',tokenDigest:digest(user.token)}),{token:user.token},now),/already has/);
});
test('Google-only profile rejects password sign-in safely',()=>{
 const state={users:{}};
 completeGoogle(state,grant(),{choice:'new',name:'newbie'},now);
 assert.equal(state.users.newbie.rating,1200);
 assert.equal(passwordMatches(state.users.newbie,'test-password'),false);
});
test('identity already linked elsewhere cannot be moved',()=>{
 const a=account(),b={...account(),name:'bob',token:'other',googleSub:'google-sub'};
 const state={users:{alice:a,bob:b}};
 assert.throws(()=>completeGoogle(state,grant({intent:'link',owner:'alice',tokenDigest:digest('original')}),{token:'original'},now),/already linked/);
 assert.equal(a.googleSub,undefined);
});
