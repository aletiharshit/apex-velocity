import type {Car} from './index.ts'
import type {Circuit} from '../track-system/index.ts'
export function pilot(c:Car,layout:Circuit,pace=.7){
 const {road,N,segments}=layout
 const look=4+Math.floor(c.speed*.135)
 const p=road[(c.index+look)%N]
 const angle=Math.atan2(p.x-c.x,p.z-c.z)-c.heading
 let speed=24+pace*33
 for(let i=0;i<75;i+=3){
 const a=segments[(c.index+i)%N],b=segments[(c.index+i+5)%N]
 const radius=a.len*5/Math.max(.001,Math.hypot(a.tx-b.tx,a.tz-b.tz))
 speed=Math.min(speed,Math.sqrt((5+pace*4)*radius+i*a.len*16))
 }
 const steer=Math.max(-1,Math.min(1,Math.sin(angle)*3.5))
 c.step(steer,c.speed<speed,c.speed>speed+1)
}
