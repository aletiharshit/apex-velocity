import {useState} from 'react'

// Scheduled distances for the represented layouts. Ridge is a fictional endurance event.
export const grandPrix:Record<string,number>={
 ridge:100,'in-buddh':60,'gb-1948':52,'mc-1929':78,'be-1925':44,'it-1922':53,
 'it-1953':63,'at-1969':71,'hu-1986':70,'nl-1948':72,'es-1991':66,
 'de-1927':60,'de-1932':67,'fr-1969':53,'pt-2008':66,'it-1914':59,
 'jp-1962':53,'cn-2004':56,'sg-2008':62,'bh-2002':57,'sa-2021':50,
 'ae-2009':58,'qa-2004':57,'my-1999':56,'tr-2005':58,'az-2016':51,
 'us-2012':56,'us-2023':50,'us-2022':57,'ca-1978':70,'br-1940':71,
 'au-1953':58,'mx-1962':71,'za-1961':72
}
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
