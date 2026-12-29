import {
  ImportMeshAsync,
  TransformNode,
  Vector3,
  Color3,
  Color4,
  DynamicTexture,
  StandardMaterial,
  MeshBuilder,
  ParticleSystem,
  type Scene,
  type PBRMaterial,
  type ShadowGenerator,
} from "@babylonjs/core";
import type { Signal } from "../vehicle-physics/control.ts";
import type { Circuit } from "../track-system/index.ts";
import type { Car } from "../vehicle-physics/index.ts";
export async function incidents(
  s: Scene,
  track: Circuit,
  shadows: ShadowGenerator,
) {
  const { meshes } = await ImportMeshAsync("/models/Pace.glb", s);
  const body = new TransformNode("AV response", s);
  const root = meshes[0];
  root.parent = body;
  body.setEnabled(false);
  const axles = new Map<string, TransformNode>();
  const bars: PBRMaterial[] = [];
  for (const m of meshes.slice(1)) {
    const id = m.name.split("_")[0];
    if (id.startsWith("Axle")) {
      if (!axles.has(id)) {
        const a = new TransformNode(id, s);
        a.parent = root;
        a.position.set(
          id.includes("-") ? -0.908 : 0.908,
          0.354,
          id.endsWith("True") ? 1.4 : -1.43,
        );
        axles.set(id, a);
      }
      const a = axles.get(id)!;
      m.parent = a;
      m.position.subtractInPlace(a.position);
    }
    if (id.startsWith("Beacon")) {
      const mat = m.material!.clone(id) as PBRMaterial;
      bars.push(mat);
      m.material = mat;
    }
    if (m.material?.name === "Signal" || m.material?.name === "Ice")
      (m.material as PBRMaterial).emissiveColor =
        m.material.name === "Signal"
          ? new Color3(2, 0.01, 0)
          : new Color3(2, 2, 2);
    shadows.addShadowCaster(m, false);
  }
  const board = MeshBuilder.CreatePlane(
    "SC marking",
    { width: 1.12, height: 0.19 },
    s,
  );
  const ink = new DynamicTexture(
    "pace marking",
    { width: 512, height: 96 },
    s,
    false,
  );
  ink.drawText(
    "SAFETY CAR",
    null,
    72,
    "bold 70px Arial",
    "#151515",
    "#ffbd13",
    true,
  );
  const mat = new StandardMaterial("plate", s);
  mat.emissiveTexture = ink;
  mat.disableLighting = true;
  board.material = mat;
  board.parent = body;
  board.position.set(0, 0.474, -2.31);
  const sparks = new ParticleSystem("impact sparks", 80, s);
  const tex = new DynamicTexture("hot metal", 16, s, false);
  const ctx = tex.getContext();
  ctx.fillStyle = "white";
  ctx.fillRect(6, 0, 4, 16);
  tex.update();
  tex.hasAlpha = true;
  sparks.particleTexture = tex;
  sparks.emitter = new Vector3();
  sparks.minEmitBox.setAll(0);
  sparks.maxEmitBox.setAll(0);
  sparks.gravity.set(0, -16, 0);
  sparks.direction1.set(-4, 1, -5);
  sparks.direction2.set(4, 5, 5);
  sparks.minLifeTime = 0.08;
  sparks.maxLifeTime = 0.39;
  sparks.minSize = 0.06;
  sparks.maxSize = 0.28;
  sparks.color1 = new Color4(1, 0.76, 0.24, 1);
  sparks.color2 = new Color4(1, 0.34, 0.1, 1);
  sparks.colorDead = new Color4(0.3, 0.08, 0, 0);
  sparks.updateSpeed = 0.016;
  sparks.emitRate = 0;
  sparks.start();
  const cloud=new DynamicTexture('Runoff grain',32,s,false)
  const brush=cloud.getContext()
  const gradient=brush.createRadialGradient(16,16,1,16,16,16)
  gradient.addColorStop(0,'white');gradient.addColorStop(1,'transparent')
  brush.fillStyle=gradient;brush.fillRect(0,0,32,32);cloud.hasAlpha=true;cloud.update()
  const dust=[-1,1].map(side=>{
    const trail=new ParticleSystem('Wheel plume',matchMedia('(pointer:coarse)').matches?48:128,s)
    trail.particleTexture=cloud;trail.blendMode=ParticleSystem.BLENDMODE_STANDARD
    trail.emitter=new Vector3();trail.minEmitBox.setAll(-.09);trail.maxEmitBox.setAll(.09)
    trail.minLifeTime=.18;trail.maxLifeTime=.59;trail.updateSpeed=.014;trail.emitRate=0;trail.start()
    return {side,trail}
  })
  const tread=new StandardMaterial('Rubber transfer',s)
  tread.diffuseColor.set(.028,.025,.025);tread.specularColor.setAll(0);tread.alpha=.34
  const stamps=Array.from({length:72},()=>{
    const m=MeshBuilder.CreateGround('Skid',{width:.3,height:1},s)
    m.material=tread;m.setEnabled(false);return m
  })
  let stamp=0,lastX=0,lastZ=0
  const colors:Record<string,Color4>={sand:new Color4(.8,.63,.39,.29),grass:new Color4(.26,.37,.11,.65),gravel:new Color4(.47,.4,.32,.48),dirt:new Color4(.45,.27,.12,.48),wet:new Color4(.82,.88,.94,.19)}
  let event = 0;
  return (signal: Signal | null, c: Car) => {
    const sc = signal?.safety;
    const enabled=!!signal&&localStorage.fx!=='off'
    if(!enabled&&stamp){for(const m of stamps)m.setEnabled(false);stamp=0}
    const ds=Math.hypot(c.x-lastX,c.z-lastZ)
    const sn=Math.sin(c.heading),cs=Math.cos(c.heading)
    for(const [i,{side,trail}] of dust.entries()){
      const w=c.wheels[i+2],color=colors[w.kind]
      const x=c.x+side*.795*cs-1.854*sn,z=c.z-side*.795*sn-1.854*cs
      const p=track.project(x,z,c.index)
      trail.emitRate=0
      if(!enabled||c.speed<1||c.service>=0)continue
      if(color){
        const fine=w.kind==='sand'||w.kind==='wet'||w.kind==='dirt'
        ;(trail.emitter as Vector3).set(x,p.y+.14,z)
        trail.color1=color;trail.color2=color
        trail.direction1.set(-sn*2-1,.5,-cs*2-1);trail.direction2.set(-sn*2+1,2.4,-cs*2+1)
        trail.gravity.y=fine?-2:-8;trail.minSize=fine?.19:.036;trail.maxSize=fine?.83:.15
        trail.emitRate=Math.min(105,c.speed*(2+5*w.slip))*(c.wet&&w.kind!=='wet'?.26:1)
      }else if(w.slip>.37&&ds>.52&&ds<4&&c.lane<0){
        const m=stamps[stamp++%stamps.length];m.setEnabled(true)
        m.position.set(x-sn*ds*.5,p.y+.012,z-cs*ds*.5);m.rotation.set(p.pitch,c.heading,0);m.scaling.z=ds+.04
      }
    }
    if(ds>.52){lastX=c.x;lastZ=c.z}
    body.setEnabled(!!sc);
    if (sc) {
      const p = track.project(sc.x, sc.z, sc.index);
      body.position.set(sc.x, p.y, sc.z);
      body.rotation.set(p.pitch, sc.heading, 0);
      for (const a of axles.values()) a.rotation.x = sc.spin;
      bars.forEach((m, i) => m.emissiveColor.setAll(0));
      if (!signal?.phase.includes("In this lap"))
        bars[
          Math.floor(performance.now() / 155) % bars.length
        ]?.emissiveColor.set(5, 1.4, 0.02);
    }
    if (
      c.event !== event &&
      signal &&
      c.impact > 2 &&
      c.event &&
      localStorage.fx !== "off"
    ) {
      (sparks.emitter as Vector3).set(
        c.contactX,
        track.segments[c.index].y + 0.29,
        c.contactZ,
      );
      sparks.manualEmitCount = Math.min(
        matchMedia("(pointer:coarse)").matches ? 22 : 64,
        Math.ceil(c.impact * 3),
      );
    }
    event = c.event;
  };
}
