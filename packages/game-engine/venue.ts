import {runoff} from '../vehicle-physics/handling.ts'
import {
  Scene,
  Matrix,
  Quaternion,
  MeshBuilder as B,
  TransformNode,
  Vector3 as V,
  Color3,
  Texture,
  DynamicTexture,
  StandardMaterial,
  Mesh,
  VertexBuffer,
  PBRMaterial,
} from "@babylonjs/core";
import { ridge, type Circuit } from "../track-system/index.ts";
export function venue(
  s: Scene,
  track: TransformNode,
  paint: (hex: string, metal?: number, rough?: number) => PBRMaterial,
  layout:Circuit=ridge,
) {
 const {N,segments,project}=layout
  const {theme,sand,buildings}=layout
 const forest=['ardenne','forest','woodland','tropic','park'].includes(theme)
 const coarse = matchMedia("(pointer:coarse)").matches;
  const size = coarse ? "1k" : "2k";
  function map(file: string, scale = 1) {
    const t = new Texture("/maps/" + file + ".jpg", s);
    t.uScale = t.vScale = scale;
    t.anisotropicFilteringLevel = 8;
    return t;
  }
  const asphalt = paint("aeafb3", 0, 0.86);
  asphalt.albedoTexture = map("asphalt_02_diff_" + size);
  asphalt.bumpTexture = map("asphalt_02_nor_gl_" + size);
  asphalt.bumpTexture.level = 0.32;
  asphalt.metallicTexture = map("asphalt_02_arm_" + size);
  asphalt.useRoughnessFromMetallicTextureAlpha = false;
  asphalt.useRoughnessFromMetallicTextureGreen = true;
  asphalt.useMetallnessFromMetallicTextureBlue = true;
  asphalt.useAmbientOcclusionFromMetallicTextureRed = true;
  const grass = paint(sand?"d7bc90":buildings?"858794":"a7b68a"),
    gravel = paint("b1a38d"),
    steel = paint("929ba5", 0.42, 0.42);
  grass.albedoTexture = map(sand||buildings?"gravel_ground_01_diff_1k":"grass_ground_diff_1k", 420);
  gravel.albedoTexture = map("gravel_ground_01_diff_1k");
  const shoulder=paint(sand?'d7bc90':buildings?'858794':'a7b68a')
  shoulder.albedoTexture=map(sand||buildings?'gravel_ground_01_diff_1k':'grass_ground_diff_1k')
  const dirt=paint('986946');dirt.albedoTexture=map('gravel_ground_01_diff_1k')
  const ground = B.CreateGround("infield", { width: 9200, height: 9200 }, s);
  ground.parent = track;
  ground.position.y = -0.018;
  ground.material = grass;
  function ribbon(
    points: V[][],
    mat: PBRMaterial | StandardMaterial,
    scale = 1,
  ) {
    const mesh = B.CreateRibbon("surface", { pathArray: points }, s);
    mesh.parent = track;
    mesh.material = mat;
    mesh.receiveShadows = true;
    const uv: number[] = [];
    for (const row of points)
      for (const p of row) uv.push(p.x / scale, p.z / scale);
    mesh.setVerticesData(VertexBuffer.UVKind, uv);
    return mesh;
  }
  function along(d: number, y: number, variation = (i: number) => 0) {
    return Array.from({ length: N + 1 }, (_, i) => {
      const p = segments[i % N],
        a = (Math.abs(d)>=13?d+Math.sign(d)*((d>0&&i%N>=start&&i%N<=end?layout.pit.outer(layout.pit.at[i%N]):p.wall)-14):Math.abs(d)===8?Math.sign(d)*p.width:d)+variation(i % N);
      return new V(p.x + p.tz * a, p.y+y, p.z - p.tx * a);
    });
  }
  if(layout.id==='ridge'){
    // Continuous rubber deposits in vertex colour, no stacked transparent strips.
    const offsets=[-8,-6,-2,-1.32,-1.06,-.82,-.6,-.32,0,.32,.6,.82,1.06,1.32,2,6,8]
    const colors:number[]=[]
    const paths=offsets.map(d=>along(d,0,i=>{
      const t=2*Math.PI*i/N
      const wear=Math.exp(-Math.pow((Math.abs(d)-.83)/.35,2))
      const value=1-.43*wear*(.68+.2*Math.cos(t*13)+.12*Math.sin(t*37))-.12*(Math.abs(d)/8)**4
      colors.push(value,value,value,1)
      return Math.max(0,Math.min(1,(6-Math.abs(d))/4))*(2.35*Math.sin(5*t)+.94*Math.sin(9*t))
    }))
    const road=ribbon(paths,asphalt,6.85)
    road.setVerticesData(VertexBuffer.ColorKind,colors)
  }else ribbon([along(-8, 0), along(8, 0)], asphalt, 6.85);
  const {start,end,length,at}=layout.pit
  const pit=layout.pit
  const path=(offset:(d:number)=>number,y:number,lo=0,hi=length)=>
    segments.slice(start,end+1).flatMap((p,j)=>{
      const d=at[start+j],r=offset(d)
      return d<lo||d>hi?[]:[new V(p.x+p.tz*r,p.y+y,p.z-p.tx*r)]
    })
  const lane=(d:number)=>Math.max(7.45,pit.center(d)-4)
  const pitRoad=ribbon([path(()=>7.4,.009),path(pit.outer,.009)],asphalt,6.85)
  if(layout.id==='ridge')pitRoad.setVerticesData(VertexBuffer.ColorKind,new Float32Array(4*pitRoad.getTotalVertices()).fill(1))
  const white=paint('eaecee'),gold=paint('ffc438')
  for(const edge of [lane,(d:number)=>pit.outer(d)-.55])
    ribbon([path(edge,.026),path(d=>edge(d)+.16,.026)],white)
  const guide=ribbon([path(d=>pit.center(d)-.11,.032),path(d=>pit.center(d)+.11,.032)],paint('19e4dc'))
  guide.name='pit guidance'
  const wall=(x:number,y:number)=>path(()=>x,y,pit.split,pit.merge)
  ribbon([wall(9.85,0),wall(9.85,1.1),wall(10.15,1.1),wall(10.15,0)],paint('b1b2b3'))
  for(const d of [pit.split,pit.merge]){
    const i=at.indexOf(d),p=segments[i]
    const tip=B.CreateBox('divider',{width:.34,height:1.14,depth:.24},s)
    tip.parent=track;tip.position.set(p.x+p.tz*10,p.y+.57,p.z-p.tx*10)
    tip.rotation.y=Math.atan2(p.tx,p.tz);tip.material=gold
  }
  for(const distance of [pit.split,pit.merge,...pit.boxes.flatMap(d=>[d-3,d+3])]){
   const i=at.findIndex(v=>v>=distance),p=segments[i],delta=distance-at[i]
   const boundary=distance===pit.split||distance===pit.merge
   const off=boundary?(10+pit.outer(distance))/2:pit.bay
   const line=B.CreateBox('Pit mark',{width:boundary?pit.outer(distance)-10:4,height:.015,depth:.21},s)
   line.position.set(p.x+p.tz*off+p.tx*delta,p.y+.045,p.z-p.tx*off+p.tz*delta)
   line.rotation.y=Math.atan2(p.tx,p.tz);line.parent=track
   line.material=boundary?white:gold
  }
  const bank=paint(sand?'967456':'606f50')
 if(layout.height||theme==='bridge')for(const side of [-1,1]){
 const edge=along(14*side,-.005)
 ribbon([edge,edge.map((v,i)=>new V(v.x,theme==='bridge'?v.y-.65:-.02,v.z))],bank)
 }
 const stain = paint("111215");
  stain.alpha = 0.115;
  stain.disableDepthWrite = true;
  const meshTex = new DynamicTexture("chainlink", 128, s, true);
  const ctx = meshTex.getContext();
  ctx.strokeStyle = "#34393b";
  ctx.lineWidth = 2;
  for (let i = -128; i < 256; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.moveTo(i, 0);
    ctx.lineTo(i - 128, 128);
    ctx.stroke();
  }
  meshTex.hasAlpha = true;
  meshTex.update();
  meshTex.wrapU = meshTex.wrapV = Texture.WRAP_ADDRESSMODE;
  const net = new StandardMaterial("mesh", s);
  net.diffuseTexture = meshTex;
  net.useAlphaFromDiffuseTexture = true;
  net.backFaceCulling = false;
  net.specularColor = Color3.Black();
  for (const side of [-1, 1]) {
    const line = (i: number) =>
      3 * Math.sin((10 * Math.PI * i) / N) +
      1.15 * Math.sin((18 * Math.PI * i) / N);
    if(layout.id!=="ridge")for (const width of [0.44, 0.15])
      ribbon(
        [
          along(side * 0.82 - width, 0.004, line),
          along(side * 0.82 + width, 0.004, line),
        ],
        stain,
      );
    const material={sand:shoulder,grass:shoulder,concrete:shoulder,gravel,dirt}[runoff(layout,side) as 'sand'|'grass'|'concrete'|'gravel'|'dirt']
    ribbon([along(8 * side, -0.002), along(14 * side, -0.002)], material, 3.8);
    const rails = Array.from({ length: 13 }, (_, j) =>
      along(side * (14 + 0.063 * Math.cos((j * Math.PI) / 2)), j * 0.086),
    );
    ribbon(rails, steel);
    const fencing = ribbon([along(side * 14, 1), along(side * 14, 3.85)], net);
    fencing.setVerticesData(
      VertexBuffer.UVKind,
      [0, 1].flatMap((j) =>
        Array.from({ length: N + 1 }, (_, i) => [i * 2, j * 3]).flat(),
      ),
    );
    for (let i = 0; i < N; i += 4) {
      const p = segments[i],
        post = B.CreateBox(
          "post",
          { width: 0.093, height: 3.92, depth: 0.09 },
          s,
        );
      post.parent = track;
      post.material = steel;
      post.position.set(
        p.x + side * ((side>0&&i>=start&&i<=end?pit.outer(at[i]):p.wall)+.09) * p.tz,
        1.93+p.y,
        p.z - side * ((side>0&&i>=start&&i<=end?pit.outer(at[i]):p.wall)+.09) * p.tx,
      );
    }
  }
  for (let layer = 0; layer < 3; layer++) {
    const profile = (high: boolean) =>
      Array.from({ length: 481 }, (_, i) => {
        const a = (i * Math.PI) / 240,
          r = Math.max(layout.span*1.75,438) + layer * 125;
        const h =
          55 +
          layer * 24 +
          22 * Math.sin(a * 7 + layer) +
          14 * Math.sin(a * 15) +
          6 * Math.cos(41 * a) +
          2 * Math.sin(131 * a);
        return new V(125 + r * Math.cos(a), high ? h : -1, r * Math.sin(a));
      });
    const rock=paint(["354941", "465c59", "627378"][layer])
    if(layout.id!=='ridge'){
      ribbon([profile(false),profile(true)],rock)
      continue
    }
    // Keep the foot of each slope outside the driveable envelope.
    const crest=profile(true),colors:number[]=[]
    const rows=Array.from({length:coarse?5:9},(_,row)=>{
      const h=row/(coarse?4:8)
      return crest.map((peak,i)=>{
        const a=i*Math.PI/240
        const spur=Math.sin(19*a+layer+2*h)*.55+Math.cos(37*a-3*h)*.32+Math.sin(89*a)*.13
        const radius=105*h+spur*24*Math.sin(Math.PI*h)
        const snow=Math.max(0,(peak.y*h+spur*12-94)/36)
        const shade=.72+.24*h+.19*spur
        colors.push(shade+snow*2.4,shade+snow*2.15,shade+snow*2,1)
        return new V(peak.x+radius*Math.cos(a),-2+(peak.y+2)*h,peak.z+radius*Math.sin(a))
      })
    })
    ribbon(rows,rock).setVerticesData(VertexBuffer.ColorKind,colors)
  }
  let seed = [...layout.id].reduce((x,c)=>x*5+c.charCodeAt(0),328)%2147483647;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let variant = 0; variant < 2; variant++) {
    const mat = new StandardMaterial("tree", s);
    const tex = new Texture("/maps/oak" + variant + ".png", s);
    tex.hasAlpha = true;
    mat.diffuseTexture = tex;
    mat.emissiveTexture = tex;
    mat.emissiveColor = new Color3(0.64, 0.69, 0.62);
    mat.disableLighting = true;
    mat.backFaceCulling = false;
    // Keep separate spatial cells so frustum culling can skip whole groves.
    const cells = new Map<number, number[]>();

    for (let i = 0; i < (coarse ? 450 : 900)*(forest?2:sand?.09:buildings?.36:1); i++) {
      const p=segments[Math.floor(rand()*N)],d=(rand()>.5?1:-1)*(24+rand()*140)
      const x=p.x+p.tz*d,z=p.z-p.tx*d;
      if (
        (x > -36 && x < 36 && z > -32 && z < 158) ||
        project(x, z).distance < 31
      )
        continue;
      const h = 7 + rand() * 14;
      const scrub=rand()>.33&&!sand&&!coarse
      for (let j = 0; j < 2; j++) {
        const cell =
          Math.floor((x + 246) / 150) + 5 * Math.floor((z + 375) / 150);
        const data = cells.get(cell) ?? [];
        data.push(
          ...Matrix.Compose(
            new V(h, h, h),
            Quaternion.RotationYawPitchRoll((j * Math.PI) / 2 + x, 0, 0),
            new V(x, h * 0.45, z),
          ).asArray(),
        );
        if(scrub)data.push(...Matrix.Compose(
          new V(h*.85,h*.4,h*.85),
          Quaternion.RotationYawPitchRoll(j*Math.PI/2+z,0,0),
          new V(x+3,h*.086,z-1)).asArray())
        cells.set(cell, data);
      }
    }
    for (const data of cells.values()) {
      const base = B.CreatePlane("grove", { size: 1 }, s);
      base.material = mat;
      base.parent = track;
      base.thinInstanceSetBuffer("matrix", new Float32Array(data), 16, true);
    }
  }
  return asphalt;
}
