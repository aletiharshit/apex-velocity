import {Distance,grandPrix} from "./Distance"
import {useEffect,useState} from 'react'
import {Client,type Room} from 'colyseus.js'
import {Simulation} from "./Simulation"
import {defaults,paints,version,type Lobby,type Options,type Snapshot,type State} from '../../packages/networking/protocol.ts'
import {entry,catalog} from '../../packages/track-system/catalog.ts'
import {Environment,difficulty,pace} from './Quick'
import {hours,skies} from '../../packages/vehicle-physics/environment.ts'
import type {Rules} from '../../packages/vehicle-physics/control.ts'
import {MapLine} from './Circuits'
const invite=location.pathname.match(/^\/join\/([A-Za-z0-9]+)$/)?.[1].toUpperCase()
export const invited=!!invite||!!sessionStorage.reconnect
import {apiOrigin as origin,socketOrigin} from './endpoint'
const client=new Client(socketOrigin)
export const net={
 room:null as Room|null,lobby:null as Lobby|null,frame:null as Snapshot|null,received:0,
 message:'',pending:false,loaded:'',ping:0,cmd:'',timer:0,manualExit:false,
 onChange:()=>{},onConfig:async(_:Lobby)=>{},onFrame:(_:Snapshot)=>{},onExit:()=>{},
 send(k:string,v:unknown=null){this.room?.send(k,v)},
 get self(){return this.lobby?.players.find(p=>p.id===this.room?.sessionId)},
 get online(){return !!this.room},
 async join(o:any,code='',token=''){
 if(this.pending)return
 this.manualExit=false;this.message=token?'Reconnecting…':'Connecting…';this.pending=true;this.onChange()
 try{
 let room:Room|undefined
 for(let i=0;i<(token?5:1);i++){
 try{room=await(token?client.reconnect(token):code?client.joinById(code,{...o,version}):client.create('race',{...o,version}));break}
 catch(e){if(!token||i===4)throw e;await new Promise(r=>setTimeout(r,1200))}
 }
 if(!room)return
 this.room=room;this.message='';sessionStorage.reconnect=room.reconnectionToken
 room.onMessage('lobby',(v:Lobby)=>{
 this.lobby=v
 this.onConfig(v).catch(()=>{this.message='Circuit loading failed or incompatible game version';this.onChange()})
 this.onChange()
 })
 room.onMessage('snapshot',(v:Snapshot)=>{this.received=performance.now();this.frame=v;this.onFrame(v)})
 room.onMessage('pong',(start:number)=>{this.ping=Math.round(performance.now()-start);this.send('latency',this.ping)})
 clearInterval(this.timer)
 this.timer=window.setInterval(()=>this.send('ping',performance.now()),2500)
 const r=room
 room.onLeave(code=>{
 if(this.manualExit||this.room!==r)return
 clearInterval(this.timer);this.room=null
 if(code===4010||code===1000){this.exit();return}
 this.onChange();void this.join({},'',r.reconnectionToken)
 })
 }catch(e){
 this.message=String((e as Error).message||'Connection failed')
 if(/locked|full/i.test(this.message))this.message='Room full'
 if(/not found|invalid room|not defined/i.test(this.message))this.message='Room not found'
 if(token){sessionStorage.removeItem('reconnect');this.lobby=null;this.frame=null;this.onExit()}
 }finally{this.pending=false;this.onChange()}
 },
 exit(){
 this.manualExit=true;clearInterval(this.timer);sessionStorage.removeItem('reconnect')
 this.room?.leave();this.room=null;this.lobby=null;this.frame=null;this.loaded='';this.message='';this.cmd=''
 history.replaceState(null,'','/');this.onExit()
 }
}
function sharedRules(r:Rules){
 const flags:[string,boolean][]=[
 ['Cars',r.contacts],['Walls',r.walls],['Mechanical failures',r.failures],['Tyre wear',r.degradation],
 ['VSC',r.vsc],['Red flags',r.red],['Penalties',r.penalties],['Track limits',r.trackLimits&&r.penalties]]
 return <>
 <p>Damage · {['Off','Visual only','Reduced','Simulation'][r.level]}　 /　 Safety Car · {['Off','Reduced','Standard','Increased'][r.sc]}</p>
 <p>Recovery · {['Automatic','Manual','Strict'][r.recoveryMode]}　 /　 Aggression · {Math.round(100*r.aggression)}%</p>
 <p>{flags.map(([label,on])=>label+' '+(on?'on':'off')).join(' · ')}</p>
 </>
}
export function Config({o,set,invalid}:{invalid:(v:boolean)=>void,o:Options,set:(next:Options)=>void}){
 const [distance,setDistance]=useState('')
 const list=(key:keyof Options,values:(string|number)[])=> <select aria-label={key} value={String(o[key])} onChange={e=>set({...o,[key]:values[e.target.selectedIndex],...(key==="capacity"?{bots:Math.min(o.bots,+e.target.value-2)}:{})})}>{values.map(v=><option key={v}>{v}</option>)}</select>
 return <div className="grid config">
 <label>Circuit<select aria-label="Circuit" value={o.id} onChange={e=>set({...o,id:e.target.value,laps:distance==="gp"?grandPrix[e.target.value]:o.laps})}>{catalog.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 <Environment weather={o.weather} hour={o.hour} set={(weather,hour)=>set({...o,weather,hour})}/>
 <Distance id={o.id} laps={o.laps} change={laps=>set({...o,laps})} mode={{value:distance,set:setDistance}} invalid={invalid}/>
 <label>Grid size{list('capacity',Array.from({length:19},(_,i)=>i+2))}</label>
 <label>AI drivers{list('bots',Array.from({length:o.capacity-1},(_,i)=>i))}</label>
 <Simulation value={o.rules} pace={o.pace} set={(rules,pace)=>set({...o,rules,pace})}/>
 <label>Gearbox restriction{list('lock',['Free','Manual','Automatic'])}</label>
 </div>
}
export function Online({track,transmission}:{track:string,transmission:boolean}){
 const [name,setName]=useState(localStorage.driver||'Guest'),[code,setCode]=useState(invite||''),[password,pass]=useState(''),[o,set]=useState({...defaults,id:track}),[color,paint]=useState(paints[Number(localStorage.paint)]?Number(localStorage.paint):0),[auto,gear]=useState(transmission),[chat,say]=useState(''),[copied,note]=useState(''),[rooms,show]=useState<any[]>([])
 const [bad,invalid]=useState(false)
 const lobby=net.lobby,self=net.self,host=lobby&&self&&lobby.host===self.id
 useEffect(()=>invalid(false),[lobby?.code,host])
 const link=location.origin+'/join/'+lobby?.code
 async function copy(text:string){
 try{await navigator.clipboard.writeText(text);note('Copied')}catch{window.prompt('Copy invitation',text)}
 }
 function connect(join:boolean,id=code){
 if(join&&!/^[A-Z2-9]{6}$/.test(id)){net.message='Invalid room code';net.onChange();return}
 localStorage.driver=name
 void net.join({name,auto,color,password,config:o},join?id:'')
 }
 async function browse(quick:boolean){
 try{const res=await fetch(origin+'/api/rooms');if(!res.ok)throw Error('Rooms unavailable');const list=await res.json()
 show(list);note(list.length?'':'No public rooms open')
 if(quick){const room=list.find((r:any)=>!r.protected&&r.count<r.max);if(room)connect(true,room.code);else note('No public seats available')}
 }catch{note('Cannot reach lobby server. Use the multiplayer server address.')}
 }
 return <article className="panel online">
 <nav><b>AV　 /　 MULTIPLAYER　 {lobby?.code}</b><button disabled={net.pending} onClick={()=>net.exit()}>{lobby?'Leave room':'Back'}</button></nav>
 {net.message&&<p role="alert">{net.message}</p>}
 {!lobby?<><h2>RACE ONLINE</h2><div className="filters">
 <input aria-label="Driver" maxLength={20} value={name} onChange={e=>setName(e.target.value)}/>
 <button onClick={()=>gear(!auto)}>{auto?'Automatic':'Manual sequential'}</button>
 {paints.map((c,i)=><button aria-label={'Livery '+i} key={c} className="swatch" style={{background:c,outline:i===color?'2px solid white':'none'}} onClick={()=>paint(i)}/>)}
 </div><p>Guest driver　 /　 AV–01　 /　 Host sets contact rules</p>
 <div className="filters"><input type="password" aria-label="Room password" placeholder="Optional room password" value={password} maxLength={64} onChange={e=>pass(e.target.value)}/>
 <input aria-label="Room code" maxLength={6} placeholder="ROOM CODE" value={code} onChange={e=>setCode(e.target.value.trim().toUpperCase())}/>
 <button disabled={net.pending} onClick={()=>connect(true)}>Join room</button>
 <button onClick={()=>browse(false)}>Public lobbies</button><button onClick={()=>browse(true)}>Quick match</button></div>
 {rooms.map(r=><button key={r.code} onClick={()=>connect(true,r.code)}>{r.title}　{entry(r.id)?.name}　{r.count}/{r.max}{r.protected?' · Password':''}</button>)}
 <p>{copied}</p>
 <h3>CREATE A ROOM</h3><Config invalid={invalid} o={o} set={set}/><div className="filters"><input aria-label="Room name" maxLength={36} value={o.title} onChange={e=>set({...o,title:e.target.value})}/><button onClick={()=>set({...o,public:!o.public})}>{o.public?'Public':'Private'}</button><button className="primary" disabled={net.pending||bad} onClick={()=>connect(false)}>Create room</button></div>
 </>:<>
 <h2>{lobby.config.title}</h2>
 <div className="filters"><strong data-testid="code">{lobby.code}</strong>
 <button onClick={()=>copy(lobby.code)}>Copy code</button><button onClick={()=>copy(link)}>Copy invite</button>
 {typeof navigator.share==='function'&&<button onClick={()=>navigator.share({url:link,title:'Apex Velocity'}).catch(()=>{})}>Share</button>}
 <span>{copied}</span></div>
 <div className="lobby">
 <div><p>{lobby.players.length}/{lobby.config.capacity} DRIVERS　 /　 {lobby.config.bots} AI RESERVED</p>
 {lobby.players.map(p=><div className="row" key={p.id}>
 <i style={{background:paints[p.color]}}/>{p.name}{lobby.host===p.id?' · HOST':''}
 <span>{p.auto?'AUTO':'MAN'}　{p.latency} ms</span>
 <b>{!p.online?'OFFLINE':p.ready?'READY':'WAITING'}</b>
 {host&&p.id!==self?.id&&<><button onClick={()=>net.send('host',p.id)}>Promote</button><button onClick={()=>net.send('kick',p.id)}>Remove</button></>}
 </div>)}
 <p>{net.loaded===lobby.asset?'Circuit loaded':'Loading circuit…'}</p>
 <div className="filters"><button disabled={net.loaded!==lobby.asset} onClick={()=>net.send('ready',self?.ready?'':net.loaded)}>{self?.ready?'Not ready':'Ready'}</button>
 {lobby.config.lock==='Free'&&<button onClick={()=>net.send('auto',!self?.auto)}>{self?.auto?'Automatic':'Manual'}</button>}
 {host&&<button className="primary" disabled={bad||lobby.players.length<2||lobby.players.some(p=>!p.ready)} onClick={()=>net.send('start')}>Start race</button>}</div>
 <p>LOBBY CHAT</p>{lobby.messages.map((m,i)=><p key={i}>{m}</p>)}
 <form onSubmit={e=>{e.preventDefault();net.send('chat',chat);say('')}}><input aria-label="Message" maxLength={140} value={chat} onChange={e=>say(e.target.value)}/><button>Send</button></form></div>
 <div><MapLine c={entry(lobby.config.id)!}/><strong>{entry(lobby.config.id)?.name}</strong>
 <b data-testid="room-distance">{lobby.config.laps} {lobby.config.laps===1?"LAP":"LAPS"}</b>　 /　 <span data-testid="forecast">{skies[lobby.config.weather]} · {hours[lobby.config.hour]}</span>　 /　 {lobby.config.lock}
 <p>{lobby.config.bots} AI · {difficulty[pace.indexOf(lobby.config.pace)]??"Custom"} · Skill {Math.round(lobby.config.pace*100)} · {lobby.config.capacity} seats</p>
 {sharedRules(lobby.config.rules)}
 {host&&<Config invalid={invalid} o={lobby.config} set={next=>net.send('settings',next)}/>}</div></div></>}
 </article>
}
