import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1160,height:700}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e);console.log(e.message)})
 p.setDefaultTimeout(65000)
 await p.addInitScript(()=>{
   const Native=window.AudioContext
   window.AudioContext=class extends Native{
     constructor(){
       super();window.contexts=(window.contexts||0)+1
       window.meter=this.createAnalyser()
       window.nodes=[]
       window.osc=[]
     }
     createDynamicsCompressor(){
       const c=super.createDynamicsCompressor()
       c.connect(window.meter);return c
     }
     createGain(){const g=super.createGain();window.nodes.push(g);return g}
     createOscillator(){const o=super.createOscillator();window.osc.push(o);return o}
   }
 })
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const sample=()=>p.evaluate(()=>{
   const a=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(a)
   return {rms:Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length),hz:osc[0].frequency.value,contexts}
 })
 await p.goto(process.env.GAME_URL)
 await click('Settings');await click('Audio settings')
 await p.screenshot({path:'tests/results/audio-settings.jpg'})
 const sliders=p.locator('input[type=range]')
 assert.equal(await sliders.count(),4)
 for(let i=0;i<4;i++){
   await sliders.nth(i).fill('0.32')
   await p.waitForFunction(i=>Math.abs(nodes[i].gain.value-.32)<.01,i)
 }
 assert.equal(await p.locator('input[type=file]').count(),0)
 await click('Master Mute · Off')
 await p.waitForFunction(()=>nodes[0].gain.value<.001)
 await click('Restore defaults');await click('Back');await click('Back')
 await p.getByText('Start time trial').click()
 await p.waitForTimeout(900)
 const idle=await sample()
 await p.keyboard.down('w')
 await p.waitForFunction(()=>parseInt(document.querySelector('.speed b').innerText)>64)
 const racing=await sample()
 console.log({idle,racing})
 assert.ok(idle.rms>.0001&&racing.rms>.0001&&racing.hz>idle.hz*1.2&&racing.contexts===1)
 await p.keyboard.down('a')
 await p.waitForFunction(()=>+document.querySelector('svg circle[fill="#ff2037"]').getAttribute('cx')< -8)
 await p.keyboard.up('a');await p.keyboard.down('d')
 await p.screenshot({path:'tests/results/loose.jpg'})
 await p.waitForFunction(()=>+document.querySelector('svg circle[fill="#ff2037"]').getAttribute('cx')> -6)
 await p.keyboard.up('w');await p.keyboard.up('d')
 await p.keyboard.press('p')
 await p.waitForTimeout(800)
 const quiet=await sample()
 console.log({quiet})
 assert.ok(quiet.rms<.0001);assert.deepEqual(errors,[])
}finally{await browser.close()}
