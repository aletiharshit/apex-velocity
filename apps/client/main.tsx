import {Home,studio} from './Home'
import {RaceBanner} from './RaceBanner'
import {Tower,TimingSettings,Records} from './Timing'
import {Quick,type RaceConfig} from './Quick'
import {atmosphere,fitForRain,gridSlot,hours,roadWeather,skies} from '../../packages/vehicle-physics/environment.ts'
let quick:RaceConfig|undefined,hour=0
import {savedLaps} from "./Distance"
import {Route} from './Circuits'
import {Tyres,PitSettings,prefsPit} from "./Tyres"
import {Strategy,loadSetup} from './Engineering'
import {forecastRain} from '../../packages/vehicle-physics/environment.ts'
import {health,pressure} from "../../packages/vehicle-physics/tyres.ts"
let watching=false,stats=false,watchIndex=0,angle=0
import {Control,configure,rules,type Rules} from "../../packages/vehicle-physics/control.ts"
import {Simulation} from "./Simulation"
let director=new Control(),sim=rules(JSON.parse(localStorage.raceRules||"{}")),adaptive=localStorage.adapt==="true",simulation=false
function save(r:Rules,p:number,a:boolean){
 sim=r;adaptive=a;botPace=p
 localStorage.raceRules=JSON.stringify(r);localStorage.skill=p;localStorage.adapt=a;render()
}
import {Online,net,invited} from './Online'
import {paints,type Snapshot} from '../../packages/networking/protocol.ts'
import {pilot} from '../../packages/vehicle-physics/driver.ts'
import type {Rival} from '../../packages/game-engine/grid.ts'
let localGrid:(Car & Rival)[]=[]
let rivals:Rival[]=[],bots:Car[]=[],botPace=Number(localStorage.skill??.7),position=1,netTarget='',preference=true
import {createSession,validPaint,teammate} from './session'
let lastInput=0,gridColor=validPaint(Number(localStorage.paint)),gridStart=1
const rivalPaint=(i:number)=>quick&&i===1?teammate(gridColor):i%6
import {gearText,type Command} from '../../packages/vehicle-physics/index.ts'
import {Controls,keyName,sample,prefs,Wheel,touch,clearTouch,wheelAxis,tiltAxis} from './Controls'
let controls=false,hudOn=true,padDown=new Set<string>(),contacts=0,resetSerial=0
function toggleAuto(){auto=!auto;localStorage.gears=auto?"auto":"manual";render()}
import {recover} from "../../packages/vehicle-physics/recover.ts"
function command(cmd:Command){car.command(cmd);if(net.online)net.cmd=cmd}
import {AudioSettings,soundFrame,impactSound} from './Audio'
let audioPanel=false
import { servicePose } from "../../packages/game-engine/service.ts";
import { createRoot } from "react-dom/client";
import { create } from "../../packages/game-engine/scene.ts";
import { Car, compounds, dt,traffic } from "../../packages/vehicle-physics/index.ts";
import { ridge } from "../../packages/track-system/index.ts";
import "./style.css";
import "./panels.css"
import {Circuits,pb,type Setup} from "./Circuits"
import {entry,loadCircuit,catalog} from "../../packages/track-system/catalog.ts"
let active=ridge,laps=0,loading=false,records=false
let total=0,lights=0, strategy=false

const root = createRoot(document.querySelector("#root")!);
let canvas = document.createElement("canvas");
document.body.prepend(canvas);
const climates = ["Day", "Sunset", "Heavy rain", "Night",...skies.slice(4)];
import {presets,preference as graphicsPreference} from '../../packages/game-engine/budget.ts'
let climate = 0;
let serviceTime = -1;
let game: Awaited<ReturnType<typeof create>>,
  car = new Car(),
  mode = "menu",
  settings = false,
  cockpit = false,
  auto = localStorage.gears!=="manual",
  quality = graphicsPreference(localStorage.getItem('avGraphics')),
  error = "",
  acc = 0;
