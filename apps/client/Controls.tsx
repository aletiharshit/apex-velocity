import {useState,useEffect} from "react"
const defaults:Record<string,string>={KeyO:'ERS overtake',KeyR:'Reset car',KeyW:'Throttle',KeyS:'Brake',KeyA:'Left',KeyD:'Right',KeyQ:'Downshift',KeyE:'Upshift',KeyN:'Neutral',KeyX:'Reverse / drive',KeyL:'80 km/h limiter',KeyC:'Camera',KeyB:'Rear view',KeyV:'Toggle HUD',KeyP:'Pause'}
const initial={keys:Object.fromEntries(Object.keys(defaults).map(k=>[k,k])),buttons:{KeyO:11,KeyR:10,KeyQ:4,KeyE:5,KeyC:3,KeyP:9,KeyB:2,KeyL:0,KeyX:1,KeyN:8} as Record<string,number>,maxLock:32,ackermann:1,steeringRatio:5,turnRate:7,centerRate:9,speedCurve:1,touchGain:1,padGain:1,tiltGain:1,tilt:false,wheel:false,assist:0,dead:.12,sensitivity:1,curve:1.25,gas:1,brake:1,size:1,opacity:.88,margin:4,rumble:true}
export const prefs:typeof initial={...structuredClone(initial),...JSON.parse(localStorage.controls||'{}')}
prefs.keys.KeyO??='KeyO';prefs.buttons.KeyO??=11
prefs.keys.KeyR??='KeyR';prefs.buttons.KeyR??=10
delete prefs.keys.KeyM;delete prefs.buttons.KeyM
export const keyName=(value:string)=>Object.keys(prefs.keys).find(k=>prefs.keys[k]===value)||(['Escape','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(value)?value:'')
export function sample(p=prefs){
 const pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean)
 const x=pad?.axes[0]||0
 return {pad,axis:Math.sign(x)*Math.pow(Math.max(0,(Math.abs(x)-p.dead)/(1-p.dead)),p.curve),throttle:pad?.buttons[7]?.value||0,brake:pad?.buttons[6]?.value||0}
}
export function Controls({back,auto,toggle,locked}:{back:()=>void,auto:boolean,toggle:()=>void,locked:boolean}){
 const [p,set]=useState(structuredClone(prefs)),[msg,warn]=useState(''),[state,update]=useState(sample())
 useEffect(()=>{const t=setInterval(()=>update(sample(p)),100);return ()=>clearInterval(t)},[p])
 function bind(k:string,code:string){
 if(Object.values(p.keys).includes(code)||code.startsWith('Arrow')||['Escape','Tab','Enter','Space'].includes(code)){warn('Key already assigned or reserved');return}
 warn('');set({...p,keys:{...p.keys,[k]:code}})
 }
 return <article className="panel"><nav><b>AV　 /　 DRIVING SETTINGS</b><button onClick={back}>Back</button></nav><h2>CONTROLS</h2>
 <div className="filters"><button disabled={locked} onClick={toggle}>{auto?'Automatic':'Manual sequential'}</button><button onClick={()=>set(structuredClone(initial))}>Reset bindings & sliders</button><button className="primary" onClick={()=>{if(new Set(Object.values(p.buttons)).size!==Object.keys(p.buttons).length){warn('Duplicate gamepad button');return}Object.assign(prefs,p);localStorage.controls=JSON.stringify(p);back()}}>Apply & save</button></div>
 <p>{state.pad?.id||'Keyboard / touch · Gamepad disconnected'}　 Steering {state.axis.toFixed(2)}　 Throttle {state.throttle.toFixed(2)}　 Brake {state.brake.toFixed(2)}</p>
 <div className="filters">{Object.entries(styles).map(([name,profile])=><button key={name} onClick={()=>set({...p,...profile})}>{name}</button>)}<b>{Object.entries(styles).find(([,v])=>Object.entries(v).every(([k,n])=>p[k as keyof typeof initial]===n))?.[0]||'Custom'}</b>
 <button onClick={()=>set({...p,wheel:!p.wheel})}>Touch · {p.wheel?'Wheel':'Buttons'}</button>
 {'DeviceOrientationEvent' in window&&<button onClick={async()=>{
   try{const orientation=DeviceOrientationEvent as typeof DeviceOrientationEvent&{requestPermission?:()=>Promise<string>}
   if(!p.tilt&&orientation.requestPermission&&await orientation.requestPermission()!=='granted'){warn('Tilt permission denied');return}
   set({...p,tilt:!p.tilt})}catch{warn('Tilt unavailable')}
 }}>Tilt · {p.tilt?'On':'Off'}</button>}</div>
 <div className="filters">Steering assist {['Off','Low','Medium','High'].map((label,i)=><button key={label} aria-pressed={Math.round(p.assist/.1)===i} className={Math.round(p.assist/.1)===i?'primary':''} onClick={()=>set({...p,assist:i*.1})}>{label}</button>)}</div>
 <div className="grid">{([['turnRate','Response',3,9],['centerRate','Return',4,12],['speedCurve','Speed sensitivity',.75,1.3],['maxLock','Rack lock °',25,34],['ackermann','Ackermann',0,1],['steeringRatio','Wheel ratio',3,6],['padGain','Stick gain',.5,1.6],['touchGain','Touch gain',.5,1.5],['tiltGain','Tilt gain',.5,2],['sensitivity','Steering',.4,1.6],['curve','Stick linearity',.5,3],['dead','Stick dead zone',0,.45],['gas','Throttle',.2,1],['brake','Brake',.2,1],['size','Touch size',.65,1.25],['margin','Touch bottom %',1,16],['opacity','Touch opacity',.2,1]] as const).map(([k,title,min,max])=><label key={k}>{title} · {p[k]}<br/><input type="range" min={min} max={max} step=".01" value={p[k]} onChange={e=>set({...p,[k]:+e.target.value})}/></label>)}<button onClick={()=>set({...p,rumble:!p.rumble})}>Vibration {p.rumble?'on':'off'}</button></div>
 <p>Focus a key and press its replacement. Pad buttons use zero-based indices. Arrow keys and Escape are fixed. N and X require a stop.</p><b role="alert">{msg}</b>
 <div className="grid">{Object.entries(defaults).map(([key,title])=><label key={key}>{title}<br/><input readOnly size={10} value={p.keys[key]} onKeyDown={e=>{if(e.code==='Tab')return;e.preventDefault();bind(key,e.code)}}/>{key in p.buttons&&<> Pad <input style={{width:72}} type="number" min={0} max={31} value={p.buttons[key]} onChange={e=>set({...p,buttons:{...p.buttons,[key]:+e.target.value}})}/></>}</label>)}</div></article>
}

const styles={
 Casual:{turnRate:4,centerRate:7,speedCurve:1.12,assist:.2,sensitivity:1},
 Balanced:{turnRate:7,centerRate:9,speedCurve:1,assist:0,sensitivity:1},
 Simulation:{turnRate:8,centerRate:10,speedCurve:.8,assist:0,sensitivity:1}
}
export const touch=new Map<number,string>()
export let wheelAxis=0,tiltAxis=0
export function clearTouch(){touch.clear();wheelAxis=tiltAxis=0}
window.addEventListener('deviceorientation',e=>{
 const angle=screen.orientation?.angle??0
 const tilt=angle%180?(angle===90?1:-1)*(e.beta??0):(e.gamma??0)
 tiltAxis=Math.max(-1,Math.min(1,tilt/32))
})
export function Wheel(){
 function track(e:React.PointerEvent<HTMLButtonElement>){
   if(!e.currentTarget.hasPointerCapture(e.pointerId))return
   const b=e.currentTarget.getBoundingClientRect()
   wheelAxis=Math.max(-1,Math.min(1,(e.clientX-b.left)*2/b.width-1))
   e.currentTarget.style.setProperty('--turn',wheelAxis*120+'deg')
 }
 function end(e:React.PointerEvent<HTMLButtonElement>){wheelAxis=0;e.currentTarget.style.setProperty('--turn','0deg')}
 return <button aria-label="Steering wheel" style={{borderRadius:'50%',width:108,height:108,touchAction:'none',gridColumn:'span 2'}} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);track(e)}} onPointerMove={track} onLostPointerCapture={end} onPointerCancel={end} onPointerUp={end}><span style={{display:'block',transform:'rotate(var(--turn,0deg))'}}>━ AV ━</span></button>
}
