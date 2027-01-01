import type {Circuit} from '../track-system/index.ts'
import type {Car} from './index.ts'

// Relative longitudinal/lateral capacity, low-speed resistance, quadratic drag, wear.
export const surfaces={
 asphalt:[1,1,.2,0,1],wet:[.8,.76,.26,.0003,1.04],
 grass:[.56,.5,.93,.017,1.5],gravel:[.47,.41,1.32,.026,2.25],
 sand:[.4,.35,1.5,.027,2.05],dirt:[.6,.52,.85,.014,1.6],
 kerb:[.89,.84,.43,.001,1.42],concrete:[.93,.92,.28,.0003,1.1],
 pit:[.96,.95,.25,.0002,1]
} as const
export type Surface=keyof typeof surfaces
export function runoff(t:Circuit,side:number):Surface{
 if(t.sand)return 'sand'
 if(t.buildings)return 'concrete'
 if(t.theme==='forest'||t.theme==='park')return side<0?'grass':'dirt'
 return side<0?'gravel':'grass'
}
export function wheel(){return {kind:'asphalt' as Surface,long:1,lat:1,resistance:.2,wear:1,slip:0,omega:0,roll:0,slipAngle:0,load:1,driveSlip:0}}
export const geometry={front:1.696,rear:-1.854,frontHalf:.841,rearHalf:.795,radius:.36}
const base=geometry.front-geometry.rear
const half=(i:number)=>(i%2?1:-1)*(i<2?geometry.frontHalf:geometry.rearHalf)

export function steering(c:Car,input:number,dt:number){
 const target=Math.max(-1,Math.min(1,input))
 // Spend only the time to centre at the return rate when reversing lock.
 if(target*c.steer<0){
   const used=Math.min(dt,Math.abs(c.steer)/c.centerRate)
   c.steer=Math.sign(c.steer)*Math.max(0,Math.abs(c.steer)-used*c.centerRate)
   dt-=used
 }
 const rate=Math.abs(target)<Math.abs(c.steer)?c.centerRate:c.turnRate
 c.steer+=Math.max(-rate*dt,Math.min(rate*dt,target-c.steer))
 const v=c.speed
 const lock=(.41+(c.maxLock*Math.PI/180-.41)/(1+(v/9)**2))/(1+.00162*v*v*c.speedCurve)
 c.rack=c.steer*lock*(1-c.suspension*c.mechanical*.32)
 const tangent=Math.tan(c.rack)
 const split=c.ackermann*geometry.frontHalf*tangent/base
 c.leftAngle=Math.atan(tangent/(1+split))
 c.rightAngle=Math.atan(tangent/(1-split))
 return v*v*tangent/base
}

// Project each contact's local velocity onto its own rolling axis.
// Positive yaw shortens the right wheel path. Impact yaw is additive.
export function rollWheels(c:Car,dt:number,forward:number,rate:number){
 for(const [i,w] of c.wheels.entries()){
   const angle=i===0?c.leftAngle:i===1?c.rightAngle:0
   const along=forward-rate*half(i)
   const across=c.slide+rate*(i<2?geometry.front:geometry.rear)-c.turnYaw*geometry.rear
   const velocity=along*Math.cos(angle)+across*Math.sin(angle)
   w.slipAngle=Math.atan2(across*Math.cos(angle)-along*Math.sin(angle),Math.max(1,Math.abs(velocity)))
   w.omega=velocity*(1+w.driveSlip)/geometry.radius
   w.roll+=w.omega*dt
 }
}
export function centre(c:Car){
 c.leftAngle=c.rightAngle=c.rack=c.turnYaw=c.steer=c.slip=0
 for(const w of c.wheels)w.driveSlip=w.omega=w.slipAngle=0
}
import {thermalGrip,tyreGrip} from './tyres.ts'
import {brakeGrip} from './systems.ts'
export function contactForces(c:Car,t:Circuit,dt:number,demand:number,drive:number,braking:number,centreDistance=Infinity){
 const v=c.speed,setup=c.setup,grip=1.58*Math.max(.16,tyreGrip(c,false)*c.conditionGrip)
 const aero=.003*v*v*(1-(setup[2]-35)*.009)*800/(800+(c.fuel??0))
 const sin=Math.sin(c.heading),cos=Math.cos(c.heading)
 let lateral=0,accel=0,resistance=0,slip=0
 for(let i=0;i<4;i++){
   const w=c.wheels[i],z=i<2?1.696:-1.854,x=(i%2?1:-1)*(i<2?.841:.795)
   if(centreDistance<t.asphaltRadius)w.kind=c.wet?'wet':'asphalt'
   else{
     const s=t.project(c.x+cos*x+sin*z,c.z-sin*x+cos*z,c.index)
     const edge=Math.abs(s.offset)-s.width
     w.kind=s.apron&&s.offset>7.4&&(!s.divider||s.offset>10)?'pit':
       edge<-.3?(c.wet?'wet':'asphalt'):edge<.55?'kerb':runoff(t,s.offset)
   }
   const [long,lat,roll,drag,wear]=surfaces[w.kind]
   // Compound grip already includes rain loss for dry slicks.
   const wet=c.wet?(c.compound<3?1.12:1.05):1
   const k=1-Math.exp(-dt/.085)
   w.long+=(long*wet-w.long)*k;w.lat+=(lat*wet-w.lat)*k
   w.resistance+=(roll*Math.min(1,v*2)+drag*v*v/(1+drag*v*v/18)-w.resistance)*k
   w.wear+=(wear-w.wear)*k
   // Approximate load transfer from the previous substep. Normalize loads
   // across the vehicle and allow for tyre load sensitivity.
   const transfer=Math.max(-.32,Math.min(.32,c.turnYaw*v*.012))
   const pitch=Math.max(-.18,Math.min(.18,c.longAccel*.006))
   w.load=1+(i%2?-transfer:transfer)+(i<2?-pitch:pitch)
   const front=i<2
   const wing=1+(setup[front?0:1]-5)*.045
   const normal=grip*thermalGrip(c.compound,c.temp[i])*(9.81+aero*wing*(1-c.wake*(front?.32:.16)))
   const scale=w.load**.9*(1-Math.abs(setup[5])*.008)*(1-(setup[3]-5)*(w.kind==='kerb'?.018:.001)*Math.abs(w.load-1))
   const capacity=normal*w.lat*scale
   const axShare=braking?.62*braking:c.throttle&&drive>0?(w.long<.75?.4:.16)*c.throttle:0
   const ay=Math.min(Math.abs(demand)*w.load,capacity*Math.sqrt(1-axShare**2))
   const available=normal*w.long*scale*Math.sqrt(Math.max(0,1-(ay/capacity)**2))
   const bias=(front?setup[4]:100-setup[4])*.02
   const diff=front?1:1+(setup[6]-50)*.008*(1-w.load)
   const requested=braking?46*braking*bias*brakeGrip(c.brakes[i]):drive*diff
   const excess=Math.max(0,requested-available)
   w.slip=Math.min(1,Math.max(0,Math.abs(demand)/capacity-.85)+
     (braking||i>=2?excess/(normal*2):0))
   const loss=excess/Math.max(1,requested)
   w.driveSlip=braking?-.86*loss:i>=2?.34*loss:0
   slip+=w.slip*.25
   lateral+=Math.sign(demand)*ay*.25
   accel+=(braking?-1:1)*Math.min(requested,available)*.25
   resistance+=w.resistance*.25
 }
 c.slip=slip
 return {lateral,accel,resistance}
}
