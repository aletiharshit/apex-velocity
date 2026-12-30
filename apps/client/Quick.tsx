import { useState } from "react";
import { catalog, entry } from "../../packages/track-system/catalog.ts";
import {
  rules,
  standard,
  type Rules,
} from "../../packages/vehicle-physics/control.ts";
import {
  atmosphere,
  fitForRain,
  forecasts,
  hours,
  skies,
  weatherIcons,
} from "../../packages/vehicle-physics/environment.ts";
import { bands } from "../../packages/vehicle-physics/tyres.ts";
import { MapLine, type Setup } from "./Circuits";
import { Distance, grandPrix, savedLaps } from "./Distance";
import { prefs } from "./Controls";
import { prefsPit } from "./Tyres";
import "./quick.css";

const tyres = ["Soft", "Medium", "Hard", "Intermediate", "Full Wet"];
export const difficulty = [
  "Beginner",
  "Amateur",
  "Professional",
  "Expert",
  "Legendary",
];
export const pace = [0, 0.3, 0.7, 0.9, 1.1];
const positions = [
  "Pole Position",
  "Middle of Grid",
  "Last Position",
  "Random Position",
  "Custom Position",
];
const key = "av.quick.v1";
export type RaceConfig = Setup & {
  bots: number;
  hour: number;
  grid: number;
  custom: number;
  compound: number;
  skill: number;
  assist: number;
  limiter: boolean;
  distance: string;
};
function defaults(): RaceConfig {
  return {
    id: "ridge",
    laps: 5,
    bots: 19,
    weather: 0,
    hour: 0,
    grid: 0,
    custom: 1,
    compound: 1,
    skill: 2,
    auto: true,
    rules: standard,
    adaptive: false,
    assist: 0,
    limiter: false,
    distance: "",
  };
}
function validate(v: Partial<RaceConfig>): RaceConfig {
  const d = defaults();
  const num = (n: unknown, max: number, base = 0, min = 0) =>
    typeof n === "number" && Number.isInteger(n) && n >= min && n <= max
      ? n
      : base;
  const id = catalog.find((c) => c.id === v.id)?.id ?? d.id;
  const bots = num(v.bots, 19, 19);
  const distance =
    v.distance === "gp" || v.distance === "custom" ? v.distance : "";
  const skill = num(v.skill, 4, 2);
  return {
    ...d,
    id,
    bots,
    skill,
    pace: pace[skill],
    distance,
    laps: distance === "gp" ? grandPrix[id] : num(v.laps, 100, 5, 1),
    weather: forecasts.includes(v.weather ?? -1) ? v.weather! : 0,
    hour: num(v.hour, 3),
    grid: num(v.grid, 4),
    custom: num(v.custom, bots + 1, 1, 1),
    compound: num(v.compound, 4, 1),
    auto: v.auto !== false,
    rules: rules(v.rules),
    assist: num(v.assist, 3),
    limiter: v.limiter === true,
  };
}
export function startPosition(v: RaceConfig) {
  if (v.grid === 3) return 1 + Math.floor(Math.random() * (v.bots + 1));
  return [1, Math.ceil((v.bots + 1) / 2), v.bots + 1, 1, v.custom][v.grid];
}
function load(id: string, auto: boolean, sim: Rules) {
  let stored: Partial<RaceConfig> = {};
  try {
    stored = JSON.parse(localStorage.getItem(key) || "{}") || {};
  } catch {}
  return validate({
    id,
    laps: savedLaps(),
    ...stored,
    auto,
    rules: sim,
    assist: Math.round(prefs.assist * 10),
    limiter: prefsPit.autoLimit,
  });
}
export function Environment({
  weather,
  hour,
  set,
}: {
  weather: number;
  hour: number;
  set: (weather: number, hour: number) => void;
}) {
  return (
    <>
      <label>
        Weather
        <select
          aria-label="Weather"
          value={weather}
          onChange={(e) => set(+e.target.value, hour)}
        >
          {forecasts.map((i) => (
            <option key={i} value={i}>
              {weatherIcons[i]}　{skies[i]}
            </option>
          ))}
        </select>
      </label>
      <label>
        Time of Day
        <select value={hour} onChange={(e) => set(weather, +e.target.value)}>
          {[2, 0, 1, 3].map((i) => (
            <option value={i} key={i}>
              {hours[i]}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
export function Quick({
  id,
  auto,
  sim,
  back,
  start,
}: {
  id: string;
  auto: boolean;
  sim: Rules;
  back: () => void;
  start: (v: RaceConfig) => void;
}) {
  const [v, set] = useState(() => load(id, auto, sim));
  const [bad, invalid] = useState(false);
  const [revision, reset] = useState(0);
  const patch = (p: Partial<RaceConfig>) => set((old) => ({ ...old, ...p }));
  const rule = (p: Partial<Rules>) => patch({ rules: { ...v.rules, ...p } });
  const c = entry(v.id)!;
  const rec = fitForRain(atmosphere(v.weather, 0).rain);
  const range = (length: number, from = 0) =>
    Array.from({ length }, (_, i) => String(i + from));
  function select(
    name: string,
    list: string[],
    index: number,
    change: (i: number) => void,
  ) {
    return (
      <label>
        {name}
        <select
          aria-label={name}
          value={index}
          onChange={(e) => change(+e.target.value)}
        >
          {list.map((item, i) => (
            <option key={i} value={i}>
              {item}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const toggle = (title: string, on: boolean, change: () => void) => (
    <button type="button" aria-pressed={on} onClick={change}>
      {title} <b>{on ? "On" : "Off"}</b>
    </button>
  );
  const submit = () => {
    if (bad) return;
    const config = validate(v);
    localStorage.setItem(key, JSON.stringify(config));
    localStorage.raceLaps = String(config.laps);
    start(config);
  };
  return (
    <article className="panel quick">
      <nav>
        <button onClick={back}>Back</button>
        <b>AV　 /　 QUICK RACE</b>
        <button
          onClick={() => {
            set(defaults());
            invalid(false);
            reset(revision + 1);
          }}
        >
          Restore Defaults
        </button>
      </nav>
      <h2>Race Configuration</h2>
      <div className="quickLayout">
        <aside>
          <img src={"/previews/" + c.id + ".jpg"} alt={c.name + " grid"} />
          <div>
            <strong>{c.name}</strong>
            <p>
              {c.country}　 /　 {(c.metres / 1000).toFixed(3)} km　 /　{" "}
              {c.turns} turns
            </p>
          </div>
          <MapLine c={c} />
        </aside>
        <div className="quickForm">
          <section>
            <h3>01　Circuit and Race Distance</h3>
            <label className="wide">
              Circuit
              <select
                aria-label="Circuit"
                value={c.id}
                onChange={(e) => {
                  const id = e.target.value;
                  patch({
                    id,
                    laps: v.distance === "gp" ? grandPrix[id] : v.laps,
                  });
                }}
              >
                {catalog.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <Distance
              key={revision}
              id={v.id}
              laps={v.laps}
              change={(laps) => patch({ laps })}
              invalid={invalid}
              mode={{
                value: v.distance,
                set: (distance) => patch({ distance }),
              }}
            />
          </section>
          <section>
            <h3>02　Weather and Environment</h3>
            <Environment
              weather={v.weather}
              hour={v.hour}
              set={(weather, hour) => patch({ weather, hour })}
            />
          </section>
          <section>
            <h3>03　Opponents and Difficulty</h3>
            {select("Number of Opponents", range(20), v.bots, (bots) =>
              patch({ bots, custom: Math.min(v.custom, bots + 1) }),
            )}
            {select("AI Difficulty", difficulty, v.skill, (skill) =>
              patch({ skill }),
            )}
            {select("Starting Grid Position", positions, v.grid, (grid) =>
              patch({ grid }),
            )}
            {v.grid === 4 &&
              select(
                "Custom Position",
                range(v.bots + 1, 1),
                v.custom - 1,
                (i) => patch({ custom: i + 1 }),
              )}
          </section>
          <section>
            <h3>04　Vehicle and Transmission</h3>
            {select(
              "Transmission",
              ["Automatic", "Manual"],
              Number(!v.auto),
              (i) => patch({ auto: !i }),
            )}
            <div style={{ borderBottom: "3px solid " + bands[v.compound] }}>
              {select("Starting Tyre Compound", tyres, v.compound, (compound) =>
                patch({ compound }),
              )}
            </div>
            <span className="wide">
              {v.weather === 8
                ? "Recommended · Medium (forecast unknown)"
                : "Recommended · " + tyres[rec]}
            </span>
          </section>
          <section>
            <h3>05　Simulation Rules</h3>
            {(
              [
                ["contacts", "Car-to-car collisions"],
                ["walls", "Wall collisions"],
                ["degradation", "Tyre degradation"],
                ["failures", "Mechanical failures"],
                ["vsc", "Virtual Safety Car"],
                ["penalties", "Race penalties"],
              ] as const
            ).map(([k, title]) => (
              <div key={k}>
                {toggle(title, v.rules[k], () => rule({ [k]: !v.rules[k] }))}
              </div>
            ))}
            {toggle("Vehicle damage", !!v.rules.level, () =>
              rule({ level: v.rules.level ? 0 : 2 }),
            )}
            {toggle("Safety Car", !!v.rules.sc, () =>
              rule({ sc: v.rules.sc ? 0 : 2 }),
            )}
            {v.rules.penalties &&
              toggle("Track limits", v.rules.trackLimits, () =>
                rule({ trackLimits: !v.rules.trackLimits }),
              )}
          </section>
          <section>
            <h3>06　Driving Assists</h3>
            {select(
              "Steering assistance",
              ["Off", "Low", "Medium", "High"],
              v.assist,
              (assist) => patch({ assist }),
            )}
            {select(
              "Collision recovery",
              ["Automatic recovery", "Manual recovery", "Strict simulation"],
              v.rules.recoveryMode,
              (recoveryMode) => rule({ recoveryMode }),
            )}
            {toggle("Automatic pit limiter", v.limiter, () =>
              patch({ limiter: !v.limiter }),
            )}
          </section>
          <footer aria-live="polite">
            <strong>
              {c.name}　 /　{" "}
              {bad
                ? "Enter 1–100 whole laps"
                : v.laps + (v.laps === 1 ? " lap" : " laps")}
            </strong>
            <p>
              {skies[v.weather]} · {hours[v.hour]} · {v.bots + 1}{" "}
              {v.bots ? "drivers" : "driver"} · {difficulty[v.skill]}
              <br />
              {v.grid === 3 ? "Random position" : "P" + startPosition(v)} ·{" "}
              {v.auto ? "Automatic" : "Manual"} ·{" "}
              <span style={{ color: bands[v.compound] }}>
                {tyres[v.compound]}
              </span>
            </p>
            <button disabled={bad} className="primary" onClick={submit}>
              Start Race
            </button>
          </footer>
        </div>
      </div>
    </article>
  );
}