const held = new Set<string>();
// An input can start and end between render callbacks. Latch a short pulse
// in simulation ticks, never in render frames. Opposite input replaces it.
let tap=0,ticks=0,rawAxis=0,assistDelta=0
function pressTurn(code:string){
 const dir=code==='KeyA'||code==='ArrowLeft'?-1:code==='KeyD'||code==='ArrowRight'?1:0
 if(dir){tap=dir;ticks=6}
}
const scope=(import.meta as any).env.DEV&&location.search.includes('steering')?document.createElement('pre'):null
if(scope){
 scope.style.cssText='position:fixed;right:1rem;top:24%;background:#101216e6;color:white;pointer-events:none;z-index:999;padding:12px;font:12px monospace'
 document.body.append(scope)
}
function diagnose(){
 if(!scope)return
 const deg=180/Math.PI
 const n=(v:number)=>v.toFixed(3)
 scope.textContent=[
  'IN '+n(rawAxis)+'   ASSIST '+n(assistDelta)+'   RACK '+n(car.steer),
  'FL / FR ° '+n(car.leftAngle*deg)+' / '+n(car.rightAngle*deg)+'   YOKE ° '+n(Math.max(-180,Math.min(180,car.rack*car.steeringRatio*deg))),
  n(car.speed*3.6)+' km/h   YAW '+n(car.turnYaw+car.yaw)+' rad/s',
  '    rad/s    slip°    grip',
  ...car.wheels.map((w,i)=>['FL','FR','RL','RR'][i]+'  '+[w.omega,w.slipAngle*deg,w.lat*car.gripFactor].map(n).join('   ')),
  n(dt*1000)+' ms   '+(car.capturing||car.choosing||car.service>=0||car.retired||lights?'LOCKED':'FREE')
 ].join('\n')
}
const change = (next: string) => {
  mode = next;if(next!=="drive")strategy=false;if(next==="menu"){rivals=[];lights=0;quick=undefined;if(climate>3)climate=0;hour=climate===1||climate===3?climate:0}
  held.clear();clearTouch();ticks=0;
  settings = false;
  acc = 0;
  render();
};
function restart() {
  contacts=resetSerial=0;watching=stats=false;watchIndex=angle=0;director=new Control();car = new Car(active);total=0;lights=laps?360:0;strategy=false
 // Reuse the live offline cars instead of spreading every field each frame.
 localGrid=bots.map((_,i)=>Object.assign(new Car(active),{id:String(i),color:rivalPaint(i+1)}))
 bots=localGrid
 position=quick?gridStart:1
 const {rain,cloud}=atmosphere(climate,0)
 const field=[...bots]
 field.splice(position-1,0,car)
 field.forEach((c,i)=>{
   if(quick)gridSlot(c,active,i)
   else if(i){const n=active.N-i*5,p=active.segments[n];c.x=p.x;c.z=p.z;c.index=n;c.heading=Math.atan2(p.tx,p.tz)}
   if(c===car)c.setup=loadSetup(active.id)
   if(quick?.fuel)c.fuel=(1+active.length*laps*.00037)*(c===car?quick.fuelPercent/100:1)
   configure(c,sim);c.autoLimit=prefsPit.autoLimit;roadWeather(c,rain,hour,cloud)
   c.compound=c===car&&quick?quick.compound:fitForRain(rain)
 })
 rivals=[];
  localStorage.recent=JSON.stringify([active.id,...JSON.parse(localStorage.recent||'[]').filter((id:string)=>id!==active.id)].slice(0,6))
  change("drive");
}
let tyre=1,fix=false
function box(n:number){
 if(net.online)net.send("service",{tyre:n,repair:fix})
 else car.selectService(n,fix)
 strategy=false;render()
}
function action(code: string) {
  if(car.retired&&mode==="drive"){
    if(code==="KeyC")angle=(angle+1)%4
    if(code==="Escape")watching=false
    render();return
  }
  if(strategy){
   if(code==="Escape"||code==="KeyP"){box(-1);return}
   if(code==="Enter"||code==="KeyL"){box(tyre);return}
   if(code==="KeyB"){fix=!fix;render();return}
   if(code==="KeyX"||code==="ArrowRight")tyre=(tyre+1)%5; if(code==="ArrowLeft")tyre=(tyre+4)%5;render();return
  }
  if(controls)return; if (serviceTime >= 0) {
    if (code === "Escape") {
      serviceTime = -1;
      render();
    }
    return;
  }
  if (code === "KeyP" || code === "Escape") {
    if (["paused","drive"].includes(mode)) change(mode === "drive" ? "paused" : "drive");
  } else if (mode === "drive") {
    if(code==="KeyV")hudOn=!hudOn
    if(code==="KeyR")command("reset")
    if(code==="KeyN")command("neutral")
    if(code==="KeyX")command(car.gear>0?"reverse":"drive")
    if(code==="KeyL")car.limiter=!car.limiter
    if (code === "KeyC"&&car.service<0) cockpit = !cockpit;
    if (!auto && ["KeyQ", "KeyE"].includes(code))
      command(code==="KeyQ"?"down":"up");
    render();
  }
}
window.onkeydown = (e) => {
  if(controls||audioPanel||mode==="online"||mode==="quick"||mode==="circuits"||e.ctrlKey||e.metaKey||e.altKey)return
 const k=strategy&&e.code==="Enter"?"Enter":keyName(e.code)
 if(!k)return
 if(mode==="drive")e.preventDefault()
 if(!e.repeat){if(!strategy&&car.service<0&&!car.capturing){held.add(k);pressTurn(k)}action(k)}
}
window.onkeyup=e=>held.delete(keyName(e.code))
window.onblur = () => {
  held.clear();clearTouch();ticks=0;
  if (mode === "drive"&&!car.retired) change("paused");
};
window.onresize = () => game?.e.resize();
function pedal(code: string, label: string) {
  return (
    <button
      style={{transform:"scale("+prefs.size+")"}} onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        if(!strategy&&car.service<0&&!car.capturing){touch.set(e.pointerId,code);pressTurn(code)}
      }}
      onLostPointerCapture={e => touch.delete(e.pointerId)}
      onPointerCancel={e => touch.delete(e.pointerId)}
      onPointerUp={e => touch.delete(e.pointerId)}
    >
      {label}
    </button>
  );
}
const time = (t: number) =>
  Number.isFinite(t)
    ? new Date(Math.round(t * 1000)).toISOString().slice(14, 23)
    : "--:--.---";
