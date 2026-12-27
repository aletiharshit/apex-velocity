import { servicePose } from "../../packages/game-engine/service.ts";
import { createRoot } from "react-dom/client";
import { create } from "../../packages/game-engine/scene.ts";
import { Car, dt } from "../../packages/vehicle-physics/index.ts";
import { ridge } from "../../packages/track-system/index.ts";
import "./style.css";
import "./panels.css"
import {Circuits,pb,type Setup} from "./Circuits"
import {entry,loadCircuit} from "../../packages/track-system/catalog.ts"
let active=ridge,laps=0,loading=false
let total=0

const root = createRoot(document.querySelector("#root")!);
let canvas = document.createElement("canvas");
document.body.prepend(canvas);
const climates = ["Day", "Sunset", "Heavy rain", "Night"];
const presets = ["Low", "Medium", "High", "Ultra", "Cinematic"];
let climate = 0;
let serviceTime = -1;
let game: Awaited<ReturnType<typeof create>>,
  car = new Car(),
  mode = "menu",
  settings = false,
  cockpit = false,
  auto = localStorage.gears!=="manual",
  quality = matchMedia("(pointer:coarse)").matches ? 0 : 2,
  error = "",
  acc = 0;
const held = new Set<string>();
const change = (next: string) => {
  mode = next;
  held.clear();
  settings = false;
  acc = 0;
  render();
};
function restart() {
  car = new Car(active);total=0;
  localStorage.recent=JSON.stringify([active.id,...JSON.parse(localStorage.recent||'[]').filter((id:string)=>id!==active.id)].slice(0,6))
  change("drive");
}
function action(code: string) {
  if (serviceTime >= 0) {
    if (code === "Escape") {
      serviceTime = -1;
      render();
    }
    return;
  }
  if (code === "KeyP" || code === "Escape") {
    if (["paused","drive"].includes(mode)) change(mode === "drive" ? "paused" : "drive");
  } else if (mode === "drive") {
    if (code === "KeyC") cockpit = !cockpit;
    if (!auto && ["KeyQ", "KeyE"].includes(code))
      car.shift(code === "KeyQ" ? -1 : 1);
    render();
  }
}
window.onkeydown = (e) => {
  if(mode==="circuits")return; if (e.code.startsWith("Arrow")) e.preventDefault();
  if (!e.repeat) {
    held.add(e.code);
    action(e.code);
  }
};
window.onkeyup = (e) => held.delete(e.code);
window.onblur = () => {
  held.clear();
  if (mode === "drive") change("paused");
};
window.onresize = () => game?.e.resize();
function pedal(code: string, label: string) {
  return (
    <button
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        held.add(code);
      }}
      onLostPointerCapture={() => held.delete(code)}
      onPointerCancel={() => held.delete(code)}
      onPointerUp={() => held.delete(code)}
    >
      {label}
    </button>
  );
}
const time = (t: number) =>
  Number.isFinite(t)
    ? new Date(Math.round(t * 1000)).toISOString().slice(14, 23)
    : "--:--.---";
