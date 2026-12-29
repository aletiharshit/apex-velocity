import test from 'node:test'
import assert from 'node:assert/strict'
import {Car,dt} from '../packages/vehicle-physics/index.ts'
import {steering} from '../packages/vehicle-physics/handling.ts'

function run(v:number,dir:number,gear=1){
 const c=new Car()
 Object.assign(c,{speed:v,gear,started:true,x:0,z:30,heading:0})
 for(let n=0;n<30;n++)c.step(dir,1,0)
 return c
}
for(const speed of [5,15,35,65])test('mirrored rack and contact paths at '+speed,()=>{
 const l=run(speed,-1),r=run(speed,1)
 console.log('rack',speed,r.heading,r.leftAngle,r.rightAngle,r.speed,r.turnYaw,r.x)
 assert.ok(Math.abs(l.heading+r.heading)<1e-5)
 assert.ok(r.turnYaw>0&&r.turnYaw*r.speed<40)
 assert.ok(r.wheels[0].omega>r.wheels[1].omega)
 assert.ok(r.wheels[2].omega>r.wheels[3].omega)
 assert.ok(r.wheels.every(w=>w.omega>0&&Number.isFinite(w.slipAngle)))
 for(let n=0;n<16;n++)r.step(0,0,0)
 assert.equal(r.rack,0)
 assert.equal(r.turnYaw,0)
})
test('reverse yaw and signed roll',()=>{
 const c=run(3,1,-1)
 assert.ok(c.heading<0&&c.rightAngle>0)
 assert.ok(c.wheels.every(w=>w.roll<0))
})
test('dry 180 degree hairpin on Ridge opening apron',()=>{
 const c=new Car()
 Object.assign(c,{x:-7,z:37,speed:5,heading:0,started:true})
 for(let i=0;i<900&&c.heading<Math.PI;i++)c.step(1,c.speed<5.1?.22:0,0)
 console.log('hairpin',c.heading,c.x,c.speed,c.hits)
 assert.ok(c.heading>=Math.PI&&!c.hits&&c.x<9)
})
test('same input at 30, 60 and 120 render frames per second',()=>{
 const result=[30,60,120].map(fps=>{
   const c=new Car()
   for(let f=0;f<fps;f++)for(let i=0;i<120/fps;i++)c.step(f<fps/2?1:-1,1,0)
   return [c.x,c.z,c.heading,c.rack,...c.wheels.map(w=>w.roll)]
 })
 assert.deepEqual(result[0],result[1]);assert.deepEqual(result[1],result[2])
})
test('parallel and full Ackermann at rest without spinning',()=>{
 const c=new Car();c.ackermann=0
 for(let i=0;i<30;i++)c.step(1,0,0)
 assert.equal(c.leftAngle,c.rightAngle)
 c.ackermann=1;steering(c,1,dt)
 assert.ok(c.rightAngle>c.leftAngle)
 assert.ok(c.wheels.every(w=>w.roll===0))
})
test('after service and wing repair manual pit steering is live',()=>{
 const c=new Car()
 c.assist=true;c.damage=.6;c.plan(0,true)
 for(let n=0;n<3000&&!c.stops;n++)c.step(0,1,0)
 assert.equal(c.stops,1);assert.equal(c.damage,0)
 c.manualLane=true
 for(let n=0;n<36;n++)c.step(-.35,1,0)
 assert.ok(c.rack<0&&c.turnYaw<0&&c.speed>0)
})

import {recover} from '../packages/vehicle-physics/recover.ts'
import {ridge} from '../packages/track-system/index.ts'
test('manual reset waits for clear space then accepts steering',()=>{
 const c=new Car()
 c.started=true;c.impactWindow=3;c.command('reset')
 const traffic=[c]
 for(const x of [-3,0,3]){
   const b=new Car();b.x=x;b.z=c.z;traffic.push(b)
 }
 recover(c,ridge,traffic)
 assert.ok(c.resetPending&&!c.ghost)
 recover(c,ridge,[c])
 assert.ok(!c.resetPending&&c.ghost)
 for(let n=0;n<40;n++)c.step(1,1,0)
 assert.ok(c.turnYaw>0)
})
