import {type AssetContainer,BakedVertexAnimationManager,RawTexture,Texture,Color3,Frustum,Matrix,Mesh,LoadAssetContainerAsync,MeshBuilder as B,PBRMaterial,Scene,TransformNode} from '@babylonjs/core'
import type {Circuit} from '../track-system/index.ts'
import {approach,workEnd,type Car} from '../vehicle-physics/index.ts'
import {paints} from '../networking/protocol.ts'
import type {Rival} from './grid.ts'

const smooth=(v:number)=>{const k=Math.min(1,Math.max(0,v));return k*k*(3-2*k)}
// Staging lanes route far-side staff around a wing, never across the chassis.
export function approachPath(i:number,u:number){
 const side=i<6?-1:1,front=i%6<3
 const axle=front?1.696:-1.854
 const order=[8,6,9,2,0,3,7,5,8,2,0,3,9,1,4,4,7,6,1]
 const startX=[0,1,2,3,4,5,14,16,18].includes(i)?2.58:3.42
 const startZ=(order[i]-4.5)*1.04
 const target=i<12?[side*[1.72,2.12,2.74][i%3],axle+[0,-.89,1.81][i%3]]:
 [[-1.78,4.34],[-1.78,-4.06],[-2.32,-.15],[2.32,-.15],[1.95,3.63],[-1.53,3.73],[1.53,3.73]][i-12]
 const around=target[0]<0
 const lane=i===12||i===13?5.32:i>=17?4.86:3.45+(i%3)*.49
 const z=target[1]>0?lane:-lane
 const path=around?[[startX,startZ],[1.8,z],[-1.85,z],target]:[[startX,startZ],target]
 let total=0
 const lengths=path.slice(1).map(([x,z],j)=>{const d=Math.hypot(x-path[j][0],z-path[j][1]);total+=d;return d})
 let d=total*u
 for(let j=0;;j++){
   const [x,z]=path[j],dx=path[j+1][0]-x,dz=path[j+1][1]-z
   if(d<=lengths[j]||j===lengths.length-1)return {x:x+dx*d/lengths[j],z:z+dz*d/lengths[j],angle:Math.atan2(dx,dz),travel:total*u}
   d-=lengths[j]
 }
}

// Sample the same Ready clips used by the CPU path. A texel row holds
// one complete skeleton, including Babylon's extra identity transform.
// Use 120 samples per clip second so motions retain sub-frame precision.
const samples=600
function crewBatch(s:Scene,container:AssetContainer,crew:TransformNode,suit:PBRMaterial,textures:Map<AssetContainer,RawTexture>){
 const person=container.instantiateModelsToScene(undefined,false,{doNotInstantiate:true})
 const rig=person.skeletons[0],clip=person.animationGroups[0]
 const parts=person.rootNodes.flatMap(r=>r.getChildMeshes()).filter((m):m is Mesh=>m instanceof Mesh&&m.skeleton===rig)
 let texture=textures.get(container)
 if(!texture){
   const stride=(rig.bones.length+1)*16
   const poses=new Float32Array((samples+1)*stride)
   clip.start(false);clip.pause()
   for(let i=0;i<=samples;i++){
     clip.goToFrame(clip.from+i*(clip.to-clip.from)/samples)
     rig.prepare(true)
     poses.set(rig.getTransformMatrices(parts[0]),i*stride)
   }
   clip.stop()
   texture=RawTexture.CreateRGBATexture(poses,stride/4,samples+1,s,false,false,Texture.NEAREST_SAMPLINGMODE,1)
   textures.set(container,texture)
 }
 const manager=new BakedVertexAnimationManager(s)
 manager.texture=texture
 const matrices=new Float32Array(19*16),frames=new Float32Array(19*4)
 // Both material primitives use the same GLB root conversion. Conjugate
 // each operator pose so the parent team placement applies exactly once.
 const basis=parts[0].computeWorldMatrix(true).clone(),inverse=Matrix.Invert(basis)
 const temp=Matrix.Identity(),local=Matrix.Identity()
 for(const root of person.rootNodes)root.parent=crew
 for(const mesh of parts){
   if(mesh.material?.name==='CrewSuit')mesh.material=suit
   mesh.bakedVertexAnimationManager=manager
   mesh.thinInstanceSetBuffer('matrix',matrices,16,false)
   mesh.thinInstanceSetBuffer('bakedVertexAnimationSettingsInstanced',frames,4,false)
   mesh.setEnabled(false)
 }
 let count=0,previous=0,poseDirty=false,frameDirty=false
 return {
   add(x:number,z:number,yaw:number,frame:number){
     Matrix.RotationYToRef(yaw,local)
     local.setTranslationFromFloats(x,0,z)
     basis.multiplyToRef(local,temp)
     temp.multiplyToRef(inverse,local)
     // Keep idle instance buffers until a visible pose or sample changes.
     const offset=count*16
     for(let k=0;!poseDirty&&k<16;k++)poseDirty=matrices[offset+k]!==local.m[k]
     if(poseDirty)local.copyToArray(matrices,offset)
     const sample=Math.round(frame*samples/5)
     if(frames[count*4]!==sample){
       frameDirty=true
       frames[count*4]=frames[count*4+1]=sample
     }
     count++
   },
   flush(){
     for(const mesh of parts){
       mesh.setEnabled(count>0)
       if(!count)continue
       mesh.thinInstanceCount=count
       if(poseDirty)mesh.thinInstanceBufferUpdated('matrix')
       if(frameDirty)mesh.thinInstanceBufferUpdated('bakedVertexAnimationSettingsInstanced')
       if(poseDirty||count!==previous)mesh.thinInstanceRefreshBoundingInfo(false)
     }
     previous=count
     poseDirty=frameDirty=false
     count=0
   }
 }
}

