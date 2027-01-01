import {Client} from 'colyseus.js'
import assert from 'node:assert/strict'
import {ridge} from '../packages/track-system/index.ts'
import {version} from '../packages/networking/protocol.ts'
const url=process.env.GAME_URL||'http://127.0.0.1:2567'
const client=()=>new Client(url.replace('http','ws'))
const distance=Number(process.env.TEST_LAPS||1)
const opt={version,password:'race-test',config:{capacity:2,laps:distance}}
const a=await client().create('race',opt)
const code=a.roomId
let lobby
a.onMessage('lobby',m=>lobby=m)
await assert.rejects(client().joinById(code,{...opt,password:'wrong'}),/password/i)
const b=await client().joinById(code,opt)
b.onMessage('lobby',()=>{})
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const steered=new Set(),observedPower=new Set()
const result=new Promise((resolve,reject)=>{
 const stop=setTimeout(()=>reject(Error('no finish')),140000*distance)
 for(const r of [a,b]){
 let first=true
 r.onMessage('snapshot',v=>{
 if(v.phase==='finished'){
 clearTimeout(stop);resolve(v);return
 }
 if(v.phase!=='race')return
 const c=v.cars.find(x=>x.id===r.sessionId)
 for(const driver of v.cars){
   assert.ok(driver.battery>=0&&driver.battery<=4000)
   assert.ok(driver.brakes.length===4&&driver.brakes.every(Number.isFinite))
   if(driver.power>0&&driver.id===a.sessionId&&driver.battery<4000)observedPower.add(r.sessionId)
   if(driver.id===b.sessionId)assert.equal(driver.power,0)
 }
 if(Math.abs(c.rack)>.025&&c.speed>4&&c.service<0){
   assert.ok(c.leftAngle*c.rack>0&&c.rightAngle*c.rack>0)
   assert.ok(c.wheels.length===4&&c.wheels.every(w=>Number.isFinite(w.roll)&&Number.isFinite(w.omega)))
   if(Math.abs(c.wheels[0].omega-c.wheels[1].omega)>.01)steered.add(c.id)
 }
 if(first){assert.ok(c.speed<1&&c.lap===1);first=false;r.send('service',{tyre:4})}
 if(c.choosing)r.send('service',{tyre:r===a?0:2,repair:false})
 const branch=c.index<ridge.pit.end-3&&(!c.stops||c.lane>=0)
 const target=branch?ridge.pit.point(Math.min(c.index+5,ridge.pit.end)):ridge.road[(c.index+9)%ridge.N]
 const angle=Math.atan2(target.x-c.x,target.z-c.z)-c.heading
 const gap=ridge.pit.boxes[c.slot]-c.lane
 const speed=branch?(c.stops?11:Math.min(r===a?12:9,Math.sqrt(Math.max(0,10*(gap-.6))))):20
 r.send('input',{boost:r===a,battery:999999,steer:Math.sin(angle)*3,gas:c.speed<speed?1:0,brake:c.speed>speed+.1?1:0,speed:999,lap:900,finish:1,x:8000})
 })
 }
})
a.send('ready',ridge.id);b.send('start');await wait(250)
assert.equal(lobby.phase,'lobby')
a.send('ready','AV-01');b.send('ready','AV-01');await wait(250)
b.send('settings',{laps:99});await wait(250);assert.equal(lobby.config.laps,distance)
a.send('settings',{laps:101});await wait(250);assert.equal(lobby.config.laps,distance)
a.send('settings',{weather:1});await wait(250)
assert.ok(lobby.players.every(p=>!p.ready))
a.send('ready','AV-01');b.send('ready','AV-01');await wait(250)
a.send('start');a.send('settings',{laps:100})
const frame=await result
assert.equal(steered.size,2)
assert.equal(observedPower.size,2)
assert.ok(frame.cars.every(c=>c.finish>50&&c.lap===distance+1&&c.best>50))
assert.ok(frame.cars.every(c=>c.stops===1&&c.compound===(c.id===a.sessionId?0:2)))
console.log(frame.cars.map(c=>[c.rank,c.finish,c.hits]))
await a.leave();await b.leave()
