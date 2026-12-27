import {conditions} from "./weather.ts"
import {lighting} from "./light.ts"
import {venue} from "./venue.ts"
import {vehicle} from "./vehicle.ts"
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
  new HemisphericLight("sky", new V(0, 1, 0), s).intensity = .27;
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
  const setLighting=lighting(s,car)
  const updateCar=await vehicle(s,car)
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
      { width: width<3&&height>.5?256:1024, height: 128 },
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
  sign("A P E X", 1.16, .127, 0, .873, -2.455, car);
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
  const asphalt=venue(s,track,paint)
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

  const concrete=paint('aaa69e'),shade=paint('30363c'),light=paint('ede8d3')
  light.emissiveColor=new Color3(.65,.61,.55)
  for(let i=0;i<20;i++){
   const z=i*6-5
   box(concrete,16.7,2.84,z,.55,5.7,.32,track)
   box(shade,16.92,1.55,z+3,.12,3.1,5.5,track)
   for(let j=0;j<4;j++)box(silver,16.8,1+j*.49,z+3,.12,.045,5.4,track)
   box(black,16.36,5.89,z,1.7,.18,6,track)
   box(light,15.49,5.66,z,.09,.07,5.7,track)
   box(silver,-26,6.2,z,.18,12.4,.18,track)
   box(shade,-21,11.3,z,13,.19,6,track).rotation.z=-.105
   box(white,-14.53,10.57,z,.19,.61,6,track)
   box(silver,-20.4,10.58,z,11.7,.14,.14,track)
   for(let j=0;j<5;j++)box(shade,-17-j*1.5,1.59+j*.64,z,1.4,.14,6,track)
  }
  for(let i=0;i<14;i++){
   const p=segments[i*64]
   const x=p.x+p.tz*17,z=p.z-p.tx*17
   box(silver,x,7,z,.17,14,.17,track)
   box(shade,x,14,z,3,1.2,.32,track)
   for(let j=0;j<5;j++)box(light,x-1.2+j*.6,14,z-.18,.5,.92,.04,track)
  }
  for(let j=1;j<=3;j++){sign(String(j*50),1.92,1.02,-12,1.28,176-j*50,track);box(silver,-12,.6,176.08-j*50,.09,1.2,.08,track)}
  for (const mat of s.materials) {
    const group = track
      .getChildMeshes()
      .filter((m): m is Mesh => m instanceof Mesh && m.material === mat);
    if (group.length > 1 && mat.name!=="111215") {
      const merged = Mesh.MergeMeshes(group, true, true)!;
      merged.parent = track;
      merged.receiveShadows = true;
    }
  }
  const sky = new Color4(0.48, 0.74, 0.95, 1),
    night = new Color4(0.065, 0.068, 0.08, 1);
  s.fogColor = new Color3(0.76, 0.84, 0.91);
  s.fogDensity = 0.0026;
  let orbit=0; const weather=conditions(s,car,sun,asphalt)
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
    draw(c: Car, menu: boolean, cockpit: boolean,mode=0) {
      setLighting(menu,mode)
      track.setEnabled(!menu);
      stage.setEnabled(menu);
      s.clearColor = menu||mode===3 ? night : sky;
      s.fogMode = menu ? 0 : Scene.FOGMODE_EXP2;
      car.position.set(menu ? 0 : c.x, 0, menu ? 0 : c.z);
      car.rotation.y = menu ? 0 : c.heading;
      sun.position.copyFrom(car.position).subtractInPlace(sun.direction.scale(20));weather(menu?0:mode,c.speed)
      updateCar(c,!menu&&cockpit,mode===2)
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
          .addInPlace(f.scale(cockpit ? -.054 : -7.8));
        cam.position.y = cockpit ? .954 : 2.74;
        const target = car.position.add(f.scale(cockpit ? 15 : 7));
        target.y = cockpit ? -.49 : 0.52;
        cam.setTarget(target);
      }
      s.render();
    },
  };
}

