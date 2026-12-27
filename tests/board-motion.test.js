import {test} from 'node:test';
import assert from 'node:assert/strict';
import {glideFrames,moveTiming,prepareBoardEffect} from '../src/board-feedback.js';

const target={left:120,top:160,width:40,height:40};

test('the lifted touch piece settles from its center without a sideways jump',()=>{
  const lifted={left:114,top:106,width:52,height:52};
  const [start,end]=glideFrames(lifted,target,true);
  assert.equal(start.translate,'0px -48px');
  assert.equal(start.scale,1.3);
  assert.equal(end.translate,'0px 0px');
  assert.equal(end.scale,1);
});

test('move speed follows board distance, animation preference and release type',()=>{
  const near={...target,left:80},far={...target,left:400};
  const short=moveTiming(near,target,195,false);
  assert.ok(moveTiming(near,target,195,true)<short);
  assert.ok(short<moveTiming(far,target,195,false));
  assert.equal(moveTiming(far,target,195,false),195);
  assert.ok(moveTiming(near,target,145,false)<short);
  assert.equal(moveTiming({...near,left:160},{...target,left:240,width:80},195,false),short);
});

test('repeat renders, flipped boards and skipped spectator moves do not glide',()=>{
  const board={querySelector(){assert.fail('Unexpected piece lookup');}};
  const root={querySelector:()=>board};
  const before={key:'watch:game',orientation:'normal',stamp:4,ply:4};
  for(const update of [{},{stamp:6,ply:6},{stamp:5,ply:5,orientation:'flipped'}]){
    const after={...before,...update,move:{from:'g1',to:'f3'}};
    prepareBoardEffect(root,before,after,{animate:true,sound:false,duration:195})();
  }
});
