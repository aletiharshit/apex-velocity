import {
  Color3,
  DynamicTexture,
  MeshBuilder,
  MirrorTexture,
  PBRMaterial,
  Plane,
  Scene,
  StandardMaterial,
  Texture,
  TransformNode,
} from "@babylonjs/core";

// Twelve stepped rows in one material batch. Draw a seeded set of spectator
// silhouettes into an alpha-tested atlas once per Ridge scene.
export function grandstand(scene: Scene, track: TransformNode) {
  const atlas = new DynamicTexture(
    "Ridge north stand",
    { width: 1024, height: 512 },
    scene,
    true,
  );
  const ctx = atlas.getContext() as unknown as CanvasRenderingContext2D;
  let state = 317;
  const rand = () =>
    (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  const coats = [
    "#ae1935",
    "#212a35",
    "#295778",
    "#cfd6d3",
    "#e6ac3e",
    "#445054",
    "#d85533",
    "#ddd9d6",
  ];
  const faces = ["#bd8866", "#85563f", "#d69d75", "#955e45"];
  for (let j = 0; j < 4; j++) {
    ctx.save();
    ctx.translate(0, j * 128);
    // Back of the seat, kept below head height for gaps between rows.
    ctx.fillStyle = "#424954";
    ctx.fillRect(0, 65, 1024, 63);
    ctx.fillStyle = "#697482";
    ctx.fillRect(0, 65, 1024, 4);
    for (let k = 0; k < 48; k++) {
      if (rand() < 0.09 || k % 24 === 0) continue;
      const x = k * 21.33 + 10 + rand() * 3,
        y = 21 + rand() * 12;
      ctx.fillStyle = coats[Math.floor(rand() * coats.length)];
      ctx.beginPath();
      ctx.ellipse(x, y + 24, 10, 26, rand() * 0.3 - 0.15, 0, Math.PI * 2);
      ctx.fill();
      if (rand() < 0.16) {
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x, y + 8);
        ctx.lineTo(x + 9, y - 12);
        ctx.lineTo(x + 6, y - 24);
        ctx.stroke();
      }
      ctx.fillStyle = faces[Math.floor(rand() * faces.length)];
      ctx.beginPath();
      ctx.ellipse(x, y - 5, 5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rand() < 0.28 ? "#bc162e" : "#252526";
      ctx.fillRect(x - 5, y - 12, 11, 5);
      ctx.fillStyle = "#30374a";
      ctx.fillRect(x - 8, y + 37, 6, 29);
      ctx.fillRect(x + 2, y + 37, 6, 29);
    }
    ctx.fillStyle = "#262b36";
    ctx.fillRect(0, 118, 1024, 10);
    ctx.restore();
  }
  atlas.hasAlpha = true;
  atlas.wrapU = Texture.WRAP_ADDRESSMODE;
  atlas.update(false);
  const m = new StandardMaterial("Ridge spectators", scene);
  m.diffuseTexture = atlas;
  m.backFaceCulling = false;
  m.specularColor = Color3.Black();
  m.useAlphaFromDiffuseTexture = true;
  m.emissiveTexture = atlas;
  m.emissiveColor = new Color3(0.74, 0.74, 0.74);
  m.disableLighting = true;
  m.transparencyMode = StandardMaterial.MATERIAL_ALPHATEST;
  m.alphaCutOff = 0.36;
  atlas.anisotropicFilteringLevel = 8;
  for (let j = 0; j < 12; j++) {
    const v = (j % 4) / 4,
      u = (j * 0.27) % 1;
    const row = MeshBuilder.CreatePlane(
      "tier",
      { width: 120, height: 1.37 },
      scene,
    );
    row.setVerticesData("uv", [
      u,
      v + 0.249,
      u + 5,
      v + 0.249,
      u + 5,
      v + 0.001,
      u,
      v + 0.001,
    ]);
    row.rotation.y = -Math.PI / 2;
    row.position.set(-16.55 - j * 0.74, 2.22 + j * 0.345, 54);
    row.parent = track;
    row.material = m;
  }
}

// Flat Ridge only. Exclude the receiver, particles and every overlay from
// the reflection pass. Keep the HDR environment on low and touch presets.
export function wetReflection(
  scene: Scene,
  track: TransformNode,
  road: PBRMaterial,
  car: TransformNode,
) {
  const touch = matchMedia("(pointer:coarse)");
  let mirror: MirrorTexture | undefined;
  return (wet: number, size: number, interval:number) => {
    if (!size || wet < 0.015 || touch.matches) {
      if (mirror && road.reflectionTexture === mirror)
        road.reflectionTexture = null;
      return;
    }
    if (!mirror) {
      mirror = new MirrorTexture("Wet Ridge", size, scene, false);
      mirror.mirrorPlane = new Plane(0, -1, 0, 0.025);
      mirror.renderParticles = false;
      mirror.renderSprites = false;
      mirror.renderList = [
        ...track.getChildMeshes(),
        ...car.getChildMeshes(),
      ].filter(
        (m) =>
          m.name !== "pit guidance" &&
          m.material !== road &&
          m.material?.alpha === 1 &&
          m.name !== "undertray shade",
      );
      const sky = scene.getMeshByName("sky");
      if (sky) mirror.renderList.push(sky);
      mirror.blurKernel = 5;
    }
    if(mirror.getSize().width!==size)mirror.resize(size)
    if(mirror.refreshRate!==interval)mirror.refreshRate=interval;
    mirror.level = 0.68 + 0.25 * wet;
    if (road.reflectionTexture !== mirror) road.reflectionTexture = mirror;
  };
}
