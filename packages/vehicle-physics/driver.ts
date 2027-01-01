import type { Car } from "./index.ts";
import type { Circuit } from "../track-system/index.ts";
const clamp = (x: number, l: number, h: number) => Math.max(l, Math.min(x, h));
function build(track: Circuit) {
  const { segments: s, N } = track;
  const bend = s.map((a, i) => {
    const b = s[(i + 5) % N];
    let d = 0;
    for (let k = 0; k < 5; k++) d += s[(i + k) % N].len;
    return Math.atan2(b.tx * a.tz - b.tz * a.tx, a.tx * b.tx + a.tz * b.tz) / d;
  });
  // Clip apexes and open the radius on approach and exit.
  const line = bend.map((v, i) =>
    clamp(
      (v - 0.55 * (bend[(i + 17) % N] + bend[(i + N - 17) % N])) * 29,
      -1.15,
      1.15,
    ),
  );
  const profiles = new Map<number, number[]>();
  return {
    line,
    profile(skill: number, grip: number) {
      const key = Math.round(skill * 100) * 100 + Math.round(grip * 20);
      let result = profiles.get(key);
      if (!result) {
        const g = Math.round(grip * 20) / 20;
        const a = (0.46 + skill * 0.34) * g;
        const speeds = bend.map((k) =>
          Math.sqrt((15.49 * a) / Math.max(0.001, Math.abs(k) - 0.00474 * a)),
        );
        for (let j = N * 2 - 1; j >= 0; j--) {
          const i = j % N,
            v = speeds[(i + 1) % N];
          speeds[i] = Math.min(
            speeds[i],
            Math.sqrt(
              v * v + 2 * s[i].len * g * (7 + skill * 5 + 0.0018 * v * v),
            ),
          );
        }
        if (profiles.size >= 48) profiles.clear();
        profiles.set(key, speeds);
        result = speeds;
      }
      return result;
    },
  };
}
const cache = new WeakMap<Circuit, ReturnType<typeof build>>();
const memory = new WeakMap<Car, { offset: number; side: number }>();
export function pilot(
  c: Car,
  layout: Circuit,
  pace = 0.7,
  field: Car[] = [],
  number = 0,
  restricted = false,
  aggression = 0.65,
  raceLaps = Infinity,
) {
  const nextWet=c.forecast
  const imminent=nextWet>.2&&c.water>.04
  const hot=Math.max(...c.temp)>116
  c.boost=false
  c.saveFuel=c.fuel!==null&&Number.isFinite(raceLaps)&&c.fuel<.18+((raceLaps-c.lap)*layout.length+c.remaining)*.00032
  if (
    c.request < 0 &&
    c.lane < 0 &&
    (Math.max(...c.wear) > (c.lap===raceLaps ? 0.88 : 0.58) ||
      c.damage > 0.4 ||
      Math.max(...c.tyres) > 0.65 ||
      (imminent && c.compound<3) ||
      (c.wet && c.compound < 3 && (c.water<0||c.water>.22)) ||
      (c.water>=0 && c.tyreMetres>1000 && ((c.water<.06&&c.compound>=3)||(c.water>.8&&c.compound===3))))
  )
    c.plan(imminent||c.wet && (c.water<0||c.water>.12) ? (c.water<0||c.water>.68||imminent&&nextWet>.68?4:3) : raceLaps-c.lap<=3 ? 0 : 2, c.damage > 0.4);
  c.assist=true
  if (c.lane >= 0) {
    c.step(0, true, false);
    return;
  }
  let guide = cache.get(layout);
  if (!guide) {
    guide = build(layout);
    cache.set(layout, guide);
  }
  const { N, segments } = layout;
  const style = Math.sin(number * 17.37);
  const skill = clamp(pace + style * (c.wet ? 0.065 : 0.034), 0, 1.1);
  const look = 4 + Math.floor(c.speed * 0.135),
    idx = (c.index + look) % N,
    p = segments[idx];
  let speed = guide.profile(skill, c.gripFactor)[(c.index + 2) % N];
  const state = memory.get(c) ?? { offset: 0, side: 0 };
  let offset = guide.line[idx] * skill;
  let nearest = Infinity;
  const a = segments[c.index];
  const here = (c.x - a.x) * a.tz - (c.z - a.z) * a.tx;
  for (const other of field) {
    if (other === c || other.lane >= 0) continue;
    const x = other.x - c.x,
      z = other.z - c.z,
      d = x * a.tx + z * a.tz,
      l = x * a.tz - z * a.tx;
    if (
      Math.abs(l) > 6 ||
      d > 40 ||
      d < -16 ||
      (Math.abs(c.index - other.index) > 45 &&
        Math.abs(c.index - other.index) < N - 45)
    )
      continue;
    if (d < -5) {
      if (!restricted && Math.abs(l) < 1.5) offset += style * 0.75;
      continue;
    }
    if (d >= nearest) continue;
    nearest = d;
    if (!restricted && d < 18 + aggression * 14 + style * 2) {
      if (!state.side || Math.abs(l) > 1.8)
        state.side = Math.abs(l) > 1 ? -Math.sign(l) : here + l > 0 ? -1 : 1;
      offset = here + l + 3.15 * state.side;
    }
    if (
      d > 0 &&
      Math.abs(l) < 2.25 &&
      d < 9 + Math.max(0, c.speed - other.speed) * 0.8
    )
      speed = Math.min(speed, Math.max(0, other.speed + (d - 8) * 1.2));
  }
  if (nearest === Infinity) state.side = 0;
  if (c.blue) {
    offset = 3;
    speed *= 0.84;
  }
  const bound = Math.min(4, p.width - 1.65);
  state.offset += clamp(
    clamp(offset, -bound, bound) - state.offset,
    -0.045,
    0.045,
  );
  memory.set(c, state);
  const angle =
    Math.atan2(
      p.x + p.tz * state.offset - c.x,
      p.z - p.tx * state.offset - c.z,
    ) - c.heading;
  if (c.request >= 0 && c.remaining < 180) speed = Math.min(speed, 24);
  const steer = clamp(Math.sin(angle) * 3.5, -1, 1);
  // Spend stored energy to pass or on open straights with surplus charge.
  c.boost=!restricted&&!hot&&!c.saveFuel&&Math.abs(steer)<.19&&speed>c.speed+3&&
    c.speed>25&&((nearest<36&&nearest>7&&c.battery>320)||c.battery>2600)
  if(hot)speed*=.97
  c.step(
    steer,
    clamp((speed - c.speed) * 0.7 + 0.22, 0, 1),
    clamp((c.speed - speed - 0.35) * 0.28, 0, 1),
  );
}
