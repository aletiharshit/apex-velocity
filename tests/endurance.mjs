// Loopback production-bundle probe. Drive the player with the same
// controller as the field without shipping an autopilot or debug globals.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const url=new URL(process.env.GAME_URL)
assert.equal(url.hostname,'127.0.0.1')
const fixed=process.argv.includes('--fixed')
const duration=Number(process.env.SECONDS_PER_CASE||300)*1000
assert.ok(Number.isFinite(duration)&&duration>0)
const browser=await chromium.launch({channel:'chrome',args:['--enable-precise-memory-info','--enable-unsafe-swiftshader']})
try{
for(const gpu of process.argv.includes('--gl')?[false]:process.argv.includes('--gpu')?[true]:[false,true]){
 const page=await browser.newPage({viewport:{width:1120,height:630}})
 page.setDefaultTimeout(180000)
 const errors=[]
 const cdp=process.argv.includes('--memory')?await page.context().newCDPSession(page):null
 page.on('console',m=>{if(m.text().startsWith('lap '))console.log(m.text())})
 if(fixed)await page.addInitScript(name=>localStorage.avGraphics=name,process.argv.includes('--performance')?'Performance':'High')
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/assets/index-*.js',async route=>{
   const response=await route.fetch({timeout:120000})
   let body=await response.text()
   const adaptive=/(getHardwareScalingLevel\(\),\w+=)\w+<3,/
   if(fixed&&adaptive.test(body))body=body.replace(adaptive,'$1false,')
   if(fixed&&process.argv.includes('--performance')){
     assert.ok(body.includes('scale:1.45,shadow:0,mirror:0'))
     body=body.replace('scale:1.45,shadow:0,mirror:0','scale:1,shadow:0,mirror:0')
   }
   const j=body.lastIndexOf('.runRenderLoop(()=>{'),end=body.indexOf('})})}',j)
   assert.ok(j>0&&end-j<9000&&end>j)
   let loop=body.slice(j,end)
   const pilot=loop.match(/&&(\w+)\(\w+,(\w+,\w+,\w+,)\w+\.indexOf\(\w+\),(\w+\.restricted,\w+\.aggression,\w+)\)/)
   assert.ok(pilot)
   loop=loop.replace(/if\((\w+)\.step\(\w+,\w+,\w+,\w+\),\1\.started\)/,
     'window.testDriver=$1;const __aiStart=performance.now();if('+pilot[1]+'($1,'+pilot[2]+'0,'+pilot[3]+'),$1.started)')
     .replace(/;if\((\w+)\.started&&\(/,';__ai+=performance.now()-__aiStart;if($1.started&&(')
     .replace('()=>{','()=>{const __start=performance.now();let __sim=0,__ai=0,__draw=0;')
     .replace(/}(if\(!\w+\.online&&\w+\.length&&)/,'}__sim=performance.now()-__start;$1')
     .replace(/(\w+\.draw\()/,'__draw=performance.now(),$1')
   assert.ok(loop.includes('window.testDriver')&&loop.includes('__ai+=')&&loop.includes('__draw=performance'))
   body=body.slice(0,j)+loop+';window.cost?.push([__sim,__ai,performance.now()-__draw,performance.now()-__start])'+body.slice(end)
   body=body.replace(/(\w+)\.render\(\)}}}let /,'window.sceneProbe=$1;$1.render()}}}let ')
   assert.ok(body.includes('window.sceneProbe'))
   await route.fulfill({response,body})
 })
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 const start=Date.now()
 await page.goto(url.origin+'/?'+(gpu?'':'webgl')+(process.argv.includes('--profile')?'&profile':''))
 await page.getByRole('button',{name:'Quick Race',exact:true}).waitFor()
 console.log('menu',Date.now()-start,await page.locator('small').innerText(),fixed)
 const cases=process.argv.includes('--wet')?['2']:['0','2']
 for(const wet of process.argv.includes('--repeat')?[...cases,...cases]:cases){
   await click('Quick Race')
   await page.getByLabel('Number of Laps').selectOption('15')
   await page.getByLabel('Number of Opponents').selectOption('19')
   await page.getByLabel('Starting Grid Position').selectOption('2')
   await page.getByLabel('Weather',{exact:true}).selectOption(wet)
   const launch=Date.now()
   await page.evaluate(()=>{window.testDriver=null;window.cost=null})
   await click('Start Race')
   await page.locator('.clock').filter({hasText:'P20/20'}).waitFor()
   console.log('grid ms',Date.now()-launch,wet)
   await page.waitForFunction(()=>window.testDriver?.speed>2)
   if(process.argv.includes('--capture')){
     await page.screenshot({path:'tests/results/endurance-'+(gpu?'gpu':'gl')+'-'+wet+'.jpg'})
   }
   const stats=await page.evaluate(async duration=>{
     const scene=window.sceneProbe,engine=scene.getEngine()
     const dt=[],samples=[],minutes=[]
     const calls=engine._drawCalls.current
     let animations=0,animationStart=0,shaders=0
     const before=scene.onBeforeAnimationsObservable.add(()=>animationStart=performance.now())
     const after=scene.onAfterAnimationsObservable.add(()=>animations+=performance.now()-animationStart)
     const compile=engine.onBeforeShaderCompilationObservable?.add(()=>shaders++)
     const gpu=location.search.includes('profile')&&!!(engine.getCaps().timerQuery||engine.isWebGPU)&&!!engine.captureGPUFrameTime&&!!engine.getGPUFrameTimeCounter
     if(gpu)engine.captureGPUFrameTime(true)
     // Frame callback, simulation, AI and draw timings overlap.
     // Sample resource counts once a second, outside of the production loop.
     window.cost=[]
     let start=performance.now(),last=start,next=0
     do{
       await new Promise(requestAnimationFrame)
       const now=performance.now()
       if(now-last>5000)throw Error('Interrupted benchmark, frame gap in ms '+(now-last))
       dt.push(now-last);last=now
       const minute=Math.floor((now-start)/60000)
       minutes[minute]=(minutes[minute]||0)+1
       if(now>=next){
         const c=window.testDriver
         if(samples.length%30===0)console.log('lap '+c.lap+' speed '+c.speed+' frames '+dt.length)
         if(c.retired||!document.querySelector('.clock'))throw Error('race stopped '+c.failure+document.body.innerText.slice(0,200))
         samples.push([
           Math.round((now-start)/1000),c.lap,Math.round(c.speed*3.6),
           engine.getRenderWidth(),engine.getRenderHeight(),
           Math.round(performance.memory.usedJSHeapSize/1048576),
           scene.meshes.length,scene.textures.length,scene.getActiveParticles(),
           engine.getLoadedTexturesCache().length,(engine._drawCalls.current-calls)/dt.length,
           scene.getActiveIndices()/3,gpu?engine.getGPUFrameTimeCounter().current/1e6:0
         ])
         next=now+1000
       }
     }while(last-start<duration)
     const sorted=dt.slice().sort((a,b)=>a-b),n=dt.length
     const round=v=>Math.round(v*10)/10
     const pct=q=>round(sorted[Math.ceil(n*q)-1])
     const slow=sorted.slice(-Math.ceil(n*.01))
     before.remove();after.remove();compile?.remove()
     if(gpu)engine.captureGPUFrameTime(false)
     return {
       minutes:minutes.slice(0,Math.floor(duration/60000)).map(x=>round(x/60)),
       shaders,animationMs:animations/n,
       gpuMs:gpu?samples.reduce((a,s)=>a+s[12],0)/samples.length:null,
       n,seconds:round((last-start)/1000),fps:round(n*1000/(last-start)),
       low:round(1000*slow.length/slow.reduce((a,b)=>a+b)),
       median:pct(.5),p95:pct(.95),p99:pct(.99),
       cost:[0,1,2,3].map(i=>round(window.cost.reduce((a,b)=>a+b[i],0)/window.cost.length)),
       first:samples[0],last:samples.at(-1),
       peak:samples[0].map((_,i)=>Math.max(...samples.map(s=>s[i]))),
       minWidth:Math.min(...samples.map(s=>s[3])),
       slowSamples:samples.filter(s=>s[2]<5).length
     }
   },duration)
   console.log(JSON.stringify(stats))
   assert.ok(stats.last[1]>1||duration<90000)
   if(fixed){
     assert.equal(stats.minWidth,1120)
     assert.deepEqual(stats.peak.slice(3,5),[1120,630])
   }
   await page.keyboard.press('Escape')
   await click('Main menu')
   if(cdp){
     await page.waitForTimeout(1500)
     await cdp.send('HeapProfiler.collectGarbage')
     console.log('menu after GC',await page.evaluate(()=>[
       Math.round(performance.memory.usedJSHeapSize/1048576),
       window.sceneProbe.meshes.length,window.sceneProbe.textures.length,
       window.sceneProbe.getEngine().getLoadedTexturesCache().length
     ]))
   }
 }
 assert.deepEqual(errors,[])
 await page.close()
}
}finally{await browser.close()}
