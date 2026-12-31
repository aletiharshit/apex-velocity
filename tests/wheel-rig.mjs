import {build} from 'esbuild'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const {outputFiles}=await build({bundle:true,minify:true,write:false,stdin:{resolveDir:process.cwd(),contents:`
 import {vehicle} from './packages/game-engine/vehicle.ts'
 import {Car} from './packages/vehicle-physics/index.ts'
 import {Scene,Engine,TransformNode,Vector3} from '@babylonjs/core'
 window.measure=async()=>{
   const engine=new Engine(document.createElement('canvas'))
   const s=new Scene(engine),root=new TransformNode('car',s)
   const render=await vehicle(s,root)
   const car=new Car()
   const node=n=>s.getTransformNodeByName(n)
   const result=[]
   for(const dir of [-1,1,0]){
     for(let i=0;i<40;i++)car.step(dir,1,0)
     render(car,true,false)
     const up=Vector3.TransformNormal(Vector3.Up(),node('Yoke').computeWorldMatrix(true))
     const wheels=['FL','FR','RL','RR'].map((name,i)=>{
       const hub=node('Hub'+name),wheel=node('Wheel'+name)
       const forward=Vector3.TransformNormal(Vector3.Forward(),hub.computeWorldMatrix(true))
       const angle=Math.atan2(forward.x,forward.z)
       return [angle,hub.getAbsolutePosition().x,wheel.rotation.x-car.wheels[i].roll,wheel.parent===hub&&hub.parent===node('Suspension'+name)]
     })
     result.push({wheels,up:up.x,angles:[car.leftAngle,car.rightAngle]})
   }
   s.dispose();engine.dispose()
   return result
 }
`}})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const hasTouch of [false,true]){
   const p=await b.newPage({hasTouch,isMobile:hasTouch})
   p.setDefaultTimeout(120000)
   await p.route('**/wheel-check',route=>route.fulfill({contentType:'text/html',body:'<body></body>'}))
   await p.goto(process.env.GAME_URL+'/wheel-check')
   await p.addScriptTag({content:outputFiles[0].text})
   const values=await p.evaluate(()=>window.measure())
   for(const [i,{wheels,up,angles}] of values.entries()){
     console.log(hasTouch,i,up,wheels[0],wheels[1])
     for(const [j,[angle,x,error,aligned]] of wheels.entries()){
       assert.ok(aligned&&Math.abs(error)<1e-6)
       assert.ok((j%2?1:-1)*x>0)
       assert.ok(Math.abs(angle-(angles[j]??0))<1e-5)
     }
     assert.ok(i===2?Math.abs(up)<1e-5:up*(i?1:-1)>0)
   }
   await p.close()
 }
}finally{await b.close()}
