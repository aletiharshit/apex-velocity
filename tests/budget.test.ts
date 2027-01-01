import {test} from 'node:test'
import assert from 'node:assert/strict'
import {FrameBudget,presets,preference} from '../packages/game-engine/budget.ts'

function frames(b:FrameBudget,n:number,ms:number,wet=false){
 let changes=0
 for(let i=0;i<n;i++)if(b.sample(ms,wet))changes++
 return changes
}
test('fixed presets ignore timing, unknown preferences select automatic',()=>{
 assert.equal(preference('old'),0)
 for(const name of presets.slice(1)){
  const b=new FrameBudget(preference(name),false)
  assert.equal(frames(b,800,60),0)
  assert.ok(b.current.rain>0)
  assert.equal(frames(b,800,12),0)
 }
})
test('slow windows, cooldown and recovery hysteresis',()=>{
 const b=new FrameBudget(0,false)
 assert.equal(frames(b,100,500),0)
 assert.equal(frames(b,49,40),0)
 assert.equal(b.sample(40,false),true)
 assert.equal(b.level,2)
 assert.equal(frames(b,100,40),0)
 assert.equal(frames(b,600,12),1)
 assert.equal(b.level,3)
})
test('mobile and rain keep a stable 30fps budget',()=>{
 for(const mobile of [true,false]){
  const b=new FrameBudget(0,mobile)
  assert.equal(frames(b,500,33,!mobile),0)
  assert.ok(frames(b,800,48,!mobile)>0)
  assert.equal(b.level,0)
 }
})
