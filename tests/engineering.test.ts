import test from 'node:test'
import assert from 'node:assert/strict'
import {Car,dt,traffic} from '../packages/vehicle-physics/index.ts'
import {pilot} from '../packages/vehicle-physics/driver.ts'
import {forecastRain,atmosphere} from '../packages/vehicle-physics/environment.ts'
import {pressure,thermalGrip,degrade} from '../packages/vehicle-physics/tyres.ts'
import {brakeGrip,tune,setups} from '../packages/vehicle-physics/systems.ts'
import {ridge} from '../packages/track-system/index.ts'
function rolling(){
 const c=new Car()
 c.started=true;c.speed=60;c.gear=6
 return c
}
test('ERS adds tractive power, harvests braking work and respects lap cap',()=>{
 const a=rolling(),b=rolling()
 a.boost=true
 a.step(0,1,0,false);b.step(0,1,0,false)
 assert.ok(a.speed>b.speed&&a.battery<4000&&a.power===120)
 const low=a.battery
 a.step(0,0,1,false)
 assert.ok(a.battery>low&&a.battery<=4000&&a.power===0)
 a.usedEnergy=4000;a.step(0,1,0,false);assert.equal(a.power,0)
 a.lap++;a.step(0,1,0,false);assert.ok(a.power>0)
 a.lane=5;a.choosing=true;a.step(0,1,0);assert.equal(a.power,0)
})
test('braking heats front discs more, airflow cools and extreme heat fades',()=>{
 const a=rolling(),b=rolling()
 b.brakes.fill(1300)
 for(let i=0;i<60;i++){a.step(0,0,1);b.step(0,0,1)}
 assert.ok(a.brakes[0]>a.brakes[2]&&a.brakes[2]>250)
 assert.ok(brakeGrip(1300)<brakeGrip(500)&&b.speed>a.speed)
 const hot=a.brakes[0]
 a.step(0,0,0);assert.ok(a.brakes[0]<hot)
})
test('load and economy change acceleration and range, empty tank retires',()=>{
 const a=rolling(),b=rolling(),c=rolling()
 a.fuel=1;b.fuel=c.fuel=100;c.saveFuel=true
 for(const car of [a,b,c])car.step(0,1,0,false)
 assert.ok(a.speed>b.speed&&b.speed>c.speed&&b.fuel<c.fuel)
 a.fuel=0;a.step(0,1,0);assert.ok(a.retired);assert.match(a.failure,/Fuel/)
})
test('compound window, heating, cooling and terminal wear',()=>{
 const c=rolling()
 assert.ok(thermalGrip(1,90)>thermalGrip(1,40)&&thermalGrip(1,90)>thermalGrip(1,145))
 for(let i=0;i<120;i++)degrade(c,dt,60,14,1,0,0,5)
 assert.ok(c.temp[0]>c.temp[1]&&c.temp[0]>80)
 const hot=c.temp[0];degrade(c,dt,0,0,0,0,0,5);assert.ok(c.temp[0]<hot)
 c.wear[2]=1;c.step(0,1,0);assert.ok(c.retired)
})
test('setup validation, pressure, wing drag and wake geometry',()=>{
 assert.deepEqual(tune([999]),setups.Balanced)
 const a=rolling(),b=rolling()
 a.setup=tune(setups['Low Downforce']);b.setup=tune(setups['High Downforce'])
 assert.ok(pressure(a,0)>pressure(b,0))
 a.step(0,0,0,false);b.step(0,0,0,false);assert.ok(a.speed>b.speed)
 b.z=a.z+12;traffic([a,b]);assert.ok(a.wake>0&&b.wake===0)
 b.x+=9;traffic([a,b]);assert.equal(a.wake,0)
})
test('shared forecast anticipates heavy rain and AI protects range',()=>{
 const c=rolling()
 c.forecast=forecastRain(7,50)
 assert.equal(c.forecast,atmosphere(7,80).rain)
 c.wet=true;c.water=.08;c.fuel=.1
 pilot(c,ridge,.7,[c],0,false,.6,5)
 assert.equal(c.request,4);assert.ok(c.saveFuel&&!c.boost)
})
