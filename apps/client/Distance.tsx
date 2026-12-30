import {useState} from 'react'

import {grandPrix} from './session.ts'
export {grandPrix}
const presets=[1,3,5,10,15,20,25,50]
export function savedLaps(){
 const n=Number(localStorage.raceLaps)
 return Number.isInteger(n)&&n>=1&&n<=100?n:5
}
export function Distance({id,laps,change,invalid,mode}:{id:string,laps:number,change:(n:number)=>void,invalid:(v:boolean)=>void,mode:{value:string,set:(s:string)=>void}}){
 const [draft,edit]=useState(String(laps))
 const selected=mode.value||(presets.includes(laps)?String(laps):'custom')
 return <div className="distance">
 <label>Number of Laps
 <select aria-label="Number of Laps" value={selected} onChange={e=>{
   const v=e.target.value
   mode.set(v);invalid(false);edit(String(laps))
   if(v!=='custom')change(v==='gp'?grandPrix[id]:Number(v))
 }}>
 {presets.map(n=><option key={n} value={n}>{n} {n===1?"Lap":"Laps"}</option>)}
 <option value="gp">Full Grand Prix — {grandPrix[id]} laps{id==='ridge'?' (fictional)':''}</option>
 <option value="custom">Custom</option>
 </select></label>
 {selected==='custom'&&<label>Custom laps (1–100)
 <input type="number" inputMode="numeric" min="1" max="100" step="1" required value={draft} onChange={e=>{
   edit(e.target.value);invalid(!e.target.validity.valid)
   if(e.target.validity.valid)change(e.target.valueAsNumber)
 }}/></label>}
 </div>
}
