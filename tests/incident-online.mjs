import { Client } from "colyseus.js";
import { version } from "../packages/networking/protocol.ts";
import assert from "node:assert/strict";
const url = process.env.GAME_URL || "http://127.0.0.1:2571";
const make = () => new Client(url.replace("http", "ws"));
const host = await make().create("race", {
  version,
  config: { capacity: 2, laps: 3, rules: { sc: 3, contacts: false } },
});
host.onMessage("lobby", () => {});
const peer = await make().joinById(host.roomId, { version });
peer.onMessage("lobby", () => {});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const frames = [host, peer].map(
    (room, i) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error("No Safety Car")), 35000);
        room.onMessage("snapshot", (f) => {
          if (f.phase !== "race") return;
          const c = f.cars.find((v) => v.id === room.sessionId);
          assert.equal(c.walls, true);
          if (i === 0)
            room.send("input", {
              gas: 1,
              steer: 0,
              brake: 0,
              level: 0,
              walls: false,
              limit: 999,
            });
          if (f.control.safety && f.control.safety.speed > 4) {
            clearTimeout(timer);
            resolve({
              event: f.control.serial,
              phase: f.control.phase,
              pose: f.control.safety,
              damage: f.cars.find((v) => v.id === host.sessionId).damage,
            });
          }
        });
      }),
  );
  host.send("ready", "AV-01");
  peer.send("ready", "AV-01");
  await wait(400);
  host.send("start");
  const [a, b] = await Promise.all(frames);
  assert.deepEqual(a, b);
  assert.ok(a.damage > 0);
  console.log(a);
} finally {
  await peer.leave();
  await host.leave();
}
