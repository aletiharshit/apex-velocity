import {useState,useEffect} from "react"
const defaults:Record<string,string>={KeyW:'Throttle',KeyS:'Brake',KeyA:'Left',KeyD:'Right',KeyQ:'Downshift',KeyE:'Upshift',KeyN:'Neutral',KeyX:'Reverse / drive',KeyL:'80 km/h limiter',KeyC:'Camera',KeyB:'Rear view',KeyV:'Toggle HUD',KeyP:'Pause'}
const initial={keys:Object.fromEntries(Object.keys(defaults).map(k=>[k,k])),buttons:{KeyQ:4,KeyE:5,KeyC:3,KeyP:9,KeyB:2,KeyL:0,KeyX:1,KeyN:8} as Record<string,number>,dead:.12,sensitivity:1,curve:1.25,gas:1,brake:1,size:1,opacity:.88,margin:4,rumble:true}
export const prefs:typeof initial=JSON.parse(localStorage.controls||'null')||structuredClone(initial)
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
 <div className="grid">{([['sensitivity','Steering',.4,1.6],['curve','Stick linearity',.5,3],['dead','Stick dead zone',0,.45],['gas','Throttle',.2,1],['brake','Brake',.2,1],['size','Touch size',.65,1.25],['margin','Touch bottom %',1,16],['opacity','Touch opacity',.2,1]] as const).map(([k,title,min,max])=><label key={k}>{title} · {p[k]}<br/><input type="range" min={min} max={max} step=".01" value={p[k]} onChange={e=>set({...p,[k]:+e.target.value})}/></label>)}<button onClick={()=>set({...p,rumble:!p.rumble})}>Vibration {p.rumble?'on':'off'}</button></div>
 <p>Focus a key and press its replacement. Pad buttons use zero-based indices. Arrow keys and Escape are fixed. N and X require a stop.</p><b role="alert">{msg}</b>
 <div className="grid">{Object.entries(defaults).map(([key,title])=><label key={key}>{title}<br/><input readOnly size={10} value={p.keys[key]} onKeyDown={e=>{if(e.code==='Tab')return;e.preventDefault();bind(key,e.code)}}/>{key in p.buttons&&<> Pad <input style={{width:72}} type="number" min={0} max={31} value={p.buttons[key]} onChange={e=>set({...p,buttons:{...p.buttons,[key]:+e.target.value}})}/></>}</label>)}</div></article>
}
let audio:AudioContext|undefined
export function enableAudio(){if(!audio&&window.AudioContext)audio=new AudioContext();if(audio?.state==='suspended')void audio.resume()}
export function clickShift(){
 if(!audio||audio.state!=='running')return
 const a=audio,osc=a.createOscillator(),gain=a.createGain(),t=a.currentTime
 osc.type='triangle';osc.frequency.setValueAtTime(430,t);osc.frequency.exponentialRampToValueAtTime(52,t+.059)
 gain.gain.setValueAtTime(.12,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.095)
 osc.connect(gain).connect(a.destination);osc.start();osc.stop(t+.1)
}
