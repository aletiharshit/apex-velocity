import { service } from "./service.ts";
import { conditions } from "./weather.ts";
import { lighting } from "./light.ts";
import { venue } from "./venue.ts";
import { vehicle } from "./vehicle.ts";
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
import { ridge, type Circuit } from "../track-system/index.ts";
import type { Car } from "../vehicle-physics/index.ts";
export async function create(canvas: HTMLCanvasElement, layout:Circuit=ridge) {
 const {N,segments,project}=layout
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
  new HemisphericLight("sky", new V(0, 1, 0), s).intensity = 0.27;
  const sun = new DirectionalLight("sun", new V(0.5, -1, 0.42), s);
  sun.intensity = 2.35;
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
  const setLighting = lighting(s, car);
  const updateCar = await vehicle(s, car);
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
      { width: width < 3 && height > 0.5 ? 256 : 1024, height: 128 },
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
    if (parent.name === "AV garage") panel.rotation.y = Math.PI;
    panel.position.set(x, y, z);
  }
  sign("A P E X", 1.16, 0.127, 0, 0.873, -2.455, car);
  const straight=segments.slice(0,Math.ceil(125*N/layout.length)).every(p=>Math.abs(p.x)<2)
 if(straight){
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
  }
  car.getChildMeshes().forEach((m) => shadows.addShadowCaster(m, false));

  const stage = new TransformNode("AV garage", s);
  const wall = paint("272c35", 0.36, 0.43),
    enamel = paint("11141a", 0.46, 0.27),
    seam = paint("07090d");
  const neon = paint("e3ebfc");
  neon.emissiveColor = new Color3(2.3, 2.55, 3);
  const trim = paint("8a0d1b");
  trim.emissiveColor = new Color3(0.66, 0.007, 0.016);
  const pad = box(
    paint("373a40", 0.22, 0.45),
    0,
    -0.054,
    0,
    64,
    0.1,
    64,
    stage,
  );
  pad.receiveShadows = true;
  for (let j = -7; j <= 7; j++) {
    box(seam, 0, -0.002, 1.5 * j, 36, 0.002, 0.009, stage);
    box(seam, j * 1.5, -0.002, 0, 0.009, 0.002, 36, stage);
  }
  for (const side of [-1, 1]) {
    box(white, 1.54 * side, 0.001, 0, 0.026, 0.001, 6.7, stage);
    box(trim, 1.61 * side, 0.001, 0, 0.058, 0.001, 6.7, stage);
    box(white, 0, 0.001, side * 3.34, 3.09, 0.001, 0.021, stage);
  }
  for (let i = -7; i <= 7; i++) {
    const z = i * 1.6;
    box(wall, -4.8, 2.87, z, 0.16, 5.74, 1.58, stage);
    box(enamel, -4.66, 1.95, z, 0.13, 1.91, 1.56, stage);
    box(trim, -4.57, 1.28, z, 0.065, 0.045, 1.6, stage);
    box(neon, -4.55, 2.95, z, 0.09, 0.058, 1.55, stage);
    if (i % 3 === 0) box(neon, -4.49, 2.07, z + 0.7, 0.055, 1.36, 0.04, stage);
    box(enamel, -4.1, 0.56, z, 0.84, 1.12, 1.56, stage);
    for (let k = 0; k < 5; k++) {
      box(wall, -3.65, 0.16 + k * 0.204, z, 0.05, 0.19, 1.48, stage);
      box(silver, -3.617, 0.214 + k * 0.204, z, 0.022, 0.02, 1.21, stage);
    }
    box(silver, -4.14, 1.15, z, 1.13, 0.045, 1.59, stage);
    if (i % 2 === 0) {
      box(black, -4.21, 1.97, z, 0.092, 0.71, 1.16, stage);
      for (let j = 0; j < 12; j++) {
        box(
          j % 4 ? glass : trim,
          -4.156,
          1.76 + j * 0.039,
          z,
          0.01,
          0.016,
          0.95,
          stage,
        );
      }
    }
    box(enamel, z, 2.45, -6, 0.1, 4.9, 0.13, stage);
    box(wall, z, 2.45, -6.13, 1.58, 4.9, 0.16, stage);
    box(trim, z, 0.4, -6, 1.6, 0.06, 0.14, stage);
    box(neon, z, 3.05, -6, 1.6, 0.036, 0.14, stage);
  }
  for (const mat of new Set(stage.getChildMeshes().map((m) => m.material))) {
    const panels = stage
      .getChildMeshes()
      .filter((m): m is Mesh => m instanceof Mesh && m.material === mat);
    if (panels.length > 1) {
      const combined = Mesh.MergeMeshes(panels, true, true)!;
      combined.parent = stage;
    }
  }
  const asphalt = venue(s, track, paint,layout);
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
        const off=d+Math.sign(d)*(p.width-8)
        return new V(p.x + p.tz * off,p.y+y + j * h,p.z-p.tx*off);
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
  for (const side of [-1, 1]) {
    strip(white, side * 7.48, side * 7.68, 0.012);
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
  if(straight)for (let i = 0; i < 10; i++) {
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

  const concrete = paint("aaa69e"),
    shade = paint("30363c"),
    light = paint("ede8d3");
  light.emissiveColor = new Color3(0.65, 0.61, 0.55);
  if(straight)for (let i = 0; i < 20; i++) {
    const z = i * 6 - 5;
    box(concrete, 16.7, 2.84, z, 0.55, 5.7, 0.32, track);
    box(shade, 16.92, 1.55, z + 3, 0.12, 3.1, 5.5, track);
    for (let j = 0; j < 4; j++)
      box(silver, 16.8, 1 + j * 0.49, z + 3, 0.12, 0.045, 5.4, track);
    box(black, 16.36, 5.89, z, 1.7, 0.18, 6, track);
    box(light, 15.49, 5.66, z, 0.09, 0.07, 5.7, track);
    box(silver, -26, 6.2, z, 0.18, 12.4, 0.18, track);
    box(shade, -21, 11.3, z, 13, 0.19, 6, track).rotation.z = -0.105;
    box(white, -14.53, 10.57, z, 0.19, 0.61, 6, track);
    box(silver, -20.4, 10.58, z, 11.7, 0.14, 0.14, track);
    for (let j = 0; j < 5; j++)
      box(shade, -17 - j * 1.5, 1.59 + j * 0.64, z, 1.4, 0.14, 6, track);
  }
  for (let i = 0; i < 14; i++) {
    const p = segments[Math.floor(i*N/14)];
    const x = p.x + p.tz * 17,
      z = p.z - p.tx * 17;
    if(project(x,z).distance<15)continue;box(silver, x, 7+p.y, z, 0.17, 14, 0.17, track);
    box(shade, x, 14+p.y, z, 3, 1.2, 0.32, track);
    for (let j = 0; j < 5; j++)
      box(light, x - 1.2 + j * 0.6, 14+p.y, z - 0.18, 0.5, 0.92, 0.04, track);
  }
  if(straight)for (let j = 1; j <= 3; j++) {
    sign(String(j * 50), 1.92, 1.02, -12, 1.28, 176 - j * 50, track);
    box(silver, -12, 0.6, 176.08 - j * 50, 0.09, 1.2, 0.08, track);
  }
  const windowMat=paint("283849",.48,.25)
 const accent=paint(layout.theme==='yamuna'?'ec8428':layout.theme==='stripes'?'1763bb':layout.sand?'d8b483':'b32634')
 const density=layout.buildings?11:layout.sand?75:142
 for(let j=8;j<N;j+=density){
   const p=segments[j],side=j%3?1:-1,d=side*(39+Math.sin(j*31)*10)
   const x=p.x+p.tz*d,z=p.z-p.tx*d
   if(project(x,z).distance<28||Math.abs(x)<38&&Math.abs(z)<145)continue
   const floors=layout.buildings?3+Math.floor(11*Math.abs(Math.sin(j))):1
   const h=p.y+floors*3.4
   const heading=Math.atan2(p.tx,p.tz)
   const facade=layout.theme==='oldtown'||layout.theme==='harbour'?concrete:windowMat
   box(facade,x,h/2,z,10,h,16,track).rotation.y=heading
   for(let level=0;level<floors;level++)box(level===0?accent:concrete,x,h-3.4*level,z,10.6,.32,16.5,track).rotation.y=heading
   if(layout.theme==='neon'||layout.theme==='skyline')box(light,x,h+.32,z,10.9,.29,16.7,track).rotation.y=heading
 }
  for (const mat of s.materials) {
    const group = track
      .getChildMeshes()
      .filter((m): m is Mesh => m instanceof Mesh && m.material === mat);
    if (group.length > 1 && mat.name !== "111215" && mat.name !== "tree") {
      const merged = Mesh.MergeMeshes(group, true, true)!;
      merged.parent = track;
      merged.receiveShadows = true;
    }
  }
  const sky = new Color4(0.48, 0.74, 0.95, 1),
    night = new Color4(0.065, 0.068, 0.08, 1);
  s.fogColor = new Color3(0.76, 0.84, 0.91);
  s.fogDensity = 0.0026;
  let orbit = 0,
    yaw = 0,
    previous = 0,
    nod = 0;
  const animateService = await service(s, car, shadows);
  const weather = conditions(s, car, sun, asphalt);
  let adaptive = false,
    baseScale = 1,
    frames = 0,
    elapsed = 0;
  return {
    e,
    backend: e instanceof WebGPUEngine ? "WebGPU" : "WebGL 2",
    quality(level: number) {
      e.setHardwareScalingLevel(
        [1.45, 1.15, 1 / Math.min(devicePixelRatio, 1.5), 0.8, 0.65][level],
      );
      baseScale = e.getHardwareScalingLevel();
      adaptive = level < 3;
      elapsed = frames = 0;
      s.shadowsEnabled = level > 0;
      shadows.mapSize = [512, 512, 1024, 2048, 4096][level];
      e.resize();
    },
    draw(c: Car, menu: boolean, cockpit: boolean, mode = 0, serviceTime = -1,rear=false) {
      setLighting(menu, mode);
      track.setEnabled(!menu);
      stage.setEnabled(menu);
      s.clearColor = menu || mode === 3 ? night : sky;
      s.fogMode = menu ? 0 : Scene.FOGMODE_EXP2;
      const surface=project(c.x,c.z,c.index)
      const base=menu?0:surface.y
      car.rotation.x=menu?0:surface.pitch
      car.position.set(menu?0:c.x,base,menu?0:c.z);
      car.rotation.y = menu ? 0 : c.heading;
      sun.position
        .copyFrom(car.position)
        .subtractInPlace(sun.direction.scale(20));
      weather(menu ? 0 : mode, c.speed);
      updateCar(c, !menu && cockpit, mode === 2);
      const ratio = e.getAspectRatio(cam);
      cam.fov = menu ? 0.59 : ratio < 1 ? 1.24 : 0.98;
      if (menu) {
        orbit += 0.00011 * e.getDeltaTime();
        const dist = ratio < 1 ? 10.6 / ratio : Math.max(9.4, 19.4 / ratio),
          a = 1.015 + 0.135 * Math.sin(orbit);
        cam.position.set(dist * Math.sin(a), dist * 0.201, dist * Math.cos(a));
        cam.setTarget(new V(0, ratio < 1 ? 1.65 : 0.5, ratio < 1 ? 0 : -2.85));
      } else {
        const dt = Math.min(0.083, e.getDeltaTime() / 1000);
        if (!c.started || Math.abs(yaw - c.heading) > 1) yaw = c.heading;
        yaw += (c.heading - yaw) * (1 - Math.exp(-dt * 11));
        nod +=
          (Math.max(
            -0.024,
            Math.min(
              0.024,
              ((previous - c.speed) * 0.001) / Math.max(0.001, dt),
            ),
          ) -
            nod) *
          (1 - Math.exp(-dt * 7));
        previous = c.speed;
        const offset = Math.abs(surface.offset);
        const vibration =
          Math.min(c.speed / 55, 1) *
          Math.sin(c.spin * 1.53) *
          (offset > 7.5 && offset < 8.65 ? 0.016 : 0.002);
        const angle = cockpit ? c.heading : yaw;
        const f = new V(Math.sin(angle), 0, Math.cos(angle));
        cam.fov =
          ratio < 1
            ? 1.24
            : cockpit
              ? 1.045
              : 0.87 + Math.min(0.07, c.speed * 0.0009);

        cam.position
          .copyFrom(car.position)
          .addInPlace(f.scale(cockpit ? -0.09 : -7.68));
        cam.position.y = cockpit
          ? 0.965 + vibration - nod
          : 2.43 + vibration * 0.5;
        const target = car.position.add(f.scale(cockpit ? 15 : 7));
        target.y = cockpit ? -0.49 - nod * 12 : 0.57;
        if(rear){cam.position.copyFrom(car.position).addInPlace(f.scale(-2.5));cam.position.y=1.32;target.copyFrom(car.position).subtractInPlace(f.scale(16));target.y=.88}
        cam.position.y+=base+(cockpit?0:surface.pitch*6)
        target.y+=base-surface.pitch*(cockpit?15:7)
        cam.setTarget(target);
      }
      animateService(serviceTime);
      if (serviceTime >= 0) {
        cam.fov = ratio < 1 ? 1.12 : 0.75;
        cam.position.set(3.07 + serviceTime * 0.13, 1.22, 4.29);
        cam.setTarget(new V(0.78, 0.55, 1.04));
      }
      if (adaptive && !menu) {
        elapsed += Math.min(150, e.getDeltaTime());
        if (++frames >= 90) {
          const avg = elapsed / frames,
            current = e.getHardwareScalingLevel();
          const next =
            avg > 37
              ? Math.min(baseScale * 1.35, current + 0.1)
              : avg < 23
                ? Math.max(baseScale, current - 0.1)
                : current;
          if (Math.abs(current - next) > 0.001) e.setHardwareScalingLevel(next);
          elapsed = frames = 0;
        }
      }
      s.render();
    },
  };
}
