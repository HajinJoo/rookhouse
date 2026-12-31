import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getBot,botLine} from '../src/bots.js';
import {coachVoice,coachProfile} from '../src/coach-personalities.js';
import {profileFor} from '../src/bot-profiles.js';
import {openingProfile} from '../src/bot-openings.js';
test('Duckymon has a custom avatar, 483 Elo and a beginner search profile',()=>{
 const bot=getBot('duckymon');
 assert.equal(bot.name,'Duckymon');assert.equal(bot.elo,483);
 const asset=readFileSync(new URL('../public/bots/duckymon.webp',import.meta.url));
 assert.equal(asset.toString('ascii',0,4),'RIFF');assert.equal(asset.toString('ascii',8,12),'WEBP');
 assert.equal(profileFor(bot).skill,483);
 assert.equal(profileFor(bot).depth,1);
 assert.ok(openingProfile(bot).preferred.includes('Four Knights'));
});
test('every Duckymon bot event and coaching context includes quack',()=>{
 const bot=getBot('duckymon');
 for(const event of ['intro','move','capture','win','lose','draw','unknown']){
  for(const random of [()=>0,()=>0.4,()=>0.99])assert.match(botLine(bot,event,null,0,random),/quack/i);
 }
 assert.equal(coachProfile('duckymon').style,'Chill duck');
 for(const context of ['summary','why','better','reply','lesson','retry']){
  for(const grade of ['Best','Blunder',undefined]){
   const fact='The knight moves to f3.';
   const msg=coachVoice('duckymon',fact,{context,grade});
   assert.match(msg,/quack/i);assert.ok(msg.endsWith(fact));
  }
 }
});
