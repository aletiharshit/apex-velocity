import type {Car} from './index.ts'
export const setups={
 Balanced:[5,5,35,5,54,0,50],
 'High Downforce':[9,10,30,7,55,0,55],
 'Low Downforce':[2,2,32,7,54,1,60],
 'Wet Weather':[8,9,46,3,52,-1,30],
 'Street Circuit':[10,9,42,4,53,-1,40],
 'High-Speed Circuit':[4,3,29,8,56,1,65]
}
export const ranges=[[0,10],[0,10],[25,55],[1,10],[48,62],[-3,3],[20,80]]
export function tune(values:unknown){
 return setups.Balanced.map((v,i)=>{
  const n=Array.isArray(values)?values[i]:null
  return Number.isInteger(n)&&n>=ranges[i][0]&&n<=ranges[i][1]?n:v
 })
}

// Use the strongest aligned wake only. Traffic is evaluated before any car moves.
export function wakes(field:Car[]){
 for(const c of field){
  c.wake=0
  if(c.speed<15||c.lane>=0||c.retired)continue
  const x=Math.sin(c.heading),z=Math.cos(c.heading)
  for(const a of field){
   if(a===c||a.speed<15||a.retired||a.lane>=0||Math.abs(a.x-c.x)>65||Math.abs(a.z-c.z)>65)continue
   const dx=a.x-c.x,dz=a.z-c.z,d=dx*x+dz*z
   if(d<4||d>64)continue
   const alignment=1-Math.abs(dx*z-dz*x)/(2+d*.025)
   if(alignment>0&&Math.cos(a.heading-c.heading)>.9)
    c.wake=Math.max(c.wake,alignment*(64-d)/60*Math.min(1,a.speed/40))
  }
 }
}

// Battery and deployment allowance in kJ. Maximum electrical output 120 kW.
export function motor(c:Car,dt:number){
 if(c.energyLap!==c.lap){c.energyLap=c.lap;c.usedEnergy=0}
 if(!c.boost||c.lane>=0||c.speed<14||c.gear<=0||c.braking||c.cut||c.rpm>=15000||c.speed>=c.limit)return 0
 const draw=Math.min(c.battery,4000-c.usedEnergy,120*c.throttle*dt)
 c.battery-=draw;c.usedEnergy+=draw
 c.power=draw/dt
 return c.power*930/c.speed
}
export function brakes(c:Car,dt:number,decel:number){
 const work=Math.max(0,decel)*c.speed*(800+(c.fuel??0))*.001*dt
 const recovered=Math.min(4000-c.battery,120*dt,work*.22)
 c.battery+=recovered
 for(let i=0;i<4;i++){
  const share=(i<2?c.setup[4]:100-c.setup[4])*.005
  const cooling=(c.brakes[i]-c.roadTemp)*(.014+c.speed*.00085+(c.wet?.023:0))
  c.brakes[i]+=((work-recovered)*share/2.6)-cooling*dt
 }
}
export function brakeGrip(temp:number){
 return 1-Math.min(.12,Math.max(0,200-temp)*.0006)-Math.min(.45,Math.max(0,temp-950)*.0012)
}
