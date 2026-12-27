import { servicePose } from "../../packages/game-engine/service.ts";
import { createRoot } from "react-dom/client";
import { create } from "../../packages/game-engine/scene.ts";
import { Car, dt } from "../../packages/vehicle-physics/index.ts";
import { road, length } from "../../packages/track-system/index.ts";
import "./style.css";
const root = createRoot(document.querySelector("#root")!);
const canvas = document.createElement("canvas");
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
  auto = true,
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
  car = new Car();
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
    if (mode !== "menu") change(mode === "drive" ? "paused" : "drive");
  } else if (mode === "drive") {
    if (code === "KeyC") cockpit = !cockpit;
    if (!auto && ["KeyQ", "KeyE"].includes(code))
      car.shift(code === "KeyQ" ? -1 : 1);
    render();
  }
}
window.onkeydown = (e) => {
  if (e.code.startsWith("Arrow")) e.preventDefault();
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
const points = road.map((p) => p.x + "," + -p.z).join(" ");
function render() {
  const menu = mode === "menu";
  root.render(
    serviceTime >= 0 ? (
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
          LAP {car.lap}　 •　 GATE {car.gate - 1}/8
          <strong>{time(car.time)}</strong>BEST　{time(car.best)}
        </div>
        <div className="tools">
          <button aria-label="Camera" onClick={() => action("KeyC")}>
            {cockpit ? "CHASE" : "COCKPIT"}
          </button>
          <button onClick={() => change("paused")}>Ⅱ</button>
        </div>
        <svg viewBox="-50 -300 350 610">
          <polygon
            points={points}
            fill="none"
            stroke="white"
            strokeWidth="13"
          />
          <circle
            cx={car.x}
            cy={-car.z}
            r="22"
            fill="#ff2037"
            stroke="white"
            strokeWidth="6"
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
                  auto = !auto;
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
                    RIDGE CIRCUIT　 /　 {(length / 1000).toFixed(2)} KM　 /　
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
                    onClick={menu ? restart : () => change("drive")}
                  >
                    {!game
                      ? "Preparing circuit…"
                      : menu
                        ? "Start time trial　 ›"
                        : "Resume　 ›"}
                  </button>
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
render();
create(canvas)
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
      g.draw(car, mode === "menu", cockpit, climate, Math.min(5, serviceTime));
    });
  })
  .catch((e) => {
    console.error(e);
    error =
      "Unable to load the circuit. Enable hardware acceleration and WebGL 2 or WebGPU, then reload.";
    render();
  });