function render() {
  const menu = mode === "menu";
  root.render(
    loading?<article className="panel">Loading circuit and car…</article>:mode==="circuits"?<Circuits setup={{id:active.id,laps,auto,weather:climate}} start={runRace} back={()=>change("menu")}/>:mode==="finish"?<article className="panel"><h2>FINISH</h2><strong>{entry(active.id)?.name}　 {time(total)}</strong><p>Best lap {time(car.best)}</p><button onClick={restart}>Restart</button><button onClick={()=>change("menu")}>Main menu</button></article>:serviceTime >= 0 ? (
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
        <div className="clock">
          LAP {car.lap}{laps?"/"+laps:""}　 •　 GATE {car.gate - 1}/8
          <strong>{time(car.time)}</strong>BEST　{time(car.best)}
        </div>
        <div className="tools">
          <button aria-label="Camera" onClick={() => action("KeyC")}>
            {cockpit ? "CHASE" : "COCKPIT"}
          </button>
          <button onClick={() => change("paused")}>Ⅱ</button>
        </div>
        <svg viewBox={active.view}>
          <polygon
            points={active.points}
            fill="none"
            stroke="white"
            strokeWidth={active.span*.024}
          />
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
          style={{ visibility: cockpit ? "hidden" : "visible" }}
        >
          <i>{car.gear}</i>
          <b>{Math.round(car.speed * 3.6)}</b> KM/H
          <div style={{ width: car.rpm / 150 + "%" }} />
        </div>
        <div className="touch">
          {pedal("ArrowLeft", "<")}
          {pedal("ArrowRight", ">")}
          <span />
          {pedal("ArrowDown", "Brake")}
          {pedal("ArrowUp", "GAS")}
        </div>
        {!auto && (
          <div className="shift">
            <button onClick={() => action("KeyQ")}>−</button>
            <button onClick={() => action("KeyE")}>＋</button>
          </div>
        )}
      </>
    ) : (
      <main className={menu ? "" : "pause"}>
        <header>
          <em>///</em> APEX VELOCITY <small>{game?.backend}</small>
        </header>
        <section>
          {settings ? (
            <>
              <h2>SETTINGS</h2>
              <button
                onClick={() => {
                  climate = (climate + 1) % 4;
                  render();
                }}
              >
                Conditions {climates[climate]}
              </button>
              <button
                onClick={() => {
                  quality = (quality + 1) % presets.length;
                  game.quality(quality);
                  render();
                }}
              >
                Graphics　{presets[quality]}
              </button>
              <button
                onClick={() => {
                  auto = !auto;localStorage.gears=auto?"auto":"manual";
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
              {menu ? (
                <>
                  <h1>
                    APEX
                    <br />
                    <em>VELOCITY</em>
                  </h1>
                  <label>Beyond the Limit.</label>
                  <p>
                    {entry(active.id)?.name.toUpperCase()}　 /　 {(active.length / 1000).toFixed(2)} KM　 /　
                    {climates[climate].toUpperCase()}
                  </p>
                </>
              ) : (
                <h2>PAUSED</h2>
              )}
              {error ? (
                <p role="alert">{error}</p>
              ) : (
                <>
                  <button
                    className="primary"
                    disabled={!game}
                    onClick={menu ? ()=>{laps=0;restart()} : () => change("drive")}
                  >
                    {!game
                      ? "Preparing circuit…"
                      : menu
                        ? "Start time trial　 ›"
                        : "Resume　 ›"}
                  </button>
                  {menu&&<button disabled={!game} onClick={()=>change("circuits")}>Circuits</button>}
                  {menu && (
                    <button
                      disabled={!game}
                      onClick={() => {
                        serviceTime = 0;
                        render();
                      }}
                    >
                      Crew drill
                    </button>
                  )}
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
async function runRace(v:Setup){
 laps=v.laps;auto=v.auto;climate=v.weather;localStorage.gears=auto?"auto":"manual"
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
    const key = (a: string, b: string) => held.has(a) || held.has(b);
    g.e.runRenderLoop(() => {
      const now = performance.now();
      if (mode === "drive") {
        acc += Math.min(0.25, (now - last) / 1000);
        while (acc >= dt) {
          car.step(
            +key("KeyD", "ArrowRight") - +key("KeyA", "ArrowLeft"),
            key("KeyW", "ArrowUp"),
            key("KeyS", "ArrowDown"),
            auto,
          );
          if(car.started)total+=dt
          if(car.best<pb(active.id))localStorage.setItem('best:'+active.id,String(car.best))
          if(laps&&car.lap>laps){change("finish");break}
          acc -= dt;
        }
        if (now - hud > 35) {
          render();
          hud = now;
        }
      }
      if (serviceTime >= 0) {
        const priorPhase = servicePose(serviceTime).phase;
        serviceTime += Math.min(0.12, (now - last) / 1000);
        if (serviceTime > 6) serviceTime = 0;
        if (priorPhase !== servicePose(serviceTime).phase) render();
      }
      last = now;
      g.draw(car, mode === "menu"||mode==="circuits", cockpit, climate, Math.min(5, serviceTime));
    });
  })
}
render()
boot().catch((e) => {
    console.error(e);
    error =
      "Unable to load the circuit. Enable hardware acceleration and WebGL 2 or WebGPU, then reload.";
    render();
  });