function watchList(){
 if(!car.retired)return []
 if(net.online)return (net.frame?.cars??[]).filter(p=>p.id!==net.self?.id&&!p.retired&&!p.finish)
 return bots.map((b,i)=>({...b,id:String(i),rank:b.raceRank})).filter(b=>!b.retired&&b.lap<=laps).sort((a,b)=>a.rank-b.rank)
}
function render() {
  const menu = mode === "menu";
  const myResult=net.frame?.cars.find(v=>v.id===net.self?.id)
  const open=mode==="drive"&&!car.retired&&(net.online?!!net.frame?.cars.find(c=>c.id===net.self?.id)?.choosing:car.choosing)
  const expected=open?forecastRain(climate,net.frame?.elapsed??total):0
  const suggested=expected>.12?fitForRain(expected):car.wet?fitForRain(car.water):laps-car.lap>4?2:0
  if(open&&!strategy){tyre=suggested;fix=car.damage>.2;held.clear();clearTouch()}
  strategy=open
  const signal=net.frame?.control??director.snapshot()
  const ranked=net.frame?.cars||[]
  const list=watchList(),follow=list[watchIndex%list.length]
  const retired=mode==="drive"&&car.retired&&car.speed===0
  const finished=net.online?net.frame?.phase==="finished":bots.every(b=>b.retired||b.lap>laps)
  const name=(id:string)=>net.online?net.lobby?.players.find(p=>p.id===id)?.name:"AI "+(Number(id)+1)
  const leave=()=>{if(net.online)net.exit();else change("menu")}
  const worn=Math.max(...car.wear)
  const life=worn>0?Math.max(0,Math.floor(car.tyreMetres*(1-worn)/worn/active.length)):null
  root.render(
    retired&&watching&&follow&&!finished?<article className="watch">
    <b>LIVE · {signal.phase} · {name(follow.id)}</b><p>Lap {follow.lap} / {laps}　 {Math.round(follow.speed*3.6)} km/h</p>
    {list.map((v,i)=><div key={v.id}>P{v.rank||i+1}　{name(v.id)} · L{v.lap}</div>)}
    <button onClick={()=>{watchIndex++;render()}}>Next driver</button><button onClick={()=>{angle=(angle+1)%4;render()}}>{["Chase","Cockpit","Broadcast","Trackside"][angle]}</button>
    <button onClick={()=>{watching=false;render()}}>Results</button></article>:
    retired?<article className="panel dnf"><section><nav>APEX VELOCITY　 /　 DNF</nav><h2>Race Retired</h2>
    <strong>{net.self?.name||localStorage.driver||"Guest"}　 /　 {entry(active.id)?.name}</strong>
    <p style={{color:"#ff4659"}}>{car.failure} · Lap {car.dnfLap} · P{car.dnfRank}</p>
    <div className="row">Completed laps　{car.dnfLap-1}　 /　 Best {time(car.best)}　 /　 Race {time(car.dnfTime)}</div>
    <div className="row">{compounds[car.compound]}　{car.wear.map((w,i)=>["FL","FR","RL","RR"][i]+" "+health(w)+"%").join(" · ")}</div>
    <div className="row">Damage　 Front {Math.round(car.damage*100)}%　 Rear {Math.round(car.rear*100)}%　 Suspension {Math.round(car.suspension*100)}%　 Engine {Math.round(car.engine*100)}%</div>
    {stats&&<p>Stops {car.stops} · Contacts {car.hits} · Penalties {car.penalty}s · Floor {Math.round(car.floor*100)}% · Stop coordinates {car.x.toFixed(1)}, {car.z.toFixed(1)} m</p>}
    {finished&&<><h3>Classification</h3>{net.online?ranked.map(v=><div key={v.id}>{name(v.id)} · {v.finish?time(v.finish):"DNF"}</div>):bots.map((v,i)=>({i,t:v.retired?Infinity:v.elapsed+v.penalty})).sort((a,b)=>a.t-b.t).map(v=><div key={v.i}>AI {v.i+1} · {isFinite(v.t)?time(v.t):"DNF"}</div>)}</>}
    {!finished&&follow&&<button className="primary" onClick={()=>{watching=true;render()}}>Spectate Race</button>}
    <button onClick={()=>{stats=!stats;render()}}>View Race Statistics</button><button onClick={leave}>Main menu</button>
    {!net.online&&<button onClick={restart}>Restart Race</button>}</section></article>:
    !game&&!error?<article className="panel"><h2>APEX VELOCITY</h2>Loading garage and circuit…</article>:records?<Records back={()=>{records=false;render()}}/>:mode==="online"?<Online track={active.id} transmission={auto}/>:mode==="results"?<article className="panel"><nav>AV　 /　 SERVER RESULTS<button onClick={()=>net.exit()}>Leave room</button></nav><h2>🏁 FINISH · {laps} L</h2>{ranked.map(c=><div key={c.id} className="row">P{c.rank}　{net.lobby?.players.find(p=>p.id===c.id)?.name}　{c.finish?time(c.finish):"DNF"}</div>)}</article>:mode==="paused"&&net.online?<article className="panel"><h2>ONLINE RACE</h2><p>The race continues while this menu is open.</p><button onClick={()=>change("drive")}>Resume</button><button onClick={()=>net.exit()}>Leave room</button></article>:simulation?<article className="panel"><nav>APEX VELOCITY<button onClick={()=>{simulation=false;render()}}>Back</button></nav><button onClick={()=>{localStorage.fx=localStorage.fx==="off"?"on":"off";render()}}>Impact sparks · {localStorage.fx==="off"?"Off":"On"}</button><TimingSettings refresh={render}/><PitSettings refresh={render}/><Simulation offline value={sim} pace={botPace} adaptive={adaptive} set={save}/><p>Applies at the next race start. Online rules are set by the host.</p></article>:audioPanel?<AudioSettings back={()=>{audioPanel=false;render()}}/>:controls?<Controls back={()=>{controls=false;render()}} auto={auto} toggle={toggleAuto} locked={false}/>:loading?<article className="panel">Loading circuit and car…</article>:mode==="quick"?<Quick id={active.id} auto={auto} sim={sim} back={()=>change("menu")} start={v=>{
 gridColor=v.paint;localStorage.paint=String(gridColor);quick=v;prefs.assist=v.assist*.1;prefsPit.autoLimit=v.limiter
 localStorage.controls=JSON.stringify(prefs);localStorage.pitOptions=JSON.stringify(prefsPit)
 void runRace(v)
 }}/>:mode==="circuits"?<Circuits setup={{rules:sim,pace:botPace,adaptive,id:active.id,laps:savedLaps(),bots:bots.length||5,auto,weather:climate}} start={runRace} back={()=>change("menu")}/>:mode==="finish"?<article className="panel"><h2>{car.retired?"DNF · RETIRED":"🏁 P"+position+" / "+(bots.length+1)}</h2><strong>{entry(active.id)?.name}　 {time(total)}</strong><p>{laps} L · Best lap {time(car.best)}</p><button onClick={restart}>Restart</button><button onClick={()=>change("menu")}>Main menu</button></article>:serviceTime >= 0 ? (
      <>
        <div className="clock">
          GARAGE　 /　 WHEEL SERVICE
          <strong>{servicePose(serviceTime).phase}</strong>
        </div>
        <div className="tools">
          <button
            onClick={() => {
              serviceTime = -1;
              render();
            }}
          >
            Back
          </button>
        </div>
      </>
    ) : mode === "drive" ? (
      <>
        {(net.frame?.phase==="countdown"||lights>0)&&<div className="lights">{[1,2,3,4,5].map(i=><i key={i} style={{background:i<=6-Math.ceil((net.frame?net.frame.lights/3:lights/360)*5)?"#ff1532":"#29292e"}}/>)}<strong>{net.frame?.lights||Math.ceil(lights/120)}</strong></div>}
        <RaceBanner signal={signal} delta={car.delta}/>
        {hudOn&&!!laps&&<Tower track={active} laps={laps} rows={net.online?ranked.map(c=>({car:c,name:name(c.id)||"Guest",me:c.id===net.self?.id,color:net.lobby?.players.find(p=>p.id===c.id)?.color||0,finish:c.finish})):[car,...bots].map((c,i)=>({car:c,name:i?(quick&&i===1?"Team AI":"AI "+i):"You",me:!i,color:i?rivalPaint(i):gridColor,finish:c.lap>laps?c.elapsed+c.penalty:0}))}/>}
        {hudOn&&!strategy&&car.service<0&&<Strategy c={car} track={active} laps={laps} weather={climate} elapsed={net.frame?.elapsed??total}/>}
        {hudOn&&prefsPit.visible&&<Tyres c={car}/>}
        {car.served&&!car.cancelled&&car.lane>=0&&car.stops>0&&<div className="release">●　GO　 /　 PIT EXIT</div>}
        {car.retired&&<div className="lights">{car.failure} · Coasting</div>}
        {!!myResult?.finish&&<div className="lights">FINISH　P{myResult.rank}</div>}
        <div className="clock" hidden={!hudOn}>
        {(net.online||bots.length>0)&&<>P{position}/{net.frame?.cars.length||bots.length+1}　{net.online?net.ping+" ms · "+net.lobby?.code:"AI GRID"}<br/></>}
          {car.ghost>0?<b style={{color:"#89edff"}}>GHOST · {car.ghost.toFixed(1)} s</b>:entry(active.id)?.name}　 {climates[climate]} {quick||net.online?hours[hour]:""}<br/>LAP {car.lap}{laps?"/"+laps:""}　 •　 GATE {car.gate - 1}/8 {laps===car.lap?" · FINAL LAP":""}
          <strong>{time(car.time)}</strong>BEST　{time(Math.min(car.best,pb(active.id)))}<br/>{auto?"AUTO":"MAN"}　{Math.round(car.rpm)} RPM {car.limiter?" · LIMIT":""}{car.fuel!=null?" · "+car.fuel.toFixed(1)+" kg":""}<br/>{compounds[car.compound]} · {Math.round(100*Math.max(...car.wear))}% wear {car.penalty?" +"+car.penalty+"s":""}<br/>
          {car.blue&&<div style={{background:"#005bbd"}}>BLUE · YIELD</div>}
          {car.retired?"RETIRED":car.level&&Math.max(car.damage,car.rear,car.suspension,...car.tyres)>.1?<div style={{color:"#ffb245"}}>Wings {Math.round(car.damage*100)} / {Math.round(car.rear*100)}% · Suspension {Math.round(car.suspension*100)}% {Math.max(...car.tyres)>.65?" · TYRE · BOX":""}</div>:null}
          {car.service>=0?(car.service>=car.duration?"HOLD · TRAFFIC":(car.clearing?"Clear lane":car.work===0?"Prepare":car.work<.36?"Lift":car.work<.72?"Loosen":car.work<1.52?"Remove":car.work<2.22?"Fit":car.work<2.85?"Torque check":car.poseTime<2.85?"Repair":"Lower")+" · "+car.service.toFixed(1)+" s"):car.lane>=0?car.queue?"QUEUE · HOLD":car.cancelled?"EXIT ↖":car.served?<b style={{color:"#53ff9a"}}>GO · EXIT</b>:car.lane>car.box+1.6?"EXIT ↖":"BOX 0"+(Math.max(0,car.slot)+1)+" · "+Math.round(car.box-car.lane)+" m · "+active.pit.limit+" km/h":prefsPit.guide&&(car.request>=0||car.remaining<250)?"PIT ↗ "+Math.round(car.remaining)+" m · "+active.pit.limit+" km/h":""}<br/>{car.splits.map(t=>t.toFixed(2)).join(" / ")}
        </div>
        {active.id==='in-buddh'&&<small className="osm">© OpenStreetMap contributors · ODbL</small>}
        {strategy&&<article className="compoundPanel" aria-label="Tyre selection">
        <header>BOX {String(car.slot+1).padStart(2,'0')}　 /　 PIT SERVICE <span>LIVE　{car.choiceTime.toFixed(1)} s</span></header>
        <h2>Choose tyres</h2>
        <p>{compounds[car.compound]} fitted · {climates[climate]} · {Math.round(car.roadTemp)}°C · {Math.round(100*Math.max(0,car.water))}% wet</p>
        <div className="condition">{car.wear.map((w,i)=><span key={i}>{['FL','FR','RL','RR'][i]} <b>{health(w)}%</b></span>)}</div>
        <section>{compounds.map((t,i)=><button key={t} aria-label={t} aria-pressed={tyre===i} onClick={()=>{tyre=i;render()}}>
        <img alt="" src={'/tyre-'+i+'.png'}/><span><b>{t}</b>{prefsPit.suggest&&i===suggested&&<em>Recommended</em>}
        <small>{['Peak grip · Short life · Dry','Balanced grip · Medium life · Dry','Lower grip · Long life · Dry','High grip · Medium life · Damp','High grip · Short life · Heavy rain'][i]}</small></span>
        <i style={{color:['#ff3744','#ffda35','#fff','#37d57d','#46a1ff'][i]}}>{tyre===i?'●':'○'}</i></button>)}</section>
        <footer><label><input type="checkbox" checked={fix} disabled={!car.damage} onChange={()=>{fix=!fix;render()}}/> Repair wing · {Math.round(car.damage*100)}% damage</label><b>{fix?11.8:7.8} s</b></footer>
        <div><button onClick={()=>box(-1)}>Cancel</button><button onClick={()=>box(tyre)}>Confirm Tyre Selection</button></div></article>}
        <div className="tools">
          <button aria-label="Camera" onClick={() => action("KeyC")}>
            {cockpit ? "CHASE" : "COCKPIT"}
          </button>
          <button onClick={() => change("paused")}>Ⅱ</button>
        </div>
        <svg style={{display:hudOn?"":"none"}} viewBox={active.view}>
          <polygon
            points={active.points}
            fill="none"
            stroke="white"
            strokeWidth={active.span*.014}
          />
          <Route id={active.id} size={active.span} slot={car.slot}/>
          {signal.safety&&<circle cx={signal.safety.x} cy={-signal.safety.z} r={active.span*.027} fill="#ffab00"/>}
          {rivals.map(p=><circle key={p.id} cx={p.x} cy={-p.z} r={active.span*.03} fill={paints[p.color]} stroke="white" strokeWidth={active.span*.005}/>)}
          <circle
            cx={car.x}
            cy={-car.z}
            r={active.span*.046}
            fill="#ff2037"
            stroke="white"
            strokeWidth={active.span*.009}
          />
        </svg>
        <div
          className="speed"
          style={{ visibility: cockpit||!hudOn ? "hidden" : "visible" }}
        >
          <i style={{background:car.rpm>13500?"#0c8":"#df1431"}}>{gearText(car.gear)}</i>
          <b>{Math.round(car.speed * 3.6)}</b> KM/H
          <div style={{ width: car.rpm / 150 + "%" }} />
        </div>
        <div className="touch" style={{opacity:prefs.opacity,bottom:"max(env(safe-area-inset-bottom),"+prefs.margin+"%)"}}>
          {prefs.wheel?<Wheel/>:<>{pedal("ArrowLeft", "<")}{pedal("ArrowRight", ">")}</>}
          <span />
          {pedal("ArrowDown", "Brake")}
          {pedal("ArrowUp", "GAS")}
        </div>
        <div className="driveExtras">{pedal("KeyO","ERS")}{car.impactWindow>0&&car.speed<2&&car.recoveryMode!==2&&<button onPointerDown={()=>action("KeyR")}>Reset</button>}<button onPointerDown={()=>action("KeyX")}>{car.gear<=0?"D":"R"}</button><button onPointerDown={()=>action("KeyN")}>N</button><button onPointerDown={()=>action("KeyL")}>L</button></div>
        {!auto && (
          <div className="shift">
            <button onPointerDown={() => action("KeyQ")}>−</button>
            <button onPointerDown={() => action("KeyE")}>＋</button>
          </div>
        )}
      </>
    ) : menu&&!settings&&!error&&game ? <Home circuitId={active.id} backend={game.backend} paint={gridColor} auto={auto} track={entry(active.id)?.name||active.id} best={time(pb(active.id))}
      save={n=>{localStorage.paint=String(n);gridColor=n;render()}}
      actions={{quick:()=>change("quick"),circuits:()=>change("circuits"),online:()=>change("online"),
      trial:()=>{laps=0;bots=[];restart()},records:()=>{records=true;render()},drill:()=>{serviceTime=0;render()},
      settings:()=>{settings=true;render()},toggle:toggleAuto}}/> : (
      <main className={menu ? "" : "pause"}>
        <header>
          <em>///</em> APEX VELOCITY <small>{game?.backend}</small>
        </header>
        <section>
          {settings ? (
            <>
              <h2>SETTINGS</h2><button onClick={()=>{audioPanel=true;render()}}>Audio settings</button>{menu&&<button onClick={()=>{simulation=true;render()}}>Race simulation</button>}<button onClick={()=>{controls=true;render()}}>Driving controls</button>
              <button
                onClick={() => {
                  climate = (climate + 1) % 4;hour=climate===1||climate===3?climate:0;
                  render();
                }}
              >
                Conditions {climates[climate]}
              </button>
              <button
                onClick={() => {
                  quality = (quality + 1) % presets.length;
                  localStorage.setItem('avGraphics',presets[quality]);
                  game.quality(quality);
                  render();
                }}
              >
                Graphics　{presets[quality]}
              </button>
              <button
                onClick={() => {
                  toggleAuto();
                  render();
                }}
              >
                Gears　{auto ? "Automatic" : "Manual"}
              </button>
              <p>
                W / S　Accelerate / brake　 ·　 A / D　Steer
                <br />Q / E　Manual shifts　 ·　 C　Camera　 ·　 P　Pause
              </p>
              <button
                onClick={() => {
                  settings = false;
                  render();
                }}
              >
                Back
              </button>
            </>
          ) : (
            <>
              <h2>{menu?'APEX VELOCITY':'PAUSED'}</h2>
              {error ? <p role="alert">{error}</p> : (
                <>
                  <button className="primary" onClick={()=>change("drive")}>Resume　 ›</button>
                  {!menu && <button onClick={restart}>Restart</button>}
                  <button
                    disabled={!game}
                    onClick={() => {
                      settings = true;
                      render();
                    }}
                  >
                    Settings
                  </button>
                  {!menu && (
                    <button onClick={() => change("menu")}>Main menu</button>
                  )}
                </>
              )}
            </>
          )}
        </section>
        <footer>
          AV–01　 /　 FORMULA　{" "}
          {document.fullscreenEnabled && (
            <button
              onClick={() =>
                document.fullscreenElement
                  ? document.exitFullscreen()
                  : document.documentElement.requestFullscreen()
              }
            >
              Fullscreen
            </button>
          )}
        </footer>
      </main>
    ),
  );
}
async function runRace(input:Setup){
 const session=createSession(input,quick),v=session.config
 gridStart=session.position
 loading=true;render()
 await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))
 bots=Array.from({length:v.bots||0},()=>new Car(active));save(v.rules,v.pace??.7,v.adaptive); laps=v.laps;auto=v.auto;climate=session.weather;hour=session.hour;localStorage.gears=auto?"auto":"manual"
 if(active.id!==v.id){loading=true;render();try{await switchTrack(v.id)}catch{loading=false;error="Circuit loading failed. Reload to retry.";change("menu");return}}
 loading=false;restart()
}
async function switchTrack(id:string){
 const layout=await loadCircuit(id)
 game.e.stopRenderLoop();game.e.dispose()
 const fresh=document.createElement('canvas');canvas.replaceWith(fresh);canvas=fresh
 active=layout;car=new Car(active)
 await boot()
}
function boot(){return create(canvas,active)
  .then((g) => {
    game = g;
    g.quality(quality);
    render();
    let last = performance.now(),
      hud = 0;
    const key = (a: string, b: string) => held.has(a) || held.has(b)
    const down=(code:string)=>Number([...touch.values()].includes(code))
    g.e.runRenderLoop(() => {
      const now = performance.now();
      const pad=sample(),buttons=new Set(Object.entries(prefs.buttons).filter(([,i])=>pad.pad?.buttons[i]?.pressed).map(([k])=>k))
      for(const k of buttons)if(!padDown.has(k))action(k)
      padDown=buttons
      if (mode === "drive") {
        acc += Math.min(0.25, (now - last) / 1000);
        while (acc >= dt) {
          if(resetSerial!==car.resets){resetSerial=car.resets;ticks=0;held.delete('KeyA');held.delete('KeyD');held.delete('ArrowLeft');held.delete('ArrowRight');clearTouch()}
          car.maxLock=prefs.maxLock;car.ackermann=prefs.ackermann;car.steeringRatio=prefs.steeringRatio
          car.turnRate=prefs.turnRate;car.centerRate=prefs.centerRate;car.speedCurve=prefs.speedCurve
          const digital=+key('KeyD','ArrowRight')- +key('KeyA','ArrowLeft')
          const mobile=(down('ArrowRight')-down('ArrowLeft')+wheelAxis)*prefs.touchGain
          const both=(key('KeyA','ArrowLeft')||down('ArrowLeft'))&&(key('KeyD','ArrowRight')||down('ArrowRight'))
          if(both||lights||car.service>=0||car.capturing||car.choosing)ticks=0
          const axis=both?0:digital||mobile||(ticks?tap:0)||pad.axis*prefs.padGain||(prefs.tilt?tiltAxis*prefs.tiltGain:0)
          if(ticks)ticks--
          rawAxis=axis
          const steer=Math.max(-1,Math.min(1,axis*prefs.sensitivity*(1-prefs.assist*Math.min(1,car.speed/55))))
          assistDelta=steer-Math.max(-1,Math.min(1,axis*prefs.sensitivity))
          const [gas,brake]=[
            Math.max(+key("KeyW", "ArrowUp"),pad.throttle,down("ArrowUp"))*prefs.gas,
            Math.max(+key("KeyS", "ArrowDown"),pad.brake,down("ArrowDown"))*prefs.brake]
          car.boost=!strategy&&(held.has("KeyO")||buttons.has("KeyO")||!!down("KeyO"))
          if(net.online){
            if(!car.retired&&net.frame?.phase==="race"&&net.frame.control.phase!=="Red · Hold"&&!net.frame.cars.find(v=>v.id===net.self?.id)?.finish){
             if(now-lastInput>=30||net.cmd){net.send('input',{boost:car.boost,maxLock:prefs.maxLock,ackermann:prefs.ackermann,turnRate:prefs.turnRate,centerRate:prefs.centerRate,speedCurve:prefs.speedCurve,autoLimit:prefsPit.autoLimit,steer,gas,brake,cmd:net.cmd,limiter:car.limiter});net.cmd='';lastInput=now}
             car.step(steer,gas,brake,auto)
            }
            acc-=dt;continue
          }
          if(lights>0){lights--;acc-=dt;continue}
          if(laps)car.started=true
          const field=[car,...bots.filter(b=>b.lap<=laps)]
          const running=field.filter(c=>!c.retired).sort((a,b)=>((b.lap-a.lap)*active.N+b.index-a.index)-(b.gate===1&&b.index>active.N*.75?active.N:0)+(a.gate===1&&a.index>active.N*.75?active.N:0))
          const finished=bots.length+1-field.length
          running.forEach((c,i)=>{c.elapsed=total;c.raceRank=i+1+finished})
          if(climate===7){
            const {rain,cloud}=atmosphere(7,total)
            if(car.forecast<0||Math.floor(total)!==Math.floor(total-dt))car.forecast=forecastRain(7,total)
            for(const c of field){roadWeather(c,rain,hour,cloud);c.forecast=car.forecast}
          }
          traffic(field)
          if(laps)director.update(field,active,sim);else recover(car,active,field)
          if(director.suspended){acc-=dt;continue}
          car.step(steer,gas,brake,auto)
          if(car.started)for(const bot of bots)if(bot.retired)bot.coast();else if(bot.lap<=laps)pilot(bot,active,botPace,field,field.indexOf(bot),director.restricted,sim.aggression,laps)
          if(car.started)total+=dt
          if(Number.isFinite(car.best)&&car.best<pb(active.id))localStorage.setItem('best:'+active.id,String(car.best))
          if(laps&&car.lap>laps&&!car.retired){position=1+bots.filter(b=>b.lap>laps).length;
          if(adaptive&&bots.length&&!car.retired)save(sim,Math.max(0,Math.min(1.1,botPace+(position===1?.05:position>bots.length/2+1?-.05:0))),true)
          total+=car.penalty;change("finish");break}
          acc -= dt;
        }
        if(!net.online&&bots.length&&mode==="drive"){
          rivals=localGrid.filter(b=>!b.removed&&b.lap<=laps)
          const progress=(b:Car)=>(b.lap-1)*active.N+b.index-(b.gate===1&&b.index>active.N*.75?active.N:0)
          position=1+bots.filter(b=>!b.retired&&progress(b)>progress(car)).length
        }

        if(contacts!==car.hits){contacts=car.hits;if(contacts)impactSound(car.impact,(car.contactX-car.x)*Math.cos(car.heading)-(car.contactZ-car.z)*Math.sin(car.heading));if(prefs.rumble&&contacts)pad.pad?.vibrationActuator?.playEffect("dual-rumble",{duration:120,strongMagnitude:.7,weakMagnitude:.4}).catch(()=>{})}
        if (now - hud > 35) {
          render();
          diagnose();hud = now;
        }
      }
      if (serviceTime >= 0) {
        const priorPhase = servicePose(serviceTime).phase;
        serviceTime += Math.min(0.12, (now - last) / 1000);
        if (serviceTime > 6) serviceTime = 0;
        if (priorPhase !== servicePose(serviceTime).phase) render();
      }
      last = now;
      g.incident(mode==="drive"||mode==="paused"?(net.frame?.control??director.snapshot()):null,car)
      const list=watching&&car.retired?watchList():[]
      const target=list[watchIndex%list.length]
      const viewer=target?Object.assign(new Car(active),target):car
      if(target)g.grid(rivals.filter(r=>r.id!==target.id),rivals.find(r=>r.id===target.id)?.color??0,viewer)
      else g.grid(mode==='drive'||mode==='paused'?rivals:[],studio.open?studio.paint:net.self?.color??gridColor,viewer)
      soundFrame(viewer,rivals,mode,cockpit,net.frame?.control.phase??director.phase,laps,net.frame?.phase==='countdown'||lights>0,prefsPit.camera)
      g.draw(viewer, mode === "menu"||mode==="quick"||mode==="circuits"||mode==="online", target?angle===1:cockpit, climate, Math.min(5, serviceTime),held.has("KeyB")||padDown.has("KeyB"),prefsPit.camera,target?angle:0,prefsPit.guide,hour,net.frame?.elapsed??total,studio.open?studio:undefined);
    });
  })
}
net.onChange=()=>{if(net.pending&&net.lobby&&!net.room)mode='online';render()}
net.onExit=()=>{watching=stats=false;rivals=[];bots=[];auto=localStorage.gears!=="manual";car=new Car(active);netTarget='';change("menu")}
let switching=Promise.resolve()
net.onConfig=async lobby=>{
 // Claim a reserved seat before loading GPU resources. Snapshots stay
 // buffered in net.frame until the scene and its asset version are ready.
 if(!game){
   await initialScene
   if(net.lobby!==lobby)return
 }
 sessionStorage.setItem('lastRoomCircuit',lobby.config.id)
 const v=lobby.config
 laps=v.laps;climate=v.weather;hour=v.hour??0;auto=net.self?.auto??auto
 if(netTarget!==v.id){
  netTarget=v.id;net.loaded=''
  switching=switching.catch(()=>{}).then(async()=>{
   if(active.id!==v.id)await switchTrack(v.id)
   if(entry(v.id)?.version!==lobby.asset)throw Error('Version mismatch')
   if(netTarget===v.id){net.loaded=lobby.asset;render();if(net.frame)net.onFrame(net.frame)}
  })
 }
 await switching
}
net.onFrame=(frame:Snapshot)=>{
 if(!net.loaded||!net.self)return
 const mine=frame.cars.find(v=>v.id===net.self?.id)
 if(!mine)return
 const was=mode==='drive'||mode==='paused'
 if(!was&&mode!=='results')change('drive')
 const x=car.x,z=car.z
 Object.assign(car,mine,{best:mine.best||Infinity})
 if(!mine.retired&&car.lane<0&&was&&frame.phase==='race'&&Math.hypot(x-car.x,z-car.z)<3){car.x+=(x-car.x)*.42;car.z+=(z-car.z)*.42}
 position=mine.rank
 rivals=frame.cars.filter(p=>p.id!==mine.id&&!p.removed).map(p=>({...p,color:net.lobby!.players.find(d=>d.id===p.id)?.color||0}))
 if(frame.phase==='finished'&&!mine.retired)change('results')
}
render()
async function startClient(){
 const token=sessionStorage.reconnect
 if(invited)mode='online'
 if(token){
   void net.join({},'',token)
   // Avoid building and immediately discarding the default 3D scene.
   const id=sessionStorage.getItem('lastRoomCircuit')
   if(id&&id!==active.id&&entry(id)){
     try{
       active=await loadCircuit(id)
       car=new Car(active)
     }catch{ /* Normal lobby configuration retries the authoritative circuit. */ }
   }
 }
 await boot()
}
const initialScene=startClient()
initialScene.catch((e) => {
    console.error(e);
    error =
      "Unable to load the circuit. Enable hardware acceleration and WebGL 2 or WebGPU, then reload.";
    render();
  });
