import {gearText} from '../vehicle-physics/index.ts'
import "@babylonjs/loaders/glTF/2.0";
import "@babylonjs/loaders/glTF";
import {
  ImportMeshAsync,
  Scene,
  TransformNode,
  Vector3,
  PBRMaterial,
  DynamicTexture,
  StandardMaterial,
  MeshBuilder,
  Color3,
  Texture,
} from "@babylonjs/core";
import type { Car } from "../vehicle-physics/index.ts";

function fabric(s: Scene) {
  const tex = new DynamicTexture("twill", 256, s, true);
  const ctx = tex.getContext();
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const over = ((x >> 3) + (y >> 3)) % 4 < 2;
      const n =
        145 +
        Math.round(
          38 * Math.sin(((over ? x : y) * Math.PI) / 8) +
            12 * ((x + y) % 2) +
            (over ? 26 : 0),
        );
      ctx.fillStyle = "rgb(" + n + "," + n + "," + n + ")";
      ctx.fillRect(x, y, 1, 1);
    }
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.uScale = tex.vScale = 8;
  tex.update();
  return tex;
}
export async function vehicle(s: Scene, car: TransformNode) {
  const mobile = matchMedia("(pointer:coarse)").matches;
  const { meshes } = await ImportMeshAsync(
    "/models/AV01-" + (mobile ? "mobile" : "hero") + ".glb",
    s,
  );
  const [root, ...panels] = meshes;
  root.parent = car;
  const weave = fabric(s);
  const groups = new Map<string, TransformNode>();
  function pivot(
    name: string,
    x = 0,
    y = 0,
    z = 0,
    parent: TransformNode = root,
  ) {
    const node = new TransformNode(name, s);
    node.parent = parent;
    node.position.set(x, y, z);
    groups.set(name, node);
    return node;
  }
  const yoke = pivot("Yoke", 0, 0.827, 0.533);
  const driver = pivot("Driver");
  const body = pivot("Body");
  const flap = pivot("Flap", 0, 0.81, -2.25, body);
  const hubs = ["FL", "FR", "RL", "RR"].map((id) => {
    const front = id[0] === "F";
    const hub = pivot(
      "Hub" + id,
      (id[1] === "L" ? 1 : -1) * (front ? 0.841 : 0.795),
      0.36,
      front ? 1.696 : -1.854,
    );
    const wheel = pivot("Wheel" + id, 0, 0, 0, hub);
    return {
      front,
      hub,
      wheel,
      slick: pivot("Slick" + id, 0, 0, 0, wheel),
      wet: pivot("Wet" + id, 0, 0, 0, wheel),
    };
  });
  for (const m of panels) {
    const [name] = m.name.split("_");
    const p = groups.get(name)!;
    m.parent = p;
    for (
      let a: TransformNode | null = p;
      a && a !== root;
      a = a.parent as TransformNode
    )
      m.position.subtractInPlace(a.position);
    const mat = m.material as PBRMaterial;
    mat.backFaceCulling = false;
    mat.twoSidedLighting = true;
    if (["Carbon", "Weave"].includes(mat.name)) mat.albedoTexture = weave;
    if (mat.name === "Signal") mat.emissiveColor = new Color3(1, 0.018, 0.003);
    if (mat.name === "Rubber") mat.roughness = 0.57;
  }
  const screen = MeshBuilder.CreatePlane(
    "instrument",
    { width: 0.184, height: 0.109 },
    s,
  );
  screen.parent = yoke;
  screen.position.z = -0.039;
  screen.rotation.y = Math.PI;
  const dash = new DynamicTexture(
    "data",
    { width: 256, height: 144 },
    s,
    false,
  );
  const material = new StandardMaterial("LCD", s);
  material.disableLighting = true;
  material.emissiveTexture = dash;
  material.backFaceCulling = false;
  screen.material = material;
  const ctx = dash.getContext();
  let prev = "",
    last = 0,
    pitch = 0;
  return (c: Car, inside: boolean, wet = false) => {
    driver.setEnabled(!inside);
    const delta = Math.min(0.05, s.getEngine().getDeltaTime() / 1000);
    const target = Math.max(
      -0.009,
      Math.min(0.009, ((c.speed - last) * 0.00044) / Math.max(0.001, delta)),
    );
    pitch += (target - pitch) * (1 - Math.exp(-delta * 11));
    last = c.speed;
    body.rotation.x = pitch;
    body.rotation.z = -c.steer * Math.min(0.011, c.speed * 0.0004);
    flap.rotation.x = 0; // fixed aero profile
    for (const h of hubs) {
      h.hub.rotation.y = h.front ? -c.steer * 0.24 : 0;
      h.wheel.rotation.x = c.spin;
      h.slick.setEnabled(!wet);
      h.wet.setEnabled(wet);
    }
    yoke.position.y = 0.847;
    yoke.position.z = 0.58;
    yoke.rotation.z = c.steer * 1.17;
    const speed = Math.round(c.speed * 3.6),
      lights = Math.floor(c.rpm / 1250);
    const key = [speed, c.gear, lights].join();
    if (prev === key) return;
    prev = key;
    ctx.fillStyle = "#090b10";
    ctx.fillRect(0, 0, 256, 144);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle =
        i >= lights
          ? "#232937"
          : i < 6
            ? "#2bf595"
            : i < 10
              ? "#ff2439"
              : "#6acaff";
      ctx.fillRect(i * 21 + 4, 6, 17, 12);
    }
    ctx.fillStyle = "#efffff";
    ctx.font = "bold 104px Arial";
    ctx.fillText(gearText(c.gear), 20, 119);
    ctx.font = "bold 54px Arial";
    ctx.fillText(String(speed), 105, 88);
    ctx.fillStyle = "#68deff";
    ctx.font = "bold 20px Arial";
    ctx.fillText("KM / H", 110, 116);
    dash.update();
  };
}
