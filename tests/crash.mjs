import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const auto=!!process.env.STUCK
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1120,height:660}})
 p.setDefaultTimeout(90000)
 p.on('pageerror',console.error)
 await p.addInitScript(auto=>{
   const Native=window.AudioContext
   window.impactPeak=0
   window.AudioContext=class extends Native{
     count=0
     createGain(){
       const gain=super.createGain()
       if(++this.count===3){
         // Collect every audio block even if the render thread is busy.
         const probe=this.createScriptProcessor(2048,2,1)
         gain.connect(probe).connect(this.destination)
         probe.onaudioprocess=e=>{
           for(let ch=0;ch<2;ch++){
             for(const sample of e.inputBuffer.getChannelData(ch))
               window.impactPeak=Math.max(window.impactPeak,Math.abs(sample))
           }
         }
       }
       return gain
     }
   }
   localStorage.raceRules=JSON.stringify({contacts:false,red:false,sc:0,recoveryMode:auto?0:1})
   if(auto){
    localStorage.gears='manual'
    navigator.getGamepads=()=>!window.low?[]:[{id:'Standard',index:0,connected:true,axes:[0,0,0,0],buttons:Array.from({length:16},(_,i)=>({value:i===7&&window.low?.26:0,pressed:false}))}]
   }
 },auto)
 await p.goto(process.env.GAME_URL)
 await p.getByText(/Quick Race/i).click()
 await p.getByLabel('Number of Laps').selectOption('3')
 await p.getByLabel('Number of Opponents').selectOption('5')
 await p.getByRole('button',{name:'Start Race',exact:true}).click()
 await p.locator('.tower').waitFor()
 await p.keyboard.down('w')
 await p.waitForFunction(()=>parseFloat(document.querySelector('.speed b').textContent)>70)
 await p.keyboard.down('a')
 await p.waitForFunction(()=>+document.querySelector('svg circle[fill="#ff2037"]').getAttribute('cx')< -11.8)
 await p.keyboard.up('w');await p.keyboard.up('a');await p.keyboard.down('s')
 await p.waitForFunction(()=>parseFloat(document.querySelector('.speed b').textContent)<2)
 await p.screenshot({path:'tests/results/barrier.jpg'})
 if(auto){
   for(let n=0;n<7;n++){await p.keyboard.press('e');await p.waitForTimeout(350)}
   await p.evaluate(()=>window.low=true)
 }
 await p.keyboard.up('s')
 if(!auto)await p.keyboard.press('r')
 await p.locator('.clock').filter({hasText:'GHOST'}).waitFor({timeout:9500})
 const before=await p.locator('svg circle[fill="#ff2037"]').getAttribute('cx')
 await p.keyboard.down('w');await p.keyboard.down('d')
 await p.waitForFunction(x=>Number(document.querySelector('svg circle[fill="#ff2037"]').getAttribute('cx'))>Number(x)+.1,before,{timeout:6000})
 await p.keyboard.up('d')
 await p.waitForTimeout(450)
 await p.screenshot({path:'tests/results/recovery.jpg'})
 await p.waitForFunction(()=>parseFloat(document.querySelector('.speed b').textContent)>32)
 assert.ok((await p.locator('.clock').innerText()).includes('LAP 1/3'))
 const peak=await p.evaluate(()=>window.impactPeak)
 console.log('Collision bus peak',peak)
 assert.ok(peak>0)
 console.log(auto?'Automatic':'Manual','reset after wall contact, ghost, resumed drive')
}catch(e){
 const p=browser.contexts()[0].pages()[0]
 console.log((await p.locator('body').innerText()).slice(0,480))
 await p.screenshot({path:'tests/results/crash-error.jpg'})
 throw e
}finally{await browser.close()}
