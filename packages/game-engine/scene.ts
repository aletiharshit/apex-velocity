import {
  DynamicTexture,
  StandardMaterial,
  Engine,
  WebGPUEngine,
  Scene,
  FreeCamera,
  Vector3 as V,
  Color3,
  Color4,
  HemisphericLight,
  DirectionalLight,
  ShadowGenerator,
  MeshBuilder as B,
  TransformNode,
  PBRMaterial,
  Mesh,
} from "@babylonjs/core";
import { segments, N } from "../track-system/index.ts";
import type { Car } from "../vehicle-physics/index.ts";
export async function create(canvas: HTMLCanvasElement) {
  async function engine() {
    try {
      if (
        !location.search.includes("webgl") &&
        (await WebGPUEngine.IsSupportedAsync)
      ) {
        const gpu = new WebGPUEngine(canvas, { antialias: true });
        await gpu.initAsync();
        return gpu;
      }
    } catch (error) {
      console.warn(error);
    }
    const gl = new Engine(canvas, true);
    if (gl.webGLVersion < 2) throw Error("WebGL 2 required");
    return gl;
  }
  const e = await engine(),
    s = new Scene(e),
    cam = new FreeCamera("view", new V(), s);
  cam.minZ = 0.04;
  cam.maxZ = 1500;
  new HemisphericLight("sky", new V(0, 1, 0), s).intensity = 1.4;
  const sun = new DirectionalLight("sun", new V(0.5, -1, 0.42), s);
  sun.intensity = 3;
  sun.shadowFrustumSize = 16;
  sun.shadowMinZ = 1;
  sun.shadowMaxZ = 60;
  const shadows = new ShadowGenerator(1024, sun);
  shadows.usePercentageCloserFiltering = true;
  shadows.bias = 0.0004;
  shadows.normalBias = 0.012;
  function paint(hex: string, metallic = 0, roughness = 0.7) {
    const m = new PBRMaterial(hex, s);
    m.albedoColor = Color3.FromHexString("#" + hex).toLinearSpace();
    m.metallic = metallic;
    m.roughness = roughness;
    m.backFaceCulling = false;
    m.twoSidedLighting = true;
    return m;
  }
  const red = paint("f70924", 0.24, 0.25),
    black = paint("191c24", 0.3, 0.39),
    rubber = paint("141518"),
    silver = paint("bcc5cd", 0.5, 0.29),
    white = paint("ffffff"),
    gold = paint("ffcc26"),
    glass = paint("243952", 0.36, 0.2);
  const car = new TransformNode("AV01", s),
    track = new TransformNode("ridge", s);
  function put(
    m: Mesh,
    mat: PBRMaterial,
    x: number,
    y: number,
    z: number,
    parent = car,
  ) {
    m.parent = parent;
    m.position.set(x, y, z);
    m.material = mat;
    return m;
  }
  function box(
    mat: PBRMaterial,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    parent = car,
  ) {
    return put(
      B.CreateBox("panel", { width, height, depth }, s),
      mat,
      x,
      y,
      z,
      parent,
    );
  }
  function oval(
    mat: PBRMaterial,
    x: number,
    y: number,
    z: number,
    diameterX: number,
    diameterY: number,
    diameterZ: number,
  ) {
    return put(
      B.CreateSphere(
        "shell",
        { diameterX, diameterY, diameterZ, segments: 14 },
        s,
      ),
      mat,
      x,
      y,
      z,
    );
  }
  box(black, 0, 0.13, -0.36, 1.64, 0.1, 3.25);
  oval(red, 0, 0.39, -0.08, 0.88, 0.66, 4.38);
  oval(red, 0, 0.64, -1, 0.59, 1.03, 1.65);
  oval(black, 0, 1, -0.54, 0.34, 0.23, 0.21);
  oval(black, 0, 0.68, 0.24, 0.62, 0.22, 1.02);
  oval(gold, 0, 0.84, 0.07, 0.39, 0.42, 0.42);
  oval(glass, 0, 0.88, 0.19, 0.396, 0.15, 0.29);
  box(red, 0, 0.35, 1.68, 0.36, 0.21, 1.65).rotation.x = 0.14;
  box(white, 0, 0.46, 1.74, 0.087, 0.012, 1.52).rotation.x = 0.14;
  box(red, 0, 0.96, -2.1, 1.85, 0.11, 0.38);
  box(black, 0, 0.75, -2.09, 1.86, 0.09, 0.44);
  box(black, 0, 0.51, -2.09, 0.09, 0.67, 0.12);
  box(red, 0, 0.35, -2.18, 0.16, 0.16, 0.06);
  for (let i = 0; i < 3; i++)
    box(
      i === 1 ? red : black,
      0,
      0.12 + 0.07 * i,
      2.48 - i * 0.16,
      1.98,
      0.05,
      0.22,
    ).rotation.x = 0.19;
  const wheel = put(
    B.CreateTorus("steering", { diameter: 0.32, thickness: 0.035 }, s),
    black,
    0,
    0.77,
    0.64,
  );
  wheel.rotation.x = Math.PI / 2;
  box(silver, 0, 0.79, 0.64, 0.27, 0.084, 0.04);
  const wheels: { hub: TransformNode; rotor: TransformNode; z: number }[] = [];
  for (const side of [-1, 1]) {
    oval(red, side * 0.55, 0.39, -0.43, 0.59, 0.54, 2.32);
    oval(black, side * 0.56, 0.43, 0.51, 0.46, 0.28, 0.52);
    box(white, side * 0.77, 0.44, -0.43, 0.032, 0.058, 1.32);
    box(red, side * 0.91, 0.85, -2.08, 0.045, 0.46, 0.52);
    box(red, side * 0.97, 0.22, 2.35, 0.045, 0.29, 0.57);
    box(black, side * 0.28, 0.89, 0.23, 0.042, 0.048, 0.85).rotation.y =
      -side * 0.21;
    box(red, side * 0.59, 0.77, 0.68, 0.22, 0.11, 0.14);
    for (const z of [-1.66, 1.64]) {
      const hub = new TransformNode("axle", s);
      hub.parent = car;
      hub.position.set(side * 0.84, 0.36, z);
      const rotor = new TransformNode("rotor", s);
      rotor.parent = hub;
      const width = z < 0 ? 0.43 : 0.34;
      put(
        B.CreateCylinder(
          "slick",
          { diameter: 0.72, height: width, tessellation: 40 },
          s,
        ),
        rubber,
        0,
        0,
        0,
        rotor,
      ).rotation.z = Math.PI / 2;
      for (const r of [0.54, 0.43, 0.16]) {
        put(
          B.CreateTorus(
            "rim",
            {
              diameter: r,
              thickness: r === 0.54 ? 0.014 : 0.038,
              tessellation: 32,
            },
            s,
          ),
          r === 0.54 ? gold : silver,
          (side * width) / 2,
          0,
          0,
          rotor,
        ).rotation.z = Math.PI / 2;
      }
      for (let i = 0; i < 5; i++)
        box(
          black,
          side * (width / 2 + 0.01),
          0,
          0,
          0.03,
          0.41,
          0.03,
          rotor,
        ).rotation.x = (i * Math.PI) / 5;
      for (const a of [-1, 1])
        box(
          black,
          side * 0.54,
          0.35,
          z + a * 0.22,
          0.86,
          0.05,
          0.06,
        ).rotation.y = side * a * 0.56;
      wheels.push({ hub, rotor, z });
    }
  }
  box(black, 0, 0.84, 0.69, 0.035, 0.2, 0.04);
  function sign(
    label: string,
    width: number,
    height: number,
    x: number,
    y: number,
    z: number,
    parent: TransformNode,
  ) {
    const tex = new DynamicTexture(
      label,
      { width: 1024, height: 128 },
      s,
      false,
    );
    tex.drawText(
      label,
      null,
      96,
      "italic bold 91px Arial",
      "white",
      "#11141d",
      true,
    );
    const mat = new StandardMaterial(label, s);
    mat.emissiveTexture = tex;
    mat.disableLighting = true;
    const panel = B.CreatePlane(label, { width, height }, s);
    panel.material = mat;
    panel.parent = parent;
    panel.position.set(x, y, z);
  }
  sign("A P E X", 1.78, 0.205, 0, 0.936, -2.301, car);
  sign("APEX  VELOCITY", 27, 3.4, 0, 7, 110, track);
  for (const side of [-1, 1]) {
    box(black, side * 13.8, 4, 110, 0.45, 8, 0.45, track);
    for (let i = 1; i < 6; i++) {
      const z = i * 15 + side * 3;
      for (const j of [-1, 1])
        box(white, side * 3 + j * 1.4, 0.017, z, 0.1, 0.015, 1.3, track);
      box(white, side * 3, 0.017, z + 0.6, 2.9, 0.015, 0.1, track);
    }
  }
  car.getChildMeshes().forEach((m) => shadows.addShadowCaster(m, false));

  const stage = box(
    paint("15161c"),
    0,
    -0.06,
    0,
    700,
    0.1,
    700,
    new TransformNode("studio", s),
  );
  stage.receiveShadows = true;
  box(paint("70874a"), 0, -0.12, 0, 1600, 0.2, 1600, track).receiveShadows =
    true;
  function strip(
    mat: PBRMaterial,
    a: number,
    b: number,
    y: number,
    h = 0,
    start = 0,
    count = N,
  ) {
    const paths = (a > b ? [b, a] : [a, b]).map((d, j) =>
      Array.from({ length: count + 1 }, (_, k) => {
        const p = segments[(start + k) % N];
        return new V(p.x + p.tz * d, y + j * h, p.z - p.tx * d);
      }),
    );
    const m = put(
      B.CreateRibbon("strip", { pathArray: paths }, s),
      mat,
      0,
      0,
      0,
      track,
    );
    m.receiveShadows = true;
  }
  strip(paint("43464c"), -8, 8, 0);
  const gravel = paint("bfab8d");
  for (const side of [-1, 1]) {
    strip(white, side * 7.48, side * 7.68, 0.012);
    strip(gravel, side * 8, side * 14, 0);
    strip(silver, side * 14, side * 14, 0, 1);
    strip(black, side * 14, side * 14, 1, 1.5);
    for (let i = 0; i < N; i += 4)
      strip(i % 8 ? white : red, side * 7.7, side * 8.55, 0.018, 0, i, 4);
  }
  for (let i = 0; i < 32; i++)
    box(
      (i + Math.floor(i / 16)) % 2 ? white : black,
      (i % 16) - 7.5,
      0.014,
      Math.floor(i / 16) * 0.55,
      1,
      0.02,
      0.55,
      track,
    );
  for (let i = 0; i < 10; i++) {
    box(glass, 22, 3, i * 12, 10, 6, 11.8, track);
    box(white, 22, 6, i * 12, 12, 0.4, 12, track);
    box(red, 16.9, 3.7, i * 12, 0.2, 0.42, 12, track);
    for (let j = 0; j < 6; j++)
      box(
        j % 2 ? red : silver,
        -17 - j * 1.5,
        1 + j * 0.64,
        i * 12,
        1.6,
        0.8,
        12,
        track,
      );
  }
  const mountain = paint("617586");
  for (let i = 0; i < 54; i++) {
    const a = i * 2.4;
    put(
      B.CreateCylinder(
        "peak",
        {
          diameterTop: 18,
          diameterBottom: 345,
          height: 130 + 90 * Math.sin(i * 12),
          tessellation: 7,
        },
        s,
      ),
      mountain,
      120 + 570 * Math.sin(a),
      0,
      570 * Math.cos(a),
      track,
    );
  }
  for (const mat of s.materials) {
    const group = track
      .getChildMeshes()
      .filter((m): m is Mesh => m instanceof Mesh && m.material === mat);
    if (group.length > 1) {
      const merged = Mesh.MergeMeshes(group, true, true)!;
      merged.parent = track;
      merged.receiveShadows = true;
    }
  }
  const sky = new Color4(0.48, 0.74, 0.95, 1),
    night = new Color4(0.065, 0.068, 0.08, 1);
  s.fogColor = new Color3(0.76, 0.84, 0.91);
  s.fogDensity = 0.0026;
  let orbit = 0;
  return {
    e,
    backend: e instanceof WebGPUEngine ? "WebGPU" : "WebGL 2",
    quality(low: boolean) {
      e.setHardwareScalingLevel(
        low ? 1.45 : 1 / Math.min(devicePixelRatio, 1.5),
      );
      s.shadowsEnabled = !low;
      e.resize();
    },
    draw(c: Car, menu: boolean, cockpit: boolean) {
      track.setEnabled(!menu);
      stage.setEnabled(menu);
      s.clearColor = menu ? night : sky;
      s.fogMode = menu ? 0 : Scene.FOGMODE_EXP2;
      car.position.set(menu ? 0 : c.x, 0, menu ? 0 : c.z);
      car.rotation.y = menu ? 0 : c.heading;
      sun.position.copyFrom(car.position).addInPlaceFromFloats(-10, 20, -8);
      for (const { hub, rotor, z } of wheels) {
        rotor.rotation.x = c.spin;
        if (z > 0) hub.rotation.y = c.steer * 0.24;
      }
      wheel.rotation.y = c.steer;
      const ratio = e.getAspectRatio(cam);
      cam.fov = menu ? 0.59 : ratio < 1 ? 1.24 : 0.98;
      if (menu) {
        orbit += 0.00019 * e.getDeltaTime();
        const dist = ratio < 1 ? 10.6 / ratio : Math.max(9.4, 19.4 / ratio),
          a = 1.05 + 0.21 * Math.sin(orbit);
        cam.position.set(dist * Math.sin(a), dist * 0.237, dist * Math.cos(a));
        cam.setTarget(new V(0, ratio < 1 ? 1.65 : 0.5, ratio < 1 ? 0 : -2.85));
      } else {
        const f = new V(Math.sin(c.heading), 0, Math.cos(c.heading));
        cam.position
          .copyFrom(car.position)
          .addInPlace(f.scale(cockpit ? 0.33 : -7.8));
        cam.position.y = cockpit ? 1.035 : 2.74;
        const target = car.position.add(f.scale(cockpit ? 15 : 7));
        target.y = cockpit ? 0.76 : 0.52;
        cam.setTarget(target);
      }
      s.render();
    },
  };
}
