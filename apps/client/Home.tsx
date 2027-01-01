import {SetupEditor} from './Engineering'
import { useState, useEffect, useRef } from "react";
import { teams, finishes, teamOf } from "./session";
import { paints } from "../../packages/networking/protocol.ts";
import "./home.css";

export const studio = { open: false, angle: 1, zoom: 1, paint: 0 };
type Actions = {
  quick: () => void;
  trial: () => void;
  circuits: () => void;
  online: () => void;
  records: () => void;
  drill: () => void;
  settings: () => void;
  toggle: () => void;
};
export function Home({
  actions: a,
  backend,
  paint,
  save,
  track,circuitId,
  best,
  auto,
}: {
  actions: Actions;
  backend: string;
  paint: number;
  save: (n: number) => void;
  track: string;
  circuitId:string;
  best: string;
  auto: boolean;
}) {
  const dragX = useRef(0);
  const [page, show] = useState("home"),
    [color, pick] = useState(paint),
    [driver, name] = useState(localStorage.driver || "Guest");
  useEffect(
    () => () => {
      studio.open = false;
    },
    [],
  );
  function back() {
    studio.open = false;
    show("home");
    name(localStorage.driver || "Guest");
  }
  if (page === "garage")
    return (
      <div className="paddock showroom">
        <div
          className="orbitPad"
          onPointerDown={(e) => {
            dragX.current = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              studio.angle += (e.clientX - dragX.current) * 0.009;
              dragX.current = e.clientX;
            }
          }}
        >
          AV–01　 /　 {teams[teamOf(color)]}　 ·　 {finishes[color]}
        </div>
        <div className="rack"><SetupEditor id={circuitId} name={track}/>
          <div>
            Drag to rotate　 /　 Zoom{" "}
            <input
              aria-label="Zoom"
              type="range"
              min="80"
              max="130"
              defaultValue="100"
              onChange={(e) => (studio.zoom = +e.target.value / 100)}
            />
          </div>
          <div>
            {paints.map((c, i) => (
              <button
                key={c}
                aria-label={teams[teamOf(i)] + " " + finishes[i]}
                title={finishes[i]}
                style={{ background: c }}
                aria-pressed={color === i}
                onClick={() => {
                  studio.paint = i;
                  pick(i);
                }}
              />
            ))}
          </div>
          <div>
            <button onClick={back}>Back</button>{" "}
            <button
              className="launch"
              onClick={() => {
                save(color);
                back();
              }}
            >
              Save livery
            </button>
          </div>
        </div>
      </div>
    );
  return (
    <div className="paddock">
      <div className="pitNav">
        <div className="marque">
          APEX <i>VELOCITY</i>
        </div>
        <div className="strap">
          Beyond the Limit.　 <small>{backend}</small>
        </div>
        {page === "profile" ? (
          <>
            <h2>Player Profile</h2>
            <label>
              Local driver name
              <input
                onKeyDown={(e) => e.stopPropagation()}
                value={driver}
                maxLength={16}
                onChange={(e) => name(e.target.value)}
              />
            </label>
            <p>
              {track} · Personal best {best}
            </p>
            <button onClick={back}>Back</button>{" "}
            <button
              className="launch"
              onClick={() => {
                localStorage.driver = driver.trim() || "Guest";
                back();
              }}
            >
              Save profile
            </button>
          </>
        ) : (
          <>
            <button className="launch startGrid" onClick={a.quick}>
              Quick Race <span aria-hidden="true">›</span>
            </button>
            <div className="pitLinks">
              <button onClick={a.online}>Multiplayer</button>
              <button onClick={a.trial}>Start time trial</button>
              <button onClick={a.circuits}>Circuits</button>
              <button onClick={a.records}>Leaderboards</button>
              <button
                onClick={() => {
                  pick(paint);
                  Object.assign(studio, {
                    open: true,
                    paint,
                    angle: 1,
                    zoom: 1,
                  });
                  show("garage");
                }}
              >
                Garage
              </button>
              <button onClick={a.drill}>Crew drill</button>
              <button onClick={() => show("profile")}>Player Profile</button>
              <button onClick={a.settings}>Settings</button>
            </div>
            <div className="spec">
              {track}
              <br />
              <b style={{ borderColor: paints[paint] }}>
                {teams[teamOf(paint)]}
              </b>{" "}
              · AV–01 {finishes[paint]}
            </div>
            <div className="pitLinks">
              <button aria-label="Transmission" onClick={a.toggle}>
                {auto ? "Automatic" : "Manual sequential"}
              </button>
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
            </div>
          </>
        )}
      </div>
    </div>
  );
}
