import {compounds,type Car} from '../../packages/vehicle-physics/index.ts'
import {health,corners,pressure,bands} from '../../packages/vehicle-physics/tyres.ts'
export const prefsPit={visible:true,scale:1,side:'Left',assist:false,guide:true,autoLimit:false,camera:true,warnings:true,suggest:true,...JSON.parse(localStorage.pitOptions||'{}')}
export function PitSettings({refresh}:{refresh:()=>void}){
 const p=prefsPit
 function save(){localStorage.pitOptions=JSON.stringify(p);refresh()}
 return <><h3>Tyres & pit lane</h3><div className="filters">
 {Object.entries({visible:'Tyre HUD',guide:'Pit guidance',suggest:'Suggestions',warnings:'Engineer',autoLimit:'Automatic limiter',camera:'Service camera'}).map(([key,name])=><button key={key} onClick={()=>{p[key]=!p[key];save()}}>{name} · {p[key]?'On':'Off'}</button>)}
 <button onClick={()=>{p.side=p.side==='Left'?'Right':'Left';save()}}>HUD · {p.side}</button>
 <label>Scale <input type="range" min=".75" max="1.25" step=".05" value={p.scale} onChange={e=>{p.scale=+e.target.value;save()}}/></label>
 </div><p>Manual entry by default. Drive right between the pit lines and brake in the gold box. Stop facing forward to choose service.</p></>
}
export function Tyres({c}:{c:Car}){
 const w=c.wear.map(health),i=w.indexOf(Math.min(...w)),hot=c.temp.findIndex(t=>t>115),puncture=c.tyres.findIndex(v=>v>=.65)
 const warning=c.failure|| (puncture>=0?corners[puncture]+' puncture':w[i]<=10?corners[i]+' · failure risk':w[i]<=20?corners[i]+' critical · box soon':hot>=0?corners[hot]+' overheating':w[i]<=40?'Grip falling · consider stop':'')
 return <aside className={'tyres '+prefsPit.side} style={{transform:'scale('+prefsPit.scale+')'}}>
 <header><b style={{color:bands[c.compound]}}>● {compounds[c.compound]}</b> °C / psi</header>
 <div className="tyregrid">
 <svg viewBox="0 0 60 120" aria-hidden="true"><path fill="#949ca8" d="M6 6h48v7H34l3 28 13 9-8 34-6 12v11h17v9H7v-9h17V96l-6-12-8-34 13-9 3-28H6Z"/><path fill="#202530" d="M26 45h8l4 12-8 20-8-20Z"/><path stroke="#ff203b" strokeWidth="3" d="M30 17v22m0 40v24"/><path stroke="#afb9c6" strokeWidth="3" d="M3 25h54M3 94h54"/></svg>
 {w.map((h,k)=>{const flat=c.tyres[k]>=.65||h===0
 return <div key={k} className={flat||h<=10?'urgent':''} style={{borderColor:flat||h<=20?'#ff3447':h<=40?'#ff892d':h<=60?'#ffdc47':'#44e3a1'}}>
 {corners[k]} <b>{h}%</b><br/>{flat?'FLAT':Math.round(c.temp[k])+'° '+pressure(c,k).toFixed(1)}</div>})}
 </div>
 {prefsPit.warnings&&warning&&<footer>{warning}</footer>}
 </aside>
}
