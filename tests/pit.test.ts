import test from 'node:test'
import assert from 'node:assert/strict'
import {Car} from '../packages/vehicle-physics/index.ts'
import {ridge} from '../packages/track-system/index.ts'
import {pilot} from '../packages/vehicle-physics/driver.ts'
test('service lock, traffic hold, repair and release',()=>{
 const c=new Car()
 c.assist=true;c.damage=.6;c.wear.fill(.5);c.plan(0,true)
 for(let i=0;i<1400&&c.service<0;i++)c.step(0,1,0)
 assert.equal(c.service,0)
 const z=c.z,grip=c.gripFactor
 c.blocked=true;c.plan(4)
 for(let i=0;i<1500;i++)c.step(0,1,0)
 assert.equal(c.z,z);assert.equal(c.compound,1)
 c.blocked=false;c.step(0,1,0)
 assert.equal(c.damage,0);assert.equal(c.compound,0);assert.equal(c.wear[2],0)
 assert.ok(c.gripFactor>grip)
 for(let i=0;i<900;i++)c.step(0,1,0)
 assert.equal(c.lane,-1);assert.equal(c.stops,1)
})
test('AI drives through service and finishes lap',()=>{
 const c=new Car();c.wear.fill(.7)
 for(let i=0;i<20000&&c.lap===1;i++)pilot(c,ridge)
 assert.equal(c.stops,1);assert.equal(c.lap,2)
})

test('ignore pit, next lap drive through on fresh rubber, keep all gates',()=>{
 const c=new Car()
 let entered=false,passed=false
 for(let i=0;i<35000&&c.lap<=2;i++){
   const pit=c.lap===2&&c.index<ridge.pit.end
   const p=pit?ridge.pit.point(Math.min(c.index+4,ridge.pit.end),Math.min(13,ridge.pit.center(ridge.pit.at[Math.min(c.index+4,ridge.pit.end)]))):ridge.road[(c.index+7)%ridge.N]
   const diff=Math.atan2(p.x-c.x,p.z-c.z)-c.heading
   c.step(Math.max(-1,Math.min(1,Math.sin(diff)*3)),c.speed<(pit?12:16),false)
   if(c.lane>=0){assert.equal(c.lap,2);entered=true}
   else if(entered)passed=true
 }
 assert.ok(entered&&passed);assert.equal(c.stops,0);assert.equal(c.lap,3)
 assert.equal(c.hits,0);assert.ok(c.lastLap>60)
})
test('pit divider blocks movement onto the racing line',()=>{
 const c=new Car(),i=ridge.pit.at.findIndex(d=>d>59),p=ridge.pit.point(i,13)
 c.x=p.x;c.z=p.z;c.index=i;c.started=true;c.speed=9;c.heading=-Math.PI/2
 for(let j=0;j<50;j++)c.step(0,0,0)
 assert.ok(c.hits>0&&ridge.project(c.x,c.z,i).offset>11)
})
