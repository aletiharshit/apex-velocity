import {
  Scene,
  Vector3,
  Color3,
  MeshBuilder,
  Texture,
  StandardMaterial,
  HDRCubeTexture,
  ImageProcessingConfiguration,
  TransformNode,
  DynamicTexture,
} from "@babylonjs/core";
export function lighting(s: Scene, car: TransformNode) {
  const load = (name: string) =>
    new HDRCubeTexture(
      "/maps/" + name + "_1k.hdr",
      s,
      matchMedia("(pointer:coarse)").matches ? 128 : 256,
      false,
      true,
      false,
      false,
    );
  const day = load("kloofendal_48d_partly_cloudy_puresky");
  const studio = load("studio_small_08");
  const sky = MeshBuilder.CreateBox("sky", { size: 1240 }, s);
  sky.infiniteDistance = true;
  sky.applyFog = false;
  const skyMat = new StandardMaterial("backdrop", s);
  skyMat.backFaceCulling = false;
  skyMat.disableLighting = true;
  skyMat.diffuseColor = Color3.Black();
  skyMat.specularColor = Color3.Black();
  sky.material = skyMat;
  const post = s.imageProcessingConfiguration;
  post.toneMappingEnabled = true;
  post.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
  post.contrast = 1.06;
  const patch = new DynamicTexture("floor occlusion", 256, s, true);
  const ctx = patch.getContext() as unknown as CanvasRenderingContext2D;
  for (let i = 60; i > 0; i--) {
    ctx.fillStyle = "rgba(0,0,0,.035)";
    ctx.beginPath();
    ctx.ellipse(128, 128, 55 + i, 75 + i * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Local occlusion at the tyre contact patches, also visible without shadow maps.
  for(const side of [-1,1])for(const front of [true,false]){
    ctx.save()
    ctx.translate(128+side*(front?.841:.795)*256/2.95,128-(front?1.696:-1.854)*256/5.9)
    ctx.scale(front?23:27,14)
    const falloff=ctx.createRadialGradient(0,0,.18,0,0,1)
    falloff.addColorStop(0,'rgba(0,0,0,.91)')
    falloff.addColorStop(1,'rgba(0,0,0,0)')
    ctx.fillStyle=falloff;ctx.fillRect(-1,-1,2,2)
    ctx.restore()
  }
  patch.hasAlpha = true;
  patch.update();
  const contact = MeshBuilder.CreateGround(
    "undertray shade",
    { width: 2.95, height: 5.9 },
    s,
  );
  contact.parent = car;
  contact.position.y = 0.041;
  const ink = new StandardMaterial("shadow", s);
  ink.diffuseTexture = patch;
  ink.disableLighting = true;
  ink.useAlphaFromDiffuseTexture = true;
  ink.disableDepthWrite = true;
  contact.material = ink;

  let active = "";
  const skies = new Map<number, HDRCubeTexture>();
  let evening: HDRCubeTexture | undefined;
  return (menu: boolean, mode: number,cloud=0) => {
    const next = menu ? "studio" : mode+"-"+Math.round(cloud*64);
    if (next === active) return;
    active = next;
    sky.setEnabled(!menu && mode !== 3);
    const env = mode === 1 && !menu ? (evening ??= load("venice_sunset")) : day;
    s.environmentTexture = menu ? studio : env;
    s.environmentIntensity = menu ? 0.68 : [0.51, 0.65, 0.48, 0.29][mode]*(1-.23*cloud);
    post.exposure = menu ? 1.18 : [1.09, 1.14, 1.07, 1.16][mode]*(1+.07*cloud);
    const key = env === day ? 0 : 1;
    if (!skies.has(key)) {
      const backdrop = env.clone() as HDRCubeTexture;
      backdrop.coordinatesMode = Texture.SKYBOX_MODE;
      skies.set(key, backdrop);
    }
    skyMat.emissiveColor=!menu?new Color3(.32,.36,.43).scale(cloud):Color3.Black()
    skyMat.reflectionTexture = skies.get(key)!;
    skyMat.reflectionTexture.level =
      menu?1:(1-.84*cloud)*(mode===1?.71:mode===2?.83:1);
  };
}
