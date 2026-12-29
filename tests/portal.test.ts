import test from 'node:test'
import assert from 'node:assert/strict'
import {Car,traffic} from '../packages/vehicle-physics/index.ts'
import {ridge} from '../packages/track-system/index.ts'
import {records,validate} from '../apps/server/records.mjs'
import {defaults} from '../packages/networking/protocol.ts'
import {mkdtempSync,unlinkSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

function parked(slot=0){
 const c=new Car()
 c.started=true;c.slot=slot;c.manualLane=true;c.lane=c.box
 const i=ridge.pit.at.findIndex(d=>d>=c.box),p=ridge.segments[i]
 c.index=i;c.heading=Math.atan2(p.tx,p.tz)
 c.x=p.x+ridge.pit.bay*p.tz+(c.box-ridge.pit.at[i])*p.tx
 c.z=p.z-ridge.pit.bay*p.tx+(c.box-ridge.pit.at[i])*p.tz
 c.wear.fill(.5)
 return c
}
for(let tyre=0;tyre<5;tyre++)test('stationary choice, delay and installation '+tyre,()=>{
 const c=parked()
 c.damage=.4
 c.selectService(tyre)
 assert.equal(c.service,-1)
 c.step(0,0,1)
 assert.ok(c.choosing)
 const z=c.z
 for(let i=0;i<300;i++)c.step(1,1,0)
 assert.equal(c.z,z);assert.ok(c.time>2.4);assert.equal(c.wear[0],.5)
 c.selectService(8);assert.ok(c.choosing)
 c.selectService(tyre,true)
 for(let i=0;i<500;i++)c.step(0,1,0)
 assert.equal(c.wear[0],.5);assert.equal(c.damage,.4)
 for(let i=0;i<980;i++)c.step(0,0,1)
 assert.equal(c.stops,1);assert.equal(c.compound,tyre)
 assert.equal(c.damage,0);assert.equal(c.wear[2],0)
})
test('cancellation, wrong box and reversed heading',()=>{
 const c=parked()
 c.heading+=Math.PI;c.step(0,0,1);assert.ok(!c.choosing)
 c.heading-=Math.PI;c.slot=2;c.step(0,0,1);assert.ok(!c.choosing)
 c.slot=0;c.step(0,0,1);c.selectService(-1);c.step(0,1,0)
 assert.ok(c.speed>0&&!c.choosing&&c.stops===0&&c.wear[0]>=.5)
})
test('two separate boxes can run concurrently',()=>{
 const field=[parked(0),parked(1)]
 traffic(field)
 for(const c of field){c.step(0,0,1);c.selectService(c.slot)}
 for(let i=0;i<960;i++){traffic(field);for(const c of field)c.step(0,0,1)}
 assert.ok(field.every(c=>c.stops===1&&c.compound===c.slot))
})
test('SQLite persists complete clean gates and excludes cut, pit, invalid gate and bot laps',()=>{
 const dir=mkdtempSync(join(tmpdir(),'av-')),file=join(dir,'test.sqlite')
 let store=records(file)
 try{
 for(const kind of ['cut','pit','gate','bot','clean']){
 const p={car:new Car(),info:{name:kind,online:true,bot:kind==='bot',auto:true}}
 const c=p.car
 if(kind==='cut')c.x=11
 if(kind==='pit')c.lane=65
 validate(p,ridge,1,1,defaults,store)
 c.x=0;c.lane=-1;c.lastLap=75;c.lap=2
 validate(p,ridge,1,kind==='gate'?2:8,defaults,store)
 }
 store.close();store=records(file)
 const {groups}=store.read('')
 assert.equal(groups.length,1)
 assert.deepEqual(store.read(groups[0]).rows.map(r=>r.name),['clean'])
 }finally{store.close();unlinkSync(file);rmdirSync(dir)}
})

import {Control,standard} from '../packages/vehicle-physics/control.ts'
test('VSC reference, pit exclusion and sector restart',()=>{
 const c=new Car(),d=new Control()
 d.change('VSC');d.age=4;c.speed=12
 for(let i=0;i<120;i++)d.update([c],ridge,standard)
 assert.ok(Math.abs(c.delta-.5)<1e-6)
 c.lane=50;d.update([c],ridge,standard)
 assert.ok(Math.abs(c.delta-.5)<1e-6)
 c.lane=-1;c.index=ridge.N/2;c.speed=30;d.update([c],ridge,standard)
 assert.equal(c.vscSector,2);assert.ok(c.sectorDelta<0&&c.delta>0)
})

test('clearance holds the car and traffic delays the release signal',()=>{
 const c=parked()
 c.step(0,1,0);c.selectService(4)
 const origin=[c.x,c.z]
 for(let n=0;n<800&&!c.clearing;n++)c.step(0,1,0)
 assert.ok(c.clearing&&c.poseTime===3.4)
 assert.equal(c.compound,1);assert.equal(c.stops,0)
 c.blocked=true
 for(let i=0;i<360;i++)c.step(1,1,0)
 assert.deepEqual([c.x,c.z],origin)
 assert.equal(c.service,c.duration)
 c.blocked=false;c.step(0,1,0)
 assert.equal(c.compound,4);assert.equal(c.stops,1)
 assert.deepEqual(c.wear,[0,0,0,0])
 c.step(0,1,0);assert.ok(c.speed>0&&!c.choosing)
})
