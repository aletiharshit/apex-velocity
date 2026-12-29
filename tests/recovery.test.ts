import test from 'node:test'
import assert from 'node:assert/strict'
import {Car,traffic} from '../packages/vehicle-physics/index.ts'
import {Control,standard} from '../packages/vehicle-physics/control.ts'
import {recover} from '../packages/vehicle-physics/recover.ts'
import {ridge,circuit} from '../packages/track-system/index.ts'
import {maps} from '../packages/track-system/generated.ts'
import {readFileSync} from 'node:fs'
import {collide} from '../packages/vehicle-physics/contact.ts'

const m=maps[0]
for(const track of [ridge,circuit(m.id,JSON.parse(readFileSync('apps/client/public/circuits/'+m.id+'.json','utf8')),m.theme)]){
 for(const auto of [true,false])test(track.id+' wall, trapped throttle and release '+auto,()=>{
   const c=new Car(track),i=track.pit.start+6,p=track.segments[i]
   c.lap=2;c.index=i;c.x=p.x-p.tz*(p.wall-1.16);c.z=p.z+p.tx*(p.wall-1.16)
   c.heading=Math.atan2(p.tx,p.tz)-Math.PI/2;c.speed=52;c.wear.fill(.35)
   c.step(0,1,0,auto)
   assert.ok(c.hits&&!c.retired&&c.suspension>0)
   const damage=c.suspension,wear=c.wear[0],gate=c.gate
   for(let n=0;n<260&&!c.ghost;n++){
     // Simulate external geometry pinning the chassis after the actual impact.
     c.speed=0;c.step(0,1,0,auto);recover(c,track,[c])
   }
   assert.ok(c.ghost>2.9&&c.index<=i+1&&c.index>=i-2)
   assert.equal(c.lap,2);assert.equal(c.gate,gate);assert.equal(c.suspension,damage);assert.ok(c.wear[0]>=wear)
   const a=track.segments[c.index]
   assert.equal(c.heading,Math.atan2(a.tx,a.tz))
   for(let n=0;n<80;n++){recover(c,track,[c]);c.step(.18,1,0,auto)}
   assert.ok(c.speed>1&&c.steer>0)
   const v=c.speed;c.step(0,0,1,auto);assert.ok(c.speed<v)
   for(let n=0;n<370;n++)recover(c,track,[c])
   assert.equal(c.ghost,0)
 })
}
test('manual pit recovery, ghost overlap and DNF boundaries',()=>{
 const c=new Car(),other=new Car()
 c.recoveryMode=1;c.manualLane=true;c.index=ridge.pit.at.findIndex(d=>d>70);c.lane=ridge.pit.at[c.index]
 Object.assign(c,ridge.pit.point(c.index))
 c.strike(12,1,1,0,0);c.stuck=3
 recover(c,ridge,[c]);assert.equal(c.ghost,0)
 c.command('reset');recover(c,ridge,[c])
 assert.ok(c.ghost&&ridge.project(c.x,c.z).offset>11&&c.lane>=0)
 other.x=c.x;other.z=c.z;other.speed=8
 collide(c,other,ridge);assert.equal(other.speed,8)
 for(let i=0;i<375;i++)recover(c,ridge,[c,other])
 assert.ok(c.ghost>0)
 other.z+=25
 for(let i=0;i<26;i++)recover(c,ridge,[c,other])
 assert.equal(c.ghost,0)
 c.wear[3]=1;c.command('reset');recover(c,ridge,[c])
 assert.ok(c.retired&&c.ghost===0)
})
test('ordinary braking never respawns, bad velocity is cleared',()=>{
 const c=new Car(),d=new Control()
 c.strike(6,1,1,0,0)
 for(let n=0;n<330;n++){d.update([c],ridge,standard);c.step(0,1,1)}
 assert.equal(c.resets,0)
 c.speed=NaN;d.update([c],ridge,standard)
 assert.equal(c.speed,0);assert.equal(c.resets,1)
})
test('offset portal captures a moving car, bypass stays free',()=>{
 for(const offset of [1.8,-1.8,-4]){
   const c=new Car(),p=c.portal
   c.slot=0;c.x=p.x+p.tx*-6+p.tz*offset;c.z=p.z+p.tz*-6-p.tx*offset
   c.heading=Math.atan2(p.tx,p.tz);c.index=ridge.pit.at.findIndex(d=>d>c.box-6)
   c.speed=14;c.wear.fill(.5)
   for(let i=0;i<125;i++)c.step(0,1,0)
   assert.equal(c.choosing,offset!==-4)
   if(c.choosing){
     assert.ok(c.speed===0&&c.aligned());c.selectService(-1)
     for(let i=0;i<60;i++)c.step(0,1,0)
     assert.ok(!c.choosing&&c.speed>0&&c.wear[0]>=.5)
   }
 }
})

test('occupied portal stays reserved and cannot reset through zero health',()=>{
 const a=new Car(),b=new Car()
 for(const c of [a,b]){
   c.slot=0;c.x=c.portal.x;c.z=c.portal.z;c.heading=Math.atan2(c.portal.tx,c.portal.tz)
   c.index=ridge.pit.at.findIndex(v=>v>c.box)
   c.started=c.manualLane=true;c.lane=c.box
 }
 a.step(0,1,0);assert.ok(a.capturing||a.choosing)
 traffic([b,a]);b.step(0,1,0)
 assert.ok(!b.capturing&&!b.choosing)
 a.wear[0]=1;a.step(0,1,0)
 assert.ok(a.retired&&!a.capturing&&!a.choosing)
})
