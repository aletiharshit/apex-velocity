import {fleet} from './fleet.ts'
import {approach,workEnd} from '../vehicle-physics/index.ts'
import {approachPath} from './apron.ts'
import {handoff,wheelTravel,servicePose} from './service.ts'
import {TransformNode,PBRMaterial,StandardMaterial,Color3,SerializationHelper} from '@babylonjs/core'
import type {Circuit} from '../track-system/index.ts'
import {paints} from '../networking/protocol.ts'
export type Rival={brakes?:number[],wheels?:{roll:number,load:number}[],rack?:number,leftAngle?:number,rightAngle?:number,rpm?:number,gear?:number,speed?:number,throttle?:number,braking?:number,retired?:boolean,event?:number,impact?:number,unplanned?:boolean,ghost?:number,slot?:number,id:string,x:number,z:number,index:number,heading:number,color:number,spin:number,steer:number,compound?:number,request?:number,service?:number,repair?:boolean}
export function grid(car:TransformNode,layout:Circuit){
 const nodes=new Map<string,{root:TransformNode,paint:PBRMaterial,discs:StandardMaterial[],parts:TransformNode[]}>()
 const red=car.getChildMeshes().find(m=>m.material?.name==='Rosso')!.material as PBRMaterial
 const palette=paints.map(c=>Color3.FromHexString(c).toLinearSpace())
 let distant:ReturnType<typeof fleet>|undefined
 const poses=new Map<string,{x:number,z:number,heading:number}>()
 const pool:Array<{root:TransformNode,paint:PBRMaterial,discs:StandardMaterial[],parts:TransformNode[]}>=[]
 function release(id:string){
   const rig=nodes.get(id)!
   nodes.delete(id)
   if(pool.length<3){rig.root.setEnabled(false);pool.push(rig)}
   else{rig.root.dispose();rig.paint.dispose();for(const disc of rig.discs)disc.dispose()}
 }
 const update=(others:Rival[],color=0,viewer:{x:number,z:number}=car.position)=>{
 const k=1-Math.exp(-car.getScene().getEngine().getDeltaTime()*.025)
 for(const id of poses.keys())if(!others.some(p=>p.id===id))poses.delete(id)
 let closest=65,remote:{root:TransformNode,time:number,slot:number}|undefined
 red.albedoColor=palette[color]
 for(const id of nodes.keys())if(!poses.has(id))release(id)
 for(const p of others){
 let v=nodes.get(p.id)
 const ground=layout.project(p.x,p.z,p.index)
 const pos=poses.get(p.id)??{x:p.x,z:p.z,heading:p.heading}
 pos.x+=(p.x-pos.x)*k
 pos.z+=(p.z-pos.z)*k
 pos.heading+=Math.atan2(Math.sin(p.heading-pos.heading),Math.cos(p.heading-pos.heading))*k
 poses.set(p.id,pos)
 // Hysteresis keeps cars near the cutoff from switching every frame.
 const distance=Math.hypot(viewer.x-pos.x,viewer.z-pos.z)
 if(distance>(v?20:15)&&(p.ghost??0)<=0&&(p.service??-1)<0){
   if(v)release(p.id)
   distant??=fleet(car)
   distant.draw(p,pos.x,ground.y,pos.z,ground.pitch,pos.heading)
   continue
 }
 if(!v&&pool.length){
   v=pool.pop()!
   v.root.setEnabled(true)
   nodes.set(p.id,v)
 }
 if(!v){
 const root=car.clone('guest-'+p.id,null)!
 // A material clone also clones the 2048x1024 dynamic livery. Reuse
 // that scene-owned texture and keep each rival's paint tint independent.
 const paint=SerializationHelper.Instanciate(()=>new PBRMaterial('paint-'+p.id,car.getScene()),red)
 red.clearCoat.copyTo(paint.clearCoat)
 paint.name=paint.id='paint-'+p.id
 const discs:StandardMaterial[]=[]
 for(const m of root.getChildMeshes()){
   if(m.material===red)m.material=paint
   else if(m.material instanceof StandardMaterial&&m.material.name.startsWith('carbon disc ')){
     const index=Number(m.material.name.slice(-1))
     discs[index]=m.material.clone('rival disc '+index)!
     m.material=discs[index]
   }
 }
 v={root,paint,discs,parts:root.getChildTransformNodes().filter(n=>
   /(?:Replacement|(?:Wheel|Suspension|Wet|Slick)[FR][LR]|HubF[LR]|Yoke|Driver)$/.test(n.name))}
 for(const part of v.parts){
 if(part.name.endsWith('Replacement'))part.setEnabled(false)
 if(/Wheel[FR][LR]$/.test(part.name)){part.position.setAll(0);part.setEnabled(true)}
 }
 nodes.set(p.id,v);root.position.set(p.x,ground.y,p.z);root.rotation.y=p.heading
 }
 const opacity=(p.ghost??0)>0?.55:1
 if(v.root.metadata!==opacity){v.root.metadata=opacity;for(const mesh of v.root.getChildMeshes())mesh.visibility=opacity}
 for(let i=0;i<v.discs.length;i++){
   const u=Math.min(1,Math.max(0,((p.brakes?.[i]??0)-490)/560))
   const heat=u*u*(3-2*u)
   v.discs[i]?.emissiveColor.set(heat,heat*heat*.23,.018*heat)
 }
 v.paint.albedoColor=palette[p.color]
 v.root.position.set(pos.x,ground.y,pos.z)
 v.root.rotation.set(ground.pitch,pos.heading,0)
 const time=(p.service??-1)<0?-1:Math.max(0,p.service!-approach)
 if(time>=0){
   const d=Math.hypot(car.position.x-p.x,car.position.z-p.z)
   const pose=Math.min(5,Math.min(time,Math.max(2.85,time-(p.repair?4:0)))*5/3.4)
   if(p.service!>=approach&&p.service!<workEnd(!!p.repair,p.unplanned)&&d<closest){closest=d;remote={root:v.root,time:pose,slot:p.slot??0}}
   v.root.position.y+=servicePose(pose).lift
 }
 for(const node of v.parts){
 const fresh=node.name.endsWith("Replacement")
 if(fresh||/Wheel[FR][LR]$/.test(node.name)){
   node.setEnabled(!fresh||time>=0)
   const travel=time>=0?wheelTravel(time,fresh):0
   const hub=(node.parent as TransformNode).position
   if(time<0)node.position.setAll(0)
   else{
     const path=handoff(time,fresh)
     node.position.set(Math.sign(hub.x)*path.out,-servicePose(time*5/3.4).lift*travel,path.along)
     if(fresh&&p.service!<approach){
       const u=Math.min(1,p.service!/(approach-.36))
       const person=approachPath((hub.x>0?0:6)+(hub.z>0?0:3)+2,u*u*(3-2*u))
       const blend=Math.max(0,(p.service!-approach+.36)/.36)
       node.position.x=node.position.x*blend+(-person.x-.47*Math.sin(person.angle)-hub.x)*(1-blend)
       node.position.z=node.position.z*blend+(person.z+.47*Math.cos(person.angle)-hub.z)*(1-blend)
     }
   }
   const corner=(node.parent as TransformNode).name.slice(-2)
   node.rotation.x=p.wheels?.[['FL','FR','RL','RR'].indexOf(corner)]?.roll??p.spin
 }
 if(/Suspension[FR][LR]$/.test(node.name)){
   const load=p.wheels?.[['FL','FR','RL','RR'].indexOf(node.name.slice(-2))]?.load??1
   node.position.y=.013*(load-1)
 }
 if(node.name.endsWith('Yoke'))node.rotation.z=(p.rack??0)*5
 if(/HubF[LR]$/.test(node.name))node.rotation.y=-((node.name.endsWith('L')?p.leftAngle:p.rightAngle)??0)
 if(/Wet[FR][LR]$/.test(node.name))node.setEnabled((p.compound??1)>=3)
 if(/Slick[FR][LR]$/.test(node.name))node.setEnabled((p.compound??1)<3)
 if(node.name.endsWith('Driver'))node.setEnabled(true)
 }
 }

 return remote
 }
 return Object.assign(update,{submit:(camera:import('@babylonjs/core').Camera)=>distant?.flush(camera)})
}
