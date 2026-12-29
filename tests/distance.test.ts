import test from 'node:test'
import assert from 'node:assert/strict'
import {ridge} from '../packages/track-system/index.ts'
import {Car} from '../packages/vehicle-physics/index.ts'
import {pilot} from '../packages/vehicle-physics/driver.ts'
import {defaults} from '../packages/networking/protocol.ts'

test('ten scheduled Ridge laps with a live AI pit strategy',()=>{
 assert.equal(defaults.laps,5)
 const car=new Car(ridge)
 car.started=true
 const field=[car]
 const seen=new Set<number>()
 for(let step=0;car.lap<=10&&!car.retired&&step<180000;step++){
   seen.add(car.lap)
   pilot(car,ridge,.7,field,0,false,.65,10)
 }
 assert.equal(seen.size,10)
 assert.equal(car.lap,11)
 assert.equal(car.retired,false)
 assert.ok(car.stops>=1)
})
