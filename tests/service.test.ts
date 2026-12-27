import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { servicePose } from "../packages/game-engine/service.ts";

test("wheel service does not engage the guns until full lift", () => {
  const phases = new Set<string>();
  for (let i = 0; i <= 600; i++) {
    const t = i / 120;
    const { phase, lift } = servicePose(t);
    phases.add(phase);
    if (["Engage", "Torque check", "Withdraw"].includes(phase))
      assert.equal(lift, 0.1);
    assert.ok(lift >= 0 && lift <= 0.1);
  }
  assert.equal(servicePose(5).lift, 0);
  assert.equal(phases.size, 6);
});
test("crew asset contains skin, bones and tool animation", () => {
  const b = readFileSync("apps/client/public/models/Operator.glb");
  const gltf = JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12)));
  assert.equal(gltf.skins[0].joints.length, 6);
  const clip = gltf.animations[0];
  assert.ok(
    clip.channels.some(
      (c: any) =>
        gltf.nodes[c.target.node].name === "Tool" &&
        c.target.path === "translation",
    ),
  );
});
