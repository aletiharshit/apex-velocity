import test from 'node:test'
import assert from 'node:assert/strict'
import {Car} from '../packages/vehicle-physics/index.ts'
import {circuit,ridge} from '../packages/track-system/index.ts'
for(const [theme,kind] of [['desert','sand'],['ridge','gravel'],['forest','grass']]){
 test(kind+' full throttle and steer back onto road',()=>{
   const c=new Car(circuit('ridge',ridge.road,theme))
   c.x=-11
   for(let i=0;i<480;i++)c.step(0,1,0)
   assert.equal(c.wheels[0].kind,kind)
   console.log(kind,'km/h after 4 seconds',Number((3.6*c.speed).toFixed(2)))
   const dry=new Car()
   for(let n=0;n<480;n++)dry.step(0,1,0)
   assert.ok(c.speed<dry.speed&&c.speed*3.6>30)
   if(kind!=='grass')assert.ok(c.speed*3.6<70)
   const prior=c.speed
   for(let i=0;i<240&&c.x< -5;i++)c.step(.7,1,0)
   assert.ok(c.x>=-5&&c.hits===0&&c.resets===0)
   assert.ok(c.wheels.every(w=>w.kind==='asphalt'))
   for(let i=0;i<45;i++)c.step(-1,1,0)
   assert.ok(c.speed>prior)
 })
}
for(const direction of [-1,1])for(const speed of [6,48])for(const brake of [0,.35]){
 test('steering '+[direction,speed,brake],()=>{
   const c=new Car();c.speed=speed;c.gear=speed>30?5:1;c.started=true
   for(let i=0;i<36;i++)c.step(direction,1,brake,false)
   assert.ok(c.heading*direction>0&&c.x*direction>0)
   assert.ok(Math.abs(direction>0?c.rightAngle:c.leftAngle)>Math.abs(direction>0?c.leftAngle:c.rightAngle))
   for(let i=0;i<20;i++)c.step(0,1,0)
   assert.equal(c.steer,0)
 })
}
test('split contacts converge over time without a velocity clamp',()=>{
 const c=new Car();c.speed=32;c.gear=4;c.x=-8
 c.step(0,1,0)
 assert.ok(c.speed>31.8)
 assert.deepEqual(c.wheels.map(w=>w.kind),['gravel','asphalt','gravel','asphalt'])
 assert.ok(c.wheels[0].long>.9)
 for(let i=0;i<50;i++)c.step(0,1,0)
 assert.ok(c.wheels[0].long<.55&&c.wheels[0].wear>c.wheels[1].wear)
})
