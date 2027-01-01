import {Color3,Matrix,Mesh,PBRMaterial,Quaternion,TransformNode,Vector3,VertexData} from '@babylonjs/core'
import type {Rival} from './grid.ts'
import {paints} from '../networking/protocol.ts'

// Distant shell derived once from the loaded AV01 geometry, before any
// animated poses are applied. Cluster within each authored material group.
function shell(car:TransformNode, painted:boolean){
 const geo=new VertexData(),positions:number[]=[],indices:number[]=[],colors:number[]=[],normals:number[]=[]
 for(const m of car.getChildMeshes()){
  const mat=m.material as PBRMaterial
  if(!/^(Body|Flap|Driver)_/.test(m.name)||!mat|| (mat.name==='Rosso')!==painted)continue
  const xyz=m.getVerticesData('position'),idx=m.getIndices()
  if(!xyz||!idx)continue
  const tint=mat.name==='Signal'?new Color3(1,.01,0):mat.albedoColor
  const cells=new Map<number,number>()
  const remap:number[]=[]
  const counts:number[]=[]
  for(let k=0;k<xyz.length;k+=3){
   const x=-xyz[k],y=xyz[k+1],z=xyz[k+2]
   const key=(Math.round(x*24)*128+Math.round(y*36))*256+Math.round(z*16)
   let i=cells.get(key)
   if(i===undefined){
    i=positions.length/3
    cells.set(key,i)
    counts[i]=0
    positions.push(0,0,0)
    normals.push(0,0,0)
    if(!painted)colors.push(tint.r,tint.g,tint.b,1)
   }
   const n=++counts[i]
   positions[i*3]+=(x-positions[i*3])/n
   positions[i*3+1]+=(y-positions[i*3+1])/n
   positions[i*3+2]+=(z-positions[i*3+2])/n
   remap.push(i)
  }
  for(let k=0;k<idx.length;k+=3){
   const a=remap[idx[k]],b=remap[idx[k+1]],c=remap[idx[k+2]]
   if(a!==b&&b!==c&&c!==a)indices.push(a,b,c)
  }
 }
 geo.positions=positions;geo.indices=indices
 if(!painted)geo.colors=colors
 VertexData.ComputeNormals(positions,indices,normals)
 geo.normals=normals
 return geo
}

// Lathed slick, dished centre-lock rim and a rotating index mark.
function tyre(stripe:boolean){
 const geo=new VertexData(),positions:number[]=[],indices:number[]=[],colors:number[]=[],normals:number[]=[]
 const profile=stripe?[[.161,.286],[.161,.302]]:
 [[-.15,0],[-.15,.32],[-.127,.36],[.127,.36],[.15,.32],[.15,.223],[.157,.192],[.144,.06],[.164,.04],[.164,0]]
 const steps=20
 for(let j=0;j<profile.length;j++){
  const [x,r]=profile[j]
  for(let i=0;i<steps;i++){
   const a=i*2*Math.PI/steps
   positions.push(x,r*Math.cos(a),r*Math.sin(a))
   const c=j===8?.35:j===6&&i===0?.6:j===6?.065:.018
   colors.push(c,c,c,1)
   if(j){
    const u=j*steps+i,v=j*steps+(i+1)%steps
    indices.push(u-steps,u,v,v,v-steps,u-steps)
   }
  }
 }
 geo.positions=positions;geo.indices=indices
 if(!stripe)geo.colors=colors
 VertexData.ComputeNormals(positions,indices,normals)
 geo.normals=normals
 return geo
}

function batch(car:TransformNode,name:string,geo:VertexData,capacity:number,tinted:boolean){
 const scene=car.getScene(),mesh=new Mesh(name,scene)
 geo.applyToMesh(mesh)
 const mat=new PBRMaterial(name,scene)
 mat.backFaceCulling=false
 mat.twoSidedLighting=true
 mat.metallic=name==='Fleet paint'?.35:.12
 mat.roughness=name==='Fleet paint'?.26:.62
 mesh.material=mat
 mesh.isPickable=false
 const matrices=new Float32Array(capacity*16),colors=new Float32Array(capacity*4)
 mesh.thinInstanceSetBuffer('matrix',matrices,16,false)
 if(tinted)mesh.thinInstanceSetBuffer('color',colors,4,false)
 let count=0
 return {
  add(world:Matrix,color?:Color3){
   world.copyToArray(matrices,count*16)
   if(color){color.toArray(colors,count*4);colors[count*4+3]=1}
   count++
  },
  flush(){
   mesh.setEnabled(count>0)
   if(count){
    mesh.thinInstanceCount=count
    mesh.thinInstanceBufferUpdated('matrix')
    if(tinted)mesh.thinInstanceBufferUpdated('color')
    mesh.thinInstanceRefreshBoundingInfo(false)
   }
   count=0
  }
 }
}

export function fleet(car:TransformNode){
 const body=batch(car,'Fleet paint',shell(car,true),32,true)
 const trim=batch(car,'Fleet carbon',shell(car,false),32,false)
 const rubber=batch(car,'Fleet wheels',tyre(false),128,false)
 const sidewall=batch(car,'Fleet stripes',tyre(true),128,true)
 const finishes=paints.map(s=>Color3.FromHexString(s).toLinearSpace())
 const bands=['#ec2138','#ffda35','#ffffff','#37d57d','#46a1ff'].map(s=>Color3.FromHexString(s).toLinearSpace())
 const local=Matrix.Identity(),world=Matrix.Identity(),wheel=Matrix.Identity()
 const rotation=Quaternion.Identity(),translation=Vector3.Zero(),scale=Vector3.One()
 return {
  draw(p:Rival,x:number,y:number,z:number,pitch:number,heading:number){
   Quaternion.RotationYawPitchRollToRef(heading,pitch,0,rotation)
   scale.setAll(1)
   Matrix.ComposeToRef(scale,rotation,translation.set(x,y,z),world)
   body.add(world,finishes[p.color]);trim.add(world)
   for(let i=0;i<4;i++){
    const front=i<2,side=i%2?1:-1
    const steering=front?(i===0?p.leftAngle:p.rightAngle)??0:0
    const roll=p.wheels?.[i]?.roll??p.spin
    const load=p.wheels?.[i]?.load??1
    Quaternion.RotationYawPitchRollToRef(steering+(side<0?Math.PI:0),side*roll,0,rotation)
    translation.set(side*(front?.841:.795),.36+.013*(load-1),front?1.696:-1.854)
    scale.x=front?1:1.31
    Matrix.ComposeToRef(scale,rotation,translation,local)
    local.multiplyToRef(world,wheel)
    rubber.add(wheel);sidewall.add(wheel,bands[p.compound??1])
   }
  },
  flush(){body.flush();trim.flush();rubber.flush();sidewall.flush()}
 }
}
