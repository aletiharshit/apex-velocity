import {
  Scene,
  LoadAssetContainerAsync,
  TransformNode,
  MeshBuilder,
  PBRMaterial,
  Color3,
  ShadowGenerator,
} from "@babylonjs/core";
export function servicePose(t: number) {
  const smooth = (x: number) => {
    const k = Math.min(1, Math.max(0, x));
    return k * k * (3 - 2 * k);
  };
  const lift = 0.1 * smooth((Math.min(t, 5 - t) - 0.1) / 0.59);
  const phase =
    t < 0.75
      ? "Lift"
      : t < 1.72
        ? "Engage"
        : t < 3.28
          ? "Torque check"
          : t < 4.25
            ? "Withdraw"
            : t < 5
              ? "Lower"
              : "Clear";
  return { phase, lift };
}
export async function service(
  s: Scene,
  car: TransformNode,
  shadow: ShadowGenerator,
) {
  const rig = await LoadAssetContainerAsync("/models/Operator.glb", s);
  const bay = new TransformNode("Service station", s);
  bay.setEnabled(false);
  const actions: typeof rig.animationGroups = [];
  for (const side of [-1, 1])
    for (const z of [1.696, -1.854]) {
      const station = new TransformNode("Station", s);
      station.position.set(side * (z > 0 ? 1.72 : 1.722), 0, z);
      station.rotation.y = (-side * Math.PI) / 2;
      station.parent = bay;
      const instance = rig.instantiateModelsToScene(undefined, false, {
        doNotInstantiate: true,
      });
      for (const root of instance.rootNodes) root.parent = station;
      for (const mesh of station.getChildMeshes())
        shadow.addShadowCaster(mesh, false);
      const clip = instance.animationGroups[0];
      clip.start(false);
      clip.pause();
      actions.push(clip);
    }
  const steel = new PBRMaterial("lift", s);
  steel.albedoColor = Color3.FromHexString("#62202a");
  steel.metallic = 0.7;
  steel.roughness = 0.33;
  const pads = [-0.78, 0.77].map((z) => {
    const pad = MeshBuilder.CreateBox(
      "hydraulic lift",
      { width: 1, height: 0.2, depth: 0.45 },
      s,
    );
    pad.material = steel;
    pad.position.z = z;
    pad.parent = bay;
    return pad;
  });
  return (time: number) => {
    bay.setEnabled(time >= 0);
    if (time < 0) return;
    const { lift } = servicePose(time);
    car.position.y = lift;
    for (const pad of pads) pad.position.y = lift - 0.05;
    for (const clip of actions)
      clip.goToFrame(clip.from + ((clip.to - clip.from) * time) / 5);
  };
}
