import test from "node:test";
import assert from "node:assert/strict";
import {
  defaults,
  createSession,
  validate,
  teamOf,
  teammate,
} from "../apps/client/session.ts";
import { Car } from "../packages/vehicle-physics/index.ts";

test("legacy and corrupt garage choices have safe defaults", () => {
  const v = validate({ paint: 99, custom: 22, bots: 1, laps: -1 });
  assert.deepEqual([v.paint, v.custom, v.laps, v.fuel], [0, 1, 5, false]);
  for (let i = 0; i < 6; i++) {
    assert.notEqual(i, teammate(i));
    assert.equal(teamOf(i), teamOf(teammate(i)));
  }
});
test("session resolves GP distance and grid using validated setup", () => {
  const v = {
    ...defaults(),
    id: "mc-1929",
    distance: "gp",
    grid: 2,
    bots: 6,
    paint: 3,
    hour: 3,
  };
  const race = createSession(v, v);
  assert.deepEqual([race.config.laps, race.position, race.hour], [78, 7, 3]);
  assert.equal(createSession(v).position, 1);
});
test("optional load consumes fuel, affects acceleration and cannot revive after exhaustion", () => {
  function drive(fuel: number | null) {
    const c = new Car();
    Object.assign(c, {
      speed: 45,
      gear: 4,
      started: true,
      x: 0,
      z: 30,
      heading: 0,
      fuel,
    });
    for (let n = 0; n < 30; n++) c.step(0, 1, 0);
    return c;
  }
  const loaded = drive(90),
    empty = drive(0.00001);
  assert.ok(loaded.fuel! < 90);
  assert.ok(loaded.speed < drive(null).speed);
  assert.equal(empty.failure, "Fuel exhausted");
  assert.ok(empty.retired);
});
