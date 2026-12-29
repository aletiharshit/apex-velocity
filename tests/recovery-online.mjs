import {Client} from 'colyseus.js'
import assert from 'node:assert/strict'
import {version} from '../packages/networking/protocol.ts'
const connect=()=>new Client(process.env.GAME_URL.replace('http','ws'))
const a=await connect().create('race',{version,config:{capacity:2,rules:{sc:0,recoveryMode:1}}})
a.onMessage('lobby',()=>{})
const b=await connect().joinById(a.roomId,{version})
b.onMessage('lobby',()=>{})
const saw=new Set()
try{
 await new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>reject(Error('missing recovery frame')),23000)
   for(const room of [a,b])room.onMessage('snapshot',frame=>{
     if(frame.phase!=='race')return
     const car=frame.cars.find(c=>c.id===a.sessionId)
     if(car.ghost>0){
       assert.equal(car.lap,1);assert.equal(car.resets,1);assert.ok(car.hits&&car.suspension>0)
       assert.ok(car.z>10&&car.z<110&&Math.abs(car.x)<8)
       saw.add(room.sessionId)
     }
     if(room===b){b.send('input',{gas:frame.elapsed<2?1:0,brake:frame.elapsed>=2?1:0});return}
     if(car.resets&&car.ghost===0&&car.speed>8&&saw.size===2){clearTimeout(timeout);resolve();return}
     const stop=car.hits&&!car.resets
     a.send('input',{gas:stop?0:1,brake:stop?1:0,steer:!car.hits&&car.speed>19?-1:0,
      cmd:'reset',ghost:120,lap:42,x:8000,wear:[0,0,0,0]})
   })
   a.send('ready','AV-01');b.send('ready','AV-01')
   setTimeout(()=>a.send('start'),400)
 })
 console.log('Both drivers observed one valid recovery and return to normal drive')
}finally{await a.leave();await b.leave()}
