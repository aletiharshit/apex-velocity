import {
  standard,
  type Rules,
} from "../../packages/vehicle-physics/control.ts";
const tiers = ["Beginner", "Amateur", "Professional", "Expert", "Legendary"];
const points = [0, 30, 70, 90, 110];
export function Simulation({
  value,
  pace,
  set,
  adaptive = false,
  offline = false,
}: {
  value: Rules;
  pace: number;
  set: (r: Rules, p: number, adaptive: boolean) => void;
  adaptive?: boolean;
  offline?: boolean;
}) {
  const change = (v: Partial<Rules>) => set({ ...value, ...v }, pace, adaptive);
  const n = Math.round(100 * pace);
  return (
    <div className="simulation">
      <h3>Race simulation</h3>
      <label>Collision recovery <select value={value.recoveryMode} onChange={e=>change({recoveryMode:+e.target.value})}>
        <option value={0}>Automatic recovery</option><option value={1}>Manual recovery</option><option value={2}>Strict simulation</option>
      </select></label>
      <div className="filters">
        {["Casual", "Competitive", "Professional simulation"].map(
          (label, i) => (
            <button
              key={label}
              onClick={() =>
                set(
                  {
                    ...standard,
                    contacts: i > 0,
                    level: i + 1,
                    sc: i ? 2 : 0,
                    red: i > 0,
                  },
                  [0.3, 0.7, 1][i],
                  false,
                )
              }
            >
              {label}
            </button>
          ),
        )}
        <label>
          Difficulty{" "}
          <select
            value={adaptive ? 5 : points.indexOf(n)}
            onChange={(e) => {
              const i = +e.target.value;
              set(value, (points[i] ?? n) / 100, i === 5);
            }}
          >
            <option disabled value={-1}>
              Custom
            </option>
            {tiers.map((v, i) => (
              <option key={v} value={i}>
                {v}
              </option>
            ))}
            {offline && <option value={5}>Adaptive</option>}
          </select>
        </label>
        <label>
          Skill {n}
          <input
            type="range"
            min="0"
            max="110"
            value={n}
            onChange={(e) => set(value, +e.target.value / 100, false)}
          />
        </label>
        <label>
          Aggression {Math.round(value.aggression * 100)}
          <input
            type="range"
            value={Math.round(value.aggression * 100)}
            onChange={(e) => change({ aggression: +e.target.value / 100 })}
          />
        </label>
        {(
          [
            [
              "level",
              "Damage",
              ["Off", "Visual only", "Reduced", "Simulation"],
            ],
            ["sc", "Safety Car", ["Off", "Reduced", "Standard", "Increased"]],
          ] as const
        ).map(([key, name, list]) => (
          <label key={key}>
            {name}{" "}
            <select
              value={value[key]}
              onChange={(e) => change({ [key]: +e.target.value })}
            >
              {list.map((v, i) => (
                <option key={v} value={i}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        ))}
        {(
          [
            ["degradation","Tyre degradation"],
            ["contacts", "Vehicle contact"],
            ["walls", "Barrier impacts"],
            ["failures", "Mechanical failures"],
            ["vsc", "VSC"],
            ["red", "Red flags"],
            ["penalties", "Race penalties"],
            ["trackLimits","Track limits (penalties required)"],
          ] as const
        ).map(([k, title]) => (
          <button key={k} onClick={() => change({ [k]: !value[k] })}>
            {title} · {value[k] ? "On" : "Off"}
          </button>
        ))}
      </div>
    </div>
  );
}
