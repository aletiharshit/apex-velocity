import {useState,useRef} from 'react'
import {setups,ranges,tune} from '../../packages/vehicle-physics/systems.ts'
import {forecastRain,fitForRain} from '../../packages/vehicle-physics/environment.ts'
import {compounds,type Car} from '../../packages/vehicle-physics/index.ts'
import type {Circuit} from '../../packages/track-system/index.ts'
import './engineering.css'

const labels=['Front wing','Rear wing','Ride height · mm','Spring stiffness','Front brake bias · %','Pressure offset · psi','Differential lock · %']
export function loadSetup(id:string){
 try{return tune(JSON.parse(localStorage.getItem('avTune:'+id)||'null'))}
 catch{return tune(null)}
}
export function SetupEditor({id,name}:{id:string,name:string}){
 const dialog=useRef<HTMLDialogElement>(null)
 const [values,set]=useState(()=>loadSetup(id))
 return <>
  <button type="button" onClick={()=>{set(loadSetup(id));dialog.current?.showModal()}}>Car Setup</button>
  <dialog className="engineering" ref={dialog}>
   <small>AV–01　 /　 {name}</small><h2>Car Setup</h2>
   <div>{Object.entries(setups).map(([name,v])=><button type="button" key={name} aria-pressed={v.every((n,i)=>values[i]===n)} onClick={()=>set(v.slice())}>{name}</button>)}</div>
   {labels.map((label,i)=><label key={label}>{label}
    <input type="range" aria-label={label} min={ranges[i][0]} max={ranges[i][1]} value={values[i]} onChange={e=>set(values.map((n,j)=>i===j?+e.target.value:n))}/>
    <b>{values[i]}</b></label>)}
   <button type="button" onClick={()=>dialog.current?.close()}>Cancel</button>
   <button type="button" className="primary" onClick={()=>{localStorage.setItem('avTune:'+id,JSON.stringify(values));dialog.current?.close()}}>Save for circuit</button>
  </dialog>
 </>
}

export function Strategy({c,track,laps,weather,elapsed}:{c:Car,track:Circuit,laps:number,weather:number,elapsed:number}){
 const next=forecastRain(weather,elapsed),wet=Math.max(0,c.water)
 const worst=Math.max(...c.wear),left=Math.max(0,laps-c.lap+1)
 const life=worst>.005&&c.tyreMetres>100?((1-worst)*c.tyreMetres/worst/track.length).toFixed(1):'—'
 const loss=track.pit.length*Math.max(0,3.6/track.pit.limit-1/58)+7.8+(c.damage>.2?4:0)
 const heat=Math.max(...c.brakes)
 return <details className="strategy34">
  <summary>ERS {Math.round(c.battery/40)}% {c.power>0?'⚡':null} · <span style={{color:heat>950?'#ff6554':'inherit'}}>BRK {Math.round(heat)}°</span> · +30s {Math.round(next*100)}% ☂</summary>
  <div>Brake °C · FL / FR / RL / RR<br/>{c.brakes.map(n=>Math.round(n)).join(' / ')}</div>
  <div>Motor {Math.round(c.power)} kW · {Math.round(4000-c.usedEnergy)} kJ left this lap</div>
  <div>Road {Math.round(c.roadTemp)}° · Wet {Math.round(wet*100)}%<br/>+30s rain &amp; wetness {Math.round(next*100)}% · model forecast, certain<br/>Suggested {compounds[fitForRain(next)]}</div>
  <div>{left} laps incl. current · Tyre life ~{life} laps<br/>Wing damage {Math.round(c.damage*100)}% · Pit loss ~{Math.round(loss)}s</div>
  {c.fuel!==null&&<button aria-pressed={c.saveFuel} onClick={()=>c.saveFuel=!c.saveFuel}>Fuel saving · {c.saveFuel?'On':'Off'}</button>}
 </details>
}
