import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Car,dt} from '../packages/vehicle-physics/index.ts'
import {degrade,health,pressure} from '../packages/vehicle-physics/tyres.ts'
import {ridge} from '../packages/track-system/index.ts'
import {Control,standard} from '../packages/vehicle-physics/control.ts'
test('independent tread wear, thermal pressure and compound life over equal distance',()=>{
 const a=new Car(),b=new Car(),h=new Car();h.compound=2
 for(let i=0;i<1200;i++){
  degrade(a,dt,40,12,.7,.3,7.9,8)
  for(const c of [b,h])degrade(c,dt,40,0,0,.3,0,8)
 }
 assert.equal(new Set(a.wear).size,4);assert.ok(a.wear.every((w,i)=>w>b.wear[i]&&b.wear[i]>h.wear[i]))
 assert.notEqual(pressure(a,0),pressure(a,1));assert.ok(a.gripFactor<b.gripFactor)
 const start=b.gripFactor;b.wear[0]=.95;assert.ok(b.gripFactor<start*.7)
})
test('any zero-health tyre locks out pit and propulsion even without mechanical failures',()=>{
 for(let i=0;i<4;i++){
 const c=new Car();c.failures=false;c.level=0;c.speed=61;c.wear[i]=1;c.elapsed=51;c.raceRank=3;c.lap=2
 c.step(0,1,0)
 assert.ok(c.retired&&c.speed>60&&c.speed<61);assert.equal(c.dnfRank,3);assert.equal(c.dnfLap,2);assert.equal(c.dnfTime,51)
 for(let j=0;j<2000;j++)c.step(1,1,0)
 assert.equal(c.speed,0);c.plan(0,true);c.command('drive');c.step(0,1,0)
 assert.equal(c.request,-1);assert.equal(health(c.wear[i]),0);assert.equal(c.speed,0)
 }
})
test('parked, braking and healthy bookings never force retirement or assisted entry',()=>{
 const c=new Car();c.plan(0)
 for(let i=0;i<1200;i++)c.step(0,0,1)
 assert.equal(c.retired,false)
 for(let i=0;i<370;i++)c.step(0,1,0)
 assert.ok(c.z>35&&c.lane<0&&c.stops===0)
})
test('unbooked manual entry and brake on the marks, no reset before installation',()=>{
 const c=new Car();c.wear.fill(.45)
 for(let i=0;i<2200&&!c.choosing;i++){
 const p=ridge.segments[Math.min(c.index+4,ridge.pit.end)]
 const angle=Math.atan2(p.x+ridge.pit.center(ridge.pit.at[Math.min(c.index+4,ridge.pit.end)])*p.tz-c.x,p.z-ridge.pit.center(ridge.pit.at[Math.min(c.index+4,ridge.pit.end)])*p.tx-c.z)-c.heading
 const gap=ridge.pit.length/2-c.lane
 const goal=Math.min(12,Math.sqrt(14*Math.max(0,gap)))
 c.step(Math.min(1,Math.max(-1,Math.sin(angle)*3)),c.speed<goal,c.speed>goal+.15)

 }
 assert.ok(c.manualLane&&c.choosing&&c.service<0,JSON.stringify([c.lane,c.speed,c.x,c.z]))
 assert.ok(c.wear[0]>=.45);c.selectService(0)
 for(let i=0;i<960;i++)c.step(0,0,1)
 assert.equal(c.compound,0);assert.equal(c.stops,1);assert.deepEqual(c.wear,[0,0,0,0])
})
test('stranded DNF raises flags, recovers only when stopped, other car stays active',()=>{
 const c=new Car(),other=new Car(),d=new Control();other.z=50;other.index=19
 c.wear[2]=1;c.step(0,1,0)
 d.update([c,other],ridge,standard)
 assert.equal(d.phase,'Double yellow')
 for(let i=0;i<680;i++){d.update([c,other],ridge,standard);other.step(0,1,0)}
 assert.ok(c.removed&&!other.retired&&other.time>5)
})
