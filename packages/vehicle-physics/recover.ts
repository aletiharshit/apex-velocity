import {centre} from './handling.ts'
import {dt,type Car} from './index.ts'
import type {Circuit} from '../track-system/index.ts'

// Only the race loop knows about surrounding traffic. Never accept a client pose.
export const recoveryTiming={delay:1.6,ghost:3}
export function recover(c:Car,t:Circuit,field:Car[],held=false){
 const manual=c.resetPending
 c.resetPending=false
 if(c.removed||c.checkFailure())return
 const crowded=(x:number,z:number,r:number)=>field.some(b=>b!==c&&!b.removed&&Math.hypot(x-b.x,z-b.z)<r)
 if(c.ghost>0){
   c.ghost=Math.max(0,c.ghost-dt)
   if(!c.ghost&&crowded(c.x,c.z,5.7))c.ghost=.2
   return
 }
 if(c.choosing||c.service>=0||c.capturing)return
 const invalid=!Number.isFinite(c.x+c.z+c.speed+c.heading+c.steer+c.slide+c.yaw)
 const p=t.segments[c.index]
 const off=(c.x-p.x)*p.tz-(c.z-p.z)*p.tx
 const lost=Math.abs((c.x-p.x)*p.tx+(c.z-p.z)*p.tz)<p.len+1&&
   (off>t.pit.outer(t.pit.at[c.index])+4||off< -p.wall-4)
 if(!invalid){
   if(held||c.queue||c.recoveryMode===2||c.limit<3||!c.started&&!c.impactWindow)return
   if(!(manual&&c.speed<2&&c.impactWindow>0)&&!(c.recoveryMode===0&&(lost||c.stuck>=recoveryTiming.delay)))return
 }
 const pit=c.lane>=0
 // Project back onto this segment or an earlier one, never advance a gate.
 for(let back=0;back<=5;back++){
   const index=c.index-back
   if(index<0||pit&&index<t.pit.start)break
   const a=t.segments[index],station=t.pit.at[index]
   for(const offset of pit?[t.pit.divided(station)?12.1:Math.max(8.6,t.pit.center(station))]:[3,-3,0]){
     const x=a.x+a.tz*offset,z=a.z-a.tx*offset
     if(!invalid&&crowded(x,z,7))continue
     c.x=x;c.z=z;c.heading=Math.atan2(a.tx,a.tz);c.index=index
     if(pit)c.lane=station
     centre(c);c.longAccel=0
     c.slide=c.yaw=c.speed=c.steer=c.cut=c.lock=c.stuck=c.impactWindow=0
     c.gear=1;c.rpm=4000;c.ghost=recoveryTiming.ghost;c.resets++
     return
   }
 }
 // Traffic can occupy every candidate during the frame of a reset.
 // Recheck eligibility and clearance next tick without moving through traffic.
 if(manual&&c.speed<2&&c.impactWindow>0)c.resetPending=true
}
