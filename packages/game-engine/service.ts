import {paints} from "../networking/protocol.ts"
import {
  Vector3,Scene,AnimationGroup,
  LoadAssetContainerAsync,
  TransformNode,
  MeshBuilder,
  PBRMaterial,
  Color3,
  ShadowGenerator,
} from "@babylonjs/core";
function ramp(t:number,a:number,b:number){const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
export const wheelTravel=(t:number,fresh:boolean)=>fresh?1-ramp(t,1.52,2.22):ramp(t,.72,1.42)
// Shared handhold and wheel-centre path in car-local metres.
export function handoff(t:number,fresh:boolean){
 const u=wheelTravel(t,fresh)
 const clear=fresh?1-ramp(t,0,.5):ramp(t,2.3,3.32)
 return {out:u*.98+clear*.94,along:(fresh?1:-1)*u*u*.92}
}
export function servicePose(t: number) {
  const smooth = (x: number) => {
    const k = Math.min(1, Math.max(0, x));
    return k * k * (3 - 2 * k);
  };
  const lift = 0.1 * smooth((t-.34)/.36)*(1-smooth((t-4.25)/.27));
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
  const hands=await LoadAssetContainerAsync("/models/Handler.glb",s)
  const animateHands:((t:number)=>void)[]=[]
  const bay = new TransformNode("Service station", s);
  bay.setEnabled(false);
  // Retarget the authored tool and elbow IK to the legged rig, independently
  // of the stance clock. Both rigs share the Blender Core bind transform.
  const [walker,carrier]=await Promise.all(['Operator','Handler'].map(role=>LoadAssetContainerAsync('/models/Ready'+role+'.glb',s)))
  function mechanic(parent:TransformNode,gun=false){
    const person=(gun?walker:carrier).instantiateModelsToScene(undefined,false,{doNotInstantiate:true})
    for(const root of person.rootNodes)root.parent=parent
    for(const m of parent.getChildMeshes())shadow.addShadowCaster(m,false)
    const legs=person.animationGroups[0]
    const arms=new AnimationGroup('Equipment grip',s)
    const source=(gun?rig:hands).animationGroups[0]
    for(const track of source.targetedAnimations){
      if(!/^(Upper|Lower|Tool)/.test(track.target.name))continue
      const joint=legs.targetedAnimations.find(k=>k.target.name.endsWith(track.target.name))!.target
      arms.addTargetedAnimation(track.animation,joint)
    }
    for(const group of [legs,arms]){group.start(false);group.pause()}
    return (standing:number,distance:number,reach:number)=>{
      const frame=standing<1?standing:1+(distance/1.42%1)
      legs.goToFrame(legs.from+frame*(legs.to-legs.from)/5)
      arms.goToFrame(arms.from+(.76+.91*reach)*(arms.to-arms.from)/5)
    }
  }
  for (const side of [-1, 1])
    for (const z of [1.696, -1.854]) {
      const station = new TransformNode("Station", s);
      station.position.set(side * (z > 0 ? 1.72 : 1.722), 0, z);
      station.rotation.y = (-side * Math.PI) / 2;
      station.parent = bay;
      const gunner=mechanic(station,true)
      animateHands.push(t=>{
        const out=ramp(t,.72,1.05),back=ramp(t,1.89,2.23)
        const clear=out-back
        const stand=ramp(t,.6,.72)-ramp(t,2.23,2.34)+ramp(t,2.65,2.95)
        const leave=ramp(t,2.95,3.4)
        station.position.x=side*(1.72+clear*1.15+leave*.86)
        gunner(stand,1.15*clear+.86*leave,ramp(t,.21,.46)-ramp(t,.65,.77)+ramp(t,2.16,2.32)-ramp(t,2.56,2.76))
      })
      for(const dir of [-1,1]){
        const handler=new TransformNode("Tyre handler",s)
        handler.parent=bay
        handler.rotation.y=dir===1?Math.PI:0
        const grip=mechanic(handler)
        animateHands.push(t=>{
          const fresh=dir===1
          const path=handoff(t,fresh)
          const clear=fresh?ramp(t,2.53,3.4):1-ramp(t,0,.44)
          const x=(z>0?.841:.795)+path.out
          const stand=fresh?1-ramp(t,1.94,2.22)+ramp(t,2.22,2.53):
            1-ramp(t,.44,.7)+ramp(t,.72,1.0)
          handler.position.set(side*(x+clear*1.28),0,z+dir*.89+path.along)
          const travel=Math.hypot(path.out+clear*1.28,path.along)
          grip(stand,travel,1-clear)
        })
      }
    }
  const steel = new PBRMaterial("lift", s);
  steel.albedoColor = Color3.FromHexString("#62202a");
  steel.metallic = 0.7;
  steel.roughness = 0.33;
  // Wheel the jack frames under the nose and rear crash structure.
  for(const dir of [-1,1]){
    const jack=new TransformNode("Trolley",s)
    jack.parent=bay
    jack.rotation.y=dir>0?Math.PI:0
    const jackPose=mechanic(jack)
    const rubber=new PBRMaterial("Roller rubber",s)
    rubber.albedoColor=Color3.FromHexString("#16181c")
    for(const x of [-.17,.17]){
      const arm=MeshBuilder.CreateTube("Jack lever",{path:[new Vector3(x,.55,.57),new Vector3(x,.12,.9),new Vector3(x,.08,1.25)],radius:.03},s)
      arm.parent=jack;arm.material=steel
      const roller=MeshBuilder.CreateCylinder("Caster",{diameter:.15,height:.07},s)
      roller.parent=jack;roller.position.set(x,.075,.9);roller.rotation.z=Math.PI/2;roller.material=rubber
    }
    const saddle=MeshBuilder.CreateBox("Saddle",{width:.46,height:.07,depth:.24},s)
    saddle.material=steel;saddle.parent=jack
    animateHands.push(t=>{
      const reach=ramp(t,0,.34)*(1-ramp(t,3.02,3.2))
      // Withdraw the saddle longitudinally before sweeping sideways out of the lane.
      jack.position.x=-1.78*(1-ramp(t,0,.22)+ramp(t,3.12,3.39))
      jack.position.z=dir*((dir===1?3.84:3.56)+.5*(1-reach))
      saddle.position.set(0,.055+servicePose(t*5/3.4).lift,1.26)
      jackPose(1-ramp(t,.22,.44)+ramp(t,2.86,3.12),-jack.position.x,reach)
    })
  }
  // Bracing positions flank the cockpit. The marshal watches the exit.
  for(const side of [-1,1,0]){
    const node=new TransformNode(side?'Stabilizer':'Release marshal',s)
    node.parent=bay
    const brace=mechanic(node)
    animateHands.push(t=>{
      const engage=ramp(t,0,.44)*(1-ramp(t,2.72,3.3))
      if(side){
        node.rotation.y=-side*Math.PI/2
        node.position.set(side*(2.32-engage*.93),0,-.15)
      }else{
        node.position.set(1.95,0,3.63)
        node.rotation.y=Math.PI+.52+.47*ramp(t,2.5,3.3)
      }
      brace(1,side?engage*.93:t*.06,engage)
    })
  }
  const lamps=[-1,1].map(side=>{
    const m=MeshBuilder.CreateSphere("Release",{diameter:.15,segments:10},s)
    const mat=new PBRMaterial("Signal",s)
    m.parent=bay;m.material=mat;m.position.set(side*1.14,.64,2.93)
    const post=MeshBuilder.CreateCylinder("Signal post",{height:.57,diameter:.036},s)
    post.parent=bay;post.material=steel;post.position.set(side*1.14,.285,2.93)
    return mat
  })
  const staff=bay.getChildren().filter(m=>m.name!=='Release'&&m.name!=='Signal post')
  let withdrawn=false
  const uniforms=[...walker.materials,...carrier.materials].filter(m=>['CrewSuit','CrewGun'].includes(m.name)) as PBRMaterial[]
  let lastTeam=-1
  return (time: number,racing=false,clear=false,vehicle=car,slot=0,withdraw=clear) => {
    if(withdrawn!==withdraw){withdrawn=withdraw;for(const member of staff)member.setEnabled(!withdraw)}
    if(!clear&&lastTeam!==slot){
      for(const m of uniforms)m.albedoColor=Color3.FromHexString(paints[Math.max(0,slot)]).toLinearSpace()
      lastTeam=slot
    }
    for(const lamp of lamps)lamp.emissiveColor.set(clear?0:2,clear?2:.01,clear?.25:.01)
    if(!clear){bay.position.copyFrom(vehicle.position);bay.rotation.copyFrom(vehicle.rotation)}
    if(!racing)bay.position.setAll(0)
    bay.setEnabled(time >= 0);
    if (time < 0) return;
    for(const pose of animateHands)pose(time*3.4/5)
    const { lift } = servicePose(time);
    vehicle.position.y += lift;

  };
}
