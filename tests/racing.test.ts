import { Car, dt } from "../packages/vehicle-physics/index.ts";
import { pilot } from "../packages/vehicle-physics/driver.ts";
import { Control, standard } from "../packages/vehicle-physics/control.ts";
import { ridge } from "../packages/track-system/index.ts";
import assert from "node:assert/strict";
import test from "node:test";
test("same AV01, standing start and medium tyres", () => {
  let previous = 100;
  for (const d of [0, 0.3, 0.7, 0.9, 1.1]) {
    const c = new Car();
    for (let i = 0; i < 12500 && c.lap === 1; i++) pilot(c, ridge, d);
    console.log(d, c.best, c.hits);
    assert.ok(c.best < previous);
    assert.equal(c.hits, 0);
    previous = c.best;
  }
});
test("rear impact transfers momentum, ghost ignores it", () => {
  for (const contacts of [false, true]) {
    const a = new Car(),
      b = new Car();
    a.speed = 42;
    b.speed = 18;
    b.z = 5;
    new Control().update([a, b], ridge, { ...standard, contacts });
    assert.equal(a.speed < 42, contacts);
    assert.equal(b.speed > 18, contacts);
    assert.equal(a.damage > 0, contacts);
    assert.equal(b.rear > 0, contacts);
    assert.ok(Math.abs(a.speed + b.speed - 60) < 0.1);
  }
});
test("visual only, simulation, safe wall bypass and retirement", () => {
  const c = new Car();
  c.level = 1;
  c.strike(25, 1, 0.1, 0, 0);
  assert.ok(c.damage > 0);
  assert.equal(c.gripFactor, 1);
  c.level = 3;
  assert.ok(c.gripFactor < 1);
  c.recoveryMode=2; c.strike(54, -1, 0.7, 0, 0);
  assert.ok(c.retired);
  const b = new Car();
  b.walls = false;
  b.x = 13;
  b.speed = 12;
  b.step(0, true, false);
  assert.ok(b.x < 13);
  assert.equal(b.hits, 0);
});
test("minor contact stays green, VSC ends", () => {
  const c = new Car(),
    d = new Control();
  c.strike(2, 1, 0, 0, 0);
  d.update([c], ridge, standard);
  assert.equal(d.phase, "Green");
  c.strike(16, 1, 0, 0, 0);
  d.update([c], ridge, standard);
  assert.equal(d.phase, "VSC");
  for (let i = 0; i < 2000; i++) {
    pilot(c, ridge);
    d.update([c], ridge, standard);
  }
  assert.equal(d.phase, "Green");
});
test("deployment, collection, return through pit and green", () => {
  const d = new Control(),
    c = new Car(),
    phases = new Set<string>();
  c.strike(26, 1, 0, 0, 0);
  c.damage = 0;
  for (let i = 0; i < 36000; i++) {
    d.update([c], ridge, standard);
    phases.add(d.phase);
    pilot(c, ridge, 0.8);
    if (!d.restricted) break;
  }
  console.log([...phases], c.lap, d.safety?.index, d.safety?.lane);
  assert.ok(
    phases.has("Safety Car · Queue") &&
      phases.has("Safety Car · In this lap") &&
      phases.has("Green"),
  );
});

test("blocked sector holds clock and restarts without resetting progress", () => {
  const d = new Control();
  d.elapsed = 10;
  const field = [-3, 0, 3].map((x) =>
    Object.assign(new Car(), { x, lap: 2, gate: 3, time: 21 }),
  );
  for (let i = 0; i < 250; i++) d.update(field, ridge, standard);
  assert.ok(d.suspended);
  assert.equal(field[1].limit, 0);
  for (let i = 0; i < 725; i++) d.update(field, ridge, standard);
  assert.equal(d.phase, "Restart pending");
  for (const c of field) c.speed = 7;
  for (let i = 0; i < 370; i++) d.update(field, ridge, standard);
  assert.equal(d.phase, "Green");
  assert.equal(field[0].lap, 2);
  assert.equal(field[0].time, 21);
});
test("restricted pass and delta enforcement", () => {
  const a = new Car(),
    b = new Car(),
    d = new Control();
  a.index = 10;
  a.z = 20;
  a.speed = 14;
  b.speed = 28;
  d.change("VSC");
  d.age = 4;
  for (let i = 0; i < 12; i++) d.update([a, b], ridge, standard);
  b.index = 12;
  b.z = 26;
  d.update([a, b], ridge, standard);
  assert.equal(b.penalty, 5);
  b.delta = -0.6;
  d.change("VSC ending");
  d.update([a, b], ridge, standard);
  assert.equal(b.penalty, 10);
});
test("quicker driver passes starter", () => {
  const slow = new Car(),
    fast = new Car(),
    d = new Control();
  const p = ridge.segments[ridge.N - 5];
  Object.assign(fast, { index: ridge.N - 5, x: p.x, z: p.z });
  const field = [slow, fast];
  for (let i = 0; i < 5000; i++) {
    d.update(field, ridge, standard);
    pilot(slow, ridge, 0, field);
    pilot(fast, ridge, 0.9, field, 1);
  }
  assert.ok(fast.lap > slow.lap);
});
