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
  // World-space tyre mist. Separate emitters leave their wakes behind the car.
  const foam=new DynamicTexture("mist",64,s,false)
  const brush=foam.getContext() as unknown as CanvasRenderingContext2D
  const gradient=brush.createRadialGradient(32,32,0,32,32,32)
  gradient.addColorStop(0,"#ffffff")
  gradient.addColorStop(1,"#ffffff00")
  brush.fillStyle=gradient
  brush.fillRect(0,0,64,64)
  foam.hasAlpha=true
  foam.update()
  const wakes=[-1,1].map(side=>{
    const spray=new ParticleSystem("wheel mist",mobile?48:150,s)
    spray.particleTexture=foam
    spray.emitter=new Vector3()
    spray.minEmitBox.set(-.14,0,-.1)
    spray.maxEmitBox.set(.14,.08,.1)
    spray.direction1.set(-1,.45,-.5)
    spray.direction2.set(1,2,.5)
    spray.updateSpeed=1/60
    spray.minLifeTime=.07
    spray.maxLifeTime=.14
    spray.minSize=.34
    spray.maxSize=.76
    spray.addSizeGradient(0,.32)
    spray.addSizeGradient(1,1.65)
    spray.blendMode=ParticleSystem.BLENDMODE_STANDARD
    spray.color1=new Color4(.72,.82,.95,.15)
    spray.color2=new Color4(.53,.62,.69,.09)
    spray.colorDead=new Color4(.62,.69,.78,0)
    return {side,spray}
  })
  let last = -1;
  return (mode: number, speed: number,water=0,cloud=0,density=1) => {
    const rain = water>.01,
      night = mode === 3,
      dusk = mode === 1;
    const forward = car.forward;
    if (rain) {
      for(const {side,spray} of wakes){
        const p=spray.emitter as Vector3
        p.copyFrom(car.position).subtractInPlace(forward.scale(2.14)).addInPlace(car.right.scale(.8*side))
        p.y+=.09
        // Fade before the wake reaches the chase camera.
        spray.maxLifeTime=Math.min(.35,3/Math.max(1,speed))
        spray.minLifeTime=spray.maxLifeTime*.56
        spray.emitRate=Math.min(mobile?95:290,Math.max(0,speed-3)*8)*water*density
      }
      (drops.emitter as Vector3)
        .copyFrom(car.position)
        .addInPlace(forward.scale(speed * 0.34 + 1));
      drops.maxScaleY = 1.3 + speed * 0.025;
    }
    if (night)
      lamp.position.copyFrom(car.position).addInPlace(forward.scale(6)).y = 8;
    const state=mode*100000+Math.round(cloud*100)*1000+Math.round(water*100)
    drops.emitRate=count*2.4*water*density
    if(drops instanceof GPUParticleSystem){
      const cap=Math.ceil(count*density)
      if(drops.activeParticleCount!==cap)drops.activeParticleCount=cap
    }
    if(last===state)return
    if(last<0||rain!==drops.isStarted()){
    for(const {spray} of wakes)if(rain)spray.start();else spray.stop()
    if (rain) drops.start();
    else drops.stop();
    }
    last=state;
    lamp.setEnabled(night);
    lamp.intensity = 285;
    sun.intensity = (night ? 1.48 : dusk ? 2.65 : mode===2?1.94:2.35)*(1-.59*cloud);
    sun.diffuse = night
      ? new Color3(0.76, 0.82, 0.96)
      : dusk
        ? new Color3(1, 0.47, 0.21)
        : Color3.White();
    sun.direction.copyFromFloats(
      dusk ? -0.86 : mode===2?.85:.5,
      dusk ? -0.29 : mode===2?-.47:-1,
      dusk ? -0.4 : 0.42,
    );
    s.fogDensity = (night?.006:dusk?.0038:.0026)+.0024*cloud+.006*water;
    s.fogColor = night
      ? new Color3(0.13, 0.16, 0.22)
      : dusk
        ? new Color3(0.98, 0.65, 0.46)
        : rain
          ? new Color3(0.48, 0.54, 0.61)
          : new Color3(0.76, 0.84, 0.91);
    road.roughness = 0.89-.53*water;
    if(road.bumpTexture)road.bumpTexture.level=.46-.29*water;
    road.albedoColor = Color3.FromHexString(
      "#c2c2c0",
    ).toLinearSpace();
    road.albedoColor.scaleInPlace(1-.38*water)
    road.emissiveColor.set(.016*water,.023*water,.035*water)
    road.metallic = 0
    road.clearCoat.bumpTexture=rain?road.bumpTexture:null
    road.clearCoat.isEnabled = true;
    road.clearCoat.intensity = 0.78*water;
    road.clearCoat.roughness = .32-.19*water;
  };
}
