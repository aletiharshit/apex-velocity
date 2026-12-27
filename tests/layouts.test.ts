import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {maps} from '../packages/track-system/generated.ts'
import {circuit} from '../packages/track-system/index.ts'
import {Car} from '../packages/vehicle-physics/index.ts'
import {pilot} from '../packages/vehicle-physics/driver.ts'
for(const m of maps)test(m.id+' '+m.name,()=>{
 const track=circuit(m.id,JSON.parse(readFileSync('apps/client/public/circuits/'+m.id+'.json','utf8')),m.theme)
 assert.ok(Math.abs(track.length-m.metres)<.5)
 const c=new Car(track)
 for(let i=0;i<65000&&c.lap===1;i++)pilot(c,track)
 assert.equal(c.lap,2,'stuck '+c.index+' hits '+c.hits)
 assert.equal(c.hits,0,'barrier hits '+c.hits)
})
