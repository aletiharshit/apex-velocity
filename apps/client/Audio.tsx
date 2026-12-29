import {useState} from 'react'
import {approach,workEnd,type Car} from '../../packages/vehicle-physics/index.ts'
import type {Rival} from '../../packages/game-engine/grid.ts'

const initial={Master:.78,Racing:.74,Collisions:.72,Pit:.9}
type Bus=keyof typeof initial
const labels={Master:'Master Volume',Racing:'Racing Audio Volume',Collisions:'Collision Audio Volume',Pit:'Pit Stop Audio Volume'}
const defaults={levels:initial,mute:false}
const settings=structuredClone(defaults)
const saved=JSON.parse(localStorage.avMix||'{}')
settings.mute=!!saved.mute
for(const k of Object.keys(initial) as Bus[]){
 const value=saved.levels?.[k]??(k==='Racing'?saved.levels?.Engine:null)
 if(Number.isFinite(value))settings.levels[k]=Math.min(1,Math.max(0,value))
}
if(localStorage.impacts==='off')settings.levels.Collisions=0
localStorage.removeItem('impacts')
localStorage.avMix=JSON.stringify(settings)
let mix:ReturnType<typeof createMixer>|undefined
let lastMode='',lastCar:Car|undefined,oldGear=0,lastService=-1,stops=0,failed=false
function createMixer(){
 const a=new AudioContext()
 const compressor=a.createDynamicsCompressor()
 compressor.connect(a.destination)
 const buses={} as Record<Bus,GainNode>
 for(const key of Object.keys(initial) as Bus[]){
   const node=a.createGain();buses[key]=node
   node.connect(key==='Master'?compressor:buses.Master)
 }
 const smooth=(p:AudioParam,v:number,t=.032)=>p.setTargetAtTime(v,a.currentTime,t)
 function apply(){
   for(const key of Object.keys(initial) as Bus[])smooth(buses[key].gain,key==='Master'&&settings.mute?0:settings.levels[key])
   smooth(compressor.threshold,-9)
   smooth(compressor.ratio,3)
 }
 apply()
 const noise=a.createBuffer(1,a.sampleRate*2,a.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 const harmonics=a.createPeriodicWave(new Float32Array(13),new Float32Array([0,.47,.32,1,.23,.19,.42,.21,.12,.27,.09,.045,.07]))
 function voice(bus:Bus,type:OscillatorType|'noise'|'motor',q=1){
   const g=a.createGain(),pan=a.createStereoPanner(),filter=a.createBiquadFilter()
   filter.Q.value=q;g.gain.value=0
   filter.connect(g).connect(pan).connect(buses[bus])
   let osc:OscillatorNode|undefined
   if(type==='noise'){
     filter.type='bandpass'
     const src=a.createBufferSource();src.buffer=noise;src.loop=true;src.connect(filter);src.start(0,Math.random()*1.9)
   }else{
     osc=a.createOscillator()
     if(type==='motor')osc.setPeriodicWave(harmonics);else osc.type=type
     osc.connect(filter);osc.start()
   }
   function set(hz:number,volume:number,direction=0,cutoff=5400){
     if(osc)smooth(osc.frequency,hz,.014)
     smooth(filter.frequency,osc?cutoff:hz)
     smooth(g.gain,volume)
     smooth(pan.pan,Math.max(-1,Math.min(1,direction)))
   }
   return set
 }
 // Transients end on the audio clock, independently of render cadence.
 function hit(bus:Bus,hz:number,seconds:number,amount:number,pan=0,delay=0,noisy=false){
   const start=a.currentTime+delay,g=a.createGain(),stereo=a.createStereoPanner()
   stereo.pan.value=Math.max(-1,Math.min(1,pan))
   g.connect(stereo).connect(buses[bus])
   g.gain.setValueAtTime(.00001,start);g.gain.linearRampToValueAtTime(amount,start+.004)
   g.gain.exponentialRampToValueAtTime(.00001,start+seconds)
   if(noisy){
     const n=a.createBufferSource(),f=a.createBiquadFilter()
     n.buffer=noise;f.type='bandpass';f.frequency.value=hz;f.Q.value=.7
     n.connect(f).connect(g);n.start(start,Math.random());n.stop(start+seconds)
   }else{
     const o=a.createOscillator();o.type='triangle'
     o.frequency.setValueAtTime(hz,start);o.frequency.exponentialRampToValueAtTime(hz*.37,start+seconds)
     o.connect(g);o.start(start);o.stop(start+seconds)
   }
 }
 const layer={
   motor:voice('Racing','motor'),exhaust:voice('Racing','sawtooth'),air:voice('Racing','noise'),
   turbo:voice('Racing','sine'),gear:voice('Racing','triangle'),road:voice('Racing','noise'),
   scrub:voice('Racing','noise',5),squeal:voice('Racing','sine'),brake:voice('Racing','noise',14),
   wind:voice('Racing','noise'),rain:voice('Racing','noise'),garage:voice('Pit','noise'),
   crowd:voice('Racing','noise',2)
 }
 const rivals=Array.from({length:matchMedia('(pointer:coarse)').matches?3:6},()=>({
   engine:voice('Racing','motor'),brake:voice('Racing','noise'),id:'',dist:0,time:0,gear:0,event:0,work:-1
 }))
 function quiet(){
   for(const v of Object.values(layer))v(180,0)
   for(const r of rivals){r.engine(180,0);r.brake(400,0);r.id=''}
 }
 return {a,apply,layer,rivals,hit,quiet}
}
function enable(){
 if(!window.AudioContext)return
 mix??=createMixer()
 if(mix.a.state!=='running')void mix.a.resume().catch(()=>{})
}
window.addEventListener('pointerdown',enable)
window.addEventListener('keydown',enable)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){void mix?.a.suspend()}
 else if(mix)enable()
})
export function impactSound(strength:number,pan:number){
 if(!mix)return
 const v=Math.min(1,strength/18)
 mix.hit('Collisions',145,.31,v*.57,pan)
 mix.hit('Collisions',1650,.17,v*.62,pan,0,true)
 if(strength>7)for(let i=0;i<5;i++)mix.hit('Collisions',450+i*690,.16,v*.18,pan,.025+i*.035,true)
}
function pitEvents(prev:number,t:number,repair:boolean,volume=1,pan=0){
 if(!mix||t<0)return
 const {hit}=mix
 const crossed=(s:number)=>prev<s&&t>=s
 const end=workEnd(repair)
 for(let i=0;i<8;i++)if(crossed(i*.24)||crossed(end+i*.24))hit('Pit',340,.14,.17*volume,pan+(i%2?.44:-.44),0,true)
 for(const at of [.31,.68, .89,1.38,1.61,2.19,end-approach-.5]){
   if(!crossed(at+approach))continue
   hit('Pit',at<.8?210:112,.19,.28*volume,pan)
   hit('Pit',760,.24,.24*volume,pan,.02,true)
 }
 for(const at of [.46,2.32,...(repair?[3.2,5.4]:[])])if(crossed(approach+at)){
   for(const side of [-1,1])for(let k=0;k<9;k++){
     const delay=.028*k+(side>0?.018:0),dir=pan+side*.65*volume
     hit('Pit',710-k*27,.048,.136*volume,dir,delay)
     hit('Pit',3200,.061,.25*volume,dir,delay,true)
   }
 }
}
export function soundFrame(c:Car,others:Rival[],mode:string,cockpit:boolean,flag:string,laps:number,countdown:boolean,autoCam:boolean){
 if(!mix||mix.a.state!=='running'||document.hidden)return
 const {a,layer:l,hit,rivals}=mix
 const racing=mode==='drive',changed=mode!==lastMode||c!==lastCar&&!(c.raceRank===lastCar?.raceRank&&c.elapsed>0&&lastCar.elapsed>0)
 lastMode=mode;lastCar=c
 if(!racing){
   if(changed)mix.quiet()
   return
 }
 if(changed){
   oldGear=c.gear;lastService=c.service;stops=c.stops;failed=c.retired
   hit('Racing',190,.47,.2)
 }
 const v=c.speed,rpm=Math.max(3600,c.rpm),rev=rpm/15000
 const box=c.capturing||c.choosing||c.service>=0,inside=cockpit&&!(autoCam&&c.service>=0)
 const load=box||c.cut?0:c.throttle,alive=c.retired?0:1
 const pulse=rpm>=14950?.48+.34*Math.sin(a.currentTime*95):1
 const crank=(box?4000:rpm)/60*(1+.003*Math.sin(a.currentTime*51)+.012*c.engine*Math.sin(a.currentTime*24))
 const volume=alive*pulse*(c.cut?.32:1)*(box?.46:1)
 l.motor(crank,volume*(.12+.11*rev+.14*load),0,(inside?1100:2000)+load*2600)
 l.exhaust(crank*1.503,volume*(inside?.048:.09)*(1.24-load*.36),-.12,440+rev*1340)
 l.air(360+1100*rev,volume*(.035+.095*load))
 l.turbo(1080+rev*3100,volume*load*rev*.018,.09)
 l.gear(215+v*(c.gear<0?35:19),alive*Math.min(.045,v*.0016)*(inside?1.35:1))
 if(c.ghost>0)oldGear=c.gear
 if(c.gear!==oldGear){hit('Racing',c.gear>oldGear?420:610,.108,.2);hit('Racing',960,.09,.13,0,0,true);oldGear=c.gear}
 const speed=Math.min(1,v/45),slide=Math.max(0,c.slip-.07)
 let hz=0,rough=0,split=0
 const roadTone={asphalt:520,wet:3220,pit:640,kerb:176,grass:1350,gravel:2200,dirt:860,sand:640,concrete:780}
 for(const [i,w] of c.wheels.entries()){
   hz+=roadTone[w.kind]/4
   const amount=Math.max(0,1-w.long)
   rough+=amount*.25;split+=(i%2?1:-1)*amount*.5
   if(w.kind==='gravel'&&Math.random()<speed*.21)hit('Racing',900+Math.random()*2000,.064,.1,i%2?.6:-.6,0,true)
   if(w.kind==='kerb'&&v>1&&Math.sin(c.spin*4)>.85)hit('Racing',105,.07,.072,i%2?.6:-.6)
 }
 l.road(hz,speed*.065+Math.min(1,v/8)*rough*.43,split)
 l.scrub(1270+slide*530,slide*.31*Math.min(1,v/4))
 l.squeal(810+132*slide+31*Math.sin(a.currentTime*37),slide*.053*speed)
 l.brake(2530+310*speed,speed*c.braking*.25)
 l.wind(330+v*6,speed**2*(inside?.09:.22))
 l.rain(4110,c.wet?.044+speed*.08:0)
 l.garage(395,c.lane>=0?.062:0,.38)
 l.crowd(880,c.lane<0&&c.remaining<130?.034:0,-.62)
 pitEvents(lastService,c.service,c.repair)
 if(stops<c.stops)hit('Pit',1080,.26,.17)
 lastService=c.service;stops=c.stops
 if(c.retired&&!failed){
   failed=true;hit('Racing',104,.63,.28)
   if(Math.max(...c.wear)>=1)hit('Collisions',1860,.65,.44,0,0,true)
 }
 const near=others.map(o=>({o,d:Math.hypot(o.x-c.x,o.z-c.z)})).filter(q=>q.d<115).sort((a,b)=>a.d-b.d)
 rivals.forEach((r,i)=>{
   const q=near[i]
   if(!q){r.engine(200,0);r.brake(900,0);r.id='';return}
   const {o,d}=q,same=o.id===r.id
   const pan=((o.x-c.x)*Math.cos(c.heading)-(o.z-c.z)*Math.sin(c.heading))/Math.max(1,d)
   const radial=same?(d-r.dist)/Math.max(.015,a.currentTime-r.time):0
   const gain=(inside?.66:1)/(1+(d/13)**1.7)
   r.engine(Math.max(3500,o.rpm??4000)/60*343/(343+Math.min(95,Math.max(-95,radial))),o.retired?0:gain*(.095+.065*(o.throttle??0)),pan,3400-d*20)
   r.brake(1720,gain*(o.braking??0)*.12,pan)
   if(same){
     if(r.gear!==o.gear)hit('Racing',380,.12,.09*gain,pan)
     if(r.event!==o.event)hit('Collisions',410,.19,.22*gain,pan,0,true)
     pitEvents(r.work,o.service??-1,!!o.repair,gain*.5,pan)
   }
   Object.assign(r,{id:o.id,time:a.currentTime,dist:d,work:o.service??-1,gear:o.gear,event:o.event})
 })
}
export function AudioSettings({back}:{back:()=>void}){
 const [,refresh]=useState(0)
 function save(){
   enable();mix?.apply();localStorage.avMix=JSON.stringify(settings);refresh(n=>n+1)
 }
 return <article className="panel"><nav>AV　 /　 MIXER<button onClick={back}>Back</button></nav><h2>AUDIO SETTINGS</h2>
 <div className="filters">
 <button aria-pressed={settings.mute} onClick={()=>{settings.mute=!settings.mute;save()}}>Master Mute · {settings.mute?'On':'Off'}</button>
 <button onClick={()=>{Object.assign(settings,structuredClone(defaults));save()}}>Restore defaults</button></div>
 <div className="grid mixer">{(Object.keys(initial) as Bus[]).map(k=><label key={k}>{labels[k]}　{Math.round(settings.levels[k]*100)}%<input aria-label={labels[k]} type="range" min="0" max="1" step=".01" value={settings.levels[k]} onChange={e=>{settings.levels[k]=+e.target.value;save()}}/></label>)}</div>
</article>
}
