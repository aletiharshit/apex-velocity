import {
  Scene,
  TransformNode,
  Vector3,
  DirectionalLight,
  Color3,
  Color4,
  ParticleSystem,
  GPUParticleSystem,
  DynamicTexture,
  PBRMaterial,
  PointLight,
} from "@babylonjs/core";
export function conditions(
  s: Scene,
  car: TransformNode,
  sun: DirectionalLight,
  road: PBRMaterial,
) {
  const lamp = new PointLight("track pool", new Vector3(0, 8, 0), s);
  lamp.diffuse = new Color3(0.75, 0.84, 1);
  lamp.setEnabled(false);
  const mobile = matchMedia("(pointer:coarse)").matches;
  const texture = new DynamicTexture("rain streak", 64, s, false);
  const ctx = texture.getContext();
  for (let i = 1; i < 32; i++) {
    ctx.fillStyle = "rgba(226,239,255,.04)";
    ctx.fillRect(32 - i, 0, i * 2, 64);
  }
  texture.update();
  const count = mobile ? 1800 : 6500;
  const drops = GPUParticleSystem.IsSupported
    ? new GPUParticleSystem("rain", { capacity: count }, s)
    : new ParticleSystem("rain", count, s);
  drops.particleTexture = texture;
  drops.emitter = new Vector3();
  drops.minEmitBox = new Vector3(-12, 7, -12);
  drops.maxEmitBox = new Vector3(12, 9, 12);
  drops.direction1 = new Vector3(-0.08, -1, 0.05);
  drops.direction2 = new Vector3(-0.12, -1, 0.06);
  drops.minEmitPower = 23;
  drops.maxEmitPower = 26;
  drops.minLifeTime = 0.39;
  drops.maxLifeTime = 0.45;
  drops.updateSpeed = 0.016;
  drops.emitRate = count * 2.4;
  drops.minSize = 0.1;
  drops.maxSize = 0.23;
  drops.minScaleX = 0.034;
  drops.maxScaleX = 0.048;
  drops.color1 = new Color4(0.7, 0.8, 0.9, 0.32);
  drops.color2 = new Color4(0.6, 0.72, 0.85, 0.52);
  drops.colorDead = new Color4(0.5, 0.6, 0.7, 0.06);
  drops.blendMode = ParticleSystem.BLENDMODE_STANDARD;
  let last = -1;
  return (mode: number, speed: number) => {
    const rain = mode === 2,
      night = mode === 3,
      dusk = mode === 1;
    const forward = car.forward;
    if (rain) {
      (drops.emitter as Vector3)
        .copyFrom(car.position)
        .addInPlace(forward.scale(speed * 0.34 + 1));
      drops.maxScaleY = 1.3 + speed * 0.025;
    }
    if (night)
      lamp.position.copyFrom(car.position).addInPlace(forward.scale(6)).y = 8;
    if (last === mode) return;
    last = mode;
    if (rain) drops.start();
    else drops.stop();
    lamp.setEnabled(night);
    lamp.intensity = 139;
    sun.intensity = night ? 0.6 : dusk ? 2.65 : rain ? 0.95 : 2.35;
    sun.diffuse = night
      ? new Color3(0.54, 0.64, 0.81)
      : dusk
        ? new Color3(1, 0.47, 0.21)
        : Color3.White();
    sun.direction.copyFromFloats(
      dusk ? -0.86 : 0.5,
      dusk ? -0.29 : -1,
      dusk ? -0.4 : 0.42,
    );
    s.fogDensity = rain ? 0.008 : night ? 0.006 : dusk ? 0.0038 : 0.0026;
    s.fogColor = night
      ? new Color3(0.032, 0.048, 0.104)
      : dusk
        ? new Color3(0.98, 0.65, 0.46)
        : rain
          ? new Color3(0.48, 0.54, 0.61)
          : new Color3(0.76, 0.84, 0.91);
    road.roughness = rain ? 0.31 : 0.86;
    road.albedoColor = Color3.FromHexString(
      rain ? "#969ca3" : "#aeafb3",
    ).toLinearSpace();
    road.metallic = rain ? 0.18 : 0;
    road.clearCoat.isEnabled = true;
    road.clearCoat.intensity = rain ? 0.78 : 0;
    road.clearCoat.roughness = 0.18;
  };
}
