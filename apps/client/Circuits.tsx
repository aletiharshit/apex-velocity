import {useState} from 'react'
import {catalog,type Entry} from '../../packages/track-system/catalog.ts'
export const conditions=['Day','Sunset','Heavy rain','Night']
export type Setup={id:string,laps:number,auto:boolean,weather:number}
export const pb=(id:string)=>Number(localStorage.getItem('best:'+id))||Infinity
export function MapLine({c}:{c:Entry}){
return <svg viewBox={c.view} aria-label={c.name+' outline'}><polygon points={c.points} fill="none" stroke="#ffffff" strokeWidth={Number(c.view.split(' ')[2])*.018} strokeLinejoin="round"/><circle r={Number(c.view.split(' ')[2])*.037} fill="#ff1734"/></svg>
}
export function Circuits({setup,start,back}:{setup:Setup,start:(v:Setup)=>void,back:()=>void}){
 const [query,q]=useState(''),[region,r]=useState('All regions'),[kind,k]=useState('All types'),[filter,f]=useState('All'),[chosen,choose]=useState<Entry>(),[race,set]=useState(setup),[fav,star]=useState<string[]>(JSON.parse(localStorage.favorites||'[]'))
 const recent:string[]=JSON.parse(localStorage.recent||'[]')
 const shown=catalog.filter(c=>(c.name+' '+c.country).toLowerCase().includes(query.toLowerCase())&&(region==='All regions'||region===c.region)&&(kind==='All types'||c.type===kind)&&(filter==='All'||(filter==='Favorites'?fav:recent).includes(c.id)))
 function select(options:string[],value:string,setter:(x:string)=>void){return <select value={value} onChange={e=>setter(e.target.value)}>{options.map(v=><option key={v}>{v}</option>)}</select>}
 return <article className="panel"><nav><b>AV　 /　 SINGLE PLAYER</b><button onClick={()=>chosen?choose(undefined):back()}>Back</button></nav>
 <h2>{chosen?'RACE SETUP':'CIRCUITS'}</h2>
 {!chosen?<><div className="filters"><input placeholder="Search circuits or countries" value={query} onChange={e=>q(e.target.value)}/>{select(['All regions',...new Set(catalog.map(c=>c.region))],region,r)}{select(['All types',...new Set(catalog.map(c=>c.type))],kind,k)}{select(['All','Favorites','Recent'],filter,f)}</div>
 <div className="grid">{shown.map(c=><div key={c.id} className="card">
 <button className="star" aria-label="Favorite" onClick={()=>{const next=fav.includes(c.id)?fav.filter(x=>x!==c.id):fav.concat(c.id);star(next);localStorage.favorites=JSON.stringify(next)}}>{fav.includes(c.id)?'★':'☆'}</button>
 <button className="pick" onClick={()=>choose(c)}><MapLine c={c}/><small>{c.flag} {c.country}　 /　{c.type}</small><strong>{c.name}</strong>{(c.metres/1000).toFixed(3)} KM　 •　{c.turns} TURNS　 •　 {c.difficulty}/5</button></div>)}</div>{!shown.length&&<p>No circuits match this filter.</p>}<p>Geometry · Tomislav Bacinger (MIT) · Buddh © <a style={{color:"white"}} href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap contributors</a> (ODbL)</p><p>Difficulty is a game rating. All layouts support day, night, sunset and rain.</p></>:<div className="setup"><MapLine c={chosen}/><div><strong>{chosen.name}</strong><p>{chosen.country}　 /　 {chosen.metres} m　 /　 {chosen.turns} turns<br/>{chosen.direction}　 ·　 {chosen.version}<br/>Personal best　{Number.isFinite(pb(chosen.id))?pb(chosen.id).toFixed(3)+' s':'—'}</p>
 <div className="filters"><label>Laps <select value={race.laps} onChange={e=>set({...race,laps:+e.target.value})}>{[0,1,2,3,5,10,20].map(n=><option key={n} value={n}>{n||'Time trial'}</option>)}</select></label>
 {select(conditions,conditions[race.weather],v=>set({...race,weather:conditions.indexOf(v)}))}
 <button onClick={()=>set({...race,auto:!race.auto})}>{race.auto?'Automatic':'Manual sequential'}</button></div>
 <p>AV–01　 /　 Solo　 /　 Assisted handling</p>
 <button className="primary" onClick={()=>start({...race,id:chosen.id})}>Start race　 ›</button></div></div>}</article>
}
