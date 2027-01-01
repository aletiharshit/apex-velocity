import test from 'node:test'
import assert from 'node:assert/strict'
import {Car} from '../packages/vehicle-physics/index.ts'
import {contactForces} from '../packages/vehicle-physics/handling.ts'
import {ridge} from '../packages/track-system/index.ts'

test('reuse road samples only with unchanged pose and segment window',()=>{
  const calls:number[][]=[]
  const car=new Car({...ridge,project(x,z,hint){
    calls.push([x,z,hint??-1])
    return ridge.project(x,z,hint)
  }})
  car.speed=5
  const advance=()=>{
    calls.length=0
    car.step(0,true,false)
    assert.ok(calls.length>0)
    return calls.length
  }
  advance()
  const warm=advance()
  car.x+=.1
  assert.equal(advance(),warm+1)
  car.z+=.1
  assert.equal(advance(),warm+1)
  car.index=(car.index+1)%ridge.N
  assert.equal(advance(),warm+1)
})

test('interior tyre fast path preserves wheel contacts and combined forces',()=>{
  const fast=new Car(ridge),reference=new Car(ridge)
  let inside=0,outside=0
  for(let i=0;i<ridge.N;i+=23){
    const s=ridge.segments[i]
    for(const offset of [0,3,-5,5.37,5.39,-7.8,8,9,12]){
      for(const car of [fast,reference]){
        car.x=s.x+offset*s.tz
        car.z=s.z-offset*s.tx
        car.index=i
        car.heading=i*.27+offset
        car.speed=30
        car.wet=i%2===1
      }
      const d=ridge.project(fast.x,fast.z,i).distance
      if(d<ridge.asphaltRadius)inside++
      else outside++
      assert.deepEqual(contactForces(fast,ridge,1/120,.23,4,2,d),
        contactForces(reference,ridge,1/120,.23,4,2))
      assert.deepEqual(fast.wheels,reference.wheels)
    }
  }
  assert.ok(inside&&outside)
})

test('block culling matches exhaustive projection including ties and wraparound',()=>{
  const {segments,N,project}=ridge
  for(let k=0;k<N;k+=5){
    const point=segments[k]
    for(const offset of [0,-12,3,19]){
      const x=point.x+point.tz*offset,z=point.z-point.tx*offset
      for(const hint of [undefined,k,(k+17)%N,(k+N-18)%N]){
        let best=Infinity,index=-1
        for(let j=hint===undefined?0:-18;j<(hint===undefined?N:19);j++){
          const i=hint===undefined?j:(hint+j+N)%N
          const s=segments[i],dx=x-s.x,dz=z-s.z
          const u=Math.min(s.len,Math.max(0,dx*s.tx+dz*s.tz))
          const d=(dx-u*s.tx)**2+(dz-u*s.tz)**2
          if(d<best){best=d;index=i}
        }
        const actual=project(x,z,hint)
        assert.equal(actual.index,index)
        assert.equal(actual.distance,Math.sqrt(best))
      }
    }
  }
})
