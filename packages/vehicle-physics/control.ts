import { Car, dt } from "./index.ts";
import { pilot } from "./driver.ts";
import { collide } from "./contact.ts";
import type { Circuit } from "../track-system/index.ts";
import {recover} from './recover.ts'
export const standard = {
  recoveryMode:0,
  degradation:true,
  contacts: true,
  walls: true,
  level: 2,
  failures: true,
  sc: 2,
  vsc: true,
  red: true,
  penalties: true,
  trackLimits:false,
  aggression: 0.65,
};
export type Rules = typeof standard;
export function rules(value: Partial<Rules> = {}) {
  const r = { ...standard };
  for (const key of Object.keys(r) as (keyof Rules)[]) {
    const v = value?.[key];
    if (typeof v === "boolean" && typeof r[key] === "boolean")
      Object.assign(r, { [key]: v });
    if (
      typeof v === "number" &&
      Number.isFinite(v) &&
      typeof r[key] === "number"
    )
      Object.assign(r, {
        [key]:
          key==='recoveryMode'?Math.min(2,Math.max(0,Math.round(v))):key === "aggression"
            ? Math.max(0, Math.min(1, v))
            : Math.max(0, Math.min(3, Math.round(v))),
      });
  }
  return r;
}
export function configure(c: Car, r: Rules) {
  c.recoveryMode=r.recoveryMode;
  c.degradation=r.degradation;
  c.penalties=r.penalties;c.trackLimits=r.trackLimits;
  c.walls = r.walls;
  c.level = r.level;
  c.failures = r.failures;
}
export class Control {
  phase = "Green";
  age = 0;
  sector = 0;
  serial = 0;
  safety: Car | null = null;
  lastPass: Car | null = null;
  seen = new WeakMap<Car, number>();
  stopped = new WeakMap<Car, number>();
  order: Car[] = [];
  elapsed = 0;
  change(name: string) {
    this.phase = name;
    this.age = 0;
    this.serial++;
  }
  get suspended() {
    return this.phase === "Red · Hold";
  }
  get restricted() {
    return this.phase !== "Green";
  }
  snapshot() {
    const c = this.safety;
    return {
      phase: this.phase,
      serial: this.serial,
      sector: this.sector,
      safety: c
        ? {
            x: c.x,
            z: c.z,
            heading: c.heading,
            index: c.index,
            spin: c.spin,
            speed: c.speed,
          }
        : null,
    };
  }
  update(cars: Car[], t: Circuit, r: Rules) {
    this.age += dt;
    this.elapsed += dt;
    for (const c of cars) {
      configure(c, r);
      recover(c,t,cars,this.phase.startsWith('Red')||!!this.safety&&c.limit<5);
      if (c.retired && c.speed===0 && (this.restricted||c.lane>=0)) {
        c.recovery += dt;
        if (c.recovery >= 5) c.removed = true;
      }
    }
    if (r.contacts)
      for (let i = 0; i < cars.length; i++)
        for (let j = i + 1; j < cars.length; j++) collide(cars[i], cars[j], t);
    let severe = 0,
      count = 0,
      hazard = 0;
    const section = (c: Car) => 1 + Math.floor((3 * c.index) / t.N);
    const distance = (c: Car) =>
      t.pit.at[c.index] +
      (c.lap - (c.gate === 1 && c.index > t.N * 0.75 ? 1 : 0)) * t.length;
    for (const c of cars) {
      const p = t.segments[c.index];
      const stopped =
        c.speed < 1 ||
        p.tx * Math.sin(c.heading) + p.tz * Math.cos(c.heading) < -0.45;
      const seconds =
        stopped &&
        !c.removed &&
        c.lane < 0 &&
        this.elapsed > 4 &&
        !this.phase.startsWith("Red")
          ? (this.stopped.get(c) || 0) + dt
          : 0;
      this.stopped.set(c, seconds);
      if (seconds > 2) count++;
      if(seconds>5&&!c.retired&&Math.abs(t.project(c.x,c.z,c.index).offset)<3&&c.speed<1&&r.vsc&&!this.safety)severe=Math.max(severe,12);
      const stranded=c.retired&&!c.removed&&c.speed<1&&c.lane<0
      const onLine=stranded&&Math.abs(t.project(c.x,c.z,c.index).offset)<3
      let danger = stranded?(onLine?10:5):seconds > 2 ? 6 : 0;
      if (c.event !== (this.seen.get(c) || 0)) {
        danger = Math.max(c.impact, danger);
        this.seen.set(c, c.event);
      }
      if (danger > severe) {
        severe = danger;
        hazard = section(c);
      }
    }
    const hazards = cars.filter((c) => (this.stopped.get(c) || 0) > 2);
    const blocked = hazards.some(
      (c) =>
        hazards.filter((b) => Math.hypot(b.x - c.x, b.z - c.z) < 18).length >=
        3,
    );
    const ranked = cars
      .filter((c) => c.lane < 0 && !c.retired)
      .sort((a, b) => distance(b) - distance(a));
    if (
      !this.phase.startsWith("Red") &&
      r.red &&
      blocked &&
      this.phase !== "Restart pending"
    ) {
      this.sector = section(hazards[0]);
      this.safety = null;
      this.change("Red · Stop");
    } else if (!this.safety && !this.phase.startsWith("Red") && severe >= 4) {
      this.sector = hazard;
      if (r.sc && severe >= [Infinity, 32, 24, 18][r.sc] && ranked.length) {
        const s = (this.safety = new Car(t));
        s.index = t.pit.at.findIndex((v) => v >= t.pit.length / 2);
        s.lane = t.pit.at[s.index];
        s.speed = 0;
        const park=t.pit.point(s.index),axis=t.segments[s.index]
        s.x=park.x;s.z=park.z;s.heading=Math.atan2(axis.tx,axis.tz)
        s.assist=true;s.limiter=true
        s.level = 0;
        this.change("Safety Car · Deploy");
      } else if (severe >= 12 && r.vsc && !this.phase.startsWith("VSC"))
        this.change("VSC");
      else if (this.phase === "Green")
        this.change(severe >= 9 ? "Double yellow" : "Yellow");
    }
    const s = this.safety,
      leader = ranked[0];
    const gap = (a: Car, b: Car) =>
      (t.pit.at[a.index] - t.pit.at[b.index] + t.length) % t.length;
    if (s) {
      if (s.lane < 0 && r.contacts) for (const c of cars) collide(s, c, t);
      const leadGap = leader ? gap(s, leader) : 0;
      s.limit = this.phase === "Safety Car · Deploy" && leadGap > 65 ? 12 : 21;
      if (this.phase === "Safety Car · In this lap") s.plan(1);
      pilot(s, t, 0.35);
      if (this.phase === "Safety Car · Deploy" && s.lane < 0 && leadGap < 65)
        this.change("Safety Car · Queue");
      if (this.phase === "Safety Car · Queue" && this.age > 12 && !count)
        this.change("Safety Car · In this lap");
      if (s.service >= 0) {
        this.safety = null;
        this.change("Restart pending");
      }
    } else if (
      this.phase === "Red · Stop" &&
      cars.every((c) => c.speed < 0.5 || c.lane >= 0)
    )
      this.change("Red · Hold");
    else if (this.suspended && this.age > 6) this.change("Restart pending");
    else if (this.phase === "VSC" && this.age > 12 && !count)
      this.change("VSC ending");
    else if (
      (this.phase === "Restart pending" || this.phase === "VSC ending") &&
      this.age > 3
    )
      this.change("Green");
    else if (
      this.phase.toLowerCase().includes("yellow") &&
      this.age > 5 &&
      !count
    )
      this.change("Green");
    for (const c of cars) {
      const i = ranked.indexOf(c);
      c.blue =
        !this.restricted &&
        i >= 0 &&
        ranked.some(
          (b) => b.lap > c.lap && gap(c, b) < 35 && b.speed > c.speed + 2,
        );
      if (this.phase === "VSC") {
        if (this.age < dt * 1.5){c.delta=0;c.sectorDelta=0;c.vscSector=section(c)}
        if (this.age > 3 && c.lane < 0&&!c.retired){
          if(c.vscSector!==section(c)){c.vscSector=section(c);c.sectorDelta=0}
          const delta=dt*(1-c.speed/24)
          c.delta+=delta;c.sectorDelta+=delta
        }
      } else if (
        this.phase === "VSC ending" &&
        this.age < dt * 1.5 &&
        r.penalties &&
        c.delta < -0.4
      )
        c.penalty += 5;
      const local = this.phase.toLowerCase().includes("yellow");
      c.limit =
        !this.restricted || (local && section(c) !== this.sector)
          ? 120
          : this.phase.startsWith("Red")
            ? 0
            : local
              ? this.phase === "Yellow"
                ? 32
                : 18
              : 24;
      if (this.safety && i >= 0) {
        const ahead = i ? ranked[i - 1] : this.safety;
        const d = gap(ahead, c);
        c.limit =
          d > 55 || ahead.lane >= 0
            ? 32
            : Math.max(0, Math.min(32, ahead.speed + (d - 12) * 0.55));
      }
      if (this.safety && this.safety.lane < 0 && c.lane < 0 && r.penalties) {
        const ahead = gap(c, this.safety);
        if (
          ahead > 0 &&
          ahead < 4 &&
          c.speed > this.safety.speed &&
          c !== this.lastPass
        ) {
          c.penalty += 5;
          this.lastPass = c;
        }
      }
      const prior = this.order.indexOf(c);
      // A recovering car must yield to any active car ahead, even under green.
      if(r.penalties&&c.ghost>0&&prior>0&&i>=0&&this.order.slice(0,prior).some(a=>ranked.indexOf(a)>i&&a.speed>1&&a.speed<c.speed))
        c.penalty+=5;
      if (
        r.penalties &&
        this.restricted &&
        c.limit < 120 &&
        i >= 0 &&
        prior > 0 &&
        this.age > 0.1
      ) {
        const passed = this.order
          .slice(0, prior)
          .find(
            (a) => ranked.indexOf(a) > i && a.speed > 6 && a.speed < c.speed,
          );
        if (passed) c.penalty += 5;
      }
    }
    this.order = ranked;
  }
}
export type Signal = ReturnType<Control["snapshot"]>;
