import {apiOrigin} from './endpoint'
import {useEffect,useState} from 'react'
import {paints,type State} from '../../packages/networking/protocol.ts'
import type {Car} from '../../packages/vehicle-physics/index.ts'
import type {Circuit} from '../../packages/track-system/index.ts'
import {entry,catalog} from '../../packages/track-system/catalog.ts'
import {skies,hours} from '../../packages/vehicle-physics/environment.ts'
import {pb} from './Circuits'
import {bands} from '../../packages/vehicle-physics/tyres.ts'
const clock=(s:number)=>Math.floor(s/60)+':'+(s%60).toFixed(3).padStart(6,'0')
const config={view:'Full',gap:'Leader',tyres:true,right:false,opacity:.9,scale:1,...JSON.parse(localStorage.tower||'{}')}
export function TimingSettings({refresh}:{refresh:()=>void}){
 function set(k:string,v:unknown){config[k]=v;localStorage.tower=JSON.stringify(config);refresh()}
 return <><h3>Timing tower</h3><div className="filters">
 {['Full','Compact','Nearby','Hidden'].map(v=><button key={v} className={v===config.view?'primary':''} onClick={()=>set('view',v)}>{v}</button>)}
 <button onClick={()=>set('gap',config.gap==='Leader'?'Interval':config.gap==='Interval'?'Off':'Leader')}>Gap · {config.gap}</button>
 <button onClick={()=>set('tyres',!config.tyres)}>Tyres · {config.tyres?'On':'Off'}</button>
 <button onClick={()=>set('right',!config.right)}>{config.right?'Right':'Left'}</button>
 {['scale','opacity'].map(k=><label key={k}>{k}<input type="range" min=".55" max={k==='scale'?1.2:1} step=".05" value={config[k]} onChange={e=>set(k,+e.target.value)}/></label>)}</div></>
}
export function Tower({track,rows,laps}:{track:Circuit,laps:number,rows:{car:Car|State,name:string,color:number,me:boolean,finish:number}[]}){
 const [expanded,toggle]=useState(false)
 if(!rows.length||config.view==='Hidden')return null
 const data=rows.map((r,i)=>{
   const c=r.car,p=track.project(c.x,c.z,c.index)
   // The projection may land just across the start seam from the physics segment.
   const base=track.pit.at[c.index]-track.pit.at[0]
   const offset=p.station-track.pit.at[c.index]
   const d=(c.lap-1-(c.gate===1&&c.index>track.N*.75?1:0))*track.length+base+offset-Math.round(offset/track.length)*track.length
   return {...r,d,start:i}
 })
 if(!('rank' in rows[0].car))data.sort((a,b)=>Number(a.car.retired)-Number(b.car.retired)||(a.finish||Infinity)-(b.finish||Infinity)||b.d-a.d)
 const mine=data.findIndex(v=>v.me),best=data.filter(v=>v.car.best&&isFinite(v.car.best)).sort((a,b)=>a.car.best-b.car.best)[0]
 const compact=!expanded&&(innerWidth<850||config.view!=='Full')
 return <aside className={'tower '+(config.right?'east':'west')} style={{opacity:config.opacity,zoom:config.scale}}>
 <button onClick={()=>toggle(!expanded)}>LIVE　L{Math.min(laps,data[mine]?.car.lap||1)}/{laps}　{compact?'+':'−'}</button>
 {data.map(({car:c,name,color,me,d,finish,start},i)=>{
 if(compact&&Math.abs(i-mine)>1&&(config.view==='Nearby'||i!==0))return null
 const gap=data[config.gap==='Interval'&&i?i-1:0].d-d
 const label=c.retired?'DNF':finish?'FIN':c.lane>=0?'IN PIT':!i?'LEADER':config.gap==='Off'?'':gap>=track.length?'LAP DOWN':'+'+Math.max(0,Math.round(gap))+'m'
 return <div key={start} className={me?'mine':''} style={{borderLeftColor:paints[color]}}><b>{i+1}</b><span>{me?'YOU':name}</span>{config.tyres&&<i style={{color:bands[c.compound]}}>{'SMHIW'[c.compound]}</i>}{label}{c.penalty>0?' +'+c.penalty+'s':''}</div>})}
 {best&&<footer>FAST　{best.name} {clock(best.car.best)}</footer>}</aside>
}
type Scores={groups:string[],rows:{name:string,seconds:number,stamp:number}[]}
export function Records({back}:{back:()=>void}){
 const [scores,update]=useState<Scores>(),[group,pick]=useState(''),[period,days]=useState(0),[failed,error]=useState(false)
 useEffect(()=>{const ac=new AbortController()
 fetch(apiOrigin+'/api/times?'+new URLSearchParams({group,days:String(period)}),{signal:ac.signal}).then(r=>{if(!r.ok)throw Error('Timing unavailable');return r.json()}).then((v:Scores)=>{error(false);update(v);if(!group&&v.groups.length)pick(v.groups[0])}).catch(()=>{if(!ac.signal.aborted)error(true)})
 return ()=>ac.abort()},[group,period])
 return <article className="panel"><nav>AV / TIMING<button onClick={back}>Back</button></nav><h2>Leaderboards</h2>
 <h3>Server-verified race laps · AV-01</h3>
 {failed?'Timing server unavailable':!scores?'Connecting…':!scores.groups.length?'No eligible online laps yet':<>
 <select style={{maxWidth:'100%'}} value={group} onChange={e=>pick(e.target.value)}>{scores.groups.map(g=>{
 const [id,version,w,a,build,r,bots,pace,laps,hour]=JSON.parse(g)
 return <option key={g} value={g}>{entry(id)?.name} {version} · {skies[w]} {hours[hour]} · {a?'Auto':'Manual'} · {laps}L · damage {r.level} · {r.contacts?'contact':'ghost'} · {bots} AI {pace} · {build} · {JSON.stringify(r)}</option>})}</select>
 <select value={period} onChange={e=>days(+e.target.value)}><option value={0}>All time</option><option value={7}>7 days</option><option value={30}>30 days</option></select>
 {scores.rows.map((v,i)=><div className="row" key={i}>{i+1}　{v.name}　{new Date(v.stamp).toLocaleDateString()} <strong>{clock(v.seconds)}</strong></div>)}</>}
 <h3>Local personal bests · unverified</h3>{catalog.filter(c=>Number.isFinite(pb(c.id))).map(c=><p key={c.id}>{c.name}　{clock(pb(c.id))}</p>)}</article>
}
