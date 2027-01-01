import test from 'node:test'
import assert from 'node:assert/strict'
import {ridge} from '../packages/track-system/index.ts'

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
