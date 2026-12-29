import {Distance,grandPrix} from "./Distance"
import {useState} from 'react'
import {catalog,type Entry} from '../../packages/track-system/catalog.ts'
export const conditions=['Day','Sunset','Heavy rain','Night']
import {Simulation} from "./Simulation"
import type {Rules} from "../../packages/vehicle-physics/control.ts"
export type Setup={rules:Rules,adaptive:boolean,bots?:number,pace?:number,id:string,laps:number,auto:boolean,weather:number}
export const pb=(id:string)=>Number(localStorage.getItem('best:'+id))||Infinity
import {routes} from './routes'
export function Route({id,size,slot=0}:{id:string,size:number,slot?:number}){
 const r=routes[id],b=r.boxes[Math.max(0,slot)]
 const [x,y]=r.sectors[0]
 return <g>
 <polyline points={r.path} fill="none" stroke="#03151c" strokeWidth={size*.022}/>
 <polyline points={r.path} fill="none" stroke="#17eddb" strokeWidth={size*.011}/>
 {r.sectors.slice(1).map(([x,y],i)=><rect key={i} x={x-size*.011} y={y-size*.011} width={size*.022} height={size*.022} fill="#a785ff"/>)}
 <path transform={`translate(${x} ${y}) rotate(${r.angle}) scale(${size*.01})`} d="M-3 0H3 M-1 -2L0 -4L1 -2" stroke="#ff3652" strokeWidth="1.2" fill="none"/>
 <rect x={b[0]-size*.011} y={b[1]-size*.011} width={size*.022} height={size*.022} fill="#ffcb43"/>
 </g>
}
export function MapLine({c}:{c:Entry}){
return <svg viewBox={c.view} aria-label={c.name+' outline'}><polygon points={c.points} fill="none" stroke="#ffffff" strokeWidth={Number(c.view.split(' ')[2])*.018} strokeLinejoin="round"/><Route id={c.id} size={Number(c.view.split(' ')[2])}/></svg>
}
export function Circuits({setup,start,back}:{setup:Setup,start:(v:Setup)=>void,back:()=>void}){
 const [query,q]=useState(''),[region,r]=useState('All regions'),[kind,k]=useState('All types'),[filter,f]=useState('All'),[chosen,choose]=useState<Entry>(),[race,set]=useState(setup),[fav,star]=useState<string[]>(JSON.parse(localStorage.favorites||'[]'))
 const [distance,setDistance]=useState(''),[bad,invalid]=useState(false)
 const recent:string[]=JSON.parse(localStorage.recent||'[]')
 const shown=catalog.filter(c=>(c.name+' '+c.country).toLowerCase().includes(query.toLowerCase())&&(region==='All regions'||region===c.region)&&(kind==='All types'||c.type===kind)&&(filter==='All'||(filter==='Favorites'?fav:recent).includes(c.id)))
 function select(options:string[],value:string,setter:(x:string)=>void){return <select value={value} onChange={e=>setter(e.target.value)}>{options.map(v=><option key={v}>{v}</option>)}</select>}
 return <article className="panel"><nav><b>AV　 /　 SINGLE PLAYER</b><button onClick={()=>chosen?choose(undefined):back()}>Back</button></nav>
 <h2>{chosen?'RACE CONFIGURATION':'CIRCUITS'}</h2>
 {!chosen?<><div className="filters"><input placeholder="Search circuits or countries" value={query} onChange={e=>q(e.target.value)}/>{select(['All regions',...new Set(catalog.map(c=>c.region))],region,r)}{select(['All types',...new Set(catalog.map(c=>c.type))],kind,k)}{select(['All','Favorites','Recent'],filter,f)}</div>
 <div className="grid">{shown.map(c=><div key={c.id} className="card">
 <button className="star" aria-label="Favorite" onClick={()=>{const next=fav.includes(c.id)?fav.filter(x=>x!==c.id):fav.concat(c.id);star(next);localStorage.favorites=JSON.stringify(next)}}>{fav.includes(c.id)?'★':'☆'}</button>
 <button className="pick" onClick={()=>{choose(c);invalid(false);if(distance==='gp')set({...race,laps:grandPrix[c.id]});document.querySelector('.panel')?.scrollTo(0,0)}}><MapLine c={c}/><small>{c.flag} {c.country}　 /　{c.type}</small><strong>{c.name}</strong>{(c.metres/1000).toFixed(3)} KM　 •　{c.turns} TURNS　 •　 {c.difficulty}/5</button></div>)}</div>{!shown.length&&<p>No circuits match this filter.</p>}<p>Geometry · Tomislav Bacinger (MIT) · Buddh © <a style={{color:"white"}} href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap contributors</a> (ODbL)</p><p>Difficulty is a game rating. All layouts support day, night, sunset and rain.</p></>:<div className="setup"><div><img alt={chosen.name+" in-game grid"} src={"/previews/"+chosen.id+".jpg"}/><MapLine c={chosen}/></div><div><strong>{chosen.name}</strong><p>{chosen.country}　 /　 {chosen.metres} m　 /　 {chosen.turns} turns<br/>{chosen.direction}　 ·　 {chosen.version}<br/>Personal best　{Number.isFinite(pb(chosen.id))?pb(chosen.id).toFixed(3)+' s':'—'}</p>
 <Distance id={chosen.id} laps={race.laps} change={laps=>set({...race,laps})} mode={{value:distance,set:setDistance}} invalid={invalid}/>
 <div className="filters">
 {select(conditions,conditions[race.weather],v=>set({...race,weather:conditions.indexOf(v)}))}
 <button onClick={()=>set({...race,auto:!race.auto})}>{race.auto?'Automatic':'Manual sequential'}</button></div>
 <div className="filters"><label>AI drivers <select value={race.bots||0} onChange={e=>set({...race,bots:+e.target.value})}>{[0,1,2,3,5,7].map(n=><option key={n}>{n}</option>)}</select></label>
</div><div className="raceAction"><b aria-live="polite">{bad?'Enter 1–100 whole laps':race.laps+(race.laps===1?' LAP':' LAPS')}</b>
 <button disabled={bad} className="primary" onClick={()=>{localStorage.raceLaps=String(race.laps);start({...race,id:chosen.id})}}>Start race　 ›</button></div><Simulation offline value={race.rules} pace={race.pace??.7} adaptive={race.adaptive} set={(rules,pace,adaptive)=>set({...race,rules,pace,adaptive})}/>
<p>AV–01　 /　 {race.rules.contacts?"Physical grid":"Ghost grid"}　 /　 Assisted handling</p>
 </div></div>}</article>
}