export async function apron(s:Scene,track:TransformNode,layout:Circuit,sign:(text:string,w:number,h:number,x:number,y:number,z:number,parent:TransformNode)=>void){
 const [gun,hands]=await Promise.all(['Operator','Handler'].map(role=>LoadAssetContainerAsync('/models/Ready'+role+'.glb',s)))
 const dark=new PBRMaterial('Equipment',s)
 dark.albedoColor.set(.024,.027,.035);dark.metallic=.48
 const planes=Frustum.GetPlanes(Matrix.Identity())
 const viewProjection=Matrix.Identity()
 const ready=Array.from({length:19},(_,i)=>approachPath(i,0))
 const textures=new Map<AssetContainer,RawTexture>()
 const caps=s.getEngine().getCaps()
 const bake=caps.textureFloat&&caps.maxVertexTextureImageUnits>0&&caps.maxVertexAttribs>=12
 const warmup:Mesh[]=[]
 const teams=layout.pit.portals.map((p,j)=>{
   const root=new TransformNode('Team '+j,s)
   root.parent=track
   const gate=new TransformNode('Service approach',s);gate.parent=root
   const yellow=new PBRMaterial('Amber field',s)
   yellow.emissiveColor.set(.98,.66,.012);yellow.albedoColor.setAll(0);yellow.backFaceCulling=false
   yellow.transparencyMode=PBRMaterial.PBRMATERIAL_ALPHABLEND
   yellow.disableDepthWrite=true
   yellow.metallic=0;yellow.roughness=1;yellow.unlit=true
   const edge=yellow.clone('Light strip')!
   const suit=new PBRMaterial('Team trim',s)
   suit.metallic=.025;suit.roughness=.78
   suit.albedoColor=Color3.FromHexString(paints[j]).toLinearSpace()
   const panel=(parent:TransformNode,m:PBRMaterial,x:number,y:number,z:number,width:number,height:number,depth:number)=>{
     const piece=B.CreateBox('Trim',{width,height,depth},s)
     piece.position.set(x,y,z);piece.material=m;piece.parent=parent
     return piece
   }
   const w=2*p.half,h=2.32
   // A single layer per surface. Two-sided thin boxes blended both walls.
   const face=B.CreatePlane('Service curtain',{width:w,height:h},s)
   face.parent=gate;face.material=yellow;face.position.set(0,h/2,p.entry)
   const floor=B.CreateGround('Service footprint',{width:w,height:p.exit-p.entry},s)
   floor.parent=gate;floor.material=yellow;floor.position.set(0,.044,(p.entry+p.exit)/2)
   floor.alphaIndex=1;face.alphaIndex=2
   for(const side of [-1,1]){
     panel(gate,edge,p.half*side,h/2,p.entry,.045,h,.045)
     panel(gate,edge,p.half*side,.052,(p.entry+p.exit)/2,.065,.016,p.exit-p.entry)
   }
   panel(gate,edge,0,h,p.entry,w,.048,.04)
   sign('PIT SERVICE   /   0'+(j+1),3.26,.39,0,h+.23,p.entry,gate)
   const title=gate.getChildren().at(-1) as TransformNode
   const glints=Array.from({length:10},(_,i)=>panel(gate,edge,(i%2?1:-1)*(p.half-.12-(i%3)*.09),0,p.entry-.03,.026,.072,.025))
   // Equipment against the shutter, clear of the fast lane.
   panel(root,dark,4.22,.52,4.64,.59,1,1.66)
   for(let n=0;n<5;n++)panel(root,suit,3.91,.15+n*.18,4.64,.04,.14,1.58)
   sign('AV   /   0'+(j+1),1.32,.45,3.77,1.44,4.63,root)

   ;(root.getChildren().at(-1) as TransformNode).rotation.y=Math.PI/2
   for(const y of [.1,.88])panel(root,dark,4.06,y,-4.81,.61,.06,1.72)
   for(const z of [-5.6,-4.02])panel(root,suit,4.06,.72,z,.05,1.46,.05)
   for(let n=0;n<4;n++){
     const tyre=B.CreateTorus('Reserve',{diameter:.51,thickness:.19,tessellation:20},s)
     tyre.parent=root;tyre.material=dark;tyre.rotation.x=Math.PI/2;tyre.position.set(4.06,.49,-5.35+n*.36)
   }
   // Spare carbon planes on the wall rack and an illuminated timing strip.
   for(let k=0;k<3;k++){
     const foil=panel(root,dark,4.03,1.89+k*.135,-2.4,.26,.046,1.96)
     foil.rotation.z=-.21
   }
   for(const z of [-3.36,-1.44])panel(root,suit,4.02,2,z,.34,.38,.038)
   const led=new PBRMaterial('Garage rail',s);led.emissiveColor.set(.91,.91,.81)
   panel(root,led,3.95,3.08,0,.09,.065,10.6)
   panel(root,dark,3.89,2.17,1.75,.11,.96,1.74)
   for(let line=0;line<6;line++)panel(root,line%3?led:suit,3.81,1.88+.118*line,1.76,.01,.034,1.39-.19*(line%3))
   // Bake only fixed equipment in team-local space. Signs, animated
   // portal layers and people must retain their own transforms.
   for(const material of [led,dark,suit]){
     const parts=root.getChildMeshes(true).filter((m):m is Mesh=>m instanceof Mesh&&m.material===material)
     if(parts.length>1)Mesh.MergeMeshes(parts,true,true)!.parent=root
   }
   root.position.set(p.x,p.y+.02,p.z)
   root.rotation.y=Math.atan2(p.tx,p.tz)
   const crew=new TransformNode('Apron staff',s);crew.parent=root
   const operators=bake?crewBatch(s,gun,crew,suit,textures):null
   const handlers=bake?crewBatch(s,hands,crew,suit,textures):null
   const people=Array.from({length:19},(_,i)=>{
     const group=new TransformNode('Operator '+i,s);group.parent=crew
     if(bake)return {group,clip:null}
     const person=(i<12&&i%3===0?gun:hands).instantiateModelsToScene(undefined,false,{doNotInstantiate:true})
     for(const r of person.rootNodes)r.parent=group
     for(const m of group.getChildMeshes())if(m.material?.name==='CrewSuit')m.material=suit
     const clip=person.animationGroups[0];clip.start(false);clip.pause()
     return {group,clip}
   })

   // Compile the actual material variants on the grid, before the
   // first pass by the garages. No extra render or camera movement.
   if(bake)for(const mesh of root.getChildMeshes()){
     if(mesh instanceof Mesh&&mesh.material)warmup.push(mesh)
   }

   // A conservative sphere encloses the waiting line and all tools.
   const centre=root.position
   const lastIdle=new Float64Array(people.length).fill(-1)
   return (car:Car,others:Rival[],now:number,menu:boolean,detail:number,idleHz:number)=>{
     const local=Math.max(0,car.slot)===j
     const visitor=local&&car.service>=0?car:others.find(r=>r.slot===j&&(r.service??-1)>=0)
     const t=visitor?.service??-1

     const distance=Math.hypot(car.x-p.x,car.z-p.z)
     root.setEnabled(!menu&&distance<210)
     if(menu||distance>=210)return
     const ahead=(p.x-car.x)*p.tx+(p.z-car.z)*p.tz
     title.scaling.setAll(local?1:.65)
     title.setEnabled(local||ahead<27)
     const eye=s.activeCamera!.position
     const depth=(p.x-eye.x)*p.tx+(p.z-eye.z)*p.tz+p.entry
     const lateral=Math.abs((eye.x-p.x)*p.tz-(eye.z-p.z)*p.tx)
     const visibility=smooth((depth-3)/4)*smooth((ahead+p.entry+2)/2)*
       smooth((95-distance)/30)*smooth((13-lateral)/5)
     gate.setEnabled(visibility>0&&t<0&&!(local&&(car.capturing||car.choosing||car.served&&car.lane>=0)))
     yellow.alpha=visibility*((local?.14:.036)+.006*Math.sin(now*3))
     edge.alpha=visibility*(local?.84+.045*Math.cos(now*3):.28)
     for(const [i,g] of glints.entries())g.position.y=.07+(i*.39+now*.68)%2.16
     const visible=distance<94&&(t>=0||planes.every(plane=>plane.dotCoordinate(centre)>=-14))
     crew.setEnabled(visible)
     if(!visible)return
     const clearAt=workEnd(!!visitor?.repair,visitor?.unplanned)
     const back=t>=clearAt
     const age=back?Math.max(0,approach-(t-clearAt)):t
     const moving=age>0
     const u=smooth(age/(approach-.36))
     const settling=smooth((age-approach+.36)/.36)
     const cos=Math.cos(root.rotation.y),sin=Math.sin(root.rotation.y)
     for(const [i,{group,clip}] of people.entries()){
       if(t<0){
         // The team sphere intersects the view even when most operators
         // stand behind the camera. Keep a generous full-height margin.
         const here=ready[i]
         const x=centre.x+here.x*cos+here.z*sin
         const z=centre.z-here.x*sin+here.z*cos
         const inView=planes.every(({normal:n,d})=>n.x*x+n.y*(centre.y+1)+n.z*z+d>=-2.5)
         if(!inView){group.setEnabled(false);lastIdle[i]=-1;continue}
       }
       // Phase the existing distant 6 Hz idle updates across the team.
       // Never sample active work or nearby crew at a reduced cadence.
       const phase=(j*7%19)/19
       const clock=distance>43?(Math.floor(now*idleHz+phase)-phase)/idleHz:now
       if(!bake&&t<0&&clock===lastIdle[i])continue
       lastIdle[i]=t<0?clock:-1
       const kneel=i<12&&i%3===0?settling:0
       const wing=i>=17
       const full=detail===j&&age>=approach
       group.setEnabled(wing||!full)
       if(!wing&&full)continue
       const seed=i*7.32+j*13,time=clock+seed
       const fixing=!back&&wing&&visitor?.repair&&t>approach+2.2
       const path=moving?approachPath(i,u):ready[i]
       if(fixing)path.z-=.76*smooth((t-approach-2.2)/.56)*(1-smooth((t-approach-6.1)/.45))
       const yaw=moving?path.angle+(back?Math.PI:0):-1.65-.62*Math.sin(seed)+.23*Math.sin(time*1.4)-.35*smooth((30-ahead)/19)
       const finalYaw=i<12&&i%3?i%3===2?Math.PI:0:i===12?Math.PI:i===13?0:-Math.sign(path.x)*Math.PI/2
       group.rotation.y=yaw+Math.atan2(Math.sin(finalYaw-yaw),Math.cos(finalYaw-yaw))*settling
       group.position.set(path.x,0,path.z)
       const repairPose=fixing?smooth((t-approach-2.76)/.38)*(1-smooth((t-approach-5.7)/.4)):0
       const frame=!moving?2.1+(time*.49)%2.8:repairPose?1-repairPose:kneel>0?1-kneel:
         age>=approach-.36?2.1+(time*.49)%2.8:1+(path.travel/1.42)%1
       if(clip)clip.goToFrame(clip.from+frame*(clip.to-clip.from)/5)
       else (i<12&&i%3===0?operators:handlers)!.add(path.x,path.z,group.rotation.y,frame)
     }
     operators?.flush()
     handlers?.flush()
   }
 })
 return (c:Car,others:Rival[],menu:boolean,detail:number,idleHz:number)=>{
   if(!menu&&!c.started&&warmup.length){
     // Issue a small number of requests per countdown frame. A pending
     // shader can finish asynchronously through normal Babylon loading.
     for(let n=0;n<4&&warmup.length;n++)warmup.pop()!.isReady(true)
   }
   const camera=s.activeCamera!
   camera.getViewMatrix().multiplyToRef(camera.getProjectionMatrix(),viewProjection)
   Frustum.GetPlanesToRef(viewProjection,planes)
   const now=performance.now()/1000
   for(const team of teams)team(c,others,now,menu,detail,idleHz)
 }
}
