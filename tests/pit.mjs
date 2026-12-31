import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
for(const compound of (process.env.TYRE?[process.env.TYRE]:process.env.ALL_TYRES?['Soft','Medium','Hard','Intermediate','Full wet']:['Soft'])){
const mobile=compound==='Intermediate'
const path=(name)=>'tests/results/'+(compound==='Soft'?'':compound.replace(' ','-')+'-')+name+'.jpg'
try{
 const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1200,height:720},hasTouch:mobile,isMobile:mobile})
 const errors=[]
 p.on('pageerror',e=>{console.log(e);errors.push(e)})
 p.setDefaultTimeout(90000)
 const {ridge}=await import('../packages/track-system/index.ts')
 // A virtual analog controller observes the public minimap and speedometer.
 await p.addInitScript(({path,box})=>{
 const Base=window.AudioContext
 window.AudioContext=class extends Base{
   constructor(){super();window.channels=[]}
   createGain(){
     const gain=super.createGain()
     if(channels.length<4){
       const meter=this.createAnalyser();gain.connect(meter);channels.push(meter)
     }
     return gain
   }
 }
 window.pitLevels={}
 setInterval(()=>{
   const phase=document.querySelector('.clock')?.innerText.match(/Prepare|Loosen|Remove|Fit|Torque check|Lower|Clear lane/)?.[0]
   if(!phase||!window.channels?.[3])return
   const samples=new Float32Array(2048);channels[3].getFloatTimeDomainData(samples)
   pitLevels[phase]=Math.max(pitLevels[phase]||0,...samples.map(Math.abs))
 },25)
 let x=0,z=0,yaw=0
 navigator.getGamepads=()=>{
 const marker=document.querySelector('svg circle[fill="#ff2037"]')
 if(!marker)return []
 const u=+marker.getAttribute('cx'),v=-marker.getAttribute('cy')
 if(Math.hypot(u-x,v-z)>.12){yaw=Math.atan2(u-x,v-z);x=u;z=v}
 const goal=path.find(q=>q.z>=z+8)||path.at(-1)
 const steer=Math.max(-1,Math.min(1,2.1*Math.sin(Math.atan2(goal.x-x,goal.z-z)-yaw)))
 const speed=parseFloat(document.querySelector('.speed b').textContent)/3.6
 const target=window.depart?10:window.inService?0:9
 const buttons=Array.from({length:16},(_,i)=>({value:i===7?Math.min(.65,Math.max(0,(target-speed)*.25)):i===6?Math.min(.65,Math.max(0,(speed-target)*.21)):0,pressed:false}))
 return [{axes:[Math.sign(steer)*(.12+.88*Math.abs(steer)**.8)],buttons}]
 }
 },{path:[...ridge.pit.route,...ridge.road.slice(ridge.pit.end+1,ridge.pit.end+10)],box:ridge.pit.length/2})
 await p.goto(process.env.GAME_URL||'http://127.0.0.1:2577/?webgl')
 await p.getByRole('button',{name:'Leaderboards',exact:true}).click()
 await p.getByText(/Local personal bests/).waitFor()
 await p.getByRole('button',{name:'Back',exact:true}).click()
 await p.getByText(/Quick Race/i).click()
 await p.getByLabel('Number of Opponents').selectOption('5')
 await p.getByRole('button',{name:'Start Race',exact:true}).click()
 await p.locator('.tower').waitFor()
 if(compound==='Hard')await p.keyboard.press('c')
 if(!mobile)assert.equal(await p.locator('.tower div').count(),6)
 assert.equal(await p.getByText(/Pit · M/).count(),0)
 await p.locator('.clock').filter({hasText:'BOX 01'}).waitFor()
 await p.screenshot({path:path('branch')})
 await p.waitForFunction(()=>-Number(document.querySelector('svg circle[fill="#ff2037"]').getAttribute('cy'))>55)
 await p.screenshot({path:path('portal')})
 const choice=p.getByRole('button',{name:compound,exact:true})
 if(mobile)await choice.tap();else await choice.click()
 await p.screenshot({path:path('selection-box')})
 await p.evaluate(()=>window.inService=true)
 const confirm=p.getByRole('button',{name:'Confirm Tyre Selection'})
 if(mobile)await confirm.tap();else await confirm.click()
 await p.locator('.compoundPanel').waitFor({state:'hidden'})
 for(const phase of ['Prepare','Remove','Fit','Torque check','Clear lane']){
 // On slow screenshot backends a capture can outlast an entire task.
 // The in-page analyser retains every observed stage across screenshots.
 if(mobile||process.env.PIT_METER_ONLY==='1'){
   await p.waitForFunction(key=>window.pitLevels[key]>0,phase)
   continue
 }
 await p.locator('.clock').filter({hasText:phase}).waitFor()
 if(phase==='Prepare')await p.waitForTimeout(730)
 await p.screenshot({path:path(phase==='Torque check'?'pit-race':phase)})
 }
 await p.locator('.clock').filter({hasText:'GO · EXIT'}).waitFor()
 await p.locator('.release').waitFor()
 assert.equal(await p.locator('.tyregrid b').allTextContents().then(a=>a.filter(v=>v==='100%').length),4)
 assert.ok((await p.locator('.clock').innerText()).includes(compound))
 if(compound==='Hard')assert.match(await p.getByRole('button',{name:'Camera'}).innerText(),/CHASE/i)
 await p.screenshot({path:path('released')})
 await p.evaluate(()=>window.depart=true)
 await p.waitForTimeout(4200)
 await p.screenshot({path:path('merge')})
 await p.waitForFunction(()=>-Number(document.querySelector('svg circle[fill="#ff2037"]')?.getAttribute('cy'))>148)
 assert.ok(!/GO · EXIT/.test(await p.locator('.clock').innerText()))
 await p.screenshot({path:path('rejoined')})
 assert.ok((await p.locator('.clock').innerText()).includes(compound))
 assert.equal(errors.length,0)
 const levels=await p.evaluate(()=>window.pitLevels)
 console.log(levels)
 assert.ok(levels.Prepare>0&&levels.Remove>0&&levels.Fit>0&&levels['Torque check']>0)
 console.log('Quick race service passed',compound);await p.close()
}catch(e){const p=browser.contexts()[0]?.pages()[0];if(p){console.log((await p.locator('body').innerText()).slice(0,420));await p.screenshot({path:path('failed-pit')})}await browser.close();throw e}}
await browser.close()
