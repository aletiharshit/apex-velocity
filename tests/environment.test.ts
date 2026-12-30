import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { catalog } from "../packages/track-system/catalog.ts";
import { ridge, circuit } from "../packages/track-system/index.ts";
import { Car } from "../packages/vehicle-physics/index.ts";
import { pilot } from "../packages/vehicle-physics/driver.ts";
import { configure, standard } from "../packages/vehicle-physics/control.ts";
import {
  atmosphere,
  fitForRain,
  resolveWeather,
  roadWeather,
  gridSlot,
} from "../packages/vehicle-physics/environment.ts";

test("all playable layouts have room for twenty distinct on-road grid positions", () => {
  for (const m of catalog) {
    const track =
      m.id === "ridge"
        ? ridge
        : circuit(
            m.id,
            JSON.parse(
              readFileSync(
                "apps/client/public/circuits/" + m.id + ".json",
                "utf8",
              ),
            ),
            m.theme,
          );
    const grid: Car[] = [];
    for (let i = 0; i < 20; i++) {
      const car = new Car(track);
      gridSlot(car, track, i);
      const s = track.project(car.x, car.z, car.index);
      assert.ok(Math.abs(s.offset) + 1 < s.width, m.name);
      for (const prior of grid)
        assert.ok(
          Math.hypot(prior.x - car.x, prior.z - car.z) > 4.9,
          m.name + " grid " + i,
        );
      grid.push(car);
    }
  }
});
test("dynamic rain changes grip and prompts an AI pit strategy, then clears", () => {
  const c = new Car(ridge);
  const dry = c.gripFactor;
  const peak = atmosphere(7, 105);
  assert.ok(peak.rain > 0.99);
  roadWeather(c, peak.rain, 3, peak.cloud);
  assert.ok(c.gripFactor < dry);
  pilot(c, ridge);
  assert.equal(c.request, 4);
  assert.equal(atmosphere(7, 210).rain, 0);
  assert.equal(fitForRain(atmosphere(6, 0).rain), 3);
  for (let i = 0; i < 50; i++)
    assert.ok([0, 4, 5, 6, 2].includes(resolveWeather(8)));
  const cool = new Car(ridge);
  roadWeather(cool, 0, 2, atmosphere(5, 0).cloud);
  assert.ok(cool.roadTemp < 38);
});
test("only enabled track limit penalties count sustained excursions", () => {
  for (const [penalties, trackLimits] of [
    [true, false],
    [false, true],
    [true, true],
  ]) {
    const c = new Car(ridge);
    configure(c, { ...standard, penalties, trackLimits });
    c.x = -11;
    for (let i = 0; i < 480; i++) c.step(0, 1, 0);
    assert.equal(c.penalty, penalties && trackLimits ? 5 : 0);
  }
});
test("AI skill changes time under identical dry running", () => {
  function time(pace: number) {
    const c = new Car(ridge);
    for (let i = 0; i < 30000 && c.lap === 1; i++) pilot(c, ridge, pace);
    assert.equal(c.lap, 2);
    return c.best;
  }
  const slow = time(0),
    fast = time(1.1);
  console.log("Ridge beginner vs legendary", slow, fast);
  assert.ok(fast < slow);
});
