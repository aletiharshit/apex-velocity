import {grandstand,wetReflection} from './ridge.ts'
import {incidents} from "./incident.ts"
import {apron} from './apron.ts'
import {approach} from '../vehicle-physics/index.ts'
import {grid} from './grid.ts'
import { service } from "./service.ts";
import {atmosphere} from "../vehicle-physics/environment.ts";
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
  type AbstractMesh,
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
  // Babylon normally asks even disabled skinned meshes whether they
  // are ready before checking visibility. Filter disabled garage rigs,
  // spares and inactive service hardware before that per-mesh work.
  const candidates={data:[] as AbstractMesh[],length:0}
  s.getActiveMeshCandidates=()=>{
    let count=0
    for(const mesh of s.meshes)if(mesh.isEnabled())candidates.data[count++]=mesh
    candidates.data.length=candidates.length=count
    return candidates
  }
  s.skipPointerMovePicking=true
  cam.minZ = 0.04;
  cam.maxZ = 1500;
  const fill=new HemisphericLight("sky",new V(0,1,0),s)
  fill.diffuse=new Color3(.83,.91,1)
  fill.groundColor=new Color3(.23,.20,.18)
  fill.intensity=.27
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
    return panel;
  }
  sign("A P E X", 1.16, 0.127, 0, 0.873, -2.455, car);
  for(const [dist,title] of [[0,"PIT  â€º"],[layout.pit.split,String(layout.pit.limit)],[layout.pit.merge,"EXIT"]] as const){
    const p=segments[layout.pit.at.findIndex(d=>d>=dist)]
    const offset=layout.pit.outer(dist)-.35
    sign(title,1.95,.88,p.x+p.tz*offset,p.y+1.85,p.z-p.tx*offset,track)
    const panel=track.getChildMeshes().at(-1)!
    panel.rotation.y=Math.atan2(p.tx,p.tz)-.22
    box(silver,p.x+p.tz*offset,p.y+.72,p.z-p.tx*offset,.08,1.45,.08,track)
  }
  const straight=layout.id==="ridge"||segments.slice(0,Math.ceil(125*N/layout.length)).every(p=>Math.abs(p.x)<2)
 if(straight){
  sign("APEX  VELOCITY", 27, 3.4, 0, 7, 110, track);
  box(black,0,7,110.45,28,3.5,.8,track)
  for(const y of [8.82,10.07])box(silver,0,y,110,28,.11,.11,track)
  for(let j=0;j<20;j++){
    box(silver,-13.3+1.4*j,9.45,110,1.9,.1,.1,track).rotation.z=(j%2?1:-1)*.73
  }
  box(red,0,5.27,110,27.8,.11,.32,track)
  // Complete the bridge across pit road to its outboard column.
  for(const y of [5.55,8.6])box(black,18.5,y,110,9.4,.26,.42,track)
  for(let i=0;i<4;i++){
    box(silver,15.125+2.25*i,7.075,110,3.8,.14,.16,track).rotation.z=(i%2?1:-1)*.936
  }
  for(const x of [-13.8,23]){
    box(black,x,8.23,110,.45,1.1,.45,track)
    box(silver,x,2.55,110.45,.21,5.1,.22,track)
    for(let i=0;i<10;i++)box(silver,x, .4+i*.49,110.27,.15,.09,.62,track)
  }
  // Inspection catwalk with toe board, intermediate rail and uprights.
  box(black,0,8.82,109.65,28,.1,1.1,track)
  for(const y of [9.38,10])box(silver,0,y,109.14,28,.049,.049,track)
  for(let i=-7;i<=7;i++)box(silver,i*1.96,9.4,109.14,.055,1.21,.055,track)
  for (const side of [-1, 1]) {
    box(black, side>0?23:-13.8, 4, 110, 0.45, 8, 0.45, track);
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
    paint("44474e", 0.27, 0.31),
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
  // Recessed strip lighting and dark aluminium ceiling channels.
  for(const x of [-3.2,-1.8,1.8,3.2]){
    box(enamel,x,3.56,0,.39,.105,11.8,stage)
    box(neon,x,3.5,0,.26,.025,11.7,stage)
  }
  box(wall,0,3.72,0,10,.17,12,stage)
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
  const guide=s.getMeshByName("pit guidance")!
  const pit=layout.pit
  pit.boxes.forEach((d,j)=>{
    const i=pit.at.findIndex(a=>a>=d),p=segments[i]
    const bay=new TransformNode('stall',s)
    bay.parent=track;bay.position.set(p.x+p.tz*(pit.bay+4),p.y,p.z-p.tx*(pit.bay+4))
    bay.rotation.y=Math.atan2(p.tx,p.tz)

    if(!straight||pit.start!==0){
      box(black,4,2.5,0,7,5,11.85,bay)
      box(silver,3.6,5,0,8,.25,12,bay)
      box(red,.36,4,0,.3,.43,12,bay)
      for(const z of [-2.8,2.8]){
        box(enamel,.42,1.65,z,.22,3.3,5.1,bay)
        for(let n=1;n<=5;n++)box(silver,.28,n*.55,z,.055,.045,5,bay)
        box(neon,.15,3.51,z,.1,.065,5,bay)
      }
    }
  })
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
        const station=pit.at[(start+k)%N]
        if(d>0&&station>=0&&station<=pit.length&&!pit.divided(station))return new V(p.x+p.tz*off,p.y+.001,p.z-p.tx*off)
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
    box(glass, 30.0, 3, i * 12, 10, 6, 11.8, track);
    box(white, 30.0, 6, i * 12, 12, 0.4, 12, track);
    box(red, 24.9, 3.7, i * 12, 0.2, 0.42, 12, track);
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
    box(concrete, 24.7, 2.84, z, 0.55, 5.7, 0.32, track);
    box(shade, 24.92, 1.55, z + 3, 0.12, 3.1, 5.5, track);
    for (let j = 0; j < 4; j++)
      box(silver, 24.8, 1 + j * 0.49, z + 3, 0.12, 0.045, 5.4, track);
    box(black, 24.36, 5.89, z, 1.7, 0.18, 6, track);
    box(light, 23.49, 5.66, z, 0.09, 0.07, 5.7, track);
    box(silver, -26, 6.2, z, 0.18, 12.4, 0.18, track);
    box(shade, -21, 11.3, z, 13, 0.19, 6, track).rotation.z = -0.105;
    box(white, -14.53, 10.57, z, 0.19, 0.61, 6, track);
    box(silver, -20.4, 10.58, z, 11.7, 0.14, 0.14, track);
    for (let j = 0; j < 5; j++)
      box(shade, -17 - j * 1.5, 1.59 + j * 0.64, z, 1.4, 0.14, 6, track);
  }
  if(straight){
    // Lightweight cantilever bays, glazing mullions and overhead service gantries.
    for(let j=0;j<20;j++){
      const z=j*6-5
      box(silver,-20.2,8.65,z,12.5,.16,.16,track).rotation.z=.34
      box(light,-15.3,10.22,z+3,.36,.1,5.6,track)
      box(enamel,25.2,7.46,z+3,.45,2.36,6,track)
      box(glass,25.0,7.36,z+3,.22,2.04,5.86,track)
      for(let k=0;k<3;k++)box(silver,24.85,7.38,z+k*2,.09,2.07,.075,track)
      box(white,29.5,8.71,z+3,12,.22,6,track)
      box(light,23.6,8.55,z+3,.08,.08,5.9,track)
      box(silver,24.4,9.25,z,.1,1.03,.1,track)
      box(silver,24.4,9.75,z+3,.09,.09,6,track)
      box(silver,24.4,9.25,z+3,.085,.085,6.06,track).rotation.x=j%2?.16:-.16
    }
  }
  if(layout.id==='ridge'){
    grandstand(s,track)
    // Twin rails and raked steel braces along the public concourse.
    for(const y of [2,2.55,3.12])box(silver,-15.96,y,54,.06,.053,120,track)
    for(let j=0;j<20;j++){
      const z=j*6-5
      box(silver,-15.96,2.3,z,.065,1.7,.065,track)
      box(black,-16.08,1.16,z+3,.08,1.23,5.97,track)
      box(red,-16,1.73,z+3,.06,.08,5.97,track)
      box(silver,-20,10.18,z+1.5,10.8,.08,.08,track).rotation.y=.27
      box(silver,-20,10.18,z+4.5,10.8,.08,.08,track).rotation.y=-.27
      box(black,24.58,4.86,z+3,.22,1.32,5.84,track)
      box(red,24.44,4.23,z+3,.1,.09,5.84,track)
      for(let i=0;i<4;i++)box(light,24.45,4.84,z+.52+i*.24,.04,.71,.11,track).rotation.x=.36
    }
    for(let i=0;i<5;i++){
      const signboard=sign('RIDGE    /    APEX',11,1.1,-15.91,1.15,i*24+6,track)
      signboard.rotation.y=-Math.PI/2
    }
  }
  const towers=Math.ceil(layout.length/42)
  for (let i = 0; i < towers; i++) {
    const p = segments[Math.floor(i*N/towers)];
    const side=i%2===0?1:-1
    const x = p.x + p.tz * 15*side,
      z = p.z - p.tx * 15*side;
    if(project(x,z).apron&&side>0||project(x,z).distance<14)continue;box(silver, x, 7+p.y, z, 0.17, 14, 0.17, track);
    box(shade, x, 14+p.y, z, 3, 1.2, 0.32, track);
    box(light,x,13.95+p.y,z+.18,2.82,.92,.04,track)
    box(silver,x-p.tz*side*3,12+p.y,z+p.tx*side*3,.14,.14,6,track).rotation.y=Math.atan2(-p.tz,p.tx)
    box(light,x-p.tz*side*5.6,11.9+p.y,z+p.tx*side*5.6,.8,.13,2,track).rotation.y=Math.atan2(p.tx,p.tz)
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
  // Circuit scenery stays in world space. Guidance and weather keep
  // their existing visibility and material updates.
  for(const mesh of track.getChildMeshes()){
    if(mesh!==guide&&!mesh.skeleton&&!mesh.billboardMode&&mesh.animations.length===0)
      mesh.freezeWorldMatrix()
  }
  const reflection=layout.id==="ridge"?wetReflection(s,track,asphalt,car):undefined
  let detail=0,reflectionBudget=true
  const sky = new Color4(0.48, 0.74, 0.95, 1),
    storm=new Color4(.41,.48,.56,1),
    night = new Color4(0.065, 0.068, 0.08, 1);
  s.fogColor = new Color3(0.76, 0.84, 0.91);
  s.fogDensity = 0.0026;
  let orbit = 0,
    yaw = 0,
    previous = 0,
    nod = 0;
  const waiting=await apron(s,track,layout,sign)
  let guests:Parameters<ReturnType<typeof grid>>[0]=[]
  const rivals=grid(car,layout)
  let remote:ReturnType<typeof rivals>
  let showing=false,releaseTime=0,lastStops=0
  const animateService = await service(s, car, shadows);
  const weather = conditions(s, car, sun, asphalt);
  let adaptive = false,
    baseScale = 1,
    frames = 0,
    elapsed = 0;
  return {
    e,
    incident:await incidents(s,layout,shadows),
    grid:(...args:Parameters<typeof rivals>)=>{guests=args[0];remote=rivals(...args)},
    backend: e instanceof WebGPUEngine ? "WebGPU" : "WebGL 2",
    quality(level: number) {
      detail=level
      reflectionBudget=true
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
    draw(c: Car, menu: boolean, cockpit: boolean, mode = 0, serviceTime = -1,rear=false,serviceCam=true,view=0,guidance=true,hour=mode===1||mode===3?mode:0,seconds=0,studio?:{zoom:number,angle:number}) {
      const opacity=!menu&&c.ghost>0?.55:1
      if(car.metadata!==opacity){car.metadata=opacity;for(const mesh of car.getChildMeshes())mesh.visibility=opacity}

      guide.setEnabled(guidance&&!menu)
      const {rain,cloud}=atmosphere(menu?0:mode,seconds)
      fill.intensity=menu?.27:hour===3?.13:.29+.19*cloud
      shadows.setDarkness(menu?0:.13+cloud*.48)
      mode=hour
      setLighting(menu, mode,cloud);
      const watt=mode===3?6:cloud>.8?1.7:.58
      light.emissiveColor.set(watt,watt*.97,watt*.92)
      track.setEnabled(!menu);
      stage.setEnabled(menu);
      s.clearColor = menu || mode === 3 ? night : cloud>.8 ? storm : sky;
      s.fogMode = menu ? 0 : Scene.FOGMODE_EXP2;
      const surface=project(c.x,c.z,c.index)
      const base=menu?0:surface.y+(c.lane>=0?.01:0)
      car.rotation.x=menu?0:surface.pitch
      car.position.set(menu?0:c.x,base,menu?0:c.z);
      car.rotation.y = menu ? 0 : c.heading;
      weather(menu ? 0 : mode, c.speed,rain,cloud);
      sun.position
        .copyFrom(car.position)
        .subtractInPlace(sun.direction.scale(20));
      reflection?.(menu?0:rain,reflectionBudget?detail:0)
      const servicing=!menu&&c.service>=0
      const cinematic=servicing&&serviceCam
      updateCar(c, !menu && cockpit&&!cinematic, mode === 2 && menu,!menu&&!cockpit&&!rear&&!cinematic&&view===0);
      const ratio = e.getAspectRatio(cam);
      cam.fov = menu ? 0.59 : ratio < 1 ? 1.24 : 0.98;
      if (menu) {
        orbit += 0.00011 * e.getDeltaTime();
        const dist = studio?Math.max(7,12/ratio)/studio.zoom:ratio < 1 ? 10.6 / ratio : Math.max(9.4, 19.4 / ratio),
          a = studio?.angle ?? 1.015 + 0.135 * Math.sin(orbit);
        cam.position.set(dist * Math.sin(a), dist * 0.201, dist * Math.cos(a));
        cam.setTarget(studio?new V(0,.12,0):new V(0, ratio < 1 ? 1.65 : 0.5, ratio < 1 ? 0 : -2.85));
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
              ? 1.09
              : 0.87 + Math.min(0.07, c.speed * 0.0009);

        cam.position
          .copyFrom(car.position)
          .addInPlace(f.scale(cockpit ? -0.055 : -6.98));
        cam.position.y = cockpit
          ? 1.023 + vibration - nod
          : 2.08 + vibration * 0.5;
        const target = car.position.add(f.scale(cockpit ? 15 : 7));
        target.y = cockpit ? 0.17 - nod * 12 : 0.57;
        if(rear){cam.position.copyFrom(car.position).addInPlace(f.scale(-2.5));cam.position.y=1.32;target.copyFrom(car.position).subtractInPlace(f.scale(16));target.y=.88}
        cam.position.y+=base+(cockpit?0:surface.pitch*6)
        target.y+=base-surface.pitch*(cockpit?15:7)
        cam.setTarget(target);
      }
      if(showing&&!servicing&&c.stops>lastStops)releaseTime=.85
      lastStops=c.stops;showing=servicing
      releaseTime=menu||servicing?0:Math.max(0,releaseTime-e.getDeltaTime()/1000)
      const t=c.poseTime
      if(servicing&&c.service<approach)animateService(-1)
      else if(releaseTime>0)animateService(5,true,true)
      else if(!servicing&&!menu&&remote&&serviceTime<0){
        remote.root.position.y=project(remote.root.position.x,remote.root.position.z).y
        animateService(remote.time,true,false,remote.root,remote.slot)
      }else animateService(servicing?Math.min(5,t*5/3.4):serviceTime,servicing, false,car,menu?0:c.slot,servicing&&c.clearing)
      if(cinematic){
        // Track across the open side of the stall. Zoom from above the gun operator.
        const ease=(a:number,b:number)=>{const u=Math.max(0,Math.min(1,((c.service<approach?c.service-approach:t)-a)/(b-a)));return u*u*(3-2*u)}
        const side=ease(.18,.92),close=ease(.82,1.42)*(1-ease(2.05,2.61)),rear=ease(2.25,3.34)
        const x=-4.4-1.95*(1-ease(-approach,0))-side*1.55+close*1.75+rear*1.5,z=4.55*(1-side)+close*1.85-4.4*rear
        const local=(x:number,y:number,z:number)=>new V(c.x+x*Math.cos(c.heading)+z*Math.sin(c.heading),base+y,c.z-x*Math.sin(c.heading)+z*Math.cos(c.heading))
        cam.position.copyFrom(local(x,2.94+close*.32,z))
        cam.fov=(ratio<1?1.21:.88)-close*.27
        cam.setTarget(local(-1.14*close,.48,1.68*close))
      }
      if (serviceTime >= 0) {
        cam.fov = ratio < 1 ? 1.12 : 0.75;
        cam.position.set(3.07 + serviceTime * 0.13, 1.22, 4.29);
        cam.setTarget(new V(0.78, 0.55, 1.04));
      }
      if(view>=2&&!menu&&!cinematic){
        const p=segments[(c.index+(view===2?9:25)-(view===2?0:c.index%25))%N]
        cam.position.set(p.x-10*p.tz,p.y+(view===2?6:2),p.z+10*p.tx)
        cam.fov=view===2?.95:.72;cam.setTarget(car.position.add(new V(0,.5,0)))
      }
      waiting(c,guests,menu,c.service>=0?Math.max(0,c.slot):remote?.slot??-1)
      if (adaptive && !menu) {
        elapsed += Math.min(150, e.getDeltaTime());
        if (++frames >= 90) {
          const avg = elapsed / frames,
            current = e.getHardwareScalingLevel();
          // Shed the second scene pass before reducing resolution further.
          // Hysteresis prevents material recompilation near the frame budget.
          if(avg>37)reflectionBudget=false
          else if(avg<21&&current<=baseScale+.001)reflectionBudget=true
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
