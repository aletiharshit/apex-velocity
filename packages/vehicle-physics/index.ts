import { ridge, type Circuit } from "../track-system/index.ts";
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
export type Command='up'|'down'|'neutral'|'reverse'|'drive'
export class Car {
  x = 0;
  z = 0;
  heading:number
  #track:Circuit
  constructor(track=ridge){
    this.#track=track
    this.heading=Math.atan2(track.segments[0].tx,track.segments[0].tz)
  }
  speed = 0;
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
    const {project}=this.#track
    this.cut=Math.max(0,this.cut-dt);this.lock=Math.max(0,this.lock-dt)
    if(!this.started&&!gas)return
    this.started=true;this.time+=dt
    const v=this.speed,reverse=this.gear<0,surface=project(this.x,this.z,this.index),off=Math.abs(surface.offset)>surface.width
    const throttle=this.limiter&&v>=80/3.6?0:Number(gas)
    const braking=Math.max(Number(brake),this.limiter&&v>22.3?.68:0)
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
    // Assisted bicycle model. Forces in N, mass 800 kg, friction circle in m/s².
    const grip = (off ? 0.48 : 1.58) * (9.81 + 0.003 * v * v);
    this.steer += Math.max(-4 * dt, Math.min(4 * dt, input - this.steer));
    const angle = (this.steer * 0.41) / (1 + 0.0019 * v * v);
    // Reserve longitudinal grip under braking, even at full steering lock.
    const cornerLimit = braking ? grip * 0.78 : grip;
    const lateral = Math.max(
      -cornerLimit,
      Math.min(cornerLimit, (v * v * Math.tan(angle)) / 3.55),
    );
    const available = Math.sqrt(Math.max(0, grip * grip - lateral * lateral));

    const thrust=this.cut||spinRPM>=15000?0:throttle*torque(this.rpm)*drive(this.gear)*.94/.36
    const coast=(1-throttle)*Math.min(4,drive(this.gear)*.126)
    const accel=braking?-Math.min(46*braking,available):Math.min(available,thrust/800)
    this.speed=Math.max(0,v+dt*(accel-.00085*v*v-(off?4+.14*v:.2)-coast))
    this.heading+=direction*dt*lateral/Math.max(.1,v)
    this.spin+=direction*dt*this.speed/.36
    this.x+=direction*Math.sin(this.heading)*this.speed*dt
    this.z+=direction*Math.cos(this.heading)*this.speed*dt
    const s = project(this.x, this.z,this.index);
    if (Math.abs(s.offset) > s.wall-1.15) {
      const correction = s.offset - Math.sign(s.offset) * (s.wall-1.25);
      this.x -= correction * s.tz;
      this.z += correction * s.tx;
      const tangent = Math.atan2(s.tx, s.tz);
      this.speed *= 0.82 * Math.abs(Math.cos(this.heading - tangent));
      this.heading = tangent - Math.sign(s.offset) * 0.12;
      this.hits++;
    }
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
