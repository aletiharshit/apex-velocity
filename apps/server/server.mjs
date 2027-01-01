import {Room,Server,ServerError} from '@colyseus/core'
import {WebSocketTransport} from '@colyseus/ws-transport'
import express from 'express'
import http from 'node:http'
import {randomInt,randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {Car,dt,traffic} from '../../packages/vehicle-physics/index.ts'
import {Control,rules,configure} from '../../packages/vehicle-physics/control.ts'
import {pilot} from '../../packages/vehicle-physics/driver.ts'
import {entry} from '../../packages/track-system/catalog.ts'
import {ridge,circuit} from '../../packages/track-system/index.ts'
import {forecastRain,atmosphere,resolveWeather,roadWeather,fitForRain} from '../../packages/vehicle-physics/environment.ts'
import {defaults,version,paints} from '../../packages/networking/protocol.ts'

import {records,validate} from './records.mjs'
import {gateway} from './gateway.mjs'
const access=gateway()
const production=process.env.NODE_ENV==='production'
if(production&&!process.env.AV_RECORDS)throw Error('AV_RECORDS must point to a persistent volume')
const store=records(process.env.AV_RECORDS||'apex.sqlite')
let draining=false
const rooms=new Map()
const text=(v,n)=>typeof v==='string'?v.trim().slice(0,n):''
const int=(v,lo,hi,d)=>Number.isInteger(v)&&v>=lo&&v<=hi?v:d
const clamp=(v,lo=0)=>Number.isFinite(v)?Math.min(1,Math.max(lo,v)):0
const derive=promisify(scrypt)
function options(o={}){
 if(!o||typeof o!=='object')o={}
 const capacity=int(o.capacity,2,20,defaults.capacity)
 return {title:text(o.title,36)||defaults.title,public:o.public===true,capacity,
 id:entry(o.id)?.id||'ridge',weather:int(o.weather,0,8,0),hour:int(o.hour,0,3,o.weather===3?3:o.weather===1?1:0),laps:int(o.laps,1,100,defaults.laps),
 bots:int(o.bots,0,capacity-2,0),rules:rules(o.rules),pace:Number.isFinite(o.pace)?Math.min(1.1,Math.max(0,o.pace)):.7,
 lock:['Automatic','Manual'].includes(o.lock)?o.lock:'Free'}
}
function layout(id){
 if(id==='ridge')return ridge
 const file=new URL('../../apps/client/public/circuits/'+id+'.json',import.meta.url)
 return circuit(id,JSON.parse(readFileSync(file,'utf8')),entry(id).theme)
}
function driver(id,o,lock,bot=false){
 return {id,name:text(o.name,20)||'Guest',auto:bot||lock==='Automatic'||lock==='Free'&&o.auto!==false,color:int(o.color,0,paints.length-1,0),ready:bot,online:true,latency:0,bot}
}
function input(){return {steer:0,gas:0,brake:0}}
class Race extends Room{
 control=new Control();players=new Map();messages=[];phase='lobby';host='';tick=0;elapsed=0;grace=0
 async onCreate(o){
 if(draining||rooms.size>=64)throw new ServerError(4103,'Server busy')
 this.raceId=randomBytes(16).toString('hex')
 if(o?.version!==version)throw new ServerError(4100,'Incompatible game version')
 const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
 let code
 do{code=Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('')}while(rooms.has(code))
 this.roomId=code;rooms.set(code,this)
 this.config=options(o.config);this.maxClients=this.config.capacity-this.config.bots
 this.track=layout(this.config.id)
 await this.setPrivate(true)
 if(text(o.password,64)){this.salt=randomBytes(16);this.password=await derive(text(o.password,64),this.salt,32)}
 this.onMessage('*',(client,type,data)=>this.receive(client,type,data))
 let acc=0
 this.setSimulationInterval(ms=>{
 if(this.phase==='lobby'||this.phase==='finished')return
 acc+=Math.min(.25,ms/1000)
 while(acc>=dt){this.step();acc-=dt}
 },1000/60)
 }
 async onAuth(client,o){
 if(o?.version!==version)throw new ServerError(4100,'Incompatible game version')
 if(this.phase!=='lobby')throw new ServerError(4101,'Race already started')
 if(this.password&&!timingSafeEqual(this.password,await derive(text(o.password,64),this.salt,32)))throw new ServerError(4102,'Incorrect password')
 return true
 }
 onJoin(client,o){
 if(this.phase!=='lobby')throw new ServerError(4101,'Race already started')
 const id=client.sessionId
 this.host ||= id
 this.players.set(id,{info:driver(id,o,this.config.lock),control:input(),last:0,window:0,count:0,car:new Car(this.track),finish:0})
 this.sync()
 }
 async onLeave(client,consented){
 const id=client.sessionId,p=this.players.get(id)
 if(!p)return
 p.info.online=false;p.info.ready=false;p.control=input();this.sync()
 if(!draining&&!consented&&!p.kicked){
 try{await this.allowReconnection(client,20);p.info.online=true;this.sync();this.snapshot();return}catch{}
 }
 if(this.phase==='lobby')this.players.delete(id);else p.left=true
 if(this.host===id)this.host=[...this.players.values()].find(v=>v.info.online&&!v.info.bot)?.info.id||''
 if(!this.host&&!this.clients.length)this.disconnect()
 else this.sync()
 }
 onDispose(){rooms.delete(this.roomId)}
 sync(){
 this.broadcast('lobby',{code:this.roomId,config:this.config,phase:this.phase,host:this.host,players:[...this.players.values()].map(p=>p.info),messages:this.messages,asset:entry(this.config.id).version})
 }
 receive(c,type,data){
 const p=this.players.get(c.sessionId)
 if(!p||!p.info.online)return
 const now=performance.now()
 if(now-p.window>1000){p.window=now;p.count=0}
 if(++p.count>95)return
 const host=c.sessionId===this.host
 if(type==='ping'){c.send('pong',Number.isFinite(data)?data:0);return}
 if(type==='latency'){p.info.latency=int(data,0,9999,0);if(this.phase==='lobby')this.sync();return}
 if(p.car.retired)return
 if(type==='service'&&this.phase==='race'&&!p.finish){p.car.selectService(data?.tyre,data?.repair===true);return}
 if(type==='input'&&this.phase==='race'&&!p.finish&&data&&typeof data==='object'){
 for(const [key,min,max] of [['turnRate',3,9],['centerRate',4,12],['speedCurve',.75,1.3],['maxLock',25,34],['ackermann',0,1]])
   if(Number.isFinite(data[key]))p.car[key]=Math.max(min,Math.min(max,data[key]))
 p.control={boost:data.boost===true,steer:clamp(data.steer,-1),gas:clamp(data.gas),brake:clamp(data.brake)}
 p.last=now
 if(p.car.lane<0){p.car.autoLimit=data.autoLimit===true}
 if(!p.info.auto&&['up','down'].includes(data.cmd)||['drive','neutral','reverse','reset'].includes(data.cmd))p.car.command(data.cmd)
 if(p.car.lane<0||p.car.manualLane&&!p.car.autoLimit)p.car.limiter=data.limiter===true
 return
 }
 if(this.phase!=='lobby')return
 switch(type){
 case 'chat':if(!text(data,140)||now-(p.chatAt??-1000)<500)return
 p.chatAt=now;this.messages.push(p.info.name+' · '+text(data,140));this.messages=this.messages.slice(-20);break
 case 'ready':p.info.ready=data===entry(this.config.id).version;break
 case 'auto':if(this.config.lock!=='Free')return;p.info.auto=!!data;p.info.ready=false;break
 case 'host':if(!host||!this.players.get(data)?.info.online)return;this.host=data;break
 case 'kick':if(!host||data===this.host||!this.players.has(data))return
 this.players.get(data).kicked=true;this.clients.find(x=>x.sessionId===data)?.leave(4010);return
 case 'settings':{
 if(!host||!data)return
 if(data.laps!==undefined&&!int(data.laps,1,100,0))return
 const cfg=options({...this.config,...data})
 if(cfg.capacity-cfg.bots<this.players.size)return
 if(cfg.id!==this.config.id)this.track=layout(cfg.id)
 this.config=cfg;this.maxClients=cfg.capacity-cfg.bots
 for(const v of this.players.values()){v.info.ready=false;if(cfg.lock!=='Free')v.info.auto=cfg.lock==='Automatic'}
 break}
 case 'start':{
 if(!host||this.players.size<2||![...this.players.values()].every(v=>v.info.online&&v.info.ready))return
 this.phase='countdown'
 for(let i=0;i<this.config.bots;i++){
 const id='AI-'+i
 this.players.set(id,{info:driver(id,{name:'AI '+(i+1),color:(i+2)%6},'Automatic',true),finish:0})
 }
 this.config.weather=resolveWeather(this.config.weather)
 const {rain,cloud}=atmosphere(this.config.weather,0)
 let i=0
 for(const v of this.players.values()){
 v.car=new Car(this.track);configure(v.car,this.config.rules);roadWeather(v.car,rain,this.config.hour,cloud);v.car.compound=fitForRain(rain)
 const n=(this.track.N-i*4)%this.track.N
 const a=this.track.segments[n],d=i%2?2:-2
 Object.assign(v.car,{x:a.x+d*a.tz,z:a.z-d*a.tx,index:n,heading:Math.atan2(a.tx,a.tz)})
 i++
 }
 this.tick=-360;this.snapshot();break}
 default:return
 }
 this.sync()
 }
 step(){
 if(++this.tick===0){this.phase='race';this.sync()}
 if(this.phase==='race'){
 if(!this.control.suspended)this.elapsed+=dt
 let running=false
 const field=[...this.players.values()].filter(p=>!p.finish&&(p.info.online||p.info.bot||p.car.retired)).map(p=>p.car)
 const progress=c=>(c.lap-1)*this.track.N+c.index-(c.gate===1&&c.index>this.track.N*.75?this.track.N:0)
 const finished=[...this.players.values()].filter(p=>p.finish).length
 field.filter(c=>!c.retired).sort((a,b)=>progress(b)-progress(a)).forEach((c,i)=>{c.raceRank=i+1+finished;c.elapsed=this.elapsed})
 if(this.config.weather===7){const {rain,cloud}=atmosphere(7,this.elapsed);for(const c of field)roadWeather(c,rain,this.config.hour,cloud)}
 if(this.config.weather===7&&this.tick%120===0){
  const future=forecastRain(7,this.elapsed)
  for(const c of field)c.forecast=future
 }
 traffic(field)
 this.control.update(field,this.track,this.config.rules)
 if(this.control.suspended){if(this.tick%6===0)this.snapshot();return}
 for(const p of this.players.values()){
 if(p.finish)continue
 if(p.car.retired){p.car.coast();if(p.car.speed>0)running=true;continue}
 if(!p.info.bot&&!p.info.online)continue
 running=true

 if(p.info.bot)pilot(p.car,this.track,this.config.pace,field,field.indexOf(p.car),this.control.restricted,this.config.rules.aggression,this.config.laps)
 else{
 const a=performance.now()-p.last>400?input():p.control
 const {lap,gate}=p.car
 p.car.boost=!!a.boost
 p.car.step(a.steer,a.gas,a.brake,p.info.auto)
 try{validate(p,this.track,lap,gate,this.config,store)}
 catch(error){p.invalid=true;console.error('Lap persistence failed',error.code)}
 }
 if(!p.car.retired&&p.car.lap>this.config.laps){p.finish=this.elapsed+p.car.penalty;this.grace ||=this.elapsed+60}
 }
 if((!running&&[...this.players.values()].every(p=>p.finish||p.car.retired||p.left))||this.grace&&this.elapsed>=this.grace){this.phase='finished';this.sync();this.snapshot();return}
 }
 if(this.tick%6===0)this.snapshot()
 }
 snapshot(){
 if(this.phase==='lobby')return
 const progress=c=>(c.lap-1)*this.track.N+c.index-(c.gate===1&&c.index>this.track.N*.75?this.track.N:0)
 const ranked=[...this.players.values()].sort((a,b)=>a.car.retired!==b.car.retired?Number(a.car.retired)-Number(b.car.retired):a.finish||b.finish?(a.finish||Infinity)-(b.finish||Infinity):progress(b.car)-progress(a.car))
 if(this.phase==='finished'&&!this.recorded){
   try{store.finish(this.raceId,ranked,this.config);this.recorded=true}
   catch(error){console.error('Race persistence failed',error.code)}
 }
 const cars=ranked.map(({info,car,finish},i)=>({...car,best:Number.isFinite(car.best)?car.best:0,id:info.id,finish,rank:i+1}))
 this.broadcast('snapshot',{control:this.control.snapshot(),phase:this.phase,lights:Math.ceil(-this.tick/120),elapsed:this.elapsed,cars})
 }
}
const app=express(),server=http.createServer(app)
const arena=new Server({transport:new WebSocketTransport({server,maxPayload:8192,verifyClient:access.verifyClient}),greet:false})
arena.define('race',Race)
access.install(server)
app.disable('x-powered-by')
arena.onBeforeShutdown(async()=>{draining=true;console.info('Draining race server')})
arena.onShutdown(async()=>{store.close();console.info('Records closed')})
app.get('/health',(_,res)=>{
 res.set('Cache-Control','no-store')
 if(draining)return res.sendStatus(503)
 store.health()
 res.json({status:'ok',version})
})
app.get('/api/rooms',(_,res)=>res.json([...rooms.values()].filter(r=>r.config?.public&&r.phase==='lobby').map(r=>({code:r.roomId,title:r.config.title,id:r.config.id,protected:!!r.password,count:r.players.size,max:r.maxClients}))))
const dist=resolve('apps/client/dist')
app.get('/api/times',(req,res)=>res.json(store.read(req.query.group,Number(req.query.days))))
if(!production)app.use(express.static(dist))
if(!production)app.get('/join/:code',(_,res)=>res.sendFile(resolve(dist,'index.html')))
app.use((error,req,res,next)=>{
 console.error('Request failed',req.method,error.code)
 if(res.headersSent)return next(error)
 res.status(500).json({error:'Service unavailable'})
})
const port=Number(process.env.PORT||2567)
await arena.listen(port,process.env.HOST||(production?'0.0.0.0':'127.0.0.1'))
console.log('Apex Velocity online at port',port)
