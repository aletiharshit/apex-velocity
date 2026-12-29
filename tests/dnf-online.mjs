import {Client} from 'colyseus.js'
import {version} from '../packages/networking/protocol.ts'
import assert from 'node:assert/strict'
const url=process.env.GAME_URL||'http://127.0.0.1:2572'
const client=()=>new Client(url.replace('http','ws'))
const wait=ms=>new Promise(r=>setTimeout(r,ms))
let a=await client().create('race',{version,config:{capacity:2,laps:3,rules:{level:3,contacts:false,sc:0,vsc:false}}})
a.onMessage('lobby',()=>{})
const id=a.sessionId
const b=await client().joinById(a.roomId,{version})
b.onMessage('lobby',()=>{})
let first,last,peer
const own=f=>{if(f.phase!=='race')return
 const c=f.cars.find(v=>v.id===id)
 a.send('input',{gas:1,steer:0,wear:[0,0,0,0],retired:false})
 if(c.retired){first??=c;last=c}
}
a.onMessage('snapshot',own)
b.onMessage('snapshot',f=>{peer=f})
try{
 a.send('ready','AV-01');b.send('ready','AV-01');await wait(500);a.send('start')
 for(let i=0;i<350&&(!first||last.speed>0);i++)await wait(100)
 if(!first)console.log(peer?.phase,peer?.cars[0]?.speed,peer?.cars[0]?.hits)
 assert.ok(first&&first.speed>1&&last.speed===0)
 const token=a.reconnectionToken
 a.connection.close()
 await wait(450)
 a=await client().reconnect(token)
 a.onMessage('lobby',()=>{})
 last=null;a.onMessage('snapshot',own)
 a.send('pit',{tyre:0,repair:true})
 const before=peer.elapsed
 for(let i=0;i<15;i++){b.send('input',{gas:1});await wait(70)}
 assert.ok(last?.retired&&last.speed===0&&last.stops===0)
 assert.equal(last.failure,first.failure);assert.equal(last.dnfTime,first.dnfTime)
 assert.deepEqual(peer.cars.find(c=>c.id===id).wear,last.wear)
 assert.ok(peer.elapsed>before&&peer.cars.find(c=>c.id!==id).speed>1)
 console.log('host DNF, coast, reconnect, lockout, peer still driving',last.failure,last.dnfTime)
}finally{await a.leave();await b.leave()}
