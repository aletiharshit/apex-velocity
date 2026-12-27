import test from "node:test";
import assert from "node:assert/strict";
import { Car } from "../packages/vehicle-physics/index.ts";
import { road, N } from "../packages/track-system/index.ts";
test("acceleration, upshift, braking and manual bounds", () => {
  const c = new Car();
  c.shift(-1);
  assert.equal(c.gear, 1);
  for (let i = 0; i < 400; i++) c.step(0, true, false);
  assert.ok(c.speed > 30 && c.gear > 1);
  c.shift(-1);
  assert.ok(c.gear > 1);
  for (let i = 0; i < 360; i++) c.step(0, false, true);
  assert.equal(c.speed, 0);
});
test("wall contact recovers", () => {
  const c = new Car();
  c.x = 12.84;
  c.heading = Math.PI / 2;
  c.speed = 20;
  c.step(0, true, false);
  assert.ok(c.hits === 1 && c.speed < 5 && c.x < 12.85);
});
test("reverse or skipped gates cannot score", () => {
  const c = new Car();
  for (let i = N - 1; i >= 0; i--) c.progress(i);
  c.progress(N - 1);
  c.progress(0);
  assert.equal(c.lap, 1);
  assert.equal(c.gate, 1);
});
test("complete lap with closed-loop steering through actual physics", () => {
  const c = new Car();
  for (let i = 0; i < 15000 && c.lap === 1; i++) {
    const goal = road[(c.index + 7) % N];
    const diff = Math.atan2(goal.x - c.x, goal.z - c.z) - c.heading;
    c.step(Math.max(-1, Math.min(1, Math.sin(diff) * 4)), c.speed < 20, false);
  }
  assert.equal(c.lap, 2);
  assert.equal(c.hits, 0);
  assert.ok(c.best > 50 && c.best < 100);
});

test("full steering retains braking authority", () => {
  const c = new Car();
  c.started = true;
  c.speed = 40;
  c.steer = 1;
  for (let i = 0; i < 60; i++) c.step(1, false, true);
  assert.ok(c.speed < 34 && c.hits === 0);
});
