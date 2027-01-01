import {approachPath} from './apron.ts'
import {approach} from '../vehicle-physics/index.ts'
import {wheelTravel,handoff,servicePose} from './service.ts'
import {gearText} from '../vehicle-physics/index.ts'
import "@babylonjs/loaders/glTF/2.0";
import "@babylonjs/loaders/glTF";
import {
  ImportMeshAsync,
  Scene,
  TransformNode,
  Vector3,
  PBRMaterial,
  DynamicTexture,
  StandardMaterial,
  MeshBuilder,
  Mesh,
  Color3,
  Texture,
} from "@babylonjs/core";
import type { Car } from "../vehicle-physics/index.ts";

function ramp(t:number,a:number,b:number){const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
function fabric(s: Scene) {
  const tex = new DynamicTexture("twill", 256, s, true);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  const pixels=ctx.createImageData(256,256);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const over = ((x >> 3) + (y >> 3)) % 4 < 2;
      const n =
        145 +
        Math.round(
          38 * Math.sin(((over ? x : y) * Math.PI) / 8) +
            12 * ((x + y) % 2) +
            (over ? 26 : 0),
        );
      const k=4*(y*256+x)
      pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=n
      pixels.data[k+3]=255
    }
  ctx.putImageData(pixels,0,0)
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.uScale = tex.vScale = 2.6;
  tex.update();
  return tex;
}
export async function vehicle(s: Scene, car: TransformNode) {
  const mobile = matchMedia("(pointer:coarse)").matches;
  const { meshes } = await ImportMeshAsync(
    "/models/AV01-" + (mobile ? "mobile" : "hero") + ".glb",
    s,
  );
  const [root, ...panels] = meshes;
  root.parent = car;
  const weave = fabric(s);
  const groups = new Map<string, TransformNode>();
  function pivot(
    name: string,
    x = 0,
    y = 0,
    z = 0,
    parent: TransformNode = root,
  ) {
    const node = new TransformNode(name, s);
    node.parent = parent;
    node.position.set(x, y, z);
    groups.set(name, node);
    return node;
  }
  const yoke = pivot("Yoke", 0, 0.827, 0.533);
  const driver = pivot("Driver");
  const body = pivot("Body");
  const flap = pivot("Flap", 0, 0.81, -2.25, body);
  const hubs = ["FL", "FR", "RL", "RR"].map((id) => {
    const front = id[0] === "F";
    const suspension=pivot("Suspension"+id)
    const hub = pivot(
      "Hub" + id,
      (id[1] === "L" ? 1 : -1) * (front ? 0.841 : 0.795),
      0.36,
      front ? 1.696 : -1.854,suspension,
    );
    const wheel = pivot("Wheel" + id, 0, 0, 0, hub);
    return {
      front,suspension,
      hub,
      wheel,
      slick: pivot("Slick" + id, 0, 0, 0, wheel),
      wet: pivot("Wet" + id, 0, 0, 0, wheel),
    };
  });
  // The inboard rotor follows the upright, independently of wheel roll.
  const rotors=hubs.map(({hub},i)=>{
    const disc=MeshBuilder.CreateCylinder('Rotor'+i,{diameter:.325,height:.029,tessellation:32},s)
    disc.rotation.z=Math.PI/2
    disc.parent=hub
    disc.position.x=(i%2?1:-1)*(i<2?.145:.19)
    const mat=new StandardMaterial('carbon disc '+i,s)
    mat.diffuseColor.set(.09,.085,.08)
    disc.material=mat
    return mat
  })
  // Side projection in the authored shell coordinates, before hub animation.
  const graphic=new DynamicTexture('AV Works graphics',{width:mobile?1024:2048,height:mobile?512:1024},s,true)
  const g=graphic.getContext() as unknown as CanvasRenderingContext2D
  const unit=graphic.getSize().width/6
  g.scale(unit,unit)
  g.fillStyle='#fff';g.fillRect(0,0,6,3)
  for(let side=0;side<2;side++){
    g.save()
    g.translate(3.185,1.442+side*1.5)
    if(!side)g.scale(-1,1)
    g.fillStyle='#21242c'
    g.scale(.00094,.00079)
    g.font='italic 900 148px Arial'
    g.fillText('APEX',-220,-450)
    g.font='italic bold 62px Arial'
    g.fillText('V E L O C I T Y',-212,-380)
    for(let j=0;j<3;j++){
      g.beginPath();g.moveTo(-420+j*58,-404);g.lineTo(-365+j*58,-550)
      g.lineTo(-330+j*58,-550);g.lineTo(-385+j*58,-404);g.fill()
    }
    g.restore()
  }
  graphic.anisotropicFilteringLevel=8;graphic.update(false)
  let signal:PBRMaterial|undefined
  for (const m of panels) {
    const [name] = m.name.split("_");
    const p = groups.get(name)!;
    m.parent = p;
    for (
      let a: TransformNode | null = p;
      a && a !== root;
      a = a.parent as TransformNode
    )
      m.position.subtractInPlace(a.position);
    const mat = m.material as PBRMaterial;
    mat.backFaceCulling = false;
    mat.twoSidedLighting = true;
    if (["Carbon", "Weave"].includes(mat.name)) mat.albedoTexture = weave;
    if (mat.name === "Signal") {mat.emissiveColor = new Color3(1, 0.018, 0.003);if(name==="Body")signal=mat}
    if(mat.name==='Rosso'){
      mat.clearCoat.isEnabled=true
      mat.clearCoat.intensity=.92
      mat.clearCoat.roughness=.105
      mat.roughness=.29
      mat.albedoTexture=graphic
      const xyz=m.getVerticesData('position')!
      const uv=[]
      for(let k=0;k<xyz.length;k+=3){
        const x=xyz[k],y=xyz[k+1],z=xyz[k+2]
        uv.push(.5+z/6, (1.5-y+(x<0?1.5:0))/3)
      }
      m.setVerticesData('uv',uv)
    }
    if(mat.name==='Carbon'||mat.name==='Weave'){
      mat.clearCoat.isEnabled=!mobile
      mat.clearCoat.intensity=.36
      mat.clearCoat.roughness=.25
    }
    if (mat.name === "Rubber") {mat.roughness=.76;mat.metallic=0}
  }
  // Swept carbon fences, flap bridges and rear pylons share one draw
  // and inherit chassis pitch without changing the authored hub pivots.
  const vanes:Mesh[]=[]
  function blade(sections:number[][]){
    const pathArray=sections.map(([x,y,z,h,t])=>[
      new Vector3(x-t,y,z),new Vector3(x+t,y,z),
      new Vector3(x+t*.55,y+h,z),new Vector3(x-t*.55,y+h,z)
    ])
    vanes.push(MeshBuilder.CreateRibbon('vane',{pathArray,closePath:true},s))
  }
  for(const side of [-1,1]){
    for(let i=1;i<=3;i++){
      const x=side*i*.132
      blade([[x,.082,-1.5,.04,.006],[x*1.05,.058,-1.97,.083,.007],
             [x*1.1,.054,-2.155,.123,.006],[x*1.12,.075,-2.215,.06,.002]])
    }
    for(const x of [.36,.76]){
      blade([[side*x,.117,2.57,.015,.004],[side*x,.136,2.45,.049,.006],
             [side*(x+.018),.185,2.26,.055,.005],[side*(x+.04),.23,2.11,.018,.003]])
    }
    blade([[side*.098,.385,-1.95,.012,.004],[side*.098,.38,-2.04,.326,.014],
           [side*.093,.43,-2.1,.282,.011],[side*.09,.681,-2.16,.028,.003]])
  }
  const aero=Mesh.MergeMeshes(vanes,true)!
  aero.name='AV01 carbon aero'
  aero.material=panels.find(m=>m.material?.name==='Carbon')!.material
  aero.parent=body
  const sets=hubs.map(h=>{
    const spare=h.wheel.clone("Replacement",h.hub)!
    return [h.wheel,spare].map(w=>{
      const stripe=MeshBuilder.CreateTorus("compound",{diameter:.59,thickness:.014,tessellation:48},s)
      stripe.parent=w;stripe.rotation.z=Math.PI/2
      stripe.position.x=Math.sign(h.hub.position.x)*(h.front?.158:.203)
      const mat=new StandardMaterial("sidewall",s);stripe.material=mat
      const socket=new TransformNode("Handler socket",s)
      socket.parent=root
      return {w,mat,socket,parts:w.getChildTransformNodes(true),wetState:undefined as boolean|undefined}
    })
  })
  const colors=["#ec2138","#f8ca25","#ffffff","#4ca847","#167ddd"].map(x=>Color3.FromHexString(x))
  const screen = MeshBuilder.CreatePlane(
    "instrument",
    { width: 0.184, height: 0.109 },
    s,
  );
  screen.parent = yoke;
  screen.position.z = -0.039;
  screen.rotation.y = Math.PI;
  const dash = new DynamicTexture(
    "data",
    { width: 256, height: 144 },
    s,
    false,
  );
  const material = new StandardMaterial("LCD", s);
  material.disableLighting = true;
  material.emissiveTexture = dash;
  material.backFaceCulling = false;
  screen.material = material;
  const ctx = dash.getContext();
  let prev = "",
    last = 0,
    pitch = 0;
  let lastService=-1,lastStops=0,parkedUntil=0
  return (c: Car, inside: boolean, wet = false, hideDisplay=false) => {
    driver.setEnabled(!inside);
    if(signal)signal.emissiveColor.set(c.water>.08&&Math.sin(c.elapsed*12)>0?5:1,.018,.003)
    const delta = Math.min(0.05, s.getEngine().getDeltaTime() / 1000);
    const target = Math.max(
      -0.009,
      Math.min(0.009, ((c.speed - last) * 0.00044) / Math.max(0.001, delta)),
    );
    pitch += (target - pitch) * (1 - Math.exp(-delta * 11));
    last = c.speed;
    body.rotation.x = pitch;
    body.rotation.z = -c.steer * Math.min(0.011, c.speed * 0.0004);
    flap.rotation.x = -.52*c.rear
    body.rotation.z+=c.suspension*.034
    const t=c.work
    const released=lastService>=0&&t<0&&c.stops>lastStops
    lastService=t;lastStops=c.stops
    if(released)parkedUntil=performance.now()+850
    if(!c.served||t>=0)parkedUntil=0
    const pose=Math.max(0,c.poseTime)
    const lift=servicePose(pose*5/3.4).lift
    for (const [i,h] of hubs.entries()) {
      const heat=ramp(c.brakes[i],490,1050)
      rotors[i].emissiveColor.set(heat,heat*heat*.23,.018*heat)
      h.suspension.position.y=-lift*.16+.013*(c.wheels[i].load-1)*10/(5+c.setup[3])
      h.hub.rotation.y = h.front ? -(i===0?c.leftAngle:c.rightAngle) : 0;
      h.hub.rotation.z=(i%2?1:-1)*c.suspension*.16
      for(const {w} of sets[i])w.scaling.y=w.scaling.z=1-(c.wear[i]>=1?.35:.12*c.tyres[i])
      for(const [j,{w,mat,socket}] of sets[i].entries()){
        const replacement=j!==c.stops%2
        if(released&&replacement){
          // Preserve the removed assembly at the last handler world pose.
          socket.setParent(null)
        }
        if(replacement&&performance.now()<parkedUntil)continue
        if(socket.parent!==root){
          socket.parent=root;socket.rotationQuaternion=null
          socket.rotation.setAll(0);socket.scaling.setAll(1)
        }
        const compound=replacement?Math.max(0,c.request):c.compound
        w.setEnabled(!replacement||t>=0)
        const travel=wheelTravel(t,replacement)
        const free=t>=0&&travel>0
        if(free){
          const path=handoff(pose,replacement)
          socket.position.copyFrom(h.hub.position)
          socket.position.x+=Math.sign(h.hub.position.x)*path.out
          socket.position.z+=path.along
          // Lift from the hub into a two-handed carry as the handler stands.
          const rise=Math.min(1,Math.max(0,(replacement?2.22-pose:pose-.72)/.28))
          socket.position.y+=.51*rise*rise*(3-2*rise)-lift*travel*.84
          if(replacement&&c.service<approach||!replacement&&c.clearing){
            const age=replacement?c.service:c.duration-c.service
            const u=Math.min(1,age/(approach-.36))
            const person=approachPath((h.hub.position.x>0?0:6)+(h.front?0:3)+(replacement?2:1),u*u*(3-2*u))
            const blend=Math.max(0,(age-approach+.36)/.36)
            const reach=replacement?.47:-.47
            // The imported GLB root mirrors the car-local lateral axis.
            socket.position.x=-(person.x+reach*Math.sin(person.angle))*(1-blend)+socket.position.x*blend
            socket.position.z=(person.z+reach*Math.cos(person.angle))*(1-blend)+socket.position.z*blend
          }
        }
        const parent=free?socket:h.hub
        if(w.parent!==parent)w.parent=parent
        w.position.setAll(0)
        w.rotation.x=c.wheels[i].roll
        mat.diffuseColor=colors[compound]
        const assembly=sets[i][j]
        const rain=compound>=3||wet
        if(assembly.wetState!==rain){
          for(const node of assembly.parts){
            if(node.name.includes('Wet'))node.setEnabled(rain)
            if(node.name.includes('Slick'))node.setEnabled(!rain)
          }
          assembly.wetState=rain
        }
      }
    }
    yoke.position.y = 0.828;
    yoke.position.z = 0.58;
    yoke.rotation.z = Math.max(-Math.PI,Math.min(Math.PI,c.rack*c.steeringRatio));
    // The helmet occludes the LCD in the normal rear chase shot.
    // Refresh synchronously on the first frame of any visible view.
    if(hideDisplay)return
    const speed = Math.round(c.speed * 3.6),
      lights = Math.floor(c.rpm / 1250);
    const key = [speed, c.gear, lights,c.lap,Math.round(c.rpm/100)].join();
    if (prev === key) return;
    prev = key;
    ctx.fillStyle = "#090b10";
    ctx.fillRect(0, 0, 256, 144);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle =
        i >= lights
          ? "#232937"
          : i < 6
            ? "#2bf595"
            : i < 10
              ? "#ff2439"
              : "#6acaff";
      ctx.fillRect(i * 21 + 4, 6, 17, 12);
    }
    ctx.fillStyle="#2c3540";ctx.fillRect(7,21,242,2)
    ctx.fillStyle="#f5ca55";ctx.font="bold 16px Arial"
    ctx.fillText("L"+c.lap+"    "+Math.round(c.rpm/100)*100+" RPM",102,43)
    ctx.fillStyle = "#efffff";
    ctx.font = "bold 104px Arial";
    ctx.fillText(gearText(c.gear), 20, 119);
    ctx.font = "bold 54px Arial";
    ctx.fillText(String(speed), 105, 95);
    ctx.fillStyle = "#68deff";
    ctx.font = "bold 20px Arial";
    ctx.fillText("KM / H", 110, 116);
    dash.update();
  };
}
