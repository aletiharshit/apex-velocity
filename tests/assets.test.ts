import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
const path = "apps/client/public/models/";
for (const asset of JSON.parse(readFileSync(path + "manifest.json", "utf8"))) {
  test(asset.name + " geometry, material and animation contract", () => {
    const data = readFileSync(path + asset.name);
    assert.equal(data.toString("ascii", 0, 4), "glTF");
    assert.equal(data.readUInt32LE(8), data.length);
    const g = JSON.parse(data.toString("utf8", 20, 20 + data.readUInt32LE(12)));
    let count = 0;
    for (const mesh of g.meshes)
      for (const p of mesh.primitives) {
        count += g.accessors[p.indices].count / 3;
        assert.ok(
          p.attributes.NORMAL != null && p.attributes.TEXCOORD_0 != null,
        );
      }
    assert.equal(count, asset.triangles);
    for (const name of [
      "Driver",
      "Body",
      "Yoke",
      "Flap",
      ...["FL", "FR", "RL", "RR"].flatMap((id) =>
        ["Hub", "Slick", "Wheel", "Wet"].map((s) => s + id),
      ),
    ]) {
      assert.ok(
        g.nodes.some((n: { name: string }) => n.name.startsWith(name + "_")),
        name,
      );
    }
    assert.ok(
      g.materials.some((m: any) => m.extensions?.KHR_materials_clearcoat),
    );
  });
}
