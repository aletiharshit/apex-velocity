import {brakes,motor,setups,wakes} from './systems.ts'
import {wheel,steering,contactForces,rollWheels,centre} from './handling.ts'
import {degrade,reason,tyreGrip} from "./tyres.ts"
import { ridge, type Circuit } from "../track-system/index.ts";
export const approach=2.2
export function workEnd(repair:boolean,unplanned=false){return approach+(repair?7.4:3.4)+(unplanned?.8:0)}
export const dt = 1 / 120;
export const finalDrive=4.1
export const ratios=[0,4.82,3.47,2.76,2.33,2.03,1.80,1.64,1.46]
const drive=(gear:number)=>finalDrive*(gear<0?10:ratios[gear])
export const gearText=(gear:number)=>gear<0?'R':gear===0?'N':String(gear)
export const revs=(gear:number,v:number)=>v*drive(gear)*30/(Math.PI*.36)
function torque(rpm:number){
 const t=rpm/15000
 return 390+155*Math.sin(Math.PI*t)-95*Math.pow(t,6)
}
export type Command='reset'|'up'|'down'|'neutral'|'reverse'|'drive'
export const compounds=['Soft','Medium','Hard','Intermediate','Full wet']
// Stable grid slots share a bay after five entries.
export function traffic(cars:Car[]){
 wakes(cars)
 cars.forEach((c,i)=>{if(c.slot<0)c.slot=i%5})
 const queue=cars.filter(c=>c.lane>=0&&!c.removed).sort((a,b)=>b.lane-a.lane)
 for(const c of cars){c.queue=false;c.blocked=false}
 for(let i=1;i<queue.length;i++){
  const c=queue[i],ahead=queue[i-1]
  c.queue=ahead.lane-c.lane<8+c.speed*c.speed/36
   c.blocked=ahead.lane-c.lane<9
 }
 // Reserve a shared stall from first capture, even if the next car pulls ahead.
 for(const c of queue){
   for(const b of queue){
     if(c===b)continue
     if(b.slot===c.slot&&(b.capturing||b.choosing||b.service>=0))c.queue=true
     if(c.service>=0&&b.lane<c.lane&&c.lane-b.lane<5+b.speed*.6&&!b.queue)c.blocked=true
   }
 }
}
export class Car {
 // The last post-step road query is usually the next pre-step query.
 // Cache only identical coordinates AND search windows. A contact,
 // recovery, pit alignment or index change will miss automatically.
 #surface?:ReturnType<Circuit['project']>
 #surfaceX=NaN
 #surfaceZ=NaN
 #surfaceIndex=-1
 degradation=true;tyreMetres=0;assist=false;autoLimit=false;manualLane=false;unplanned=false;served=false
 failure='';dnfLap=0;dnfRank=0;dnfTime=0;raceRank=1;elapsed=0
 checkFailure(){
 if(this.retired)return true
 const cause=reason(this)
 if(!cause)return false
 this.capturing=false;this.choosing=false;this.retired=true;this.failure=cause;this.dnfLap=this.lap;this.dnfRank=this.raceRank;this.dnfTime=this.elapsed
 this.request=-1;this.service=-1;this.limiter=false;this.rpm=0
 this.yaw+=this.wear.some(w=>w>=1)?.18:0
 return true
 }
 coast(){
 if(this.speed<=0||this.removed)return
 this.speed=Math.max(0,this.speed-dt*(4.6+.0016*this.speed**2))
 this.heading+=this.yaw*dt;this.yaw*=.98
 const ds=this.speed*dt*(this.gear<0?-1:1)
 this.spin+=ds/.36;rollWheels(this,dt,ds/dt,this.yaw);this.x+=Math.sin(this.heading)*ds;this.z+=Math.cos(this.heading)*ds
 const p=this.#track.project(this.x,this.z,this.index)
 this.index=p.index
 const lo=p.divider&&p.offset>10?10.15:-p.wall
 const hi=p.divider&&p.offset<=10?9.85:p.right
 if(p.offset<lo+1.15||p.offset>hi-1.15){
 const d=p.offset-(p.offset<lo+1.15?lo+1.2:hi-1.2)
 this.x-=p.tz*d;this.z+=p.tx*d
 const h=Math.atan2(p.tx,p.tz)
 this.speed*=Math.abs(Math.cos(this.heading-h))*.76;this.heading=h
 }
 }
 blue=false;delta=0;vscSector=0;sectorDelta=0;removed=false;recovery=0
 recoveryMode=0;ghost=0;stuck=0;resetPending=false;resets=0;impactWindow=0
 capturing=false
 captureAge=0;captureX=0;captureZ=0;captureAngle=0;captureSpeed=0
 get portal(){return this.#track.pit.portals[Math.max(0,this.slot)]}
 capture(){
   const p=this.portal,dx=this.x-p.x,dz=this.z-p.z
   const forward=dx*p.tx+dz*p.tz,side=dx*p.tz-dz*p.tx
   const yaw=Math.atan2(p.tx,p.tz)
   if(!this.capturing){
     if(this.served||this.queue||this.gear<0||this.ghost>0||forward<p.entry||forward>p.exit||Math.abs(side)>p.half||Math.cos(this.heading-yaw)<.45)return false
     this.captureAge=0;this.captureSpeed=this.speed
     this.captureX=this.x;this.captureZ=this.z
     this.captureAngle=Math.atan2(Math.sin(this.heading-yaw),Math.cos(this.heading-yaw))
     this.capturing=true
   }
   // Ease to the authored hub frame, independent of frame rate and held pedals.
   const distance=Math.hypot(this.captureX-p.x,this.captureZ-p.z)
   const duration=Math.max(.32,Math.min(1.35,2*distance/Math.max(4,this.captureSpeed)))
   const u=distance<.05&&this.speed<.25?1:Math.min(1,(this.captureAge+=dt)/duration)
   const k=1-(1-u)**2,blend=u*u*(3-2*u)
   const beforeX=this.x,beforeZ=this.z
   this.x=this.captureX+(p.x-this.captureX)*k
   this.z=this.captureZ+(p.z-this.captureZ)*k
   const moved=Math.hypot(this.x-beforeX,this.z-beforeZ)
   this.spin+=moved/.36
   centre(this);rollWheels(this,dt,moved/dt,0)
   this.heading=yaw+this.captureAngle*(1-blend)
   this.speed=this.captureSpeed*(1-u);this.slide=this.yaw=this.steer=0
   const pos=this.#track.project(this.x,this.z,this.index)
   this.progress(pos.index);this.lane=pos.station
   if(u===1){this.capturing=false;this.choosing=true;this.choiceTime=0}
   return true
 }
 walls=true;level=2;failures=true;retired=false
 rear=0;engine=0;suspension=0;floor=0;tyres=[0,0,0,0]
 slide=0;yaw=0;limit=120;impact=0;event=0;contactX=0;contactZ=0;cooldown=0
 get mechanical(){return this.level>1?1:0}
 strike(delta:number,long:number,side:number,x:number,z:number){
 if(delta<.65)return
 if(!this.cooldown||delta>this.impact){
 this.hits++;this.event++;this.impact=delta;this.contactX=x;this.contactZ=z;this.cooldown=.2
 }
 this.impactWindow=8
 if(!this.level)return
 const harm=Math.max(0,delta-1.4)**1.45/(this.level===2?142:75)
 const add=(value:number,weight:number)=>Math.max(value,Math.min(this.recoveryMode===2?1:.95,value+weight*harm))
 if(long>.45)this.damage=add(this.damage,1)
 if(long<-.45){this.rear=add(this.rear,.85);this.engine=add(this.engine,.42)}
 this.floor=add(this.floor,.16)
 if(Math.abs(side)>.22){
 this.suspension=add(this.suspension,.48)
 const wheel=(long<0?2:0)+(side>0?1:0)
 this.tyres[wheel]=add(this.tyres[wheel],.74)
 }
 this.checkFailure()
 }
 slot=-1
 get box(){return this.#track.pit.boxes[Math.max(0,this.slot)]}
 queue=false
 roadTemp=38;water=-1;penalties=true;trackLimits=false;excursion=0;wet=false; compound=1; wear=[0,0,0,0]; temp=[80,80,80,80];damage=0
 request=-1; repair=false; stops=0; lane=-1; service=-1; penalty=0; blocked=false; speeding=false
 get work(){return this.service<0?-1:Math.max(0,this.service-approach)}
 get clearing(){return this.service>=workEnd(this.repair,this.unplanned)}
 get poseTime(){return Math.min(3.4,this.work,Math.max(2.85,this.service-(workEnd(this.repair,this.unplanned)-3.4)))}
 get duration(){return workEnd(this.repair,this.unplanned)+approach}
 get remaining(){const {pit,length}=this.#track;return (length-pit.at[this.index])%length}
 cancelled=false
 choosing=false
 choiceTime=0
 aligned(){
   const p=this.#track.project(this.x,this.z,this.index)
   return this.lane>=0&&Math.abs(p.station-this.box)<1.6&&Math.abs(p.offset-this.#track.pit.bay)<1.2&&
     this.speed<.25&&Math.cos(this.heading)*p.tz+Math.sin(this.heading)*p.tx>.96
 }
 selectService(n:number,repair=false){
   if(!this.choosing||this.retired||this.checkFailure()||!Number.isInteger(n)||n< -1||n>4)return
   if(n>=0&&!this.aligned())return
   this.choosing=false
   if(n===-1){this.cancelled=true;this.served=true;this.request=-1;return}
   this.request=n;this.repair=repair&&this.damage>0;this.service=0
 }
 plan(n:number,repair=false){
 if(!this.retired&&this.service<0&&!this.served&&Number.isInteger(n)&&n>=-1&&n<5){this.request=n;this.repair=repair===true}
 }
 get gripFactor(){return tyreGrip(this)*this.conditionGrip}
 get conditionGrip(){
 return (1-this.mechanical*(.19*this.damage+.14*this.rear+.1*this.floor+.12*this.suspension+.26*Math.max(...this.tyres)))
 }
 // A stopped service is the only state that locks the controls.
 serviceStep(){
 if(this.service>=0){
 this.service=Math.min(this.duration,this.service+dt)
 if(this.service<this.duration||this.blocked)return
 this.compound=this.request;this.wear.fill(0);this.tyres.fill(0);this.temp.fill([65,64,62,54,48][this.compound]);this.tyreMetres=0;this.unplanned=false
 if(this.repair)this.damage=0
 this.request=-1;this.service=-1;this.stops++;this.repair=false
 this.served=true
 }
 }
  x=0;z=0;heading=0
  #track:Circuit
  constructor(track=ridge){
    this.#track=track
    this.heading=Math.atan2(track.segments[0].tx,track.segments[0].tz)
  }
  speed = 0;
  wheels=Array.from({length:4},wheel)
  drivenSpin=0
  fuel:number|null=null
  setup=setups.Balanced.slice()
  brakes=[250,250,250,250]
  battery=4000;usedEnergy=0;energyLap=1;power=0;boost=false;saveFuel=false;wake=0
  forecast=-1
  leftAngle=0;rightAngle=0;slip=0;throttle=0;braking=0
  turnRate=7;centerRate=9;speedCurve=1;steeringRatio=5;maxLock=32;ackermann=1;rack=0;turnYaw=0;longAccel=0
  steer = 0;
  gear = 1;
  rpm = 4000;
  index = 0;
  hits = 0;
  lap = 1;
  time = 0;
  best = Infinity;
  gate = 1;
  started = false;
  spin = 0;

  cut=0;lock=0;limiter=false;lastLap=0;splits:number[]=[]
  command(cmd:Command){
   if(this.retired||this.capturing||this.choosing||this.service>=0)return
   if(cmd==='reset'){if(this.recoveryMode!==2&&this.speed<2&&this.impactWindow>0)this.resetPending=true;return}
   if(cmd==='up'||cmd==='down'){this.shift(cmd==='up'?1:-1);return}
   if(this.speed>.25)return
   this.speed=0;this.gear=cmd==='neutral'?0:cmd==='reverse'?-1:1;this.cut=.08;this.lock=.2
  }
  shift(by:number){
   const next=this.gear+by
   if(this.lock>0||Math.abs(by)!==1||next<1||next>8||revs(next,this.speed)>14900)return
   this.gear=next;this.cut=by>0?.047:.067;this.lock=.18
  }
  step(input:number,gas:boolean|number,brake:boolean|number,auto=true){
    this.power=0;this.throttle=this.braking=0
    if(this.service>=0||this.choosing||this.capturing)brakes(this,dt,0)
    if(this.choosing||this.service>=0||this.capturing||this.retired){
      centre(this)
      if(!this.retired)this.rpm+=(4000-this.rpm)*.08
    }
    if(this.checkFailure()){this.coast();return}
    if(this.speed>=1.2)this.impactWindow=Math.max(0,this.impactWindow-dt)
    const trying=Number(gas)>.25&&!brake&&this.gear!==0&&this.speed<1.2&&this.limit>3
    this.stuck=trying&&this.impactWindow>0&&!this.queue&&!this.choosing&&!this.capturing&&this.service<0?this.stuck+dt:0
    this.cooldown=Math.max(0,this.cooldown-dt)
    if(this.ghost>0){if(this.speed>=6)gas=0;if(this.speed>7)brake=1}
    if(this.speed>=this.limit)gas=0
    if(this.speed>this.limit+.25)brake=Math.max(Number(brake),.55)
    const {project}=this.#track
    this.cut=Math.max(0,this.cut-dt);this.lock=Math.max(0,this.lock-dt)
    if(!this.started&&!gas){steering(this,input,dt);return}
    this.started=true;this.time+=dt
    const v=this.speed,reverse=this.gear<0
    const surface=this.#surface&&this.#surfaceIndex===this.index&&this.x===this.#surfaceX&&this.z===this.#surfaceZ
      ?this.#surface:project(this.x,this.z,this.index)
    const off=Math.abs(surface.offset)>surface.width&&!(surface.apron&&surface.offset>0)
    const at=this.#track.pit.at[this.index]
    const pit=this.#track.pit
    const along=at+(this.x-surface.x)*surface.tx+(this.z-surface.z)*surface.tz
    const right=surface.offset
    if(this.lane<0&&along>=0&&along<=pit.merge&&right>(surface.divider?10:8.45)&&this.gear>0&&Math.cos(this.heading)*surface.tz+Math.sin(this.heading)*surface.tx>.65){
     this.manualLane=true;this.lane=along
     if(this.autoLimit)this.limiter=true
     this.cancelled=false;this.unplanned=false
    }
    if(this.choosing){this.choiceTime+=dt;return}
    if(this.manualLane&&this.service<0){
     this.lane=along
     if(along<0||along>=pit.length||right<7.8){
      this.lane=-1;this.manualLane=false;this.served=false;this.unplanned=false;this.speeding=false
      if(this.autoLimit)this.limiter=false
     }else{
      if(pit.divided(along)&&v>pit.limit/3.6+.28&&!this.speeding){if(this.penalties)this.penalty+=5;this.speeding=true}
      if(this.capture())return
     }
    }
    if(this.assist&&this.request>=0&&this.lane<0&&at>=0&&at<9&&v<39&&this.gear>0&&Math.abs(surface.offset)<11&&Math.cos(this.heading)*surface.tz+Math.sin(this.heading)*surface.tx>.86){
     this.lane=Math.max(0,along)
     this.limiter=true
    }
    if(this.service>=0){this.serviceStep();return}
    if(this.lane>=0&&!this.manualLane){
      this.lane=Math.max(0,along)
      if(along>=pit.length||along< -1){
        this.lane=-1;this.limiter=false;this.served=false;this.speeding=false
      }else{
        let i=surface.index
        while(i<pit.end&&pit.at[i]<along+7)i++
        const p=pit.point(i)
        const angle=Math.atan2(p.x-this.x,p.z-this.z)-this.heading
        input=Math.max(-1,Math.min(1,Math.sin(angle)*2.5))
        const gap=this.box-along
        if(this.request>=0&&!this.queue&&Math.abs(gap)<1.6&&Math.abs(right-pit.bay)<1.2&&v<.25){
          this.service=0;this.speed=0;return
        }
        const stopping=this.request>=0&&gap> -1.6
        const target=this.queue?0:Math.min(15,pit.limit/3.6-1,stopping?Math.sqrt(13*Math.max(0,gap-.25)):Infinity)
        if(v>=target)gas=0
        if(v>target+.05)brake=Math.max(Number(brake),Math.min(1,.36+(v-target)*.22))
        if(pit.divided(along)&&v>pit.limit/3.6+.28&&!this.speeding){if(this.penalties)this.penalty+=5;this.speeding=true}
      }
    }
    const throttle=this.limiter&&v>=pit.limit/3.6?0:Number(gas)*(this.saveFuel&&this.fuel!==null?.74:1)
    const braking=Math.max(Number(brake),this.limiter&&v>pit.limit/3.6+.07?.68:0)
    const rpm=revs(this.gear,v)
    if(auto&&this.gear>0){
     const nextRPM=revs(this.gear+1,v)
     const peak=torque(nextRPM)*drive(this.gear+1)>torque(rpm)*drive(this.gear)
     if(!braking&&throttle&&rpm>(off?12900:throttle<.65?12100:peak?13300:14500))this.shift(1)
     else if(this.gear>1&&revs(this.gear-1,v)<(braking?14100:throttle>.7?12300:10700)&&rpm<11000)this.shift(-1)
    }
    const spinRPM=revs(this.gear,v)
    this.rpm=this.gear===0?4000+throttle*11000:Math.min(15000,Math.max(4000,spinRPM))
    const direction=reverse?-1:1
    this.throttle=throttle;this.braking=braking
    const demand=steering(this,input,dt)
    // kg per metre, with a small idle flow. Disabled sessions retain original mass.
    if(this.fuel!==null)this.fuel=Math.max(0,this.fuel-dt*(.00035+v*(.00011+.00025*throttle)))
    const thrust=this.cut||spinRPM>=15000?0:throttle*torque(this.rpm)*drive(this.gear)*.94/.36
    const coast=(1-throttle)*Math.min(4,drive(this.gear)*.126)
    const {lateral,accel,resistance}=contactForces(this,this.#track,dt,demand,(thrust+motor(this,dt))*(1-this.engine*this.mechanical*.65)/(800+(this.fuel??0)),braking,surface.distance)
    brakes(this,dt,braking?-accel:0)
    const drag=.00085*(1+(this.setup[0]-5)*.008+(this.setup[1]-5)*.018)*(1-.24*this.wake)
    this.speed=Math.max(0,v+dt*(accel-drag*v*v-resistance-coast))
    degrade(this,dt,v,lateral,braking,throttle,Math.abs(surface.offset),surface.apron&&surface.offset>0?surface.right:surface.width)
    if(this.checkFailure())return
    this.heading+=dt*this.yaw;this.yaw*=.979
    this.x+=Math.cos(this.heading)*dt*this.slide
    this.z-=Math.sin(this.heading)*dt*this.slide
    this.slide*=.955
    this.longAccel=(this.speed-v)/dt
    this.turnYaw=direction*lateral/Math.max(.1,v)
    this.heading+=dt*this.turnYaw
    rollWheels(this,dt,direction*this.speed,this.turnYaw+this.yaw)
    this.spin+=direction*dt*this.speed/.36
    this.drivenSpin+=dt*direction*(this.wheels[2].slip+this.wheels[3].slip)*throttle*8
    this.x+=direction*Math.sin(this.heading)*this.speed*dt
    this.z+=direction*Math.cos(this.heading)*this.speed*dt
    const s = project(this.x, this.z,this.index);
    this.#surface=s
    this.#surfaceX=this.x
    this.#surfaceZ=this.z
    this.#surfaceIndex=this.index
    // Preserve the side occupied before this substep when crossing the divider.
    const inside=s.divider&&surface.offset>10
    const lo=inside?10.15:-s.wall,hi=s.divider&&!inside?9.85:s.right
    if (s.offset<lo+1.15||s.offset>hi-1.15) {
      const correction=s.offset-(s.offset<lo+1.15?lo+1.25:hi-1.25);
      this.x -= correction * s.tz;
      this.z += correction * s.tx;
      const tangent = Math.atan2(s.tx, s.tz);
      const diff=this.heading-tangent,side=Math.sign(correction)
      const normal=Math.abs(Math.sin(diff)*this.speed+this.slide*Math.cos(diff))
      const hard=this.#track.buildings
      if(this.walls){
       this.strike(normal,Math.sin(diff)*side*direction,side,this.x+side*s.tz,this.z-side*s.tx)
       this.speed=Math.max(0,this.speed*Math.abs(Math.cos(diff))-normal*(hard?.11:.18))
       this.yaw=-side*Math.min(1.6,normal*.052)
      }
      this.slide=0
      this.heading=tangent-side*Math.min(.22,.025+normal*(hard?.008:.004))
    }
    if(this.trackLimits&&this.penalties&&this.lane<0&&!s.divider&&Math.abs(s.offset)>s.width+1&&this.speed>5){
      if(this.excursion>=0&&(this.excursion+=dt)>1){this.penalty+=5;this.excursion=-1}
    }else this.excursion=0
    this.progress(s.index);
  }
  progress(next: number) {
    const {N}=this.#track
    const forward = (next - this.index + N) % N;
    const target = ((this.gate * N) / 8) % N;
    const gap = (target - this.index + N) % N;
    if (gap > 0 && gap <= forward && forward <= 3) {
      if(this.gate%2===0){if(this.gate===2)this.splits=[];this.splits.push(this.time-this.splits.reduce((a,b)=>a+b,0))}
      if (++this.gate === 9) {
        this.lastLap=this.time;this.best = Math.min(this.best, this.time);
        this.time = 0;
        this.lap++;
        this.gate = 1;
      }
    }
    this.index = next;
  }
}
