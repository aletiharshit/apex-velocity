import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {maps} from '../packages/track-system/generated.ts'
import {ridge,circuit} from '../packages/track-system/index.ts'
import {Car} from '../packages/vehicle-physics/index.ts'
import {pilot} from '../packages/vehicle-physics/driver.ts'
for(const m of maps)test(m.id+' '+m.name,()=>{
 const track=m.id==='ridge'?ridge:circuit(m.id,JSON.parse(readFileSync('apps/client/public/circuits/'+m.id+'.json','utf8')),m.theme)
 assert.ok(Math.abs(track.length-m.metres)<.5)
 const c=new Car(track)
 for(let i=0;i<65000&&c.lap===1;i++)pilot(c,track)
 assert.equal(c.lap,2,'stuck '+c.index+' hits '+c.hits)
 assert.equal(c.hits,0,'barrier hits '+c.hits)
})

for(const m of [ridge,...maps])test(m.id+' manual pit approach and service',()=>{
 const track=m.id==='ridge'?ridge:circuit(m.id,JSON.parse(readFileSync('apps/client/public/circuits/'+m.id+'.json','utf8')),m.theme)
 const c=new Car(track)
 c.index=track.pit.start
 const entry=track.segments[c.index]
 c.x=entry.x+2*entry.tz
 c.z=entry.z-2*entry.tx
 c.heading=Math.atan2(entry.tx,entry.tz)
 c.wear.fill(.45)
 for(let i=0;i<2200&&!c.choosing;i++){
 const p=track.segments[Math.min(c.index+4,track.pit.end)]
 const angle=Math.atan2(p.x+track.pit.center(track.pit.at[Math.min(c.index+4,track.pit.end)])*p.tz-c.x,p.z-track.pit.center(track.pit.at[Math.min(c.index+4,track.pit.end)])*p.tx-c.z)-c.heading
 const gap=track.pit.length/2-c.lane
 const goal=Math.min(12,Math.sqrt(14*Math.max(0,gap)))
 c.step(Math.min(1,Math.max(-1,Math.sin(angle)*3)),c.speed<goal,c.speed>goal+.15)

 }
 assert.ok(c.manualLane&&c.choosing&&c.service<0,JSON.stringify([c.lane,c.speed,c.x,c.z]))
 assert.ok(c.wear[0]>=.45);c.selectService(0)
 for(let i=0;i<960;i++)c.step(0,0,1)
 assert.equal(c.compound,0);assert.equal(c.stops,1);assert.deepEqual(c.wear,[0,0,0,0])
 const elapsed=c.time
 for(let i=0;i<2000&&c.index<track.pit.end;i++){
   const p=track.pit.point(Math.min(track.pit.end,c.index+4))
   const angle=Math.atan2(p.x-c.x,p.z-c.z)-c.heading
   c.step(Math.min(1,Math.max(-1,Math.sin(angle)*3)),c.speed<12,false,false)
 }
 assert.ok(c.time>elapsed&&c.index>=track.pit.end&&c.lane===-1)
 assert.equal(c.hits,0)
 assert.ok(Math.abs(track.project(c.x,c.z,c.index).offset)<3)
})

for(const m of maps)test(m.id+' AI pit strategy and merge',()=>{
 const t=circuit(m.id,JSON.parse(readFileSync('apps/client/public/circuits/'+m.id+'.json','utf8')),m.theme)
 const c=new Car(t)
 c.wear.fill(.62)
 for(let i=0;i<70000&&!c.retired&&(!c.stops||c.lane>=0)&&c.lap<3;i++)pilot(c,t)
 assert.equal(c.stops,1)
 assert.equal(c.lane,-1)
 assert.equal(c.hits,0)
})
