import test from 'node:test';
import assert from 'node:assert/strict';
import {newLocalSetup,localPlayers,localMatchSettings,localPieceAngle} from '../src/local-play.js';
test('in-person setup works anonymously and defaults to the signed-in name when available',()=>{
 const setup=newLocalSetup();
 assert.deepEqual(localPlayers(setup),{white:'Player 1',black:'Player 2'});
 assert.deepEqual(localPlayers(setup,'Hajin'),{white:'Hajin',black:'Player 2'});
 assert.deepEqual(localMatchSettings({...setup,white:' Friend ',black:'Me',time:'3:2',variant:'threecheck',rotate:true}),{white:'Friend',black:'Me',minutes:3,increment:2,variant:'threecheck',rotate:true});
});
test('custom time and game type are bounded and isolated from defaults',()=>{
 const setup=newLocalSetup();
 assert.equal(localMatchSettings({...setup,time:'custom',minutes:999,increment:-1,variant:'bughouse'}).minutes,180);
 assert.equal(localMatchSettings({...setup,time:'custom',minutes:'',increment:-1,variant:'bughouse'}).increment,0);
 assert.equal(localMatchSettings({...setup,variant:'bughouse'}).variant,'standard');
 assert.equal(newLocalSetup().time,'10:0');
 assert.equal(localMatchSettings(newLocalSetup()).rotate,true);
 assert.equal(localMatchSettings({...newLocalSetup(),rotate:false}).rotate,false);
});
test('tabletop piece angle faces the current player without changing board coordinates',()=>{
 assert.equal(localPieceAngle('b',true),180);
 assert.equal(localPieceAngle('w',true),0);
 assert.equal(localPieceAngle('b',false),0);
});
