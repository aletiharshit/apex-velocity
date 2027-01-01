import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
const url=new URL(process.env.GAME_URL)
assert.equal(url.hostname,'127.0.0.1')
const tag=process.argv.includes('--before')?'before':'after'
await mkdir('tests/results',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1120,height:630}})
p.setDefaultTimeout(180000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error'&&/shader|webgl|material|texture/i.test(m.text()))errors.push(m.text().slice(0,200))})
const native=process.argv.includes('--native')
if(native)await p.addInitScript(()=>{window.counts={calls:0,faces:0}})
else await p.addInitScript(()=>{
 const proto=WebGL2RenderingContext.prototype
 window.counts={calls:0,faces:0}
 for(const method of ['drawElements','drawElementsInstanced','drawArrays','drawArraysInstanced']){
   const original=proto[method]
   proto[method]=function(...args){
    counts.calls++
    if(args[0]===4)counts.faces+=args[method.includes('Elements')?1:2]*(method.endsWith('Instanced')?args.at(-1):1)/3
    return original.apply(this,args)
   }
 }
})
// Pin adaptive resolution in the intercepted loopback bundle only.
const fixed=process.argv.includes('--fixed')
if(fixed)await p.addInitScript(()=>localStorage.avGraphics='High')
if(fixed)await p.route('**/assets/index-*.js',async route=>{
 const response=await route.fetch({timeout:120000})
 const source=await response.text()
 const adaptive=/(getHardwareScalingLevel\(\),\w+=)\w+<3,/
 if(!source.includes('avGraphics'))assert.match(source,adaptive)
 let body=source.replace(adaptive,'$1false,')
 if(process.argv.includes('--timings')){
   if(process.argv.includes('--meshes'))body=body.replace(/(\w+)\.render\(\)}}}let /,'window.benchScene=$1;$1.render()}}}let ')
   const start=body.lastIndexOf('.runRenderLoop(()=>{')
   const end=body.indexOf('})})}',start)
   assert.ok(start>0&&end>start&&end-start<8000)
   const loop=body.slice(start,end)
     .replace('()=>{','()=>{const __start=performance.now();let __sim=0,__ticks=0,__draw=0;')
     .replace(/(for\([^;]*Math.min\(\.25,[^;]*;[^;]*;\)\{)/,'$1__ticks++;')
     .replace(/}(if\(!\w+\.online&&\w+\.length&&)/,'}__sim=performance.now()-__start;$1')
     .replace(/(\w+\.draw\()/,'__draw=performance.now(),$1')
   assert.ok(loop.includes('__ticks++')&&loop.includes('__draw=performance'))
   body=body.slice(0,start)+loop+';window.frameCosts?.push([__sim,__ticks,performance.now()-__draw,performance.now()-__start])'+body.slice(end)
 }
 await route.fulfill({response,body})
})
const profiler=process.argv.includes('--profile')?await p.context().newCDPSession(p):null
await profiler?.send('Profiler.enable')
const click=name=>p.getByRole('button',{name,exact:true}).click()
const measure=async label=>{
 const profile=profiler&&label.startsWith('moving')
 if(profile)await profiler.send('Profiler.start')
 const result=await p.evaluate(async()=>{
 const frame=()=>new Promise(requestAnimationFrame)
 for(let i=0;i<12;i++)await frame()
 const times=[await frame()]
 window.frameCosts=[]
 counts.calls=counts.faces=0
 for(let i=0;i<48;i++)times.push(await frame())
 const dt=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
 const c=document.querySelector('canvas')
 const costs=window.frameCosts
 const breakdown=costs.length?[0,1,2,3].map(i=>Math.round(costs.reduce((a,b)=>a+b[i],0)/costs.length*10)/10):undefined
 return {breakdown,fps:+(48000/(times[48]-times[0])).toFixed(1),within34ms:dt.filter(t=>t<=34).length,median:Math.round(dt[23]),p95:Math.round(dt[45]),calls:Math.round(counts.calls/48),triangles:Math.round(counts.faces/48),buffer:[c.width,c.height]}
 })
 if(native){Reflect.deleteProperty(result,'calls');Reflect.deleteProperty(result,'triangles')}
 console.log(tag,label,result)
 if(process.argv.includes('--meshes'))console.log(await p.evaluate(()=>{
   const scene=window.benchScene
   if(!scene)return null
   const groups={}
   for(const m of scene.getActiveMeshes().data.slice(0,scene.getActiveMeshes().length)){
     const key=m.material?.name||m.name
     const entry=groups[key]??=[0,0]
     entry[0]++
     entry[1]+=m.getTotalIndices()/3*(m.thinInstanceCount||1)
   }
   return [scene.meshes.length,Object.entries(groups).sort((a,b)=>b[1][1]-a[1][1]).slice(0,18).map(([name,v])=>[name,...v].join(" "))]
 }))

 if(fixed)assert.deepEqual(result.buffer,[1120,630])
 if(profile){
   const {profile:{nodes}}=await profiler.send('Profiler.stop')
   console.log(nodes.sort((a,b)=>b.hitCount-a.hitCount).slice(0,12).map(n=>[n.callFrame.functionName,n.callFrame.columnNumber,n.hitCount]))
 }
 if(!native)assert.ok(result.calls>0)
}
const defaultBackend=process.argv.includes('--default-backend')
if(defaultBackend)assert.ok(native,'WebGPU requires --native')
await p.goto(url.origin+(defaultBackend?'/':'/?webgl'))
await p.getByRole('button',{name:'Quick Race',exact:true}).waitFor()
const backend=await p.locator('small').innerText()
console.log('backend',backend)
if(backend==='WebGL 2')
console.log('renderer',await p.evaluate(()=>{
 const gl=document.createElement('canvas').getContext('webgl2')
 const debug=gl?.getExtension('WEBGL_debug_renderer_info')
 return debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unavailable'
}))
for(const sky of ['0','2']){
 await click('Quick Race')
 await p.getByLabel('Number of Opponents').selectOption('19')
 await p.getByLabel('Starting Grid Position').selectOption('2')
 await p.getByLabel('Weather',{exact:true}).selectOption(sky)
 await click('Start Race')
 await p.locator('.clock').filter({hasText:'P20/20'}).waitFor()
 await p.keyboard.press('Escape')
 await p.getByText('PAUSED',{exact:true}).waitFor()
 await measure('grid-'+sky)
 await p.keyboard.press('Escape')
 await p.getByText('PAUSED',{exact:true}).waitFor({state:'hidden'})
 await p.locator('.lights').waitFor({state:'hidden'})
 await p.keyboard.down('w')
 await p.waitForFunction(()=>parseInt(document.querySelector('.speed b')?.innerText)>5,null,{timeout:30000}).catch(async e=>{console.log(await p.locator('body').innerText(),errors);throw e})
 await p.screenshot({path:'tests/results/grid-'+(defaultBackend?'default-':'')+tag+'-'+sky+'.jpg'})
 await measure('moving-'+sky)
 if(process.argv.includes('--follow')){
   console.log('speed km/h before second sample',await p.locator('.speed b').innerText())
   await measure('follow-'+sky)
   console.log('speed km/h after second sample',await p.locator('.speed b').innerText())
 }
 await p.keyboard.up('w')
 await p.keyboard.press('Escape')
 await click('Main menu')
}
assert.deepEqual(errors,[])
}finally{await browser.close()}
