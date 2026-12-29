import type {Signal} from '../../packages/vehicle-physics/control.ts'
import './pit.css'

const messages: Record<string,string[]> = {
  VSC:['VSC','Virtual Safety Car','Reduce speed — no overtaking'],
  'VSC ending':['VSC','VSC ending','Hold delta until green'],
  'Safety Car · Deploy':['SC','Safety Car deployed','Slow down — no overtaking'],
  'Safety Car · Queue':['SC','Safety Car active','Form a queue — no overtaking'],
  'Safety Car · In this lap':['SC','Safety Car in this lap','Hold position until green'],
  'Restart pending':['RC','Restart pending','Hold position'],
  Yellow:['YF','Yellow flag','Reduce speed — no overtaking'],
  'Double yellow':['YY','Double yellow','Slow down — prepare to stop'],
  'Red · Stop':['RED','Red flag','Slow to a stop'],
  'Red · Hold':['RED','Race suspended','Hold position'],
  Green:['GO','Green flag','Racing resumed'],
}
export function RaceBanner({signal,delta}:{signal:Signal,delta:number}){
 const {phase,serial,sector}=signal
 const msg=messages[phase]
 if(!msg||(!serial&&phase==='Green'))return null
 const vsc=phase.startsWith('VSC')
 const display=Number(delta.toFixed(2))
 const tone=phase==='Green'?'green':phase.startsWith('Red')?'red':'yellow'
 return <div className={'broadcast '+tone} key={serial} data-phase={phase}>
  <b>{msg[0]}</b>
  <section role="status"><em>{msg[1]}{phase.toLowerCase().includes('yellow')?' · S'+sector:''}</em>
  <small>{msg[2]}</small></section>
  {vsc&&<output className={display<0?'deficit':''} aria-live="off">Δ {display<0?'−':'+'}{Math.abs(display).toFixed(2)}s</output>}
 </div>
}
